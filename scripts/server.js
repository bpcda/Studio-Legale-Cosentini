import { key, keyPath } from "./indexnow.js";
import { assessmentStats } from "./assessment-stats.js";
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { publicConfig, review, professionalPaths, profile, compliance, procurement } from "../dist-ssr/entry-server.js";
import { createContent } from "./content.js";
import { html, staticPaths } from "./html.js";

const compress = promisify(gzip);
const origin = "https://www.cosentini.it";
const redirects = new Map(Object.entries(JSON.parse(readFileSync("seo/wordpress.json","utf8"))));
const sections = ["articoli", "sentenze-commentate"];
const privatePaths = ["/login", "/dashboard"];
const mime = {
  ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".svg":"image/svg+xml",
  ".ico":"image/x-icon", ".txt":"text/plain", ".woff2":"font/woff2", ".webp":"image/webp",
};
const file = path => readFileSync("dist" + path);
const assets = new Map();
for (const path of ["/robots.txt", "/llms.txt", "/favicon.ico", "/placeholder.svg",
  ...readdirSync("dist/assets").map(name => "/assets/" + name)]) {
  assets.set(path, file(path));
}
try {
  const value = file(keyPath);
  if (value.equals(Buffer.from(key))) assets.set(keyPath, value);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const files = new Map(staticPaths.map(path => [path, file(path + ".html")]));
const shell = file("/private.html");
const missing = file("/404.html");

async function hasArchive(load) {
  const result = await load("attestati-e-pubblicazioni").catch(() => null);
  return Boolean(result?.pages.get("/attestati-e-pubblicazioni")?.length);
}

async function sitemap(load) {
  const urls = new Map([...staticPaths, "/lo-studio"].map(path => [path, null]));
  for (const { pages, dates } of await Promise.all(sections.map(load))) {
    for (const path of pages.keys()) urls.set(path, dates.get(path));
  }
  if (await hasArchive(load)) urls.set("/attestati-e-pubblicazioni", null);
  const lines = [...urls].map(([path, date]) =>
    `  <url><loc>${origin}${path}</loc>${date ? "<lastmod>" + date + "</lastmod>" : ""}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join("\n")}
</urlset>\n`;
}

export function site(config = publicConfig) {
  const load = createContent(config);
  const stats = assessmentStats(config);
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (review) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    async function send(body, type = "text/html", status = 200) {
      res.statusCode = status;
      res.setHeader("Content-Type", type + (/^text|^application\/(json|xml)/.test(type) ? "; charset=utf-8" : ""));
      if (status >= 400) res.setHeader("X-Robots-Tag", "noindex");
      if (body.length > 1024 && /^(text|application)/.test(type)) {
        res.setHeader("Vary", "Accept-Encoding");
        if (/\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
          body = await compress(body);
          res.setHeader("Content-Encoding","gzip");
        }
      }
      res.setHeader("Content-Length", Buffer.byteLength(body));
      res.end(req.method === "HEAD" ? undefined : body);
    }
    try {
      if (req.url === "/api/assessment") return await stats(req, send);
      if (!["GET", "HEAD"].includes(req.method)) return await send("Method not allowed", "text/plain", 405);
      // Reject non-literal paths before URL normalisation can turn them into an allowed file.
      const target = req.url.split("?")[0];
      if (!target.startsWith("/") || target.startsWith("//") || /\\|%2e|%2f|%5c|(?:^|\/)\.{1,2}(?:\/|$)/i.test(target)) {
        return await send(missing, "text/html", 404);
      }
      const url = new URL(req.url, origin);
      const raw = url.pathname;
      const host = req.headers.host?.split(":")[0].toLowerCase();
      const upgrade = host === "cosentini.it" ||
        (host === "www.cosentini.it" && req.headers["x-forwarded-proto"] !== "https");
      function redirect(path) {
        res.writeHead(301, { Location: origin + path + url.search });
        res.end();
      }
      if (assets.has(raw)) {
        if (upgrade) return redirect(raw);
        if (raw.startsWith("/assets/")) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        return await send(assets.get(raw), mime[extname(raw)] || "application/octet-stream");
      }
      if (raw === "/measurement.html") {
        if (upgrade) return redirect(raw);
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
        res.setHeader("Content-Security-Policy", "default-src 'none'; script-src https://www.googletagmanager.com; connect-src https://*.google-analytics.com https://www.googletagmanager.com; img-src https://*.google-analytics.com https://www.googletagmanager.com; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
        return await send('<!doctype html><html lang="it"><title>Statistiche</title><body id="measurement"></body></html>');
      }
      if (raw === "/sitemap.xml") {
        if (upgrade) return redirect(raw);
        return await send(await sitemap(load), "application/xml");
      }

      const json = raw.startsWith("/data/") && raw.endsWith(".json");
      let path = json ? raw.slice(5, -5) : raw.replace(/\/$|\.html$/, "");
      if (json && path === "/home") path = "/";
      if (!json && (!path || path === "/index")) path = "/";
      if (!json && professionalPaths.length && path === "/avvocato-sergio-cosentini") return redirect(profile);
      if (professionalPaths.includes(path)) {
        if (upgrade || (!json && raw !== path)) return redirect(path);
        // Keep links current even after withdrawals. Static HTML is the outage fallback.
        const archive = hasArchive(load);
        const team = path === profile ? load("lo-studio").catch(() => null) : null;
        let readings = [];
        try {
          const { pages } = await load("articoli");
          readings = pages.get("/articoli").filter(item => {
            if (!item.slug) return false;
            if (path === profile) return /^(avv\.\s+)?sergio cosentini$/i.test(item.author_name?.trim());
            const terms = [item.title, ...(item.tags || [])].join(" ");
            return path === compliance ? /\b(231|OdV)\b/i.test(terms)
              : path === procurement && /appalti|gara pubblica|\bTAR\b|Consiglio di Stato/i.test(terms);
          }).slice(0, 3).map(item => ({ title: item.title, path: "/articoli/" + item.slug }));
        } catch {
          // Keep the approved content available during an editorial outage.
        }
        const members = (await team)?.pages.get("/lo-studio");
        const photo = members?.find(m => /^(?:avv\.\s+)?sergio\s+cosentini$/i.test(m.full_name.trim()))?.photo_url || undefined;
        const data = { readings, photo, hasArchive: await archive };
        if (json) {
          res.setHeader("X-Robots-Tag", "noindex");
          return await send(JSON.stringify(data), "application/json");
        }
        return await send(html(path, data));
      }
      if (!json && redirects.has(path)) return redirect(redirects.get(path));
      if (!json && (files.has(path) || privatePaths.includes(path))) {
        if (upgrade || raw !== path) return redirect(path);
        if (files.has(path)) return await send(files.get(path));
        res.setHeader("X-Robots-Tag", "noindex");
        return await send(shell);
      }

      if (json) res.setHeader("X-Robots-Tag", "noindex");
      if (path === "/" || path === "/attestati-e-pubblicazioni" || path === "/lo-studio" || /^\/(articoli|sentenze-commentate)(\/[\w.-]+)?$/.test(path)) {
        const { pages, redirects: legacy } = await load(path === "/" ? "articoli" : path.split("/")[1]);
        if (!json && legacy.has(path)) return redirect(legacy.get(path));
        if (pages.has(path)) {
          if (upgrade || (!json && raw !== path)) return redirect(json ? raw : path);
          const data = pages.get(path);
          return json ? await send(JSON.stringify(data), "application/json") : await send(html(path, data));
        }
      }
      if (upgrade) return redirect(raw);
      return json ? await send("null", "application/json", 404) : await send(missing, "text/html", 404);
    } catch (error) {
      console.error("Page unavailable:", error.message);
      res.setHeader("Retry-After", "15");
      await send("Servizio temporaneamente non disponibile. Riprova tra poco.", "text/plain", 503);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 80);
  site().listen(port, process.env.HOST || "0.0.0.0", () => console.log("Studio Cosentini listening on", port));
}
