import { readFileSync, writeFileSync } from "node:fs";
import { loadEnv } from "vite";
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

async function list(env, collection) {
  const { VITE_APPWRITE_ENDPOINT: endpoint, VITE_APPWRITE_PROJECT_ID: project } = env;
  if (!project || !endpoint) throw Error("Set VITE_APPWRITE_ENDPOINT and VITE_APPWRITE_PROJECT_ID");
  const docs = [];
  for (;;) {
    const url = new URL(endpoint + "/databases/main/collections/" + collection + "/documents");
    const query = (method, value) => url.searchParams.append("queries[]", JSON.stringify({ method, values: [value] }));
    query("limit", 100);
    if (docs.length) query("cursorAfter", docs.at(-1).$id);
    const res = await fetch(url, { headers: { "X-Appwrite-Project": project }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw Error(collection + " HTTP " + res.status);
    const { total, documents } = await res.json();
    docs.push(...documents);
    if (docs.length === total) return docs;
    if (!documents.length || docs.length > total) throw Error("Incomplete collection " + collection);
  }
}

export function assignSlug(slugs, id, title) {
  if (!Object.hasOwn(slugs, id)) {
    const base = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
      .split(/[^a-z0-9]+/).filter(Boolean).slice(0, 12).join("-");
    if (!base) throw Error("Missing slug for " + id);
    let slug = base;
    for (let i = 2; Object.values(slugs).includes(slug); i++) slug = base + "-" + i;
    slugs[id] = slug;
  }
  return slugs[id];
}

function safeUrl(value) {
  if (value && !/^https?:\/\//i.test(value)) throw Error("Invalid public URL");
  return value;
}

export async function content(mode = "production", update = false) {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const [articles, sentences, members] = await Promise.all(
    ["articles", "commented_sentences", "team_members"].map(c => list(env, c))
  );
  const slugs = JSON.parse(read("slugs.json"));
  const before = JSON.stringify(slugs);
  const redirects = JSON.parse(read("wordpress.json"));
  const pages = new Map();
  const dates = new Map();
  const descriptions = new Set();
  const titles = new Set();
  pages.set("/lo-studio", members.sort((a,b) => a.display_order - b.display_order)
    .map(({ $id, full_name, role_title, short_description, long_description, email, phone, photo_url }) =>
      ({ id: $id, full_name, role_title, short_description, long_description, email, phone, photo_url: safeUrl(photo_url) })));

  for (const [section, docs] of [["articoli", articles], ["sentenze-commentate", sentences]]) {
    const article = section === "articoli";
    const cards = [];
    for (const doc of docs) {
      const { $id: id, title, author_name, $createdAt: created_at, $updatedAt: updated_at, tags } = doc;
      if (!/^[\w.-]+$/.test(id) || !title?.trim()) throw Error("Invalid document " + id);
      const date = article ? doc.date : created_at;
      const common = { id, title, tags, author_name, date, created_at, updated_at };
      if (article && doc.external_url) {
        cards.push({ ...common, excerpt: doc.excerpt, external_url: safeUrl(doc.external_url) });
        continue;
      }
      let body = cleanBody(article ? doc.content : doc.comment);
      // First paragraph of the signed PDF. Drop the extract when the CMS provides text.
      if (!body.text && doc.pdf_file_id === "69f130e5000adb16a709" && id === "69f130e50033be9a8dca") {
        body = cleanBody("<p>" + read(id + ".txt").trim() + "</p>");
      }
      if (!body.text || /lorem\s+ipsum/i.test([title, body.text, doc.excerpt].join(" "))) {
        throw Error("Review empty or placeholder content: " + id);
      }
      const slug = assignSlug(slugs[section], id, title);
      const path = "/" + section + "/" + slug;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || pages.has(path) || docs.some(d => d.$id === slug)) {
        throw Error("Invalid or conflicting slug: " + path);
      }
      const excerpt = doc.excerpt?.trim() || body.text.split(" ").slice(0, 51).join(" ");
      const card = { ...common, slug, ...(article ? { excerpt } : { comment: excerpt, pdf_url: safeUrl(doc.pdf_url) }) };
      cards.push(card);
      const summary = doc.excerpt?.trim() || body.text;
      const description = summary.length > 155 ? summary.slice(0, 155).replace(/\s+\S*$/, "") + "…" : summary;
      if (titles.has(title) || descriptions.has(description)) throw Error("Duplicate metadata: " + path);
      titles.add(title);
      descriptions.add(description);
      pages.set(path, { ...card, description, [article ? "content" : "comment"]: body.html });
      dates.set(path, new Date(Math.max(Date.parse(updated_at || created_at), Date.parse(date))).toISOString());
      redirects["/" + section + "/" + id] = path;
    }
    for (const id of Object.keys(slugs[section])) {
      if (!redirects["/" + section + "/" + id]) throw Error("Missing published document, review slug registry: " + id);
    }
    cards.sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
    pages.set("/" + section, cards);
    if (article) pages.set("/", cards.slice(0, 6));
  }
  if (update) writeFileSync("seo/slugs.json", JSON.stringify(slugs, null, 2) + "\n");
  else if (mode === "production" && before !== JSON.stringify(slugs)) throw Error("Run npm run seo:slugs and commit new slugs");
  return { pages, dates, redirects };
}
