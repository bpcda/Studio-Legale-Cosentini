import test from "node:test";
import assert from "node:assert/strict";
import consultation from "../functions/send-consultation-email/src/main.js";
import status from "../functions/send-status-email/src/main.js";

test("reject malformed fields, never log notification content or provider responses", async t => {
  const logs = [];
  const save = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "local-test";
  t.after(() => {
    if (save == null) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = save;
  });
  const calls = t.mock.method(globalThis,"fetch",async () => Response.json({message:"private"},{status:500}));
  const body = {full_name:"Test",email:"test@example.invalid",phone:"0000000000",service_type:"231",
    consultation_mode:"webcall",message:"private test",new_status:"accepted"};
  const invoke = (fn, values={})=>fn({
    req:{body:{...body,...values}},res:{json:(_,code=200)=>code},
    log:text=>logs.push(text),error:text=>logs.push(text),
  });
  for (const fn of [consultation,status]) {
    assert.equal(await invoke(fn,{email:"test@example.invalid\n"}),400);
    assert.equal(await invoke(fn,{full_name:123}),400);
  }
  assert.equal(await invoke(consultation,{service_type:"other"}),400);
  assert.equal(await invoke(status,{new_status:"other"}),400);
  assert.equal(calls.mock.callCount(),0);
  for (const fn of [consultation,status]) assert.equal(await invoke(fn),500);
  calls.mock.mockImplementation(async()=>Response.json({}));
  for (const fn of [consultation,status]) assert.equal(await invoke(fn),200);
  assert.doesNotMatch(JSON.stringify(logs),/example|private|0000000000|local-test/);
});
