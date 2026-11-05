import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
if(!process.env.DATABASE_URL) {
 test("database integration suite requires DATABASE_URL (skipped locally)",{skip:true},()=>{});
} else {
 const {pool}=await import("../src/storage.mjs");
 const {createObservabilityServer}=await import("../src/server.mjs");
 test("durable ingestion and incident isolation",async()=>{
  const sql=await readFile(new URL("../../database/001_init.sql",import.meta.url),"utf8");
  await pool.query(sql);
  const operations=await readFile(new URL("../../database/002_operations.sql",import.meta.url),"utf8");
  await pool.query(operations);
  const limits=await readFile(new URL("../../database/003_ingestion_limits.sql",import.meta.url),"utf8");
  await pool.query(limits);
  const a=await pool.query("INSERT INTO tenants(name) VALUES ('test-tenant') RETURNING id");
  const t=a.rows[0].id;
  const p=await pool.query("INSERT INTO projects(tenant_id,slug) VALUES ($1,'test-app') RETURNING id",[t]);
  const project=p.rows[0].id;
  const token="integration-ingestion-token-1234567890";
  await pool.query("INSERT INTO api_keys(tenant_id,project_id,token_sha256,label) VALUES ($1,$2,$3,'test-key')",
   [t,project,createHash("sha256").update(token).digest("hex")]);
  const server=createObservabilityServer();
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  try{
   const send=(auth)=>fetch(base+"/api/v1/events",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+auth},body:JSON.stringify({service:"test-app",level:"error",message:"test failure"})});
   assert.equal((await send("incorrect-token-12345678901234567890")).status,401);
   for(let i=0;i<5;i++)assert.equal((await send(token)).status,202);
   const noAdmin=await fetch(base+"/api/v1/incidents");
   assert.equal(noAdmin.status,401);
   const headers={authorization:"Bearer "+process.env.OBSERVABILITY_ADMIN_TOKEN};
   const inc=await fetch(base+"/api/v1/incidents",{headers});
   assert.equal(inc.status,200);
   const data=await inc.json();
   assert.equal(data.incidents.filter(i=>i.project==="test-app").length,1);
   const metric=await (await fetch(base+"/api/v1/metrics",{headers})).json();
   assert.ok(metric.events>=5);
   assert.ok(metric.openIncidents>=1);
   const alerts=await (await fetch(base+"/api/v1/alerts",{headers})).json();
   assert.equal(alerts.alerts.length,1);
   assert.equal((await fetch(base+"/api/v1/alerts/"+alerts.alerts[0].id+"/acknowledge",{method:"POST",headers})).status,200);
   const events=await (await fetch(base+"/api/v1/events",{headers})).json();
   assert.equal(events.events.length,5);
   assert.equal((await fetch(base+"/api/v1/incidents/"+data.incidents[0].id+"/acknowledge",{method:"POST",headers})).status,200);
   assert.equal((await fetch(base+"/health/ready")).status,200);
   // Two real tenants: ingestion identity must be derived from the bearer key,
   // never from attacker-supplied tenant_id/project_id JSON fields.
   const otherTenant=(await pool.query("INSERT INTO tenants(name) VALUES ('other-test-tenant') RETURNING id")).rows[0].id;
   const otherProject=(await pool.query(
     "INSERT INTO projects(tenant_id,slug) VALUES ($1,'other-app') RETURNING id",[otherTenant])).rows[0].id;
   const otherToken="integration-other-tenant-token-1234567890";
   await pool.query(
     "INSERT INTO api_keys(tenant_id,project_id,token_sha256,label) VALUES ($1,$2,$3,'other-key')",
     [otherTenant,otherProject,createHash("sha256").update(otherToken).digest("hex")]);
   const injected=await fetch(base+"/api/v1/events",{
     method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+otherToken},
     body:JSON.stringify({service:"other-app",level:"critical",message:"other tenant fault",
       tenant_id:t,project_id:project})
   });
   assert.equal(injected.status,202);
   const stored=await pool.query(
     "SELECT tenant_id,project_id FROM telemetry_events WHERE id=$1",[(await injected.json()).eventId]);
   assert.equal(stored.rows[0].tenant_id,otherTenant);
   assert.equal(stored.rows[0].project_id,otherProject);
   const scopedA=await (await fetch(base+"/api/v1/events?project_id="+project,{headers})).json();
   const scopedB=await (await fetch(base+"/api/v1/events?project_id="+otherProject,{headers})).json();
   assert.equal(scopedA.events.length,5);
   assert.equal(scopedB.events.length,1);
   assert.equal(scopedB.events[0].project,"other-app");
   const allIncidents=await (await fetch(base+"/api/v1/incidents",{headers})).json();
   assert.equal(allIncidents.incidents.filter(i=>i.project==="other-app").length,1);
   assert.equal(allIncidents.incidents.filter(i=>i.project==="test-app").length,1);
   await pool.query("UPDATE api_keys SET revoked_at=now() WHERE token_sha256=$1",
     [createHash("sha256").update(otherToken).digest("hex")]);
   assert.equal((await fetch(base+"/api/v1/events",{
     method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+otherToken},
     body:JSON.stringify({service:"other-app",level:"error",message:"revoked key"})
   })).status,401);
  } finally {await new Promise(resolve=>server.close(resolve));await pool.end();}
 });
}
