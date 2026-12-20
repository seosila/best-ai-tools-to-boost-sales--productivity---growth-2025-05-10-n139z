"use strict";
// Deterministic production SEO repair: keep each locale's own content and URL.
// No fabricated reviews, dates, ratings, prices, or keyword-stuffed truncation.
const fs=require("node:fs"),path=require("node:path");
const origin="https://sellbetterai.com", card=origin+"/assets/social-card.png";
const org={"@type":"Organization","name":"SellBetterAI","url":origin+"/"};
const entities={amp:"&",quot:'"',apos:"'",lt:"<",gt:">",nbsp:" ",ndash:"–",mdash:"—",hellip:"…"};
function decode(s=""){return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(m,k)=>k[0]==="#"?String.fromCodePoint(k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10)):entities[k.toLowerCase()]??m)}
const plain=s=>decode(s.replace(/<[^>]*>/g,"")).replace(/\s+/g," ").trim();
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const tagRE=/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
function attrs(tag){const result={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))result[m[1].toLowerCase()]=decode(m[2]??m[3]);return result}
function metadata(html,key){for(const m of html.matchAll(tagRE)){const a=attrs(m[0]);if((a.name??a.property)?.toLowerCase()===key)return a.content??"";}return ""}
function setMeta(html,key,value){
 if(!value||metadata(html,key)===String(value))return html;
 const attr=key.startsWith("og:")||key.startsWith("article:")?"property":"name",tag=`<meta ${attr}="${key}" content="${esc(value)}">`;
 let found=false;html=html.replace(tagRE,m=>{let a=attrs(m);if((a.name??a.property)?.toLowerCase()!==key)return m;found=true;return tag});
 return found?html:html.replace("</head>",tag+"\n</head>");
}
const urlFor=rel=>origin+"/"+rel.replace(/(^|\/)index\.html$/,"$1");
const localized={
 en:{supplement:"Compare pricing and limitations.",alt:"SellBetterAI – AI tools for business growth",home:"Home",tools:"Free Tools"},
 de:{supplement:"Preise und Grenzen im Vergleich.",alt:"SellBetterAI – KI-Tools für Unternehmen",home:"Startseite",tools:"Kostenlose Tools"},
 fr:{supplement:"Comparez les tarifs et les limites.",alt:"SellBetterAI – outils IA pour les entreprises",home:"Accueil",tools:"Outils gratuits"}
};
// Hand-edited descriptions for previously broken/truncated snippets or unusually long non-template text.
const descriptions={
 "de/ratgeber/apollo-vs-lusha/index.html":"Apollo und Lusha im Vergleich: B2B-Kontaktdaten, Anreicherung, Vertriebssequenzen, Integrationen und Kosten pro Kontakt.",
 "de/ratgeber/ga4-vs-mixpanel-vs-amplitude/index.html":"GA4, Mixpanel und Amplitude vergleichen: Webanalyse, Produktanalyse, Ereignisse, Funnels, Kundenbindung und Tarifgrenzen.",
 "de/ratgeber/heatmaps-session-recordings-conversion-optimierung/index.html":"Nutzen Sie Heatmaps, Session Recordings und Analytics, um Conversion-Hürden zu erkennen und gezielte Experimente zu planen.",
 "de/ratgeber/instantly-vs-smartlead/index.html":"Instantly und Smartlead vergleichen: Cold-E-Mail-Kampagnen, Postfachverwaltung, Kontakte, Versandlimits und Tarifmodelle.",
 "de/ratgeber/peec-ai-vs-otterly-ai/index.html":"Peec AI und OtterlyAI vergleichen: KI-Sichtbarkeit, Prompt-Tracking, Suchmodelle, Credits, Preise und Einsatzbereiche.",
 "de/ratgeber/predis-vs-buffer-vs-metricool/index.html":"Predis.ai, Buffer und Metricool vergleichen: KI-Content, Social-Media-Planung, Veröffentlichung, Analysen, Preise und Teamfunktionen.",
 "de/ratgeber/semrush-vs-surfer-vs-screaming-frog/index.html":"Semrush, Surfer SEO und Screaming Frog nach Aufgaben vergleichen: Keyword-Recherche, Content-Optimierung und technische SEO-Audits.",
 "de/ratgeber/unbounce-vs-instapage-vs-leadpages/index.html":"Unbounce, Instapage und Leadpages vergleichen: Landingpages, KI-Funktionen, A/B-Tests, Integrationen, Preise und Tarifgrenzen.",
 "de/kontakt/index.html":"Kontaktieren Sie SellBetterAI bei Fragen zum KI-Tool-Verzeichnis, Korrekturen, Tool-Profilen, Ratgebern oder allgemeinen Anfragen.",
 "de/ki-tools/index.html":"Entdecken und vergleichen Sie KI-Tools für Vertrieb, Marketing, SEO, GEO, E-Commerce, Kundenservice und Produktivität in 17 Kategorien.",
 "de/nutzungsbedingungen/index.html":"Nutzungsbedingungen von SellBetterAI für das KI-Verzeichnis, kostenlose Tools, redaktionelle Inhalte, Tool-Einreichungen und Werbepakete.",
 "de/ratgeber/cpa-vs-cac/index.html":"CPA und CAC vergleichen, Kosten und Neukunden richtig zählen und Akquisitionsziele mit E-Commerce-, SaaS- und B2B-Beispielen planen.",
 "de/ki-video-tools/imgai/index.html":"Generieren Sie Bilder und kurze Videos aus Prompts oder Referenzen mit ImgAI. Vergleichen Sie Modelle, Credits, Preise und Grenzen.",
 "fr/conditions-utilisation/index.html":"Conditions de SellBetterAI pour l’annuaire IA, les outils gratuits, les contenus éditoriaux, les propositions d’outils et la publicité.",
 "fr/outils-ia/index.html":"Découvrez 17 catégories d’outils IA pour la vente, le marketing, le SEO, le GEO, l’e-commerce, le service client et la productivité.",
 "fr/outils-ia/outils-ia-marketing/index.html":"Comparez les outils IA pour la création de contenus, le SEO, les annonces, les réseaux sociaux et les campagnes e-mail selon vos besoins."
};
const titles={
 "fr/guides/apollo-vs-lusha/index.html":"Apollo vs Lusha : tarifs, crédits et prospection B2B",
 "fr/guides/predis-ai-vs-buffer-vs-metricool/index.html":"Predis.ai vs Buffer vs Metricool : outils pour réseaux sociaux",
 "de/ki-assistenten/whisper-notes/index.html":"Whisper Notes: Offline-KI-Transkription und Preise",
 "fr/outils-ia/assistants-ia/whisper-notes/index.html":"Whisper Notes : transcription IA hors ligne et tarifs",
 "fr/guides/4-alternatives-a-peec-ai-pour-le-geo-et-la-visibilite-ia/index.html":"4 alternatives à Peec AI pour le GEO et la visibilité IA",
 "fr/guides/comment-utiliser-les-heatmaps-et-les-enregistrements-de-sessions-pour-ameliorer-les-conversions/index.html":"Heatmaps et enregistrements de sessions : améliorer les conversions",
 "fr/guides/les-meilleurs-logiciels-de-prospection-email/index.html":"15 meilleurs outils de prospection email en 2027 : gratuits et payants",
 "fr/guides/runway-vs-descript/index.html":"20 meilleurs outils vidéo IA marketing en 2027 : gratuits et payants",
 "fr/guides/unbounce-vs-instapage-vs-leadpages/index.html":"Unbounce vs Instapage vs Leadpages : quel outil choisir ?",
 "de/ratgeber/e-mail-outreach-software-vergleich/index.html":"15 beste Cold-E-Mail-Outreach-Tools 2027: kostenlos & bezahlt",
 "de/ratgeber/peec-ai-alternativen/index.html":"Peec AI Alternativen: 4 GEO-Tools für Budgets und Workflows",
 "de/ratgeber/runway-vs-descript/index.html":"20 beste KI-Videotools für Marketing 2027: kostenlos & bezahlt"
};
const dimensions={
 "/assets/social-card.png":[1200,630],
 "/assets/images/home/apollo-vs-lusha.jpg":[768,432],
 "/assets/images/home/instantly-vs-smartlead.jpg":[768,432],
 "/assets/images/home/ai-ad-creative-tools-buying-guide.jpg":[768,432],
 "/assets/images/editorial/ai-customer-support-team.png":[1672,941],
 "/assets/images/editorial/cold-email-outreach-team.png":[1672,941],
 "/assets/images/editorial/ecommerce-ai-hero.png":[1672,941],
 "/assets/images/editorial/video-marketing-team.png":[1672,941],
 "/assets/images/editorial/sales-ai-hero-social.jpg":[1200,675],
 "/assets/images/editorial/ad-creative-tumbler.png":[1122,1402]
};
function context(root){
 const dates=new Map(),indexable=new Map();
 for(const f of ["sitemap.xml","de/sitemap.xml","fr/sitemap.xml"]){
  const xml=fs.readFileSync(path.join(root,f),"utf8");
  for(const m of xml.matchAll(/<url>\s*<loc>(.*?)<\/loc>([\s\S]*?)<\/url>/g))indexable.set(m[1],m[2].match(/<lastmod>(.*?)<\/lastmod>/)?.[1]);
 }
 for(const f of ["blog/index.html","de/ratgeber/index.html","fr/guides/index.html"]){
  const raw=fs.readFileSync(path.join(root,f),"utf8");
  for(const m of raw.matchAll(/<article\b[^>]*class="gi-entry"[^>]*>[\s\S]*?<\/article>/g)){
   const d=m[0].match(/<time\b[^>]*datetime="(\d{4}-\d{2}-\d{2})"/)?.[1],href=m[0].match(/<h3><a href="([^"]+)"/)?.[1];
   if(d&&href)dates.set(new URL(href,origin).href,d);
  }
 }
 return {indexable,dates};
}
function enrichSEO(rel,html,ctx){
 const url=urlFor(rel);
 if(!ctx.indexable.has(url))return html;
 const lang=rel.startsWith("de/")?"de":rel.startsWith("fr/")?"fr":"en",loc=localized[lang];
 const h1=plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]??"");
 const profile=/class="profile-main"/.test(html)||/class="[^"]*profile-main\b/.test(html);
 const oldTitle=plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]??"");
 let title=titles[rel]??oldTitle;
 if(title.length>70){
  if(profile){
   title=title.replace(/Review: Features, Pricing & Business Use Cases(?= \| SellBetterAI$)/, "Review: Pricing & Features")
    .replace(/Funktionen, Preise und Einsatz im Unternehmen(?= \| SellBetterAI$)/,"Preise, Funktionen & Einsatz")
    .replace(/fonctionnalités, tarifs et usages professionnels(?= \| SellBetterAI$)/,"tarifs, fonctions et usages");
  }
  if(title.length>70)title=title.replace(/ \| SellBetterAI$/,"");
 }
 if(title!==oldTitle)html=html.replace(/<title>[\s\S]*?<\/title>/i,`<title>${esc(title)}</title>`);
 let desc=descriptions[rel]??metadata(html,"description");
 if(profile&&desc.length>170){
   const split=desc.match(/^(.*?)\. (?:Compare |Vergleichen Sie |Comparez )/s);
   if(split){let first=split[1]+".";desc=first.length+1+loc.supplement.length<=166?first+" "+loc.supplement:first}
 }
 html=setMeta(html,"description",desc);
 let ogTitle=metadata(html,"og:title")||h1||title;
 const isArticle=/^(blog\/(?!index\.html)[^/]+\.html|de\/ratgeber\/[^/]+\/index\.html|fr\/guides\/[^/]+\/index\.html)$/.test(rel);
 if(isArticle)ogTitle=h1;
 let image=metadata(html,"og:image")||card;
 const enLink=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0])).find(a=>a.hreflang==="en")?.href;
 const guideImage=isArticle?({
  "/blog/apollo-vs-lusha.html":"/assets/images/home/apollo-vs-lusha.jpg",
  "/blog/instantly-vs-smartlead.html":"/assets/images/home/instantly-vs-smartlead.jpg",
  "/blog/ai-ad-creative-tools-buying-guide.html":"/assets/images/home/ai-ad-creative-tools-buying-guide.jpg"
 })[new URL(enLink||url).pathname]:null;
 if(guideImage&&image===card)image=origin+guideImage;
 html=setMeta(html,"og:type",isArticle?"article":metadata(html,"og:type")||"website");
 html=setMeta(html,"og:site_name","SellBetterAI");
 html=setMeta(html,"og:url",url);html=setMeta(html,"og:title",ogTitle);
 html=setMeta(html,"og:description",desc);
 html=setMeta(html,"og:image",image);
 const dims=dimensions[image.replace(origin,"")];
 if(dims){html=setMeta(html,"og:image:width",dims[0]);html=setMeta(html,"og:image:height",dims[1]);}
 const alt=image===card?loc.alt:(metadata(html,"og:image:alt")&&!guideImage?metadata(html,"og:image:alt"):h1);
 html=setMeta(html,"og:image:alt",alt);
 for(const [k,v] of Object.entries({"twitter:card":"summary_large_image","twitter:title":ogTitle,"twitter:description":desc,"twitter:image":image,"twitter:image:alt":alt}))html=setMeta(html,k,v);
 let schemaFound=false,published="",modified="";
 html=html.replace(/(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi,(m,open,raw,close)=>{
  const data=JSON.parse(raw);schemaFound=true;let changed=false;
  for(const n of data["@graph"]||[data]){
   if(["Article","BlogPosting","NewsArticle"].includes(n["@type"])){
    const pub=n.datePublished||metadata(html,"article:published_time")||ctx.dates.get(url);
    const mod=n.dateModified||metadata(html,"article:modified_time")||ctx.indexable.get(url)||pub;
    if(pub&&mod&&pub>mod)throw Error("Article dates out of order: "+rel);
    if(pub)n.datePublished=published=pub;if(mod)n.dateModified=modified=mod;
    if(!n.author)n.author=org;if(!n.publisher)n.publisher=org;
    n.description=desc;n.headline=h1;
    // Prefer a subject-specific existing editorial image. A generic brand card
    // is not introduced as Article image on text-only guides.
    if(image!==card&&(!n.image||n.image===card||(Array.isArray(n.image)&&n.image.every(im=>im===card))))n.image=[image];
    changed=true;
   }else if(["WebPage","CollectionPage","SoftwareApplication","WebApplication","AboutPage","ContactPage"].includes(n["@type"])&&n.description!==undefined&&n.description!==desc){n.description=desc;changed=true}
  }
  return changed?open+JSON.stringify(data).replaceAll("<","\\u003c")+close:m;
 });
 if(published)html=setMeta(html,"article:published_time",published);
 if(modified)html=setMeta(html,"article:modified_time",modified);
 if(!schemaFound&&lang==="fr"&&/^fr\/outils-gratuits\/[^/]+\/index\.html$/.test(rel)){
  const oid=origin+"/#organization",wid=origin+"/#website",pid=url+"#webpage",aid=url+"#application",bid=url+"#breadcrumb";
  const graph=[
   {...org,"@id":oid},{"@type":"WebSite","@id":wid,name:"SellBetterAI",url:origin+"/",inLanguage:"fr",publisher:{"@id":oid}},
   {"@type":"WebPage","@id":pid,url,name:h1,description:desc,inLanguage:"fr",isPartOf:{"@id":wid},breadcrumb:{"@id":bid},mainEntity:{"@id":aid}},
   {"@type":"BreadcrumbList","@id":bid,itemListElement:[[origin+"/fr/",loc.home],[origin+"/fr/outils-gratuits/",loc.tools],[url,h1]].map(([item,name],i)=>({"@type":"ListItem",position:i+1,name,item}))},
   {"@type":"WebApplication","@id":aid,name:h1,description:desc,url,applicationCategory:"BusinessApplication",operatingSystem:"Any",browserRequirements:"Requires JavaScript",inLanguage:"fr",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"EUR"},publisher:{"@id":oid}}
  ];
  html=html.replace("</head>",'<script type="application/ld+json">'+JSON.stringify({"@context":"https://schema.org","@graph":graph}).replaceAll("<","\\u003c")+'</script>\n</head>');
 }
 return html;
}
module.exports={context,enrichSEO,metadata,plain};
