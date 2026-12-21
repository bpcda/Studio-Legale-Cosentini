import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { render } from "../dist-ssr/entry-server.js";
import { content } from "./content.js";

const origin = "https://www.cosentini.it";
const template = readFileSync("dist/index.html", "utf8");
const { pages, dates, redirects } = await content(process.argv[2]);
for (const path of ["/consulenza", "/privacy-policy", "/cookie-policy"]) pages.set(path, null);

function save(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, value);
}

function html(path, data) {
  const { head, markup } = render(path, data);
  if (!head.includes("<title") || !markup.includes("<h1")) throw Error("Incomplete page " + path);
  const state = JSON.stringify(data).replace(/</g, "\\u003c");
  return template
    .replace('<meta name="ssg-head" />', () => head)
    .replace('<div id="root"></div>', () =>
      `<div id="root">${markup}</div><script type="application/json" id="page-data">${state}</script>`);
}

save("dist/private.html", template.replace('<meta name="ssg-head" />', '<meta name="robots" content="noindex,nofollow">'));
// Do not hydrate an unknown detail URL as a valid React Router :id route.
save("dist/404.html", html("/404", null).replace(/<script type="module"[^>]*><\/script>/, ""));
const urls = [];
for (const [path, data] of pages) {
  const file = path === "/" ? "/index" : path;
  save("dist" + file + ".html", html(path, data));
  if (data) save("dist/data" + (path === "/" ? "/home" : path) + ".json", JSON.stringify(data));
  const lastmod = dates.has(path) ? `<lastmod>${dates.get(path)}</lastmod>` : "";
  urls.push(`  <url><loc>${origin}${path}</loc>${lastmod}</url>`);
  if (path !== "/") redirects[path + "/"] = path;
  redirects[file + ".html"] = path;
}
save("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>\n`);

const rules = [];
for (const [from, to] of Object.entries(redirects)) {
  if (!pages.has(to) || pages.has(from) || !/^\/[\w./-]+$/.test(from)) throw Error("Invalid redirect " + from);
  rules.push(from + " " + to + ";");
  if (!from.endsWith("/") && !from.endsWith(".html")) rules.push(from + "/ " + to + ";");
}
save("dist-ssr/redirects.map", rules.join("\n") + "\n");
console.log(pages.size, "public pages,", rules.length, "redirects");
