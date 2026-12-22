import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const baseURL = process.env.TEST_URL || "http://127.0.0.1:8808";
const sitemap = await fetch(baseURL + "/sitemap.xml");
assert.equal(sitemap.status, 200);
const xml = await sitemap.text();
const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
assert.ok(paths.length >= 7);
const errors = [];
const hasProfile = paths.includes("/avv-sergio-cosentini");
try {
  for (const width of [390, 1440]) {
    const options = { baseURL, viewport: { width, height: 900 }, timezoneId: "America/New_York" };
    const page = await browser.newPage(options);
    page.setDefaultTimeout(12000);
    page.on("pageerror", e => errors.push([page.url(), e.message]));
    page.on("console", m => {
      if (m.type() === "error" && !m.text().includes("Failed to load resource")) errors.push([page.url(),m.text()]);
    });
    const isolate = route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort();
    await page.route("**/*", isolate);
    await page.routeWebSocket("**/*", () => {});
    await page.addInitScript(() => { if (window === window.top) localStorage.setItem("cookie_consent", "rejected"); });
    for (const [i,path] of paths.entries()) {
      const response = await page.goto(path);
      assert.equal(response.status(), 200, path);
      console.log(width, path);
      await page.waitForFunction(() => document.querySelector("h1")?.getBoundingClientRect().height > 0);
      await page.waitForTimeout(150);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) errors.push([width,path,"overflow"]);
      assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.cosentini.it" + path);
      if (path.split("/").length === 3) {
        const body = page.locator(".prose");
        await body.scrollIntoViewIfNeeded();
        if (width === 390) {
          assert.ok(await body.evaluate(node => [...node.querySelectorAll("p,li,h2,h3")].every(el =>
            getComputedStyle(el).textAlign !== "justify")));
        }
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".prose")).opacity === "1");
        await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
      }
      if (process.env.SHOTS) {
        await page.waitForTimeout(1000);
        await page.screenshot({path: process.env.SHOTS + "/" + width + "-" + i + ".png"});
      }
    }
    const signed = paths.find(path => path.startsWith("/articoli/riforma-d-lgs-231-"));
    if (signed) {
      await page.goto(signed);
      await page.locator('a[rel="author"]').click();
      await page.waitForURL(hasProfile ? "**/avv-sergio-cosentini" : "**/lo-studio#sergio-cosentini");
      if (!hasProfile) await page.waitForFunction(() => {
        const card = document.getElementById("sergio-cosentini");
        if (!card || getComputedStyle(card).opacity !== "1") return false;
        const bounds = card.getBoundingClientRect();
        return bounds.top >= 54 && bounds.bottom <= innerHeight;
      });
    }
    await page.goto("/");
    await page.locator(".portrait").evaluate(img => img.decode());
    await page.locator("#servizi summary").first().focus();
    await page.keyboard.press("Enter");
    await page.locator("#servizi details[open] p").waitFor();
    assert.equal(await page.locator("#servizi details").count(), 6);
    if (width < 960) {
      const menu = page.getByRole("button", { name: "Apri menu" });
      await menu.click();
      await page.keyboard.press("Escape");
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
      await menu.click();
    }
    await page.getByRole("link", { name: "Lo Studio", exact: true }).click();
    await page.getByRole(hasProfile ? "link" : "button", { name: /Sergio Cosentini/ }).click();
    const dialog = hasProfile ? page.locator(".professional-grid header") : page.getByRole("dialog");
    await dialog.waitFor();
    assert.equal(await dialog.locator("button[aria-pressed]").count(), 4);
    for (const thumb of await dialog.locator("button[aria-pressed]").all()) {
      await thumb.click();
      await dialog.locator("img[alt]:not([alt=''])").evaluate(img => img.decode());
      assert.equal(await thumb.getAttribute("aria-pressed"), "true");
    }
    await page.keyboard.press("Escape");
    for (const section of ["articoli", "sentenze-commentate"]) {
      await page.goto("/" + section);
      await page.locator('a[href^="/' + section + '/"]').first().click();
      await page.locator(".prose").waitFor();
      await page.goBack();
      await page.locator('a[href^="/' + section + '/"]').first().waitFor();
    }
    await page.goto("/consulenza");
    assert.ok(await page.locator("button[type=submit]").isDisabled());
    await page.fill("#fullName","Test locale");
    await page.fill("#email","test@example.invalid");
    await page.fill("#phone","0000000000");
    await page.getByRole("combobox").click();
    await page.getByRole("option").first().click();
    assert.equal(await page.inputValue("#message"), "");
    assert.ok(await page.locator("button[type=submit]").isDisabled());
    await page.fill("#message", "Messaggio di prova locale.");
    assert.ok(await page.locator("button[type=submit]").isEnabled());
    await page.fill("#phone", "abc");
    assert.ok(await page.locator("button[type=submit]").isDisabled());
    await page.fill("#phone", "0000000000");
    await page.locator('[name=website]').evaluate(input => { input.value = "bot"; });
    await page.locator("button[type=submit]").click();
    await page.getByText(/Invio sospeso/).waitFor();
    await page.locator('[name=website]').evaluate(input => { input.value = ""; });
    // Only synthetic responses, with the external network blocked by isolate.
    let writes = 0;
    await page.route("**/v1/account", route => route.fulfill({ json: { email: "test@example.invalid" } }));
    await page.route("**/consultation_requests/documents", route => {
      writes++;
      return route.fulfill(writes === 1 ? { status: 503, json: { message: "Local failure" } }
        : { status: 201, json: { $id: "local" } });
    });
    await page.route("**/send-consultation-email/executions", route => route.fulfill({ status: 202, json: {} }));
    await page.locator("button[type=submit]").click();
    await page.getByText(/Richiesta non inviata/).waitFor();
    assert.equal(await page.inputValue("#message"), "Messaggio di prova locale.");
    await page.locator("button[type=submit]").click();
    await page.getByText(/Richiesta inviata/).waitFor();
    assert.equal(writes, 2);
    assert.equal(await page.inputValue("#message"), "");
    await page.goto("/contatti");
    assert.equal(await page.inputValue("#message"), "");
    await page.locator('main a[href="tel:+390817511775"]').waitFor();
    await page.close();

    const plain = await browser.newPage({ ...options, javaScriptEnabled: false });
    await plain.route("**/*", isolate);
    for (const path of paths) {
      await plain.goto(path);
      const visible = await plain.evaluate(() => [...document.querySelectorAll("main, h1, .prose, .publications, .person, .site-links, #servizi summary")].every(el => getComputedStyle(el).opacity === "1" && el.getBoundingClientRect().height > 0));
      if (!visible) errors.push([path,"invisible without JS"]);
    }
    await plain.close();
    console.log("Checked",width,errors);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
