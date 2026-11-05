import test from "node:test";
import assert from "node:assert/strict";
import {authorize,redact,validateEvent,fingerprint} from "../src/core.mjs";
test("requires correctly configured bearer secret",()=>{
  const token = "a".repeat(32);
  assert.equal(authorize("Bearer "+token,token),true);
  assert.equal(authorize("Bearer "+("b".repeat(32)),token),false);
  assert.equal(authorize("Bearer "+token,""),false);
});
test("recursively redacts obvious secrets",()=>{
  const obj=redact({token:"secret",nested:{authorization:"Bearer long",message:"Bearer abcDEF123"}});
  assert.equal(obj.token,"[redacted]");
  assert.equal(obj.nested.authorization,"[redacted]");
  assert.equal(obj.nested.message,"Bearer [redacted]");
});
test("rejects malformed events",()=>{
 assert.equal(validateEvent({service:"appforge",message:"oops",level:"error"}),true);
 assert.equal(validateEvent({service:"bad/path",message:"oops",level:"error"}),false);
 assert.equal(validateEvent({service:"appforge",message:"oops",level:"unknown"}),false);
});
test("stable error grouping",()=>{
 const event={service:"appforge",message:"oops",level:"error"};
 assert.equal(fingerprint(event),fingerprint(event));
});

test("redacts credentials embedded in plaintext and URLs",()=>{
  const message = "password=hunter2 api_key=abc123 token:xyz access_token=topsecret " +
    "https://service.example/callback?access_token=visible&mode=debug " +
    "Authorization: Bearer abc123 and Bearer xyz789";
  const result=redact(message);
  for(const secret of ["hunter2","abc123","xyz","topsecret","visible"]){
    assert.equal(result.includes(secret),false, "credential leaked: "+secret);
  }
  assert.match(result,/password=\[redacted\]/);
  assert.match(result,/access_token=\[redacted\]/);
  assert.match(result,/authorization:\[redacted\]/);
  assert.match(result,/Bearer \[redacted\]/);
});
test("preserves non-sensitive operational details",()=>{
  assert.equal(redact("service=payments status=503 latency_ms=200"),"service=payments status=503 latency_ms=200");
});
test("redacts nested telemetry without mutating source",()=>{
  const original={message:"client_secret='veryprivate'",request:{headers:{cookie:"session=abc"}}};
  const cleaned=redact(original);
  assert.equal(cleaned.message.includes("veryprivate"),false);
  assert.equal(cleaned.request.headers.cookie,"[redacted]");
  assert.equal(original.message,"client_secret='veryprivate'");
});
