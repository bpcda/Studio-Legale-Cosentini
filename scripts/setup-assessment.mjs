// Node 22+. Run once before deployment using a temporary, local administrative key.
// Never put APPWRITE_SETUP_KEY into the website, Docker image or Coolify.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { setTimeout as wait } from "node:timers/promises";
import { pathToFileURL } from "node:url";

export async function setup(env) {
  const { VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, APPWRITE_SETUP_KEY } = env;
  if (!VITE_APPWRITE_ENDPOINT || !VITE_APPWRITE_PROJECT_ID || !APPWRITE_SETUP_KEY)
    throw Error("Servono VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID e APPWRITE_SETUP_KEY.");
  const endpoint = new URL(VITE_APPWRITE_ENDPOINT);
  if (endpoint.protocol !== "https:" || !/^\/v1\/?$/.test(endpoint.pathname))
    throw Error("Verificare l’endpoint HTTPS di Appwrite con percorso /v1.");
  const root = endpoint.origin + "/v1/databases/main/collections";
  const collectionId = "assessment_stats";
  const path = "/" + collectionId;
  async function api(route, method = "GET", data) {
    const res = await fetch(root + route, {
      method, redirect:"error", signal:AbortSignal.timeout(20000),
      headers: {"X-Appwrite-Project":VITE_APPWRITE_PROJECT_ID, "X-Appwrite-Key":APPWRITE_SETUP_KEY, "Content-Type":"application/json"},
      body:data && JSON.stringify(data)
    });
    if (method === "GET" && res.status === 404) return null;
    if (!res.ok) throw Error(method + " " + route + " HTTP " + res.status);
    return res.json();
  }

  const permissions = ['read("label:admin")'];
  const collection = await api(path) ?? await api("", "POST", {
    collectionId, name:"Statistiche Autovalutazione 231", permissions, documentSecurity:false
  });
  if (collection.documentSecurity || collection.$permissions?.length !== 1 || collection.$permissions[0] !== permissions[0])
    throw Error("Verificare permessi della collection. Solo lettura per label admin e Document Security disattivata.");
  const fields = ["adoption","weak","improve","structured","risk"];
  for (let n=1; n<=10; n++) for (const suffix of ["yes","partial","no","unknown"])
    fields.push("q" + String(n).padStart(2,"0") + "_" + suffix);

  const missing = {};
  const existing = await api(path + "/documents/totals");
  for (const key of fields) {
    const attrPath = path + "/attributes/" + key;
    let attr = await api(attrPath) ?? await api(path + "/attributes/integer", "POST", {
      key, required:false, min:0, default:0, array:false
    });
    for (let i=0; i<60 && attr?.status === "processing"; i++) {
      await wait(1000);
      attr = await api(attrPath);
    }
    if (attr?.status !== "available" || attr.type !== "integer" || attr.array)
      throw Error("Attributo non disponibile o incompatibile: " + key);
    if (existing?.[key] == null) missing[key] = 0;
    else if (!Number.isSafeInteger(existing[key]) || existing[key] < 0) throw Error("Valore incompatibile: " + key);
  }
  if (!existing) await api(path + "/documents", "POST", {documentId:"totals", data:missing});
  else if (Object.keys(missing).length)
    await api(path + "/documents/totals", "PATCH", {data:missing});
  const totals = await api(path + "/documents/totals");
  if (!fields.every(key => Number.isSafeInteger(totals?.[key]))) throw Error("Controllare il documento totals.");
  console.log("Verificati 45 contatori in main/assessment_stats/totals.");
}

async function interactive() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("Eseguire lo script in un terminale locale.");
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (hidden) done();
      else process.stdout.write(chunk, encoding, done);
    }
  });
  const rl = createInterface({input:process.stdin, output, terminal:true, historySize:0});
  try {
    const endpoint = (await rl.question("Endpoint HTTPS Appwrite (termina in /v1) > ")).trim();
    const project = (await rl.question("Project ID > ")).trim();
    if (!project || new URL(endpoint).protocol !== "https:") throw Error("Destinazione non valida.");
    console.log("Destinazione", new URL(endpoint).origin, project, "main/assessment_stats");
    const confirm = await rl.question("Scrivere CREA per preparare i contatori > ");
    if (confirm.trim() !== "CREA") return;
    process.stdout.write("Chiave temporanea Appwrite (nascosta) > ");
    hidden = true;
    const secret = (await rl.question("")).trim();
    console.log("\nPreparazione in corso…");
    await setup({VITE_APPWRITE_ENDPOINT:endpoint, VITE_APPWRITE_PROJECT_ID:project, APPWRITE_SETUP_KEY:secret});
  } finally {
    rl.close();
    console.log("Revocare la chiave temporanea nella console Appwrite.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = process.env.APPWRITE_SETUP_KEY ? setup(process.env) : interactive();
  run.catch(error => { console.error(error.message); process.exitCode = 1; });
}
