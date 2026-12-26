import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";
import { assessmentStats } from "./assessment-stats.js";
import { scoreModel } from "../src/lib/assessment-score.js";

const origin = "https://www.cosentini.it";
const config = { VITE_APPWRITE_ENDPOINT:"https://example.invalid/v1", VITE_APPWRITE_PROJECT_ID:"test" };
const model = () => ({ id:randomUUID(), answers:[0,1,2,3,0,0,0,0,0,0] });
function fixture(t, proxy = false, failFirst = false) {
  const totals = {weak:0, structured:0, adoption:0, improve:0, risk:0};
  for (let i=1; i<=10; i++) for (const key of ["yes","partial","no","unknown"])
    totals["q"+String(i).padStart(2,"0")+"_"+key] = 0;
  const calls = [];
  t.mock.method(global, "fetch", async (url, options) => {
    const headers = options.headers;
    const token = headers["X-Appwrite-JWT"];
    if (options.method === "PATCH") {
      const {data} = JSON.parse(options.body);
      calls.push({data,headers,url});
      if (failFirst && calls.length === 1) return new Response(null,{status:503});
      await new Promise(resolve => setImmediate(resolve));
      Object.assign(totals, data);
      return Response.json(totals);
    }
    if (url.endsWith("/account")) return Response.json({status:true, labels:token === "allowed" ? ["admin"] : []});
    return Response.json({...totals, $id:"totals"});
  });
  const handle = assessmentStats(config, "test-key", proxy);
  async function send(body, {token, address="192.0.2.1", forwarded, site=origin}={}) {
    const req = Readable.from([JSON.stringify(body ?? {})]);
    req.method = body ? "POST" : "GET";
    req.socket = {remoteAddress:address};
    req.headers = { origin:site, "content-length": String(JSON.stringify(body ?? {}).length),
      "x-forwarded-for": forwarded, "content-type":"application/json", authorization:token && "Bearer " + token };
    return handle(req, (text,type,status) => ({ status, data:JSON.parse(text) }));
  }
  return {calls, send};
}

test("no client classification, extra fields, malformed answers, or cross-site submissions", async t => {
  const {calls,send} = fixture(t);
  for (const body of [{category:"weak"}, {...model(),score:15}, {...model(),answers:[1]}, ...[-1,4,1.5,"1",null].map(x =>
    ({...model(),answers:[x,...Array(9).fill(0)]}))]) assert.equal((await send(body)).status,400);
  assert.equal((await send(model(),{site:"https://example.invalid"})).status,403);
  assert.equal(calls.length,0);
});

test("one numeric patch with counts only, admin-only reading and independent risk count", async t => {
  const {calls,send} = fixture(t);
  assert.equal((await send()).status,403);
  assert.equal((await send(null,{token:"visitor"})).status,403);
  const body = model();
  assert.equal((await send(body)).status,200);
  assert.equal((await send(body)).status,409);
  assert.equal(calls.length,1);
  const {data,url,headers} = calls[0];
  assert.ok(url.endsWith("/assessment_stats/documents/totals"));
  assert.equal(headers["X-Appwrite-Key"],"test-key");
  assert.deepEqual(Object.keys(data),["improve","q01_yes","q02_partial","q03_no","q04_unknown","q05_yes","q06_yes","q07_yes","q08_yes","q09_yes","q10_yes"]);
  for (const value of Object.values(data)) assert.equal(value,1);
  assert.equal((await send({id:randomUUID(),risk:true})).status,200);
  assert.deepEqual(Object.keys(calls[1].data),["risk"]);
  const admin = await send(null,{token:"allowed"});
  assert.equal(admin.data.risk,1);
  assert.equal(admin.data.improve,1);
  assert.equal(admin.data.topics[3].unknown,1);
  assert.equal(admin.data.$id,undefined);
});

test("rate limit survives forged forwarding headers, expires after ten minutes", async t => {
  let now = 1000000;
  t.mock.method(Date,"now",()=>now);
  const {send} = fixture(t);
  for (let i=0;i<5;i++) assert.equal((await send(model(),{forwarded:"192.0.2."+i})).status,200);
  assert.equal((await send(model())).status,429);
  now += 600001;
  assert.equal((await send(model())).status,200);
});

test("behind one trusted proxy, only the address it appends counts", async t => {
  const {send} = fixture(t,true);
  for (let i=0;i<5;i++) assert.equal((await send(model(),{forwarded:"192.0.2."+i+", 203.0.113.1"})).status,200);
  assert.equal((await send(model(),{forwarded:"203.0.113.1"})).status,429);
  assert.equal((await send(model(),{forwarded:"203.0.113.2"})).status,200);
});

test("adoption overrides a high score", () => {
  assert.deepEqual(scoreModel([3,...Array(9).fill(0)]), {score:18, category:"adoption"});
});

test("Appwrite setup is repeatable and preserves previous totals", async t => {
  const {setup} = await import("./setup-assessment.mjs");
  const totals = {weak:38};
  const fields = {};
  let writes = 0;
  t.mock.method(global,"fetch", async (url, {method,body}) => {
    const key = url.split("/").at(-1);
    if (key === "assessment_stats") return Response.json({$permissions:['read("label:admin")'],documentSecurity:false});
    if (key === "totals") {
      if (method === "PATCH") { writes++; Object.assign(totals,JSON.parse(body).data); }
      return Response.json(totals);
    }
    if (method === "POST") {
      writes++;
      const attr = JSON.parse(body);
      fields[attr.key] = {...attr,status:"available",type:"integer"};
      return Response.json(fields[attr.key]);
    }
    return fields[key] ? Response.json(fields[key]) : new Response(null,{status:404});
  });
  const env = {...config,APPWRITE_SETUP_KEY:"test"};
  await setup(env);
  await setup(env);
  assert.equal(writes,46);
  assert.equal(totals.weak,38);
  assert.equal(totals.q10_unknown,0);
});

test("concurrent completions retain all counts with Appwrite 1.7 document reads and updates", async t => {
  const {send} = fixture(t);
  const responses = await Promise.all(Array.from({length:10}, (_,i) =>
    send(model(), {address:"192.0.2."+(i+1)})));
  assert.ok(responses.every(r => r.status === 200));
  const {data} = await send(null,{token:"allowed"});
  assert.equal(data.improve,10);
  assert.equal(data.topics[3].unknown,10);
});

test("a failed patch is never replayed and the queue recovers", async t => {
  const {send,calls} = fixture(t,false,true);
  assert.equal((await send(model())).status,503);
  assert.equal((await send(model())).status,200);
  assert.equal(calls.length,2);
  assert.equal(calls[1].data.improve,1);
});
