// Apply sitewide navigation and sitewide outbound link attributes to published HTML.
function isProfile(file){return /^tools\/[^/]+\/[^/]+\/index\.html$/.test(file)||(/^de\/[^/]+\/[^/]+\/index\.html$/.test(file)&&!/^de\/(ratgeber|kostenlose-tools)\//.test(file));}
function enrichHTML(file,html){
 const de=file.startsWith('de/'), submit=de?'/de/tool-einreichen/':'/submit.html',advert=de?'/de/werben/':'/advertise/',label=de?'Werben':'Advertise';
 html=html.replace(/<header class="sb-site-header"[\s\S]*?<\/header>|<footer class="sb-footer"[\s\S]*?<\/footer>/g,block=>{
   if(block.includes('href="'+advert+'"'))return block;
   return block.replace(/<a\b[^>]*>/g,a=>a.includes('href="'+submit+'"')?'<a href="'+advert+'">'+label+'</a>'+a:a);
 });
 html=qualifyOutbound(html);
 return html;
}

// Match only actual HTML link tags, avoiding comments and raw-text elements.
const linkTags= /<!--[\s\S]*?-->|<(script|style|textarea|title)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<(?:a|area)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const attrPattern=/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g;
function decode(value){
 return value.replace(/&#(?:x([0-9a-f]+)|(\d+));?|&(amp|colon|sol|tab|newline);/gi,(m,hex,dec,named)=>{
   if(named)return {amp:'&',colon:':',sol:'/',tab:'\t',newline:'\n'}[named.toLowerCase()];
   const n=parseInt(hex||dec,hex?16:10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):m;
 });
}
function attrs(tag){
 const start=tag.match(/^<(?:a|area)\b/i)[0].length;
 return Array.from(tag.slice(start,-1).matchAll(attrPattern),m=>({name:m[1].toLowerCase(),value:m[2]??m[3]??m[4]??'',index:start+m.index,length:m[0].length}));
}
function external(href){
 try{const u=new URL(decode(href),'https://sellbetterai.com/');return ['http:','https:'].includes(u.protocol)&&!['sellbetterai.com','www.sellbetterai.com'].includes(u.hostname.toLowerCase().replace(/\.$/,''));}catch{return false;}
}
function qualifyOutbound(html){
 return html.replace(linkTags,tag=>{
   if(!/^<(?:a|area)(?=[\s/>])/i.test(tag))return tag;
   const a=attrs(tag),href=a.find(x=>x.name==='href');if(!href||!external(href.value))return tag;
   const rel=a.find(x=>x.name==='rel'),tokens=new Set(decode(rel?.value||'').toLowerCase().split(/\s+/).filter(Boolean));
   tokens.delete('dofollow');tokens.add('nofollow');
   const value='rel="'+[...tokens].join(' ')+'"';
   if(rel)return tag.slice(0,rel.index)+value+tag.slice(rel.index+rel.length);
   return /(?:\s|["'])\/>$/.test(tag)?tag.slice(0,-2)+' '+value+'/>':tag.slice(0,-1)+' '+value+'>';
 });
}
module.exports={enrichHTML,isProfile,qualifyOutbound,external};