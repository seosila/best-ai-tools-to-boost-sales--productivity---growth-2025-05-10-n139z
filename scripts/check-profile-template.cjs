'use strict';
// Enforce the approved template for every new tool; only pre-existing paths
// in the migration allowlist may retain legacy markup, until upgraded.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://sellbetterai.com',langs=['en','de','fr'];
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const taxonomy=JSON.parse(read('data/category-taxonomy.json')),legacy=new Set(JSON.parse(read('scripts/legacy-profile-template-paths.json')));
// Temporary, explicitly approved English-first migration batch. Remove entries
// when the German and French profiles have been upgraded. New profiles cannot qualify.
const pendingEnglish=new Set([
  "/tools/ai-crms-and-assistants/hubspot-sales-hub/",
  "/tools/ai-crms-and-assistants/salesforce-sales-cloud/",
  "/tools/ai-crms-and-assistants/technovier-crm/",
  "/tools/email-outreach-ai/instantly/",
  "/tools/email-outreach-ai/lemlist/",
  "/tools/email-outreach-ai/saleshandy/",
  "/tools/email-outreach-ai/smartlead/",
  "/tools/email-outreach-ai/woodpecker/",
  "/tools/sales-ai-tools/apollo/",
  "/tools/sales-ai-tools/avoma/",
  "/tools/sales-ai-tools/clay/",
  "/tools/sales-ai-tools/common-room/",
  "/tools/sales-ai-tools/fullenrich/",
  "/tools/sales-ai-tools/gong/",
  "/tools/sales-ai-tools/lavender/",
  "/tools/sales-ai-tools/lusha/",
  "/tools/sales-ai-tools/questry-ai/",
  "/tools/sales-ai-tools/revenue-scout/"
]);
for(const p of pendingEnglish)assert(legacy.has(p),'Staged migration must be a pre-existing legacy path: '+p);
const required=['overview','features','use-cases','pricing','pros-cons','getting-started','privacy','alternatives','faq','sources'];
const attr=(tag,k)=>tag.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1]||'';
const signature=html=>[...html.matchAll(/<([a-z][\w-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)].map(m=>[m[1],attr(m[0],'class'),attr(m[0],'id')]);
const maps=Object.fromEntries(langs.map(l=>[l,new Set([...read(l==='en'?'sitemap.xml':l+'/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]))]));
let modern=0,old=0,pending=0;
for(const c of taxonomy.groups.flatMap(g=>g.categories))for(const slug of c.primaryProfiles){
 const paths=Object.fromEntries(langs.map(l=>[l,(l==='en'?(c.profileBasePath||c.path):c.localePaths[l])+slug+'/']));
 const pages=Object.fromEntries(langs.map(l=>[l,read(paths[l].slice(1)+'index.html')]));
 const uses=l=>/<main\b[^>]*class="profile-main"/.test(pages[l]);
 if(langs.every(l=>!uses(l))&&legacy.has(paths.en)){old++;continue;}
 const englishOnly=pendingEnglish.has(paths.en)&&uses('en')&&!uses('de')&&!uses('fr');
 assert(langs.every(uses)||englishOnly,'Missing approved profile template in one or more locales: '+paths.en);
 let reference;
 // All template/a11y/SEO checks still apply to the upgraded English page.
 for(const l of englishOnly?['en']:langs){
  const html=pages[l],url=site+paths[l],main=html.match(/<main\b[^>]*class="profile-main"[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert(main,'Missing profile main: '+url);
  assert.match(html,new RegExp('<html\\b[^>]*lang="'+l+'"'));
  assert(html.includes('href="/assets/css/profile-redesign.css'),'Missing shared profile stylesheet: '+url);
  assert.equal((main.match(/<h1\b/g)||[]).length,1,'H1: '+url);
  assert.deepEqual([...main.matchAll(/<section\b[^>]*class="profile-section[^"]*"[^>]*id="([^"]+)"/g)].map(m=>m[1]),required,'Profile section order: '+url);
  assert(main.includes('class="profile-glance"')&&main.includes('class="profile-toc"')&&main.includes('class="profile-button profile-button-primary"'),'Missing hero/TOC/CTA: '+url);
  assert(html.includes('rel="canonical" href="'+url+'"'),'Canonical: '+url);
  for(const a of [...langs,'x-default'])assert(html.includes('hreflang="'+a+'" href="'+site+paths[a==='x-default'?'en':a]+'"'),'Hreflang: '+url+' '+a);
  for(const m of main.matchAll(/href="(\/[^"]*)"/g))assert(maps[l].has(site+m[1].split('#')[0]),'Wrong locale or missing link: '+url+' '+m[1]);
  for(const m of main.matchAll(/<img\b[^>]*>/g)){const src=attr(m[0],'src');assert(src.startsWith('/assets/')&&attr(m[0],'alt')&&fs.existsSync(path.join(root,src.slice(1))),'Logo/alt: '+url);}
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const j=JSON.parse(m[1]);return j['@graph']||[j]});
  assert(graph.some(n=>n['@type']==='SoftwareApplication'),'SoftwareApplication missing: '+url);
  const sig=signature(main);
  if(l==='en')reference=sig;else assert.deepEqual(sig,reference,'Profile layout/component parity: '+url);
 }
 if(englishOnly)pending++;else modern++;
}
console.log('PASS profile template: '+modern+' upgraded tool(s), '+modern*3+' localized profiles; '+old+' explicitly grandfathered legacy tools; '+pending+' approved English-first migrations awaiting DE/FR parity.');
