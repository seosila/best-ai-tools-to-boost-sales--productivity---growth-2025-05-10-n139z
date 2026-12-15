# Cloudflare Workers migration — preview only

This branch is a staging preparation, not a DNS cutover. The existing GitHub Pages site and all canonical URLs remain unchanged.

## Configure a preview Worker

1. In Cloudflare Workers & Pages, create/connect a Worker to the GitHub repository, branch `feature/cloudflare-workers-preview`. Set the Worker name to `sellbetterai-preview` (must match Wrangler config). Keep the root directory at repository root.
2. Build command: `node scripts/build-cloudflare.cjs && node scripts/test-cloudflare.mjs`.
3. Deploy command: `npx --yes wrangler@4 deploy`. No custom domains or routes. Use the Worker dev hostname only. Do not select paid features.
4. Confirm the deployment and check the actual dev URL. Every preview response includes X-Robots-Tag: noindex. Existing canonical tags continue to identify the production domain.

## Why this configuration

Cloudflare's default HTML routing can remove .html extensions. This preview disables automatic HTML handling and serves exact files, maps trailing-slash paths to directory index.html files, and redirects existing directory paths without their final slash. Unknown paths return 404, never the homepage. No production content changes. The build uses tracked public file allowlisting rather than uploading the full repository. Preview invokes the Worker for every request so it can reliably add noindex.

## Local validation

Run:
```sh
node scripts/build-cloudflare.cjs
node scripts/test-cloudflare.mjs
npx --yes wrangler@4 dev
```
The mock checks every canonical sitemap URL, exact file mapping, no redirects for canonical URLs, selected 404s, private build/source exclusions, query handling, HEAD and preview noindex. This is not a real Cloudflare deployment test.

## Live preview acceptance

- Request all 268 current sitemap paths at the dev hostname without following redirects; require 200 and preserved canonical/hreflang pointing to production. Verify noindex response headers, links, CSS/images and mobile layout. Check unknown URLs return 404.
- Verify calculator formulas and controls, directory search, language switching, CSV and sitemap downloads. Check Formspree configuration without sending unwanted live messages.
- Confirm static asset limits and Worker free-tier request usage. Preview uses worker-first routing; production should switch to asset-first where possible. With html_handling none, directory index mapping still invokes a Worker. Monitor the free-tier invocation limit.

## Production promotion and rollback — separate step

Do not merge or deploy this preview configuration to the production domain unchanged: the preview worker always adds noindex.

After successful preview testing, prepare a production configuration and handler without preview noindex for sellbetterai.com, use asset-first routing where possible, and disable the production workers.dev endpoint or protect it against indexing. Confirm no production URL has X-Robots-Tag: noindex before cutover. Keep preview separate. Back up the current authoritative DNS records (including MX/TXT/verification records), registrar nameservers and DNSSEC/DS settings; check existing www/apex behavior. Verify Cloudflare zone, SSL, and intended custom-domain ownership. Only then attach the domain and change DNS if necessary, preserving Hostinger registration and existing email settings. Keep the GitHub Pages origin available for rollback. Recheck all 268 URLs and canonical/hreflang, robots, forms, bot access, AI Crawl Control and SSL after cutover.

Official references:
- https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/
- https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
- https://developers.cloudflare.com/workers/ci-cd/builds/
