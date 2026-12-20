// Build only tracked public web assets; never deploy the repository root.
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {enrichHTML}=require("./commercial-html.cjs");
const {integrateAnalytics}=require("./analytics-html.cjs");
const {context,enrichSEO}=require("./seo-html.cjs");
const root = path.resolve(__dirname,"..");
const output = path.join(root,".cloudflare-dist");
function publicFile(path){
  // Old blog entry point is routed permanently to the canonical guide library.
  if(path==="blog.html")return false;
  if(path.split("/").some(part=>part.startsWith(".")))return false;
  if(!path.includes("/"))return /\.html$/.test(path)||["robots.txt","llms.txt","sitemap.xml","favicon.ico"].includes(path);
  if(path.startsWith("data/"))return ["data/ai-tools-pricing-2026.csv","data/category-taxonomy.json"].includes(path);
  return /^(assets|tools|blog|de|fr|free-tools|advertise)\//.test(path)&&/\.(html|css|js|mjs|json|xml|txt|svg|png|jpe?g|webp|gif|ico|avif|woff2?|ttf|csv|pdf)$/i.test(path);
}
const tracked = execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8"}).split("\0").filter(Boolean);
const selected = tracked.filter(publicFile);
const seoContext=context(root);
// Preserve PNG URLs for social previews and older links. Serve WebP in page
// images and structured article data when an optimized counterpart exists.
const optimized=new Map(selected.filter(p=>p.startsWith("assets/images/editorial/")&&p.endsWith(".webp")).map(p=>["/"+p.replace(/\.webp$/,".png"),"/"+p]));
function improveImages(html,rel){
  const webp=s=>{for(const [png,webp] of optimized)s=s.replaceAll(png,webp);return s;};
  html=html.replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,webp);
  return html.replace(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi,tag=>{
    const alt=tag.match(/\salt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if(!alt)throw Error("Missing image ALT in "+rel);
    tag=webp(tag);
    const value=alt[1]??alt[2]??alt[3];
    if(value.trim()&&!/\stitle\s*=/i.test(tag)){
      const title=value.replaceAll('"',"&quot;");
      tag=tag.replace(/\s*\/?>$/,end=>' title="'+title+'"'+end);
    }
    return tag;
  });
}
if (!selected.includes("index.html") || !selected.includes("de/index.html") || !selected.includes("fr/index.html")) throw Error("Missing homepage");
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
for (const rel of selected) {
  const source=path.join(root,rel);
  const stat=fs.lstatSync(source);
  if(!stat.isFile()||stat.size>25*1024*1024)throw Error("Unsupported public asset: "+rel);
  const dest=path.join(output,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(rel.endsWith('.html'))fs.writeFileSync(dest,improveImages(integrateAnalytics(rel,enrichSEO(rel,enrichHTML(rel,fs.readFileSync(source,'utf8')),seoContext)),rel));else fs.copyFileSync(source,dest);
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

