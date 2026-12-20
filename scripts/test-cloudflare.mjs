// Local mock-asset integration test. Does not contact Cloudflare.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import worker from "../cloudflare/worker.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../.cloudflare-dist");
const origin="https://sellbetterai-preview.example.workers.dev";
const env={ASSETS:{async fetch(req){
  const u=new URL(req.url);
  const p=path.join(root,decodeURIComponent(u.pathname));
  if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return new Response(null,{status:404});
  return new Response(req.method==="HEAD"?null:fs.readFileSync(p),{status:200,headers:{"X-Asset-Path":u.pathname,"X-Asset-Query":u.search}});
}}};
const call=(p,method="GET")=>worker.fetch(new Request(origin+p,{method}),env);
let count=0;
for(const name of ["sitemap.xml","de/sitemap.xml","fr/sitemap.xml"]){
  const xml=fs.readFileSync(path.join(root,name),"utf8");
  for(const m of xml.matchAll(/<loc>(.*?)<\/loc>/g)){
    const p=new URL(m[1]).pathname;
    const r=await call(p);
    assert.equal(r.status,200,p);
    assert.equal(r.headers.get("location"),null,p);
    assert.equal(r.headers.get("x-asset-path"),p.endsWith("/")?p+"index.html":p,p);
    assert.equal(r.headers.get("x-robots-tag"),"noindex",p);
    count++;
  }
}
const redirected=await call("/de?ref=qa");
assert.equal(redirected.status,308);
assert.equal(redirected.headers.get("location"),origin+"/de/?ref=qa");
const blogRedirect=await call("/blog.html?ref=qa");
assert.equal(blogRedirect.status,308);
assert.equal(blogRedirect.headers.get("location"),origin+"/blog/?ref=qa");
for(const p of ["/not-a-page-qa","/README.md","/CNAME","/cloudflare/worker.mjs","/scripts/check_shared_shell.py","/wrangler.jsonc","/contact"]){
  assert.equal((await call(p)).status,404,p);
}
for(const p of ["/robots.txt","/llms.txt","/sitemap.xml","/de/sitemap.xml","/fr/sitemap.xml","/data/ai-tools-pricing-2026.csv","/assets/css/site.css"]){
  const r=await call(p);
  assert.equal(r.status,200,p);
  assert.equal(r.headers.get("x-robots-tag"),"noindex",p);
}
const fr=await call("/fr/recherche/?query=seo");
assert.equal(fr.status,200);assert.equal(fr.headers.get("x-asset-query"),"?query=seo");
const q=await call("/search.html?query=seo");
assert.equal(q.headers.get("x-asset-query"),"?query=seo");
const h=await call("/de/","HEAD");
assert.equal(h.status,200);
assert.equal(await h.text(),"");
assert.equal((await call("/","POST")).status,405);
console.log("Passed "+count+" canonical routing cases and preview safety checks (local mock).");
