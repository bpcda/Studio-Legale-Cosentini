import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { review, professionalPaths, profile as profilePath, procurement, compliance } from "../dist-ssr/entry-server.js";
import { JSDOM } from "jsdom";

const origin = "https://www.cosentini.it";
const base = process.env.TEST_URL || "http://127.0.0.1:8808";
async function get(path, status = 200, host = "www.cosentini.it", proto = "https") {
  const { request } = await import("node:http");
  return new Promise((resolve, reject) => {
    request(base + path, { headers: { Host: host, "X-Forwarded-Proto": proto } }, res => {
      let body = "";
      res.setEncoding("utf8").on("data", chunk => body += chunk).on("end", () => {
        if (res.statusCode !== status) return reject(Error(path + " expected " + status + " got " + res.statusCode));
        resolve({ body, robots: res.headers["x-robots-tag"], location: res.headers.location });
      });
    }).on("error", reject).end();
  });
}

const xml = new JSDOM((await get("/sitemap.xml")).body, { contentType: "application/xml" });
const paths = [...xml.window.document.querySelectorAll("loc")].map(loc => {
  const url = new URL(loc.textContent);
  assert.equal(loc.textContent, origin + url.pathname);
  return url.pathname;
});
const slugs = JSON.parse(readFileSync("seo/slugs.json", "utf8"));
const expected = ["/autovalutazione-231","/","/lo-studio","/articoli","/sentenze-commentate","/privacy-policy","/cookie-policy","/consulenza","/contatti", ...professionalPaths];
const archive = "/attestati-e-pubblicazioni";
if (paths.includes(archive)) expected.push(archive);
else assert.match((await get(archive)).body, /noindex/);
assert.equal(paths.length, new Set(paths).size);
for (const path of expected) assert.ok(paths.includes(path));
for (const path of paths) assert.ok(expected.includes(path) || /^\/(articoli|sentenze-commentate)\/[a-z0-9-]+$/.test(path));
const titles = new Set(), descriptions = new Set(), links = new Set();
for (const path of paths) {
  const { body, robots } = await get(path);
  assert.equal(robots, review ? "noindex, nofollow" : undefined, path);
  const doc = new JSDOM(body).window.document;
  function one(selector) {
    const els = doc.querySelectorAll(selector);
    assert.equal(els.length, 1, path + " " + selector);
    return els[0];
  }
  const title = one("title").textContent;
  const desc = one('meta[name=description]').content;
  assert.ok(title && desc && !titles.has(title) && !descriptions.has(desc), path);
  titles.add(title);
  descriptions.add(desc);
  assert.equal(one('link[rel=canonical]').href, origin + path);
  assert.equal(one('meta[property="og:url"]').content, origin + path);
  for (const prefix of ['property="og:', 'name="twitter:']) {
    assert.equal(one("meta[" + prefix + 'title"]').content, title);
    assert.equal(one("meta[" + prefix + 'description"]').content, desc);
  }
  assert.ok(!doc.querySelector('meta[name=robots]') && !/lorem ipsum/i.test(body));
  const ld = JSON.parse(one('script[type="application/ld+json"]').textContent);
  if (ld["@type"] === "LegalService") {
    assert.equal(ld.address.addressLocality, "Napoli", path);
    assert.equal(ld.address.streetAddress, "Via Nuova del Campo 14", path);
    assert.equal(ld.telephone, "+390817511775", path);
  }
  if (["/", "/lo-studio", "/consulenza", "/contatti", "/privacy-policy"].includes(path)) {
    assert.doesNotMatch(title + " " + desc, /\bRoma\b/i, path);
    assert.equal(doc.querySelector('a[href="tel:+390698357515"]'), null, path);
  }
  if (["/", "/lo-studio", "/consulenza"].includes(path)) {
    assert.match(one("#root").textContent, /Via Nuova del Campo 14, Napoli/, path);
    assert.match(one("#root").textContent, /solo su appuntamento/, path);
  }
  if (path === "/") assert.doesNotMatch(one("h1").parentElement.textContent, /1998|due sedi|venticinque anni/i);
  const profile = professionalPaths.length ? profilePath : "/lo-studio#sergio-cosentini";
  for (const policy of ["privacy", "cookie"]) one(`footer a[href="/${policy}-policy"]`);
  assert.match(one(".foot-legal p").textContent, /^© \d{4} Studio Legale Cosentini/);
  if (professionalPaths.includes(path)) {
    const [entity, trail] = ld["@graph"];
    assert.equal(entity["@type"], path === profile ? "Person" : "Service");
    assert.equal(entity.url, origin + path);
    assert.equal(trail["@type"], "BreadcrumbList");
    assert.equal(trail.itemListElement.at(-1).item, entity.url);
    assert.equal(!!doc.querySelector(".draft-note"), review);
  }
  if (path === "/lo-studio") {
    const card = one("#sergio-cosentini");
    const person = ld.member.find(p => p["@id"] === origin + profile);
    assert.equal(person.name, card.querySelector("h3").textContent);
    const portrait = card.querySelector("img");
    assert.equal(person.image, portrait ? new URL(portrait.src, origin).href : undefined);
  }
  const social = one('meta[property="og:image"]').content;
  assert.ok(social.startsWith("https://"));
  assert.equal(one('meta[name="twitter:image"]').content, social);
  assert.ok(one('meta[property="og:image:alt"]').content);
  assert.ok(one('meta[property="og:type"]').content);
  assert.equal(doc.querySelectorAll("img:not([alt])").length, 0);
  if (path === "/") {
    assert.equal(ld.serviceType, undefined);
    assert.equal(ld.hasOfferCatalog.itemListElement.length, 6);
    for (const offer of ld.hasOfferCatalog.itemListElement) {
      assert.equal(offer.itemOffered["@type"], "Service");
      assert.ok(doc.body.textContent.includes(offer.itemOffered.serviceType));
    }
    assert.equal(one(".portrait").getAttribute("fetchpriority"), "high");
  }
  const heading = one("h1").textContent.trim();
  if (path.split("/").length === 3) {
    assert.equal(ld["@type"], "Article");
    assert.equal(ld.url, origin + path);
    assert.equal(ld.headline, heading);
    assert.match(one(".reading").textContent, /\d+ min di lettura/);
    assert.ok(one(".prose").textContent.trim().length);
    one('.more-links a[href="/consulenza"]');
    assert.ok(Date.parse(ld.datePublished));
    if (ld.author) assert.ok(doc.body.textContent.includes(ld.author.name));
    if (["Avv. Sergio Cosentini", "Sergio Cosentini"].includes(ld.author?.name)) {
      assert.equal(ld.author["@id"], origin + profile);
      assert.equal(one('a[rel="author"]').getAttribute("href"), profile);
    }
  }
  const text = one("#root").textContent.replace(/\s+/g," ").trim();
  assert.ok(text.length > 150);
  for (const link of doc.querySelectorAll("a[href]")) {
    const url = new URL(link.getAttribute("href"), origin + path);
    if (url.origin !== origin) continue;
    assert.ok(paths.includes(url.pathname), path + " -> " + url.pathname);
    if (url.hash && url.pathname === path) assert.ok(doc.getElementById(url.hash.slice(1)), url.hash);
    links.add(url.pathname);
  }
  console.log(200, path, title, "\n", desc, "\n", text.slice(0, 170));
}
assert.deepEqual([...links].sort(), paths.sort());
const robots = (await get("/robots.txt")).body;
assert.ok(robots.includes("Sitemap: " + origin + "/sitemap.xml"));
const groups = robots.split(/\n\s*\n/);
assert.ok(groups.some(group => /^User-agent: OAI-SearchBot\s*\nAllow: \/$/im.test(group)));
assert.ok(groups.some(group => /^User-agent: GPTBot\s*\nDisallow: \/$/im.test(group)));
assert.ok(groups.some(group => /^User-agent: \*\s*\nAllow: \/$/im.test(group)));
if (!professionalPaths.length) {
  for (const path of [profilePath, procurement, compliance]) await get(path, 404);
}
const rules = new Map(Object.entries(JSON.parse(readFileSync("seo/wordpress.json","utf8"))));
if (professionalPaths.length) rules.set("/avvocato-sergio-cosentini", profilePath);
for (const [section, registry] of Object.entries(slugs)) {
  for (const [id, slug] of Object.entries(registry)) {
    const target = "/" + section + "/" + slug;
    if (paths.includes(target)) rules.set("/" + section + "/" + id, target);
  }
}
for (const [from,to] of [...rules]) rules.set(from + "/", to);
for (const path of paths) {
  if (path !== "/") rules.set(path + "/", path);
  rules.set((path === "/" ? "/index" : path) + ".html", path);
}
for (const [from,to] of rules) {
  assert.ok(paths.includes(to));
  for (const host of ["www.cosentini.it","cosentini.it"]) {
    assert.equal((await get(from + "?ref=x",301,host,"http")).location,origin + to + "?ref=x");
    assert.equal((await get(from,301,host)).location,origin + to);
  }
}
for (const [host, proto] of [["cosentini.it","https"],["www.cosentini.it","http"]]) {
  assert.equal((await get("/lo-studio",301,host,proto)).location,origin + "/lo-studio");
}
for (const path of ["/404","/404.html","/private","/missing","/articoli/missing","/sentenze-commentate/missing","/assets/missing.js"]) {
  assert.match((await get(path,404)).body,/noindex/);
}
for (const path of ["/login","/dashboard"]) assert.match((await get(path)).body,/noindex/);
console.log("OK", paths.length, "URLs, metadata, links, robots, redirects, 404");
