import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

export const host = "www.cosentini.it";
const origin = "https://" + host;
export const key = "2c79d2204b8b4b5b9f9372beb2d6bb3b";
export const keyPath = "/" + key + ".txt";
const keyLocation = origin + keyPath;

// Input is an explicit list of changed URLs, never the entire sitemap by default.
export function payload(changed, sitemap) {
  const urlList = [...new Set(changed)];
  if (!urlList.length || urlList.length > 10000) throw Error("Specificare da 1 a 10000 URL modificati");
  for (const url of urlList) {
    if (!url.startsWith(origin + "/") || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(url.slice(origin.length))
        || /^\/(?:api|admin|login|dashboard|preview|data)(?:\/|$)/.test(url.slice(origin.length)) || !sitemap.has(url)) {
      throw Error("URL escluso o non canonico");
    }
  }
  return { host, key, keyLocation, urlList };
}

async function read(url, mime, request) {
  const res = await request(url, {redirect:"error", signal:AbortSignal.timeout(12000)});
  if (res.status !== 200 || res.headers.get("content-type")?.split(";")[0] !== mime) throw Error("Risorsa non verificata " + res.status);
  return res;
}

export async function submit(changed, send = false, request = fetch) {
  const xml = await (await read(origin + "/sitemap.xml", "application/xml", request)).text();
  const doc = new JSDOM(xml, {contentType:"application/xml"}).window.document;
  const data = payload(changed, new Set([...doc.querySelectorAll("url > loc")].map(loc => loc.textContent)));
  if (!send) return data;
  const check = await read(keyLocation, "text/plain", request);
  if (!Buffer.from(await check.arrayBuffer()).equals(Buffer.from(key))) throw Error("Chiave non verificata");
  for (const url of data.urlList) {
    const page = await read(url, "text/html", request);
    const dom = new JSDOM(await page.text()).window.document;
    if (dom.querySelector('link[rel="canonical"]')?.href !== url ||
      /noindex|none/i.test((page.headers.get("x-robots-tag") || "") + (dom.querySelector('meta[name="robots"]')?.content || ""))) {
      throw Error("Pagina non indicizzabile");
    }
  }
  const response = await request("https://api.indexnow.org/indexnow", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data),
    redirect:"error", signal:AbortSignal.timeout(12000),
  });
  const result = {200:"ricevuto",202:"validazione pendente",400:"formato",403:"chiave",422:"host o formato",429:"limite richieste"};
  if (![200,202].includes(response.status)) throw Error(response.status + " " + (result[response.status] || "errore") + " Retry-After " + (response.headers.get("retry-after") || "n/d"));
  return result[response.status];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const send = args[0] === "--send";
  if (send || args[0] === "--dry-run") args.shift();
  try { console.log(await submit(args, send)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
