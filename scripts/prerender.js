import { writeFileSync } from "node:fs";
import { publicConfig } from "../dist-ssr/entry-server.js";
import { html, staticPaths, template } from "./html.js";

if (!publicConfig.VITE_APPWRITE_ENDPOINT || !publicConfig.VITE_APPWRITE_PROJECT_ID) {
  throw Error("Set VITE_APPWRITE_ENDPOINT and VITE_APPWRITE_PROJECT_ID at build time");
}
for (const path of staticPaths) writeFileSync("dist" + path + ".html", html(path, null));
writeFileSync("dist/private.html", template.replace('<meta name="ssg-head" />', '<meta name="robots" content="noindex,nofollow">'));
writeFileSync("dist/404.html", html("/404", null).replace(/<script type="module"[^>]*><\/script>/, ""));
console.log("Static pages ready. Run npm start to serve live publications and sitemap.");
