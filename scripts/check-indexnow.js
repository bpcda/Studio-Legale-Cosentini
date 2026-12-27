import { strict as assert } from "node:assert";
import { request } from "node:http";
import { once } from "node:events";
import { site } from "./server.js";
import { key, keyPath, host } from "./indexnow.js";

const server = site().listen(0, "127.0.0.1");
await once(server, "listening");
function get(path, method = "GET", domain = host, proto = "https") {
  return new Promise((resolve,reject) => {
    request({hostname:"127.0.0.1", port:server.address().port, method, path,
      headers: { Host:domain, "X-Forwarded-Proto":proto }}, res => {
      const body = [];
      res.on("data", chunk=>body.push(chunk));
      res.on("end", ()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(body)}));
    }).on("error",reject).end();
  });
}

try {
  const campaign = "?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile";
  for (const method of ["GET","HEAD"]) {
    const {status,headers,body} = await get(keyPath,method);
    assert.equal(status,200);
    assert.equal(headers["content-type"],"text/plain; charset=utf-8");
    assert.equal(Number(headers["content-length"]),key.length);
    assert.deepEqual(body,Buffer.from(method==="GET"?key:""));
    for (const path of ["/random.txt",keyPath.toUpperCase(),keyPath+"/","/./"+keyPath.slice(1),"/assets/.."+keyPath,"/%2e%2e"+keyPath,"/.env","/.git/config","/Dockerfile","/scripts/server.js"]) {
      assert.equal((await get(path,method)).status,404,path);
    }
    for (const domain of [host,"cosentini.it"]) for (const proto of ["http","https"]) {
      for (const path of [keyPath,"/robots.txt","/contatti","/pubblicazioni/"]) {
        const res = await get(path+campaign,method,domain,proto);
        const legacy = path==="/pubblicazioni/";
        const redirects = legacy || domain!==host || proto!=="https";
        assert.equal(res.status,redirects?301:200);
        if (redirects) assert.equal(res.headers.location,"https://"+host+(legacy?"/articoli":path)+campaign);
      }
    }
  }
  assert.equal((await get(keyPath,"POST")).status,405);
  console.log("OK IndexNow GET/HEAD, body, MIME, negative paths, redirects");
} finally { server.close(); }
