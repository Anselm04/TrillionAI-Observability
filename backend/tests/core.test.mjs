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
