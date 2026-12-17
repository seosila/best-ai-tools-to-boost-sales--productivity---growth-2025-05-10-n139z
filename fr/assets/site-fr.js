// French preview shell. Keep navigation keyboard-accessible and external links qualified.
document.addEventListener('DOMContentLoaded',()=>{
  const button=document.querySelector('.sb-menu-button'),menu=document.getElementById('mobile-menu');
  if(button&&menu){
    const setOpen=open=>{button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');menu.hidden=!open;};
    button.addEventListener('click',()=>setOpen(button.getAttribute('aria-expanded')!=='true'));
    menu.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setOpen(false);button.focus();}});
    window.addEventListener('resize',()=>{if(window.innerWidth>1390)setOpen(false);});
  }
  // Match the nine exact editorial exceptions of the EN/DE directory. One occurrence per approved page/URL.
  const editorialExceptions={"/fr/outils-ia/analyse-donnees/notfair/":{"https://notfair.co/":1},"/fr/outils-ia/outils-seo-ia/akii/":{"https://github.com/akii-technologies-ltd/akii-seo-ai-search-optimizer":1},"/fr/outils-ia/outils-ia-vente/revenue-scout/":{"https://revenuescout.ai/":1},"/fr/outils-ia/creation-publicitaire-ia/admakeai/":{"https://admakeai.com/":1},"/fr/outils-ia/outils-video-ia/imgai/":{"https://imgai.ai/":1},"/fr/outils-ia/crm-automatisation-vente/technovier-crm/":{"https://technovier.com/crm":1},"/fr/outils-ia/outils-ia-vente/questry-ai/":{"https://questry.ai/en/ai-sdr":1},"/fr/outils-ia/outils-ia-ecommerce/ironfeed/":{"https://ironfeed.app/":1},"/fr/outils-ia/assistants-ia/xiaolan-blue/":{"https://bluedoai.com/legal/product-overview-en/":1}};
  function qualifyOutboundLinks(){
    const remaining=new Map(Object.entries(Object.hasOwn(editorialExceptions,location.pathname)?editorialExceptions[location.pathname]:{}));
    for(const anchor of document.querySelectorAll('a[href],area[href]')){
      try{const href=anchor.getAttribute('href'),u=new URL(href,document.baseURI);if(!['http:','https:'].includes(u.protocol)||['sellbetterai.com','www.sellbetterai.com',location.hostname].includes(u.hostname.toLowerCase().replace(/\.$/,'')))continue;
        anchor.relList.remove('dofollow');
        const follow=(remaining.get(href)||0)>0&&!anchor.relList.contains('sponsored')&&!anchor.relList.contains('ugc');
        if(follow){remaining.set(href,remaining.get(href)-1);anchor.relList.remove('nofollow');}else anchor.relList.add('nofollow');
      }catch{}
    }
  }
  qualifyOutboundLinks();
  new MutationObserver(qualifyOutboundLinks).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
});

// Search works on static HTML and never sends the query to a third party.
document.addEventListener('DOMContentLoaded',()=>{
 const list=document.getElementById('fr-search-results'), input=document.getElementById('query');
 if(!list||!input)return;
 const q=new URLSearchParams(location.search).get('query')||'';
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 input.value=q;
 const apply=()=>{const terms=normalize(input.value).split(/\s+/).filter(Boolean);let n=0;for(const entry of list.querySelectorAll('[data-search-entry]')){const text=normalize(entry.dataset.searchText);entry.hidden=!terms.every(term=>text.includes(term));if(!entry.hidden)n++;}document.getElementById('fr-search-status').textContent=n+' résultat'+(n===1?'':'s');document.getElementById('fr-search-empty').hidden=n!==0;};
 input.addEventListener('input',apply);apply();
});
