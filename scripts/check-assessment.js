import { chromium } from "@playwright/test";
import { once } from "node:events";
import assert from "node:assert/strict";
import { site } from "./server.js";

const server = site().listen(0, "127.0.0.1");
await once(server, "listening");
const baseURL = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
try {
  for (const width of [390, 1280, 768]) {
    const positive = width === 1280, risk = width === 768;
    const page = await browser.newPage({ baseURL, viewport: {width, height: 900}, reducedMotion:"reduce" });
    page.setDefaultTimeout(15000);
    await page.routeWebSocket("**/*", () => {});
    await page.addInitScript(() => localStorage.setItem("cookie_consent","rejected"));
    const stats = [], messages = [];
    // No calls to real Appwrite or mail services.
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname === "/api/assessment") {
        stats.push(request.postDataJSON());
        return route.fulfill({ json:{} });
      }
      if (url.origin === baseURL) return route.continue();
      if (url.pathname.endsWith("/consultation_requests/documents")) messages.push(request.postDataJSON().data.message);
      return route.fulfill({ json:{} });
    });
    await page.goto("/autovalutazione-231");
    await page.locator(".routes231 button").nth(risk ? 1 : 0).click();
    const submit = page.locator(".assessment [type=submit]");
    await submit.click();
    await page.locator(".assessment [role=alert]").waitFor();
    assert.equal(stats.length, 0);
    if (risk) {
      await page.locator(".sector select").selectOption("Manifattura");
      await page.locator("input[name=sl]").first().check();
    } else {
      for (const input of await page.locator('.answers input[value="Sì"]').all()) await input.check();
      if (!positive) await page.locator('[name=q0][value=No]').check();
    }
    if (!risk) await page.locator("[name=includeStats]").check();
    await submit.click();
    await page.locator(".invitation").waitFor();
    await submit.click();
    const invitation = page.locator(".invitation");
    if (positive) assert.match(await invitation.innerText(), /seconda lettura/);
    if (process.env.SHOTS) await invitation.screenshot({path:process.env.SHOTS + "/invito-" + width + ".png"});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await invitation.locator("button").click();
    await page.locator(".summary231").waitFor();
    assert.equal(page.url(), baseURL + "/consulenza");
    assert.equal(messages.length, 0);
    assert.equal(stats.length, risk ? 0 : 1);
    if (!risk) {
      assert.deepEqual(Object.keys(stats[0]).sort(), ["answers","id"]);
      assert.deepEqual(stats[0].answers, [positive ? 0 : 2, ...Array(9).fill(0)]);
    }
    const attach = page.locator(".summary231 input");
    assert.equal(await attach.isChecked(), false);
    await page.locator(".summary231 summary").click();
    const summary = await page.locator(".summary231 details p").innerText();
    assert.match(summary, risk ? /Manifattura/ : positive ? /20\/20/ : /18\/20/);
    assert(!await page.evaluate(() => JSON.stringify([history.state, localStorage, sessionStorage]).includes("Autovalutazione 231")));
    await attach.check();
    if (positive) await attach.uncheck();
    await page.fill("#fullName","Esempio Prova");
    await page.fill("#email","test@example.invalid");
    await page.fill("#phone","0000000000");
    await page.locator(".consultation button[type=submit]").click();
    await page.getByText("Richiesta inviata.", {exact:false}).waitFor();
    assert.equal(messages.length, 1);
    assert.equal(messages[0].includes("Autovalutazione 231"), !positive);
    if (!positive) assert(messages[0].includes(summary));
    assert.equal(await page.locator(".summary231").count(), 0);
    console.log(width, "OK");
    await page.close();
  }
  const dashboard = await browser.newPage({baseURL, viewport:{width:1280,height:940}});
  await dashboard.routeWebSocket("**/*", () => {});
  await dashboard.addInitScript(() => localStorage.setItem("cookie_consent","rejected"));
  await dashboard.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/assessment") {
      const topics = [19,14,9,13,16,15,12,10,5,11].map(yes =>
        ({yes, partial:1, no:Math.floor((19-yes)/2), unknown:Math.ceil((19-yes)/2)}));
      return route.fulfill({json:{topics,adoption:0,weak:2,improve:10,structured:8,risk:7}});
    }
    if (url.origin === baseURL) return route.continue();
    if (url.pathname.endsWith("/account")) return route.fulfill({json:{email:"test@example.invalid"}});
    if (url.pathname.endsWith("/jwt")) return route.fulfill({json:{jwt:"test"}});
    return route.fulfill({json:{documents:[],total:0}});
  });
  await dashboard.goto("/dashboard");
  await dashboard.getByRole("tab",{name:"Statistiche 231"}).click();
  const table = dashboard.getByRole("table");
  await table.waitFor();
  assert.equal(await table.locator("tbody tr").count(),10);
  assert.match(await table.locator("tbody tr").first().innerText(),/Formazione/);
  for (const width of [1280,390]) {
    await dashboard.setViewportSize({width,height:940});
    assert(await dashboard.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(await table.evaluate(el => el.parentElement.scrollWidth <= el.parentElement.clientWidth), "Statistiche troppo larghe a " + width + "px");
    if (process.env.SHOTS) await dashboard.screenshot({path:process.env.SHOTS + "/statistiche-231-" + width + ".png",fullPage:true});
  }
  console.log("Dashboard OK");
} finally {
  await browser.close();
  server.close();
}
