// Refresh the verified HTML fallback counts from the canonical locale sitemaps.
(() => {
  const articles = document.querySelector('[data-about-stat="articles"]');
  const tools = document.querySelector('[data-about-stat="tools"]');
  if (!articles || !tools || !window.fetch) return;
  const editions = [
    {sitemap:'/sitemap.xml',articles:/^\/blog\/[^/]+\.html$/,tools:/^\/free-tools\/[^/]+\/$/},
    {sitemap:'/de/sitemap.xml',articles:/^\/de\/ratgeber\/[^/]+\/$/,tools:/^\/de\/kostenlose-tools\/[^/]+\/$/},
    {sitemap:'/fr/sitemap.xml',articles:/^\/fr\/guides\/[^/]+\/$/,tools:/^\/fr\/outils-gratuits\/[^/]+\/$/}
  ];
  async function count(edition) {
    const response = await fetch(edition.sitemap);
    if (!response.ok) throw new Error('Sitemap unavailable');
    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('Invalid sitemap');
    const paths = new Set([...xml.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9','loc')]
      .map(node => new URL(node.textContent.trim(), location.origin))
      .filter(url => url.origin === 'https://sellbetterai.com')
      .map(url => url.pathname));
    const a = [...paths].filter(path => edition.articles.test(path)).length;
    const t = [...paths].filter(path => edition.tools.test(path)).length;
    if (!a || !t) throw new Error('Unexpected empty sitemap count');
    return {a,t};
  }
  Promise.all(editions.map(count)).then(counts => {
    const format = new Intl.NumberFormat(document.documentElement.lang);
    articles.textContent = format.format(counts.reduce((sum,c) => sum+c.a,0));
    // A marketing tool is counted once; use the current edition's verified count.
    const index = ['en','de','fr'].indexOf(document.documentElement.lang);
    tools.textContent = format.format(counts[Math.max(0,index)].t);
  }).catch(() => { /* Keep verified HTML fallback counts if any sitemap cannot load. */ });
})();
