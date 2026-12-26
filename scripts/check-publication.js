import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { site } from "./server.js";
import { publicationId } from "../src/lib/publication.js";

// Standalone local Appwrite double. Browser writes are intercepted, never sent.
const articles = [], sentences = [];
const collections = { archive: [], articles, commented_sentences: sentences, team_members: [] };
let offline = false;
const cms = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const docs = collections[url.pathname.split("/").at(-2)];
  if (offline || !docs || req.method !== "GET") return res.writeHead(503).end();
  const select = url.searchParams.getAll("queries[]").map(q => JSON.parse(q)).some(q => q.method === "select");
  const documents = select ? docs.map(({ $id, $updatedAt }) => ({ $id, $updatedAt })) : docs;
  res.setHeader("Content-Type","application/json");
  res.end(JSON.stringify({ total: docs.length, documents }));
});
async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
const server = site({ VITE_APPWRITE_ENDPOINT: await listen(cms), VITE_APPWRITE_PROJECT_ID: "local" });
const baseURL = await listen(server);
async function read(path, status = 200) {
  const response = await fetch(baseURL + path, {redirect:"manual"});
  assert.equal(response.status, status, path);
  assert.equal(response.headers.get("cache-control"), "no-store");
  return response.text();
}
const now = "2026-01-01T12:00:00.000Z";
const title = "Prova di pubblicazione locale";
const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
try {
  const context = await browser.newContext({baseURL, serviceWorkers:"block"});
  context.setDefaultTimeout(5000);
  await context.addInitScript(() => localStorage.setItem("cookie_consent","rejected"));
  await context.routeWebSocket("**/*", () => {});
  await context.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === baseURL) return route.continue();
    if (url.pathname === "/v1/account") return route.fulfill({ json: {email: "local@example.invalid"} });
    if (!url.pathname.endsWith("/documents")) return route.abort();
    const docs = collections[url.pathname.split("/").at(-2)] || [];
    if (req.method() === "POST" && docs === articles) {
      const { documentId, data } = req.postDataJSON();
      const doc = { ...data, $id: documentId, $updatedAt: now, $createdAt: now };
      docs.push(doc);
      return route.fulfill({status:201, json:doc});
    }
    return route.fulfill({json:{total:docs.length, documents:docs}});
  });
  const reader = await context.newPage();
  await reader.goto("/articoli");
  assert.doesNotMatch(await read("/sitemap.xml"), /\/articoli\//);
  const admin = await context.newPage();
  await admin.goto("/dashboard");
  await admin.getByRole("tab", {name:"Articoli"}).click();
  await admin.getByRole("button", {name:"Nuovo"}).click();
  await admin.getByPlaceholder("Titolo dell'articolo").fill(title);
  await admin.locator('input[type="date"]').fill("2026-01-01");
  await admin.locator(".ProseMirror").fill("Testo iniziale locale");
  await admin.getByRole("button", {name:"Pubblica"}).click();
  await admin.getByText("Articolo pubblicato").first().waitFor();
  assert.equal(articles.length, 1);
  const doc = articles[0];
  const path = "/articoli/" + doc.$id;
  assert.match(path, /^\/articoli\/prova-di-pubblicazione-/);
  await reader.locator('a[href="' + path + '"]').first().waitFor();
  for (const url of ["/", "/articoli", "/sitemap.xml"]) assert.ok((await read(url)).includes(path), url);
  const detail = await read(path);
  assert.match(detail, /<title[^>]*>Prova di pubblicazione locale/);
  assert.match(detail, /<p>Testo iniziale locale<\/p>/);
  assert.ok(detail.includes('href="https://www.cosentini.it' + path + '"'));
  assert.equal(JSON.parse(await read("/data" + path + ".json")).title, title);
  console.log("Published from dashboard, visible in open tab, home, archive, HTML, JSON and sitemap");

  Object.assign(doc, { title:"Titolo aggiornato", content:"<p>Nuova versione</p>", $updatedAt:"2026-01-02T00:00:00.000Z" });
  assert.match(await read(path), /<p>Nuova versione<\/p>/);
  assert.match(await read("/sitemap.xml"), /2026-01-02/);
  articles.push({...doc, $id:publicationId(doc.title)});
  assert.equal(JSON.parse(await read("/data/articoli.json")).length, 2);
  articles.shift();
  await read(path,404);
  await read("/data" + path + ".json",404);
  assert.ok(!(await read("/sitemap.xml")).includes(path));
  sentences.push({ ...doc, $id:publicationId("Sentenza prova"), comment:"<p>Commento locale</p>" });
  assert.match(await read("/sentenze-commentate/" + sentences[0].$id), /<p>Commento locale<\/p>/);
  const archivePath = "/attestati-e-pubblicazioni";
  const profilePath = "/avv-sergio-cosentini";
  assert.ok(!(await read(profilePath)).includes('href="' + archivePath + '"'));
  assert.ok(!(await read("/sitemap.xml")).includes(archivePath));
  collections.archive.push({ $id: "local", $updatedAt: now, title: "Test archivio", source: "Test", year: 2020, category: "Attestati" });
  assert.ok((await read(profilePath)).includes('href="' + archivePath + '"'));
  assert.ok((await read("/sitemap.xml")).includes(archivePath));
  assert.ok((await read(archivePath)).includes("Test archivio"));
  collections.archive.pop();
  assert.ok(!(await read(profilePath)).includes('href="' + archivePath + '"'));
  const member = { $id: "local", full_name: "Avv. Sergio Cosentini" };
  collections.team_members.push(member);
  for (const version of [1, 2]) {
    member.photo_url = "https://example.invalid/photo-" + version + ".jpg";
    member.$updatedAt = "2026-01-0" + version + "T00:00:00Z";
    const profile = await read("/avv-sergio-cosentini");
    assert.ok(profile.includes('src="' + member.photo_url + '"'));
    assert.ok(profile.includes('property="og:image" content="' + member.photo_url + '"'));
    assert.ok((await read("/lo-studio")).includes('src="' + member.photo_url + '"'));
  }
  console.log("Team photo updated in both pages and social metadata without rebuild");
  offline = true;
  await read("/articoli",503);
  await read("/consulenza");
  offline = false;
  await read("/articoli");
  console.log("Update, stable slug, collision, deletion, new comment, outage and recovery OK");
} finally {
  await browser.close();
  server.close();
  cms.close();
}
