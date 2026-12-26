import { randomBytes, createHmac } from "node:crypto";
import { isIP } from "node:net";
import { answerKeys, questionCount, scoreModel, topicField } from "../src/lib/assessment-score.js";

const categories = ["adoption", "weak", "improve", "structured", "risk"];

async function admin(config, authorization) {
  if (!/^Bearer [\w.-]+$/.test(authorization ?? "")) return false;
  const response = await fetch(config.VITE_APPWRITE_ENDPOINT + "/account", {
    headers: {
      "X-Appwrite-Project": config.VITE_APPWRITE_PROJECT_ID,
      "X-Appwrite-JWT": authorization.slice(7),
    },
    redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return false;
  const user = await response.json();
  return user.status === true && Array.isArray(user.labels) && user.labels.includes("admin");
}

const windowMs = 10 * 60 * 1000;

function limiter(trustProxy) {
  const key = randomBytes(32);
  const clients = new Map();
  const recent = new Map();
  const digest = value => createHmac("sha256", key).update(value).digest("hex");
  function expire() {
    const now = Date.now();
    for (const [hash, entry] of clients) if (entry.until <= now) clients.delete(hash);
    for (const [hash, until] of recent) if (until <= now) recent.delete(hash);
  }
  setInterval(expire, 30000).unref();
  return (req, id) => {
    // Only opt into this behind one proxy that appends the actual peer IP.
    const forwarded = trustProxy && req.headers["x-forwarded-for"]?.split(",").at(-1).trim();
    let ip = forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
    if (ip.startsWith("::ffff:") && isIP(ip.slice(7)) === 4) ip = ip.slice(7);
    if (isIP(ip) === 6) ip = new URL("http://[" + ip + "]").hostname;
    const client = digest(ip);
    const submission = digest(id);
    const now = Date.now();
    if (recent.get(submission) > now) return 409;
    let entry = clients.get(client);
    if (!entry || entry.until <= now) entry = {count:0, until:now + windowMs};
    if (entry.count >= 5 || recent.size >= 10000) return 429;
    entry.count++;
    clients.set(client, entry);
    recent.set(submission, now + windowMs);
    return 0;
  };
}

function increments(input) {
  if (!input || typeof input.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.id) ||
      Object.keys(input).length !== 2) throw new TypeError();
  if (input.risk === true) return ["risk"];
  const {category} = scoreModel(input.answers);
  const fields = [category];
  input.answers.forEach((code, index) => {
    fields.push(topicField(index, answerKeys[code]));
  });
  return fields;
}

export function assessmentStats(config, statsKey = process.env.APPWRITE_ASSESSMENT_KEY,
  trustProxy = process.env.ASSESSMENT_TRUST_PROXY === "1") {
  const reserve = limiter(trustProxy);
  const document = config.VITE_APPWRITE_ENDPOINT + "/databases/main/collections/assessment_stats/documents/totals";
  const project = { "X-Appwrite-Project": config.VITE_APPWRITE_PROJECT_ID };
  const options = () => ({ redirect: "error", signal: AbortSignal.timeout(5000) });

  // Appwrite 1.7.x has no atomic increment. Only one Node process may write
  // this document. Keep the read and PATCH in the same bounded queue.
  let tail = Promise.resolve();
  let pending = 0;
  async function update(fields) {
    const headers = { ...project, "X-Appwrite-Key":statsKey, "Content-Type":"application/json" };
    const current = await fetch(document, {...options(), headers, cache:"no-store"});
    if (!current.ok) return false;
    const row = await current.json();
    const data = {};
    for (const field of fields) {
      const n = row[field];
      if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(n + 1)) return false;
      data[field] = n + 1;
    }
    const result = await fetch(document, {
      ...options(), method:"PATCH", headers, body:JSON.stringify({data}),
    });
    await result.body?.cancel();
    return result.ok;
  }

  return async function handle(req, send) {
    const reply = (status, data = {}) => send(JSON.stringify(data), "application/json", status);
    try {
      if (req.method === "GET") {
        if (!await admin(config, req.headers.authorization)) return reply(403);
        // Read with the administrator's own permissions, never the server key.
        const response = await fetch(document, {
          ...options(), headers: { ...project, "X-Appwrite-JWT": req.headers.authorization.slice(7) },
        });
        if (!response.ok || !statsKey) return reply(503);
        const row = await response.json();
        const counts = {};
        for (const key of categories) {
          if (!Number.isSafeInteger(row[key]) || row[key] < 0) return reply(503);
          counts[key] = row[key];
        }
        counts.topics = Array.from({length:questionCount}, (_, index) =>
          Object.fromEntries(answerKeys.map(key => {
            const n = row[topicField(index, key)] ?? 0;
            if (!Number.isSafeInteger(n) || n < 0) throw new Error();
            return [key, n];
          })));
        return reply(200, counts);
      }
      if (req.method !== "POST") return reply(405);
      if (req.headers.origin !== "https://www.cosentini.it" ||
          req.headers["content-type"] !== "application/json") return reply(403);
      if (!(Number(req.headers["content-length"]) <= 160)) return reply(413);
      let body = "";
      for await (const chunk of req) body += chunk;
      let input, data;
      try {
        input = JSON.parse(body);
        data = increments(input);
      } catch {
        return reply(400);
      }
      if (!statsKey) return reply(503);
      const rejected = reserve(req, input.id);
      if (rejected) return reply(rejected);
      if (pending >= 20) return reply(503);
      pending++;
      // A timeout may happen after a successful write. Never replay it.
      const job = tail.then(() => update(data)).catch(() => false);
      tail = job.then(() => { pending--; });
      return reply(await job ? 200 : 503);
    } catch {
      return reply(503);
    }
  };
}
