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
  for(const anchor of document.querySelectorAll('a[href],area[href]')){
    try{const u=new URL(anchor.getAttribute('href'),document.baseURI);if(['http:','https:'].includes(u.protocol)&&!['sellbetterai.com','www.sellbetterai.com',location.hostname].includes(u.hostname.toLowerCase().replace(/\.$/,''))){anchor.relList.remove('dofollow');anchor.relList.add('nofollow');}}catch{}
  }
});
