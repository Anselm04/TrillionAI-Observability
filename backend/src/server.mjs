import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
import {redact,validateEvent,fingerprint} from "./core.mjs";
import {pool,lookupIngestionToken,storeEvent,listIncidents,acknowledgeIncident,totals,listAlerts,acknowledgeAlert,listEvents} from "./storage.mjs";

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? "127.0.0.1";
const adminToken = process.env.OBSERVABILITY_ADMIN_TOKEN;
if (!adminToken || adminToken.length < 32) throw new Error("OBSERVABILITY_ADMIN_TOKEN must be at least 32 chars");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
const MAX_BYTES = 16 * 1024;
const dashboardOrigin = process.env.OBSERVABILITY_DASHBOARD_ORIGIN;
if(dashboardOrigin && !(/^https:\/\//.test(dashboardOrigin) || /^http:\/\/localhost(?::\d+)?$/.test(dashboardOrigin))) throw new Error("Invalid dashboard origin");
function authorized(header, secret) {
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const a=Buffer.from(header.slice(7)),b=Buffer.from(secret);
  return a.length===b.length && timingSafeEqual(a,b);
}
function write(res,status,data) {
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store",
    "x-content-type-options":"nosniff"});
  res.end(JSON.stringify(data));
}
function readJson(req) {
  return new Promise((resolve,reject)=>{
    let len=0, parts=[], finished=false;
    req.on("data", chunk=>{
      if(finished)return;
      len+=chunk.length;
      if (len>MAX_BYTES) { finished=true; req.resume(); reject(Object.assign(new Error("too_large"),{status:413})); return; }
      parts.push(chunk);
    });
    req.on("end",()=>{
      if(finished)return;
      try {resolve(JSON.parse(Buffer.concat(parts).toString("utf8")));}catch{reject(Object.assign(new Error("invalid_json"),{status:400}));}
    });
    req.on("error",()=>reject(Object.assign(new Error("connection_error"),{status:400})));
  });
}
export function createObservabilityServer(){
return createServer(async(req,res)=>{
  try {
    if(dashboardOrigin && req.headers.origin === dashboardOrigin){
      res.setHeader("access-control-allow-origin",dashboardOrigin);
      res.setHeader("access-control-allow-headers","Authorization, Content-Type, Accept");
      res.setHeader("access-control-allow-methods","GET, POST, OPTIONS");
      res.setHeader("vary","Origin");
    }
    if(req.method==="OPTIONS") return write(res,dashboardOrigin && req.headers.origin===dashboardOrigin ? 204 : 403,{});
    const path=new URL(req.url,"http://localhost").pathname;
    if(req.method==="GET"&&path==="/health/live")return write(res,200,{ok:true,service:"trillionai-observability"});
    if(req.method==="GET"&&path==="/health/ready"){
      try{await pool.query("SELECT 1");return write(res,200,{ok:true});}
      catch{return write(res,503,{ok:false});}
    }
    if(req.method==="POST"&&path==="/api/v1/events"){
      const header=req.headers.authorization??"";
      if(!header.startsWith("Bearer "))return write(res,401,{error:"unauthorized"});
      const identity=await lookupIngestionToken(header.slice(7));
      if(!identity)return write(res,401,{error:"unauthorized"});
      if(req.headers["content-type"]?.split(";")[0].trim()!=="application/json")return write(res,415,{error:"json_required"});
      const raw=await readJson(req);
      if(!validateEvent(raw))return write(res,422,{error:"invalid_event"});
      const safe={service:raw.service,level:raw.level,message:redact(raw.message)};
      safe.fingerprint=fingerprint(safe);
      const stored=await storeEvent(identity,safe);
      return write(res,202,{accepted:true,eventId:stored.id,incidentId:stored.incidentId,durable:true});
    }
    if(path.startsWith("/api/v1/")){
      if(!authorized(req.headers.authorization,adminToken))return write(res,401,{error:"unauthorized"});
      if(req.method==="GET"&&path==="/api/v1/incidents"){
        const url=new URL(req.url,"http://localhost");
        const limit=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get("limit")??"25",10)||25));
        const offset=Math.min(100000,Math.max(0,Number.parseInt(url.searchParams.get("offset")??"0",10)||0));
        return write(res,200,{incidents:await listIncidents(limit,offset)});
      }
      if(req.method==="GET"&&path==="/api/v1/metrics")return write(res,200,await totals());
      if(req.method==="GET"&&path==="/api/v1/alerts")return write(res,200,{alerts:await listAlerts()});
      if(req.method==="GET"&&path==="/api/v1/events"){
        const query=new URL(req.url,"http://localhost").searchParams;
        const limit=Math.min(100,Math.max(1,Number.parseInt(query.get("limit")??"25",10)||25));
        const offset=Math.min(100000,Math.max(0,Number.parseInt(query.get("offset")??"0",10)||0));
        const id=query.get("project_id");
        if(id && !/^[a-f0-9-]{36}$/i.test(id))return write(res,400,{error:"invalid_project_id"});
        return write(res,200,{events:await listEvents(limit,offset,id)});
      }
      const alertMatch=path.match(new RegExp("^/api/v1/alerts/([0-9a-f-]{36})/acknowledge$","i"));
      if(req.method==="POST"&&alertMatch){
        const updated=await acknowledgeAlert(alertMatch[1]);
        return updated?write(res,200,{alert:updated}):write(res,404,{error:"alert_not_pending"});
      }
      const match=path.match(/^\/api\/v1\/incidents\/([0-9a-f-]{36})\/acknowledge$/i);
      if(req.method==="POST"&&match){
        const updated=await acknowledgeIncident(match[1]);
        return updated?write(res,200,{incident:updated}):write(res,404,{error:"incident_not_open"});
      }
    }
    return write(res,404,{error:"not_found"});
  } catch(error){
    if(error.status===400||error.status===413)return write(res,error.status,{error:error.message});
    if(error.code==="RATE_LIMITED")return write(res,429,{error:"rate_limited"});
    console.error("request_error",{code:error.code??"internal_error"});
    return write(res,503,{error:"service_unavailable"});
  }
});
}
if(process.env.NODE_ENV!=="test") {
 const server=createObservabilityServer();
 server.requestTimeout=10000;
 server.headersTimeout=10000;
 server.listen(port,host,()=>console.log("TrillionAI Observability listening on "+host+":"+port));
 process.on("SIGTERM",()=>server.close(()=>pool.end()));
}
