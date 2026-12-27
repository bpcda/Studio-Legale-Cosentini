import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { site } from "./server.js";

const enabled = process.env.VITE_MEASUREMENT === "true";
async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
const cms = createServer((_, res) => res.end('{"total":0,"documents":[]}'));
const server = site({ VITE_APPWRITE_ENDPOINT: await listen(cms), VITE_APPWRITE_PROJECT_ID:"local" });
const baseURL = await listen(server);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
try {
  const page = await browser.newPage({baseURL});
  page.setDefaultTimeout(15000);
  const optional = [], unexpected = [];
  const attempts = [];
  let writes = 0;
  await page.routeWebSocket("**/*", () => {});
  await page.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === baseURL) return route.continue();
    if (url.hostname === "www.googletagmanager.com") {
      optional.push([url.href, req.headers().referer]);
      return route.fulfill({ contentType:"application/javascript",body:"window.loaded=true" });
    }
    if (url.pathname.endsWith("/account")) return route.fulfill({ json:{email:"demo@example.invalid"} });
    if (url.pathname.endsWith("/consultation_requests/documents")) {
      attempts.push(req.postDataJSON().documentId);
      writes++;
      return route.fulfill(writes === 1 ? {status:503,json:{message:"offline"}} : {status:201,json:{$id:"demo"}});
    }
    if (url.pathname.endsWith("/send-consultation-email/executions")) return route.fulfill({status:202,json:{}});
    unexpected.push(url.hostname);
    return route.abort();
  });
  const button = name => page.getByRole("button",{name,exact:true});
  const events = () => page.evaluate(() => document.querySelector("iframe")?.contentWindow.dataLayer || []);
  const ready = () => page.waitForFunction(() => document.querySelector("iframe")?.contentWindow.loaded);
  await page.goto("/");
  await button("Solo necessari").waitFor();
  assert.equal(await button("Accetta").count(),Number(enabled));
  assert.equal(optional.length,0);
  await button("Solo necessari").click();
  await page.reload();
  await page.waitForTimeout(300);
  assert.equal(optional.length,0);
  if (enabled) {
    const campaign = "?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile";
    await page.goto("/"+campaign);
    await button("Preferenze cookie").click();
    await button("Accetta").click();
    await ready();
    const layer = await events();
    assert.equal(layer[0][2].analytics_storage,"denied");
    assert.equal(layer[1][2].analytics_storage,"granted");
    assert.equal(layer[1][2].ad_user_data,"denied");
    assert.equal(layer[3].page_location,"https://www.cosentini.it/"+campaign);
    assert.equal(optional.length,1);
    await page.locator('.site-links a[href="/articoli"]').click();
    await page.waitForFunction(() => !document.querySelector("iframe"));
    await page.goBack();
    await ready();
    assert.equal((await events()).filter(x=>x.event==="studio_page_view").length,1);
    await page.goForward();
    await page.waitForFunction(() => !document.querySelector("iframe"));
    const before = optional.length;
    for (const path of ["/autovalutazione-231","/consulenza?email=test%40example.invalid#case"]) {
      await page.goto(path);
      await page.waitForTimeout(350);
      assert.equal(optional.length,before);
    }
    await page.goto("/consulenza");
    await ready();
    await page.fill("#fullName","Prova locale");
    await page.fill("#email","demo@example.invalid");
    await page.fill("#phone","0000000000");
    await page.getByRole("combobox").click();
    await page.getByRole("option").first().click();
    await page.fill("#message","Messaggio riservato di prova.");
    await page.locator("button[type=submit]").click();
    await page.getByText(/Richiesta non inviata/).waitFor();
    assert.equal((await events()).length,4);
    await page.locator("form").evaluate(f=>{f.requestSubmit();f.requestSubmit();});
    await page.getByText(/Richiesta inviata/).waitFor();
    assert.equal(writes,2);
    assert.ok(attempts[0] && attempts[0] === attempts[1]);
    assert.deepEqual((await events()).slice(4),[{event:"generate_lead"}]);
    assert.doesNotMatch(JSON.stringify(await events()), /demo|riservato|000000|example/);
    await page.reload();
    await ready();
    assert.equal((await events()).length,4);
    await button("Preferenze cookie").click();
    await button("Solo necessari").click();
    assert.equal(await page.locator("iframe").count(),0);
    const count = optional.length;
    await page.reload();
    await page.waitForTimeout(300);
    await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw Error("blocked");}}));
    await page.goto("/");
    await button("Accetta").click();
    await page.waitForTimeout(300);
    assert.equal(optional.length,count);
    assert.ok(optional.every(([url,referrer])=>!referrer && url==="https://www.googletagmanager.com/gtm.js?id=GTM-K4DXL52W"));
  }
  assert.deepEqual(unexpected,[]);
  console.log("Privacy OK, measurement",enabled,"GTM mock",optional.length,"writes mock",writes);
} finally {
  await browser.close();
  server.close();
  cms.close();
}
