document.addEventListener('DOMContentLoaded', function () {
  // Legacy GitHub Pages fallback; Cloudflare builds static links into the HTML.
  for(const container of document.querySelectorAll('.sb-desktop-nav,.sb-mobile-menu,.sb-footer nav')){
    const ref=container.querySelector('a[href="/submit.html"]');if(!ref||container.querySelector('a[href="/advertise/"]'))continue;
    const a=document.createElement('a');a.href='/advertise/';a.textContent='Advertise';ref.before(a);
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
    const reference = nav.querySelector('a[href="/blog/"]');
    if (!reference || nav.querySelector('a[href="/blog/ai-tools-pricing-report-2026.html"]')) continue;
    const link = document.createElement('a');
    link.href = "/blog/ai-tools-pricing-report-2026.html";
    link.textContent = "AI Tools Pricing Report 2026";
    reference.insertAdjacentElement('afterend', link);
  }

  // Free Tools navigation: new pages already include a static copy.
  const freeToolsURL = "/free-tools/";
  for (const container of document.querySelectorAll('.sb-desktop-nav, .sb-mobile-menu, .sb-footer nav')) {
    if (container.querySelector('a[href="' + freeToolsURL + '"]')) continue;
    const reference = container.querySelector('a[href="/blog/"]');
    if (!reference && container.matches('.sb-footer nav')) continue;
    const link = document.createElement('a');
    link.href = freeToolsURL;
    link.textContent = "Free Tools";
    link.dataset.freeToolsNav = 'true';
    container.insertBefore(link, reference || container.querySelector('a.sb-button'));
  }

    const menuButton = document.querySelector('.sb-menu-button');
    const mobileMenu = document.getElementById('mobile-menu');

    if (!menuButton || !mobileMenu) return;

    function setMenuOpen(isOpen) {
        menuButton.setAttribute('aria-expanded', String(isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        mobileMenu.hidden = !isOpen;
    }

    menuButton.addEventListener('click', function () {
        setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    mobileMenu.addEventListener('click', function (event) {
        if (event.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setMenuOpen(false);
    });

    window.addEventListener('resize', function () {
        if (window.innerWidth > 1390) setMenuOpen(false);
    });


    // Add BreadcrumbList structured data from the breadcrumb navigation users can see.
    // Keep the markup synchronized with the page's existing breadcrumb labels and links.
    const breadcrumbNav = document.querySelector('nav[aria-label="Breadcrumb"]');
    if (breadcrumbNav && !document.querySelector('script[data-generated-breadcrumb-schema]')) {
        const entries = [];
        const parts = Array.from(breadcrumbNav.children);
        parts.forEach(function (part) {
            if (part.matches('a')) {
                const name = part.textContent.trim();
                const href = part.getAttribute('href');
                if (name && href) {
                    entries.push({
                        '@type': 'ListItem',
                        position: entries.length + 1,
                        name: name,
                        item: new URL(href, window.location.href).href
                    });
                }
            } else if (part.matches('span') && part.getAttribute('aria-hidden') !== 'true') {
                const name = part.textContent.trim();
                if (name) {
                    const item = {
                        '@type': 'ListItem',
                        position: entries.length + 1,
                        name: name
                    };
                    entries.push(item);
                }
            }
        });

        if (entries.length >= 2) {
            const schema = document.createElement('script');
            schema.type = 'application/ld+json';
            schema.setAttribute('data-generated-breadcrumb-schema', 'true');
            schema.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: entries
            });
            document.head.appendChild(schema);
        }
    }

});