import { test } from "node:test";
import assert from "node:assert/strict";
import { submit, payload, key, keyPath, host } from "./indexnow.js";

const origin = "https://" + host;
const page = origin + "/articoli/prova";
test("strict input, even with bad sitemap entries", () => {
  for (const path of ["/admin","/dashboard","/api/x","/login","/preview","/x?utm_source=a","/a#x","/../x","/a/","//x","@example.org/",".evil/","/x%20"]) {
    const url = origin + path;
    assert.throws(() => payload([url], new Set([url])));
  }
  assert.throws(() => payload([page], new Set()));
  assert.throws(() => payload([], new Set()));
});

test("dry run by default, verified key, no retries on 202 or 429", async () => {
  let calls = 0, body = key, code = 202;
  const mock = async (url, options) => {
    assert.equal(options.redirect, "error");
    if (url === origin + "/sitemap.xml") return new Response("<urlset><url><loc>"+page+"</loc></url></urlset>", {headers:{"Content-Type":"application/xml"}});
    if (url === origin + keyPath) return new Response(body);
    if (url === page) return new Response('<link rel="canonical" href="'+page+'">',{headers:{"Content-Type":"text/html"}});
    assert.equal(url, "https://api.indexnow.org/indexnow");
    assert.equal(options.method,"POST");
    assert.deepEqual(JSON.parse(options.body), {host,key,keyLocation:origin+keyPath,urlList:[page]});
    calls++;
    return new Response(null,{status:code});
  };
  assert.deepEqual((await submit([page,page], undefined, mock)).urlList,[page]);
  body += "\n";
  await assert.rejects(submit([page], true, mock));
  assert.equal(calls,0);
  body = key;
  assert.match(await submit([page,page],true,mock), /pendente/);
  code = 429;
  await assert.rejects(submit([page],true,mock), /429/);
  assert.equal(calls,2);
});
