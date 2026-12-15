# SellBetterAI production cutover

## Current state

- The public site is served by GitHub Pages. Hostinger still delegates to ns1.dns-parking.com and ns2.dns-parking.com.
- Cloudflare Free has a pending sellbetterai.com zone. The GitHub Pages A, AAAA and www CNAME records are DNS-only, and the GitHub verification TXT record is present. The Hostinger apex ALIAS is represented by the equivalent GitHub Pages address records in Cloudflare.
- Cloudflare SSL/TLS is set to Full (strict). Confirm the edge certificate for the apex and www once the zone is active. The staging HTTPS certificate does not establish production certificate readiness.
- AI onboarding preserves access for Search, Agents and Training. Bot Preference Sync and site-insight sharing were disabled in the onboarding form. AI Crawl Control requires zone activation before live policies can be verified.
- Staging remains isolated on sellbetterai-preview.seosila8.workers.dev. The production configuration disables workers.dev and Preview URLs, and deliberately contains no routes. The temporary GitHub environment secret was removed after testing.

## Cutover order

1. Export current Hostinger DNS and record the registrar delegation and DNSSEC/DS status. Compare the export with the pending Cloudflare zone, including any mail and verification records. Keep GitHub Pages and its custom-domain configuration available for rollback.
2. At the planned cutover, update the registrar delegation to the two Cloudflare nameservers shown in the zone. They were fiona.ns.cloudflare.com and leif.ns.cloudflare.com when the zone was prepared. Keep the GitHub Pages records DNS-only while checking delegation, apex/www and HTTPS.
3. Run the existing public asset build and deploy the production Worker with the separate configuration. Add the apex Custom Domain only after the zone and certificate are ready and after checking any conflicting DNS records. Keep the staging Worker and its configuration separate.

      node scripts/build-cloudflare.cjs
   npx --yes wrangler@4 deploy --config wrangler.production.jsonc
   
4. Preserve the existing HTTPS www-to-apex redirect, including path and query. Verify HTTP-to-HTTPS behavior and valid certificates on both names. Validate all 268 canonical URLs against the active production hostname, including both sitemaps, canonical/hreflang, robots.txt, llms.txt, response headers, missing URLs and representative interactive pages. Confirm no sitewide X-Robots-Tag noindex is present. Send live form tests only when authorized.
5. Check AI Crawl Control on the active proxied zone and confirm that AI search and user-facing agents are allowed. Preserve the site's existing robots.txt and review crawler activity before changing training preferences.

## Rollback

If production checks fail, detach the Worker domain and restore the preserved DNS-only GitHub Pages records in Cloudflare. Verify apex, www, HTTPS and the affected URLs. Registrar rollback is separate and requires the original nameservers and compatible DNSSEC state. Keep the isolated preview available for investigation.
