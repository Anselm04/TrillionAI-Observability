/**
 * TrillionAI telemetry client. Nonblocking, bounded, opt-in. Never use admin tokens here.
 * The caller is responsible for restricting sensitive data before calling capture().
 */
export function createTelemetryClient({url,token,service,fetchImpl=globalThis.fetch,timeoutMs=1200}) {
  if (!/^https:\/\//.test(url) && !/^http:\/\/localhost(?::\d+)?\//.test(url) && !/^http:\/\/127\.0\.0\.1(?::\d+)?\//.test(url)) {
    throw new Error("HTTPS required for remote telemetry");
  }
  if (!token || token.length < 32) throw new Error("Valid project ingestion token required");
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(service)) throw new Error("Invalid service");
  const destination = new URL("/api/v1/events",url).toString();
  async function capture(level,message) {
    if (!["info","warning","error","critical"].includes(level) || typeof message!=="string") return false;
    // Never propagate telemetry failures to customer workflows.
    try {
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),Math.min(Math.max(timeoutMs,100),5000));
      try {
        const res=await fetchImpl(destination,{
          method:"POST",
          headers:{"authorization":"Bearer "+token,"content-type":"application/json"},
          body:JSON.stringify({service,level,message:message.slice(0,4000)}),
          signal:controller.signal
        });
        return res.status===202;
      } finally {clearTimeout(timeout);}
    } catch {return false;}
  }
  return {capture};
}
