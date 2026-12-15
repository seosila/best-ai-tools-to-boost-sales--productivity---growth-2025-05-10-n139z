document.addEventListener('DOMContentLoaded', function () {
  // Legacy GitHub Pages fallback; Cloudflare builds static links into the HTML.
  for(const container of document.querySelectorAll('.sb-desktop-nav,.sb-mobile-menu,.sb-footer nav')){
    const ref=container.querySelector('a[href="/submit.html"]');if(!ref||container.querySelector('a[href="/advertise/"]'))continue;
    const a=document.createElement('a');a.href='/advertise/';a.textContent='Advertise';ref.before(a);
  }
  // Exact page/URL/count exceptions; synchronized with scripts/editorial-link-exceptions.json.
  const editorialExceptions = {"/blog/ga4-vs-mixpanel-vs-amplitude.html":{"https://support.google.com/analytics/answer/10089681?hl=en":1},"/blog/geo-vs-seo-vs-aeo.html":{"https://developers.google.com/search/docs/fundamentals/ai-optimization-guide":2,"https://developers.google.com/search/blog/2026/12/the-ai-search-conversation":1,"https://developers.google.com/search/docs/essentials":1,"https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt":1},"/blog/how-to-track-brand-visibility-in-chatgpt.html":{"https://developers.openai.com/api/docs/bots":2,"https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt":1,"https://developers.google.com/search/docs/fundamentals/ai-optimization-guide":1},"/blog/screaming-frog-alternatives.html":{"https://support.google.com/webmasters/answer/9012289":1},"/blog/surfer-seo-alternatives.html":{"https://developers.google.com/search/docs/fundamentals/creating-helpful-content":1},"/tools/analytics-and-insights/notfair/":{"https://notfair.co/":1},"/tools/seo-ai-tools/akii/":{"https://github.com/akii-technologies-ltd/akii-seo-ai-search-optimizer":1},"/tools/sales-ai-tools/revenue-scout/":{"https://revenuescout.ai/":1},"/tools/ad-copy-and-creatives-generators/admakeai/":{"https://admakeai.com/":1},"/tools/video-ai-tools/imgai/":{"https://imgai.ai/":1},"/tools/ai-crms-and-assistants/technovier-crm/":{"https://technovier.com/crm":1},"/tools/sales-ai-tools/questry-ai/":{"https://questry.ai/en/ai-sdr":1},"/tools/ecommerce-ai-tools/ironfeed/":{"https://ironfeed.app/":1},"/tools/sales-ai-tools/revenuebase/":{"https://revenuebase.ai/companies/lookalikes":1},"/tools/chatbots-and-virtual-agents/xiaolan-blue/":{"https://bluedoai.com/legal/product-overview-en/":1}};
  function qualifyOutboundLinks(){
    const remaining=new Map(Object.entries(Object.hasOwn(editorialExceptions,location.pathname)?editorialExceptions[location.pathname]:{}));
    for(const a of document.querySelectorAll('a[href],area[href]')){
      try{const href=a.getAttribute('href'),u=new URL(href,document.baseURI);const host=u.hostname.toLowerCase().replace(/\.$/,'');
        if(!['http:','https:'].includes(u.protocol)||['sellbetterai.com','www.sellbetterai.com',location.hostname].includes(host))continue;
        a.relList.remove('dofollow');
        const follow=(remaining.get(href)||0)>0&&!a.relList.contains('sponsored')&&!a.relList.contains('ugc');
        if(follow){remaining.set(href,remaining.get(href)-1);a.relList.remove('nofollow');}
        else a.relList.add('nofollow');
      }catch{}
    }
  }
  qualifyOutboundLinks();
  new MutationObserver(qualifyOutboundLinks).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});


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
