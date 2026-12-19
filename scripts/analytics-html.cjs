// Inject the shared production-only Google tag controller into every public HTML document.
const snippet = '<link rel="stylesheet" href="/assets/css/analytics-consent.css?v=20261219">\n<script src="/assets/js/analytics-consent.js?v=20261219" data-google-tag-id="GTM-5XN5VJCC"></script>';
function integrateAnalytics(file, html) {
  // Google Search Console verification is not a visitor-facing HTML document.
  if (/^google[a-f0-9]+\.html$/i.test(file)) return html;
  const head = /<head(?:\s[^>]*)?>/i;
  if (!head.test(html)) throw new Error('Public document is missing head: ' + file);
  const scripts = [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)].map(m=>m[0]);
  if (scripts.some(s => /googletagmanager\.com\/(?:gtm\.js|gtag\/js)|\bgtag\s*\(\s*['"]config['"]|data-google-tag-id|analytics-consent\.js/i.test(s))) {
    throw new Error('Existing Google tag or analytics loader in ' + file);
  }
  return html.replace(head, m => m + '\n' + snippet + '\n');
}
module.exports = {integrateAnalytics, snippet};
