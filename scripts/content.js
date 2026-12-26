import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { titlePart } from "../src/lib/publication.js";
import { JSDOM } from "jsdom";
import createDOMPurify from "dompurify";

const read = file => readFileSync("seo/" + file, "utf8");
const { window } = new JSDOM("");
const purifier = createDOMPurify(window);

export function cleanBody(html) {
  const fragment = purifier.sanitize(html || "", {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ["p","br","strong","b","i","em","u","s","a","span","mark","hr","h1","h2","h3","h4","h5","h6","ol","ul","li","blockquote","pre","code","sub","sup"],
    ALLOWED_ATTR: ["href","title","style","start","target","rel"],
  });
  const body = window.document.createElement("div");
  body.append(fragment);
  for (const heading of body.querySelectorAll("h1")) {
    const h2 = window.document.createElement("h2");
    h2.append(...heading.childNodes);
    heading.replaceWith(h2);
  }
  // Some editor exports use H3 as the top level, right after the page H1.
  if (!body.querySelector("h2") && body.querySelector("h3")) {
    for (const heading of body.querySelectorAll("h3,h4,h5,h6")) {
      const parent = window.document.createElement("h" + (Number(heading.tagName[1]) - 1));
      parent.append(...heading.childNodes);
      heading.replaceWith(parent);
    }
  }
  for (const node of body.querySelectorAll("[style]")) {
    const styles = window.document.createElement("span").style;
    styles.cssText = node.style.cssText;
    node.removeAttribute("style");
    for (const key of ["font-family","font-size","color","background-color","text-align","font-weight","font-style","text-decoration"]) {
      const value = styles.getPropertyValue(key);
      if (value && !/url\(/i.test(value)) node.style.setProperty(key, value);
    }
  }
  for (const a of body.querySelectorAll("a[target]")) a.rel = "noopener noreferrer";
  const text = [...body.childNodes].map(n => n.textContent).join(" ").replace(/\s+/g, " ").trim();
  return { html: body.innerHTML, text };
}

async function list(env, collection, revisionsOnly = false) {
  const { VITE_APPWRITE_ENDPOINT: endpoint, VITE_APPWRITE_PROJECT_ID: project } = env;
  if (!project || !endpoint) throw Error("Set VITE_APPWRITE_ENDPOINT and VITE_APPWRITE_PROJECT_ID");
  const docs = [];
  for (;;) {
    const url = new URL(endpoint + "/databases/main/collections/" + collection + "/documents");
    const query = (method, value) => url.searchParams.append("queries[]", JSON.stringify({ method, values: [value] }));
    query("limit", 100);
    if (revisionsOnly) url.searchParams.append("queries[]", JSON.stringify({method: "select", values: ["$id","$updatedAt"]}));
    if (docs.length) query("cursorAfter", docs.at(-1).$id);
    const res = await fetch(url, { headers: { "X-Appwrite-Project": project, "Cache-Control": "no-cache" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (collection === "archive" && res.status === 404 && (await res.json()).type === "collection_not_found") return [];
    if (!res.ok) throw Error(collection + " HTTP " + res.status);
    const { total, documents } = await res.json();
    docs.push(...documents);
    if (docs.length === total) return docs;
    if (!documents.length || docs.length > total) throw Error("Incomplete collection " + collection);
  }
}

const legacy = JSON.parse(read("slugs.json"));
const pdfExtract = read("69f130e50033be9a8dca.txt").trim();

function slugFor(section, id, title) {
  if (Object.hasOwn(legacy[section], id)) return legacy[section][id];
  if (/^[a-z0-9]+(-[a-z0-9]+)*-[a-f0-9]{10}$/.test(id)) return id;
  // Imports and older dashboard clients may still generate opaque IDs.
  const key = createHash("sha256").update(id).digest("hex").slice(0, 12);
  return (titlePart(title).slice(0, 72).replace(/-$/, "") || "pubblicazione") + "-" + key;
}

function safeUrl(value) {
  return /^https?:\/\//i.test(value) ? value : null;
}

// Normalize only the reviewed headlines. Future edits and proper names stay intact.
const reviewedHeadlines = [
  "La responsabilità amministrativa ex D.Lgs. 231/2001 nel trasporto merci su strada: profili di rischio, modelli organizzativi e centralità di un OdV competente e proattivo",
  "Il divieto di riposo settimanale regolare in cabina tra diritto dell’Unione e responsabilità da reato degli enti: profili applicativi in chiave D.Lgs. 231/2001",
  "Cass. pen., Sez. IV, 25 febbraio 2026, n. 7563: quando il “piccolo contesto” agricolo smaschera il Modello 231 solo cartolare",
];
export function headline(title) {
  return reviewedHeadlines.find(value => value.toLocaleUpperCase("it") === title?.trim()) || title;
}

function entry(section, doc) {
  const article = section === "articoli";
  const { $id: id, author_name, $createdAt: created_at, $updatedAt: updated_at } = doc;
  const title = headline(doc.title);
  const tags = (doc.tags || []).map(tag => /^dlgs 231(\/01)?$/i.test(tag) ? "D.Lgs. 231/2001" : tag);
  if (!/^[\w.-]+$/.test(id) || !title?.trim()) return null;
  const date = article ? doc.date : created_at;
  if (!Number.isFinite(Date.parse(date))) return null;
  const common = { id, title, tags, author_name, date, created_at, updated_at };
  if (article && doc.external_url) {
    const external_url = safeUrl(doc.external_url);
    return external_url ? { card: { ...common, excerpt: doc.excerpt, external_url } } : null;
  }
  let body = cleanBody(article ? doc.content : doc.comment);
  if (!body.text && doc.pdf_file_id === "69f130e5000adb16a709" && id === "69f130e50033be9a8dca") {
    body = cleanBody("<p>" + pdfExtract + "</p>");
  }
  if (!body.text || /lorem\s+ipsum/i.test([title, body.text, doc.excerpt].join(" "))) return null;
  const slug = slugFor(section, id, doc.title);
  const excerpt = doc.excerpt?.trim() || body.text.split(" ").slice(0, 51).join(" ");
  const card = { ...common, slug, ...(article ? { excerpt } : { comment: excerpt, pdf_url: safeUrl(doc.pdf_url) }) };
  const summary = doc.excerpt?.trim() || body.text;
  const description = summary.length > 155 ? summary.slice(0, 155).replace(/\s+\S*$/, "") + "…" : summary;
  const minutes = Math.max(1, Math.ceil(body.text.split(/\s+/).length / 200));
  const detail = { ...card, description, minutes, [article ? "content" : "comment"]: body.html };
  return { card, detail };
}

function prepare(section, docs) {
  const pages = new Map(), dates = new Map(), redirects = new Map();
  if (section === "attestati-e-pubblicazioni") {
    const rows = docs.map(({ $id, category, year, title, source, detail, link, fileId, format }) => ({
      $id, category, year, title, source, detail, link: safeUrl(link),
      fileId: /^[a-zA-Z0-9_-]+$/.test(fileId || "") ? fileId : null, format,
    })).sort((a,b) => b.year - a.year || a.title.localeCompare(b.title,"it"));
    pages.set("/" + section, rows);
    return { pages, dates, redirects };
  }
  if (section === "lo-studio") {
    pages.set("/lo-studio", docs.sort((a,b) => a.display_order - b.display_order)
      .map(({ $id, full_name, role_title, short_description, long_description, email, phone, photo_url }) =>
        ({ id: $id, full_name, role_title, short_description, email, phone, photo_url: safeUrl(photo_url),
          long_description: !/^(?:avv\.\s+)?sergio\s+cosentini$/i.test(full_name.trim()) ? long_description
            : long_description?.replace(/\blaureto\b/g, "laureato")
              .replace(/dlgs\s*231\/0[12]/gi, "D.Lgs. 231/2001")
              .replace(/membro del Organismo/g, "membro dell’Organismo")
              .split("\n").map(line => line.trim().replace(/([\p{L}\d)”])$/u, "$1.")).join("\n\n") })));
    return { pages, dates, redirects };
  }
  const cards = [];
  for (const doc of docs) {
    const item = entry(section, doc);
    if (!item) {
      console.warn("Excluded incomplete publication", section, doc.$id);
      continue;
    }
    const { card, detail } = item;
    cards.push(card);
    if (!detail) continue;
    const path = "/" + section + "/" + card.slug;
    if (pages.has(path)) throw Error("Conflicting slug: " + path);
    pages.set(path, detail);
    dates.set(path, new Date(Math.max(Date.parse(card.updated_at || card.created_at), Date.parse(card.date))).toISOString());
    if (card.id !== card.slug) redirects.set("/" + section + "/" + card.id, path);
  }
  cards.sort((a,b) => Date.parse(b.date) - Date.parse(a.date) || Date.parse(b.created_at) - Date.parse(a.created_at));
  const local = cards.filter(item => item.slug);
  for (const [path, detail] of pages) {
    const tags = new Set(detail.tags);
    const candidates = local.filter(item => item.id !== detail.id);
    const shared = item => item.tags.some(tag => tags.has(tag));
    detail.related = [...candidates.filter(shared), ...candidates.filter(item => !shared(item))]
      .slice(0, 2).map(item => ({ title: item.title, path: "/" + section + "/" + item.slug }));
  }
  pages.set("/" + section, cards);
  if (section === "articoli") pages.set("/", cards.slice(0, 6));
  return { pages, dates, redirects };
}

const collections = { "attestati-e-pubblicazioni": "archive", articoli: "articles", "sentenze-commentate": "commented_sentences", "lo-studio": "team_members" };
const revision = docs => JSON.stringify(docs.map(d => [d.$id, d.$updatedAt]));

// Always consult Appwrite before reusing a snapshot, including after a deletion.
// Only the public collection needed by this route is read.
export function createContent(env) {
  const snapshots = new Map();
  return async function load(section) {
    if (!Object.hasOwn(collections, section)) throw Error("Unknown collection");
    const collection = collections[section];
    const current = snapshots.get(section);
    if (current && revision(await list(env, collection, true)) === current.revision) return current.data;
    const docs = await list(env, collection);
    const key = revision(docs);
    const data = prepare(section, docs);
    snapshots.set(section, { revision: key, data });
    return data;
  };
}
