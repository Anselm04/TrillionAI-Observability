import { Pool } from "pg";
import { createHash } from "node:crypto";
const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error("DATABASE_URL is required for durable telemetry storage");
export const pool = new Pool({connectionString: dbUrl, max: 8, connectionTimeoutMillis: 3000, idleTimeoutMillis: 10000});
pool.on("error", err => console.error("db_pool_error", err.code ?? "unknown"));
export function digest(token) { return createHash("sha256").update(token).digest("hex"); }
export async function lookupIngestionToken(token) {
  if (typeof token !== "string" || token.length < 32 || token.length > 512) return null;
  const {rows} = await pool.query(
    "SELECT tenant_id, project_id FROM api_keys WHERE token_sha256=$1 AND revoked_at IS NULL",
    [digest(token)]
  );
  return rows[0] ?? null;
}
export async function storeEvent(owner, event) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const quota = await client.query(
      `INSERT INTO ingestion_windows (project_id, minute_bucket, accepted)
       VALUES ($1,date_trunc('minute',now()),1)
       ON CONFLICT (project_id,minute_bucket)
       DO UPDATE SET accepted=ingestion_windows.accepted+1
       WHERE ingestion_windows.accepted < 600
       RETURNING accepted`,[owner.project_id]);
    if(!quota.rowCount) {
      const err=new Error("rate_limited");
      err.code="RATE_LIMITED";
      throw err;
    }
    const inserted = await client.query(
      `INSERT INTO telemetry_events (tenant_id, project_id, service, level, message, fingerprint)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, created_at`,
      [owner.tenant_id,owner.project_id,event.service,event.level,event.message,event.fingerprint]
    );
    // Advisory transaction lock serialises incident promotion per project+fingerprint.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [owner.project_id+":"+event.fingerprint]);
    let incidentId = null;
    if (event.level === "error" || event.level === "critical") {
      const countResult = await client.query(
        `SELECT count(*)::int AS count FROM telemetry_events
         WHERE project_id=$1 AND fingerprint=$2 AND created_at >= now() - interval '60 minutes'`,
        [owner.project_id,event.fingerprint]
      );
      const count = countResult.rows[0].count;
      if (count >= 5 || event.level === "critical") {
        const found = await client.query(
          `SELECT id FROM incidents WHERE project_id=$1 AND fingerprint=$2 AND status <> 'resolved' LIMIT 1 FOR UPDATE`,
          [owner.project_id,event.fingerprint]
        );
        if (found.rowCount) {
          incidentId = found.rows[0].id;
          await client.query(
            "UPDATE incidents SET occurrences=$2,last_seen=now(),updated_at=now() WHERE id=$1",
            [incidentId,count]
          );
        } else {
          const created = await client.query(
            `INSERT INTO incidents (tenant_id,project_id,fingerprint,title,severity,occurrences)
             VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
            [owner.tenant_id,owner.project_id,event.fingerprint,event.message.slice(0,200),event.level==="critical"?"SEV2":"SEV3",count]
          );
          incidentId = created.rows[0].id;
          await client.query(`INSERT INTO alert_outbox (tenant_id,project_id,incident_id) VALUES ($1,$2,$3) ON CONFLICT (incident_id,kind) DO NOTHING`,[owner.tenant_id,owner.project_id,incidentId]);
        }
      }
    }
    await client.query("COMMIT");
    return {id: inserted.rows[0].id, createdAt: inserted.rows[0].created_at, incidentId};
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
export async function listIncidents(limit, offset) {
  const {rows} = await pool.query(
    `SELECT i.id, t.name AS tenant_name, p.slug AS project, i.fingerprint, i.title,
     i.severity, i.status, i.occurrences, i.first_seen, i.last_seen
     FROM incidents i JOIN tenants t ON t.id=i.tenant_id JOIN projects p ON p.id=i.project_id
     ORDER BY i.last_seen DESC LIMIT $1 OFFSET $2`, [limit,offset]);
  return rows;
}
export async function acknowledgeIncident(id) {
  const {rows} = await pool.query(
    `UPDATE incidents SET status='acknowledged',updated_at=now()
     WHERE id=$1 AND status='open' RETURNING id,status`, [id]);
  return rows[0] ?? null;
}
export async function totals() {
  const [events, incidents] = await Promise.all([
    pool.query("SELECT count(*)::int AS total FROM telemetry_events"),
    pool.query("SELECT count(*)::int AS total FROM incidents WHERE status <> 'resolved'")
  ]);
  return {events:events.rows[0].total, openIncidents:incidents.rows[0].total};
}

export async function listAlerts(limit=50) {
 const {rows}=await pool.query(
  `SELECT a.id,a.kind,a.delivery_status,a.created_at,i.title,i.severity,p.slug AS project
   FROM alert_outbox a JOIN incidents i ON i.id=a.incident_id
   JOIN projects p ON p.id=a.project_id
   WHERE a.delivery_status='pending' ORDER BY a.created_at ASC LIMIT $1`,[limit]);
 return rows;
}
export async function acknowledgeAlert(id) {
 const client=await pool.connect();
 try {
  await client.query("BEGIN");
  const {rows}=await client.query(
   `UPDATE alert_outbox SET delivery_status='acknowledged',acknowledged_at=now()
    WHERE id=$1 AND delivery_status='pending' RETURNING id`,[id]);
  if(rows.length) await client.query(
   "INSERT INTO operator_audit (action,subject_id) VALUES ('alert_acknowledged',$1)",[id]);
  await client.query("COMMIT");
  return rows[0]??null;
 }catch(e){await client.query("ROLLBACK");throw e;}
 finally{client.release();}
}
export async function listEvents(limit=50,offset=0,projectId=null) {
 const {rows}=await pool.query(
  `SELECT e.id,e.service,e.level,e.message,e.fingerprint,e.created_at,
    p.slug AS project,t.name AS tenant_name
    FROM telemetry_events e JOIN projects p ON p.id=e.project_id
    JOIN tenants t ON t.id=e.tenant_id
    WHERE ($3::uuid IS NULL OR e.project_id=$3::uuid)
    ORDER BY e.created_at DESC LIMIT $1 OFFSET $2`,[limit,offset,projectId]);
 return rows;
}
export async function deleteExpiredEvents(days) {
 if(!Number.isInteger(days)||days<7||days>365)throw Error("Retention days out of bounds");
 const {rowCount}=await pool.query(
  "DELETE FROM telemetry_events WHERE created_at < now() - ($1::integer * interval '1 day')",[days]);
 await pool.query("INSERT INTO operator_audit(action) VALUES ('event_retention_run')");
 return rowCount;
}
