#!/usr/bin/env node
"use strict";
// Render an existing EN/DE/FR editorial guide from one locale-parity JSON input.
// Usage: node scripts/render-editorial-guide.cjs input.json [--write]
// Default is dry-run. Input contains {data,cfg}; see docs/editorial-batch-workflow.md.
const fs=require("node:fs"), cp=require("node:child_process");
// Older article shells may still contain this duplicate recommendation block.
// Retain the sidebar Related guides only, including when reusing an old page.
const stripReadNext=html=>html.replace(/[ \t]*<section\b[^>]*class=["'][^"']*\bguide-prototype-read-next\b[^"']*["'][^>]*>[\s\S]*?<\/section>\r?\n?/gi,"");
function renderEditorialGuide(data,cfg,originals,repoPaths){
const {paths,src,ids,links,prefix,date,image,style,local}=cfg, e=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"), count=s=>(s.replace(/<[^>]+>/g," ").replace(/&[a-z#0-9]+;/gi," ").match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length, out={}, report=[], url=path=>"https://sellbetterai.com/"+path.replace(/index\.html$/,""), assert=(ok,msg)=>{if(!ok)throw Error(msg)};
let llms=originals["llms.txt"];
for(const [lang,path] of Object.entries(paths)){
 const a=data[lang],l=local[lang],old=stripReadNext(originals[path]);assert(a.heads.length===ids.length&&a.p.length===ids.length,`section count ${lang}`);assert(a.faq.length===data.en.faq.length&&JSON.stringify(Object.keys(a.tables))===JSON.stringify(Object.keys(data.en.tables)),`content parity ${lang}`);
 const table=(rows,h)=>`<div class="eg-table-wrap" role="region" aria-label="${e(h)}" tabindex="0"><table class="eg-table"><caption class="guide-sr-only">${e(h)}</caption><thead><tr>${rows[0].map(x=>`<th scope="col">${e(x)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r=>`<tr>${r.map((v,i)=>i===0?`<th scope="row">${e(v)}</th>`:`<td>${e(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
 const sections=a.heads.map((h,i)=>`<section class="de-block eg-section"><h2 id="${ids[i]}">${e(h)}</h2>${a.p[i].map((x,j)=>{let p=e(x),tool=links[i];if(tool&&j===0){const slug=typeof tool==="string"?tool:tool.slug;const name=typeof tool==="object"?tool.name:(p.match(new RegExp("\\b"+slug.replace(/[^a-z0-9-]/gi,"")+"\\b","i"))||[])[0];const href=typeof tool==="object"&&tool.hrefs?tool.hrefs[lang]:prefix[lang]+slug+"/";assert(name,"Tool name absent: "+slug);assert(repoPaths.includes(href.slice(1)+"index.html"),"Missing profile "+href);p=p.replace(name,`<a href="${href}">${name}</a>`)}return `<p>${p}</p>`}).join("")}${a.tables[i]?table(a.tables[i],h):""}${i===ids.length-2?a.faq.map(([q,r])=>`<h3>${e(q)}</h3><p>${e(r)}</p>`).join(""):""}${i===ids.length-1?`<ul>${src.map((s,j)=>`<li><a href="${e(s[1])}" target="_blank" rel="noopener noreferrer nofollow">${e(l.sources[j])}</a></li>`).join("")}</ul>`:""}</section>`).join("\n");
 const article=`<article class="de-paper editorial-guide eg-guide"><header><p class="sb-eyebrow">${e(l.eyebrow)}</p><h1>${e(a.title)}</h1><p class="de-lead">${e(a.intro)}</p><p class="guide-date">${e(l.updated)} <time datetime="${date}">${e(l.date)}</time> · ${e(l.team)}</p></header>\n${sections}\n</article>`;
 const words=count(article), mins=Math.ceil(words/220);
 let s=old.replace(/<article\b[\s\S]*?<\/article>/,()=>article).replace(/(<details class="guide-prototype-contents"[\s\S]*?<nav[^>]*>)[\s\S]*?(<\/nav>)/,(_,b,c)=>b+a.heads.map((h,i)=>`<a href="#${ids[i]}">${e(h)}</a>`).join("")+c).replace(/(<div class="guide-prototype-meta"><span>[^<]*<\/span><span>)<time[\s\S]*?<\/div>/,`$1<time datetime="${date}">${e(l.date)}</time> <span aria-hidden="true">·</span> ${mins} ${e(l.read)}</span></div>`).replace(/<title>[\s\S]*?<\/title>/,`<title>${e(a.meta)} | SellBetterAI</title>`);
 const set=(attr,key,val)=>{const re=new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`,"i"),tag=`<meta ${attr}="${key}" content="${e(val)}">`;s=re.test(s)?s.replace(re,tag):s.replace("</head>",tag+"\n</head>")};
 for(const [attr,key,val] of [["name","description",a.desc],["property","og:title",a.title],["property","og:description",a.desc],["property","og:image",image],["property","og:type","article"],["name","twitter:card","summary_large_image"],["name","twitter:title",a.title],["name","twitter:description",a.desc],["name","twitter:image",image],["property","article:modified_time",date]])set(attr,key,val);
 let found=false;s=s.replace(/(<script type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g,(_,open,json,close)=>{const o=JSON.parse(json);for(const n of(o["@graph"]||[o])){if(["Article","BlogPosting"].includes(n["@type"])){found=true;Object.assign(n,{headline:a.title,description:a.desc,dateModified:date,wordCount:words,image:[image],citation:src.map(s=>s[1])})}if(n["@type"]==="WebPage"){n.name=a.title;n.description=a.desc}}return open+JSON.stringify(o)+close});
 assert(found,"missing article schema "+lang);s=s.replace(/<style id="eg-guide-style">[\s\S]*?<\/style>/g,"").replace("</head>",style+"\n</head>");out[path]=s;
 assert(old.split("</article>")[1]===s.split("</article>")[1],"sidebar changed");assert(JSON.stringify(old.match(/<link rel="(?:canonical|alternate)"[^>]*>/g))===JSON.stringify(s.match(/<link rel="(?:canonical|alternate)"[^>]*>/g)),"canonical/hreflang changed");assert(ids.every(id=>s.includes(`href="#${id}"`)&&s.includes(`id="${id}"`)),"TOC mismatch");assert((article.match(/<h3>/g)||[]).length===a.faq.length,"FAQ count");report.push({lang,oldWords:count(old.match(/<article\b[\s\S]*?<\/article>/)[0]),words,mins,sections:ids.length,tables:Object.keys(a.tables).length,faq:a.faq.length});
 const sm=lang==="en"?"sitemap.xml":lang+"/sitemap.xml",loc=`<loc>${url(path)}</loc>`,raw=originals[sm];assert(raw.includes(loc),"sitemap missing");out[sm]=raw.replace(new RegExp(loc.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\s*<lastmod>[^<]+</lastmod>"),loc+`<lastmod>${date}</lastmod>`);assert(out[sm].includes(loc+`<lastmod>${date}</lastmod>`),"sitemap update failed");
 if(!llms.includes(url(path)))llms=llms.replace(/(## Guides and comparisons\r?\n)/,`$1- [${a.title}](${url(path)})\n`)
}
out["llms.txt"]=llms;return {out,report}
}
if(require.main===module){
 const input=process.argv[2];if(!input)throw Error("Provide an input JSON path.");
 const {data,cfg}=JSON.parse(fs.readFileSync(input,"utf8"));
 const files=[...Object.values(cfg.paths),"sitemap.xml","de/sitemap.xml","fr/sitemap.xml","llms.txt"];
 const originals=Object.fromEntries(files.map(p=>[p,fs.readFileSync(p,"utf8")]));
 const repoPaths=cp.execFileSync("git",["ls-files","-z"],{encoding:"utf8"}).split("\0");
 const result=renderEditorialGuide(data,cfg,originals,repoPaths);
 console.log(JSON.stringify(result.report,null,2));
 if(process.argv.includes("--write"))for(const [p,s] of Object.entries(result.out))fs.writeFileSync(p,s);
}
module.exports=renderEditorialGuide;
module.exports.stripReadNext=stripReadNext;
