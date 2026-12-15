document.addEventListener("DOMContentLoaded", () => {
  // Legacy GitHub Pages fallback; Cloudflare builds static links into the HTML.
  for(const container of document.querySelectorAll('.sb-desktop-nav,.sb-mobile-menu,.sb-footer nav')){
    const ref=container.querySelector('a[href="/de/tool-einreichen/"]');if(!ref||container.querySelector('a[href="/de/werben/"]'))continue;
    const a=document.createElement('a');a.href='/de/werben/';a.textContent='Werben';ref.before(a);
  }
  // Apply the same outbound policy to the GitHub Pages fallback and dynamic links.
  function qualifyLink(a){
    if(!a.matches?.('a[href],area[href]'))return;
    try{const u=new URL(a.getAttribute('href'),document.baseURI);const host=u.hostname.toLowerCase().replace(/\.$/,'');
      if(['http:','https:'].includes(u.protocol)&&!['sellbetterai.com','www.sellbetterai.com',location.hostname].includes(host)){
        a.relList.remove('dofollow');a.relList.add('nofollow');
      }
    }catch{}
  }
  function qualifyTree(node){if(node.nodeType!==1)return;qualifyLink(node);for(const a of node.querySelectorAll('a[href],area[href]'))qualifyLink(a);}
  qualifyTree(document.documentElement);
  new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')qualifyLink(r.target);else for(const node of r.addedNodes)qualifyTree(node);}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});


  // Keep the research resource available in legacy footers without duplicating static links.
  for (const nav of document.querySelectorAll('.sb-footer nav')) {
    const reference = nav.querySelector('a[href="/de/ratgeber/"]');
    if (!reference || nav.querySelector('a[href="/de/ratgeber/ki-tools-preisstudie-2026/"]')) continue;
    const link = document.createElement('a');
    link.href = "/de/ratgeber/ki-tools-preisstudie-2026/";
    link.textContent = "KI-Tools Preisstudie 2026";
    reference.insertAdjacentElement('afterend', link);
  }

  // Free Tools navigation: new pages already include a static copy.
  const freeToolsURL = "/de/kostenlose-tools/";
  for (const container of document.querySelectorAll('.sb-desktop-nav, .sb-mobile-menu, .sb-footer nav')) {
    if (container.querySelector('a[href="' + freeToolsURL + '"]')) continue;
    const reference = container.querySelector('a[href="/de/ratgeber/"]');
    if (!reference && container.matches('.sb-footer nav')) continue;
    const link = document.createElement('a');
    link.href = freeToolsURL;
    link.textContent = "Gratis-Tools";
    link.dataset.freeToolsNav = 'true';
    container.insertBefore(link, reference || container.querySelector('a.sb-button'));
  }

  const button = document.querySelector(".sb-menu-button"), menu = document.getElementById("mobile-menu");
  const open = state => { if (!button || !menu) return; button.setAttribute("aria-expanded", String(state)); button.setAttribute("aria-label", state ? "Menü schließen" : "Menü öffnen"); menu.hidden = !state; };
  if(button && menu) {
    button.addEventListener("click", () => open(button.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", e => { if(e.target.closest("a")) open(false); });
    document.addEventListener("keydown", e => { if(e.key === "Escape") open(false); });
    window.addEventListener("resize", () => { if(window.innerWidth > 1390) open(false); });
  }
  for(const form of document.querySelectorAll("form[data-sb-form]")){
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const status = form.querySelector(".sb-form-status"), submit = form.querySelector('button[type="submit"]');
      if(!form.reportValidity()) return;
      submit.disabled = true; status.textContent = "Ihre Nachricht wird gesendet …";
      try {
        const res = await fetch(form.action,{method:"POST",body:new FormData(form),headers:{"Accept":"application/json"}});
        if(!res.ok) throw new Error("Form error");
        status.textContent = "Vielen Dank! Ihre Nachricht wurde erfolgreich gesendet."; form.reset();
      } catch(err) {status.textContent = "Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut."; }
      finally {submit.disabled = false;}
    });
  }
  const data = document.querySelector("#de-search-data");
  if(data) {
    const results = document.querySelector("#search-results"), summary = document.querySelector("#search-summary"), input=document.querySelector("#query");
    const q = new URLSearchParams(location.search).get("query") || "";
    input.value = q;
    const normalize = s => s.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss");
    const words = normalize(q.trim()).split(/\s+/).filter(Boolean);
    const matches=JSON.parse(data.textContent).filter(t=>words.every(w=>normalize([t.name,t.category,t.description,t.search].join(" ")).includes(w)));
    summary.textContent = matches.length + (matches.length===1?" Tool gefunden":" Tools gefunden") + (q?" für „"+q+"“":"") + ".";
    if(!matches.length){const p=document.createElement("p");p.textContent="Versuchen Sie einen anderen Suchbegriff, etwa SEO oder CRM.";results.append(p);}
    for(const t of matches){
      const a=document.createElement("a");a.className="sb-tool-list-card";a.href=t.url;
      const frame=document.createElement("span");frame.className="tool-logo-frame";
      const img=document.createElement("img");img.src=t.logo;img.alt="Logo von "+t.name;img.width=48;img.height=48;img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove());
      const fallback=document.createElement("span");fallback.className="tool-logo-fallback";fallback.textContent=t.name;
      frame.append(img,fallback);
      const copy=document.createElement("div");copy.className="sb-tool-list-card__copy";
      const h=document.createElement("h3");h.textContent=t.name;
      const d=document.createElement("span");d.className="sb-tool-list-card__description";d.textContent=t.category+" · "+t.description;
      copy.append(h,d);const arrow=document.createElement("span");arrow.className="sb-tool-list-card__arrow";arrow.setAttribute("aria-hidden","true");arrow.textContent="→";a.append(frame,copy,arrow);results.append(a);
    }
  }
});
