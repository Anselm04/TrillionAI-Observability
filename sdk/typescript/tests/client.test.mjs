import test from "node:test";
import assert from "node:assert/strict";
import {createTelemetryClient} from "../src/client.mjs";
test("telemetry errors never interrupt callers",async()=>{
 const sdk=createTelemetryClient({url:"https://observability.example",token:"t".repeat(36),service:"appforge",fetchImpl:async()=>{throw Error("offline");}});
 assert.equal(await sdk.capture("error","sample failure"),false);
});
test("no remote insecure HTTP",()=>{
 assert.throws(()=>createTelemetryClient({url:"http://example.com",token:"t".repeat(36),service:"appforge"}),/HTTPS/);
});
test("sends only expected event fields",async()=>{
 let sent;
 const sdk=createTelemetryClient({url:"https://observability.example",token:"t".repeat(36),service:"appforge",fetchImpl:async(u,o)=>{sent={url:u,body:JSON.parse(o.body)};return {status:202};}});
 assert.equal(await sdk.capture("warning","slow test"),true);
 assert.deepEqual(sent.body,{service:"appforge",level:"warning",message:"slow test"});
 assert.equal(sent.url,"https://observability.example/api/v1/events");
});
