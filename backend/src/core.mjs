import { createHash, timingSafeEqual } from "node:crypto";
const sensitive = /authorization|cookie|password|secret|token|api[-_]?key|credential|session|private[-_]?key|database[-_]?url|card|cvv/i;
// Best-effort redaction of common credential forms in free-text telemetry.
// This is defence in depth, not a substitute for SDK-side data minimisation.
export function redactText(value) {
  return value
    .replace(/\bauthorization\s*[:=]\s*Bearer\s+[^\s"\'<>]+/gi, "authorization:[redacted]")
    .replace(/\bBearer\s+[^\s"'<>]+/gi, "Bearer [redacted]")
    .replace(/\b(?:sk_(?:live|test)_|ghp_|github_pat_|sk-proj-)[A-Za-z0-9_-]{8,}/g, "[redacted]")
    .replace(/([?&](?:access_token|refresh_token|id_token|api[_-]?key|token|password|secret|client_secret)=)[^&#\s]+/gi, "$1[redacted]")
    .replace(/\b(authorization|password|passwd|secret|client_secret|access_token|refresh_token|api[_-]?key|token)\s*([=:])\s*(?:"[^"]*"|'[^']*'|[^\s,;&}]+)/gi, "$1$2[redacted]")
    .slice(0, 2000);
}
export function redact(value, depth = 0) {
  if (depth > 5) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 30).map(v => redact(v, depth + 1));
  if (value && typeof value === "object") return Object.fromEntries(
    Object.entries(value).slice(0, 80).map(([k,v]) => [k, sensitive.test(k) ? "[redacted]" : redact(v, depth + 1)])
  );
  if (typeof value === "string") return redactText(value);
  return value;
}
export function authorize(header, token) {
  if (!token || !header?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
export function validateEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) return false;
  return typeof event.service === "string" && /^[a-zA-Z0-9._-]{1,80}$/.test(event.service)
    && typeof event.message === "string" && event.message.length > 0 && event.message.length <= 4000
    && ["info","warning","error","critical"].includes(event.level);
}
export function fingerprint(event) {
  return createHash("sha256").update(JSON.stringify([event.service,event.level,event.message])).digest("hex").slice(0, 24);
}
