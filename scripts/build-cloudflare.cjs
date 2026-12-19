// Build only tracked public web assets; never deploy the repository root.
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {enrichHTML}=require("./commercial-html.cjs");
const {integrateAnalytics}=require("./analytics-html.cjs");
const root = path.resolve(__dirname,"..");
const output = path.join(root,".cloudflare-dist");
function publicFile(path){
  if(path.split("/").some(part=>part.startsWith(".")))return false;
  if(!path.includes("/"))return /\.html$/.test(path)||["robots.txt","llms.txt","sitemap.xml","favicon.ico"].includes(path);
  if(path.startsWith("data/"))return ["data/ai-tools-pricing-2026.csv","data/category-taxonomy.json"].includes(path);
  return /^(assets|tools|blog|de|fr|free-tools|advertise)\//.test(path)&&/\.(html|css|js|mjs|json|xml|txt|svg|png|jpe?g|webp|gif|ico|avif|woff2?|ttf|csv|pdf)$/i.test(path);
}
const tracked = execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8"}).split("\0").filter(Boolean);
const selected = tracked.filter(publicFile);
if (!selected.includes("index.html") || !selected.includes("de/index.html") || !selected.includes("fr/index.html")) throw Error("Missing homepage");
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
for (const rel of selected) {
  const source=path.join(root,rel);
  const stat=fs.lstatSync(source);
  if(!stat.isFile()||stat.size>25*1024*1024)throw Error("Unsupported public asset: "+rel);
  const dest=path.join(output,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(rel.endsWith('.html'))fs.writeFileSync(dest,integrateAnalytics(rel,enrichHTML(rel,fs.readFileSync(source,'utf8'))));else fs.copyFileSync(source,dest);
}
const seen = new Set();
for (const name of ["sitemap.xml","de/sitemap.xml","fr/sitemap.xml"]) {
  const xml=fs.readFileSync(path.join(output,name),"utf8");
  const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  if(!urls.length)throw Error("Empty sitemap "+name);
  for(const entry of urls){
    const url=new URL(entry);
    if(url.origin!=="https://sellbetterai.com"||url.search||url.hash||seen.has(entry))throw Error("Unexpected sitemap URL "+entry);
    seen.add(entry);
    const rel=url.pathname.slice(1)+(url.pathname.endsWith("/")?"index.html":"");
    if(!fs.existsSync(path.join(output,rel)))throw Error("Missing canonical asset "+entry);
  }
}
console.log("Prepared "+selected.length+" public assets; "+seen.size+" canonical sitemap URLs mapped.");
