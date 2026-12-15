// Apply sitewide navigation and default listing link attributes to published HTML.
function isProfile(file){return /^tools\/[^/]+\/[^/]+\/index\.html$/.test(file)||(/^de\/[^/]+\/[^/]+\/index\.html$/.test(file)&&!/^de\/(ratgeber|kostenlose-tools)\//.test(file));}
function enrichHTML(file,html){
 const de=file.startsWith('de/'), submit=de?'/de/tool-einreichen/':'/submit.html',advert=de?'/de/werben/':'/advertise/',label=de?'Werben':'Advertise';
 html=html.replace(/<header class="sb-site-header"[\s\S]*?<\/header>|<footer class="sb-footer"[\s\S]*?<\/footer>/g,block=>{
   if(block.includes('href="'+advert+'"'))return block;
   return block.replace(/<a\b[^>]*>/g,a=>a.includes('href="'+submit+'"')?'<a href="'+advert+'">'+label+'</a>'+a:a);
 });
 if(isProfile(file))html=html.replace(/<a\b[^>]*>/gi,a=>{
   const href=a.match(/\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/i);if(!href)return a;
   let url;try{url=new URL(href[1].replace(/&amp;/g,'&'));}catch{return a;}
   if(url.hostname==='sellbetterai.com'||url.hostname==='www.sellbetterai.com')return a;
   const rel=a.match(/\brel\s*=\s*["']([^"']*)["']/i),tokens=new Set((rel?.[1]||'').toLowerCase().split(/\s+/).filter(Boolean));
   if(!tokens.has('sponsored'))tokens.add('nofollow');
   return rel?a.replace(rel[0],'rel="'+[...tokens].join(' ')+'"'):a.slice(0,-1)+' rel="'+[...tokens].join(' ')+'">';
 });
 return html;
}
module.exports={enrichHTML,isProfile};