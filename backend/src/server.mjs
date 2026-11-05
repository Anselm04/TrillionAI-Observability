import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { authorize, redact, validateEvent, fingerprint } from "./core.mjs";
const port = Number(process.env.PORT ?? 8080);
const token = process.env.OBSERVABILITY_INGEST_TOKEN;
if (!token || token.length < 32) {
  console.error("OBSERVABILITY_INGEST_TOKEN must be set to at least 32 characters.");
  process.exit(1);
}
const maxBytes = 32 * 1024;
const server = createServer(async (req,res) => {
  const respond = (status, body) => { res.writeHead(status, {"content-type":"application/json", "cache-control":"no-store"}); res.end(JSON.stringify(body)); };
  if (req.method === "GET" && req.url === "/health/live") return respond(200,{ok:true,service:"trillionai-observability",mode:"prototype"});
  if (req.method !== "POST" || req.url !== "/api/v1/events") return respond(404,{error:"not_found"});
  if (!authorize(req.headers.authorization, token)) return respond(401,{error:"unauthorized"});
  if (req.headers["content-type"]?.split(";")[0]?.trim() !== "application/json") return respond(415,{error:"json_required"});
  let size = 0; const chunks = [];
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) return respond(413,{error:"payload_too_large"});
      chunks.push(chunk);
    }
    const event = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!validateEvent(event)) return respond(422,{error:"invalid_event"});
    const safe = {id:randomUUID(), receivedAt:new Date().toISOString(), service:event.service, level:event.level, message:redact(event.message)};
    safe.fingerprint = fingerprint(safe);
    // Prototype stdout sink only. A durable authenticated tenant-scoped store is required before production.
    console.log(JSON.stringify({type:"observability_event",event:safe}));
    return respond(202,{accepted:true,eventId:safe.id,fingerprint:safe.fingerprint,durable:false});
  } catch (error) { return respond(400,{error:"invalid_json"}); }
});
server.requestTimeout = 10000;
server.headersTimeout = 10000;
server.listen(port, "127.0.0.1", () => console.log("Observability prototype listening on localhost port " + port));
