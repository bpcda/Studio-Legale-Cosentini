import { readFileSync } from "node:fs";
import { render } from "../dist-ssr/entry-server.js";

export const template = readFileSync("dist/index.html", "utf8");
export const staticPaths = ["/consulenza", "/privacy-policy", "/cookie-policy"];

export function html(path, data) {
  const { head, markup } = render(path, data);
  if (!head.includes("<title") || !markup.includes("<h1")) throw Error("Incomplete page " + path);
  const state = JSON.stringify(data).replace(/</g, "\\u003c");
  return template
    .replace('<meta name="ssg-head" />', () => head)
    .replace('<div id="root"></div>', () =>
      `<div id="root">${markup}</div><script type="application/json" id="page-data">${state}</script>`);
}
