# Cloudflare production deployment and rollback

## Active infrastructure

- Hostinger remains the domain registrar. Cloudflare Free is authoritative for DNS using fiona.ns.cloudflare.com and leif.ns.cloudflare.com. The previous registrar delegation was ns1.dns-parking.com and ns2.dns-parking.com. A Hostinger zone export was saved before the change, and the registry had no DS record at cutover.
- Cloudflare Universal SSL covers the apex and first-level subdomains. The zone uses Full (strict) and Always Use HTTPS.
- The Worker   sellbetterai serves   sellbetterai.com/* through a Cloudflare Worker Route. The GitHub Pages A and AAAA targets remain proxied as the fail-open origin. The proxied www CNAME has a permanent redirect to the apex which preserves path and query.
- AI Crawl Control is available on the active zone. Search crawlers and user-facing agents are allowed. Bot Preference Sync is off so Cloudflare does not prepend rules to the site's robots.txt.
- The staging Worker is isolated at https://sellbetterai-preview.seosila8.workers.dev/ and sends noindex.

## Release and verification

A qualifying push to main runs the production GitHub Actions workflow. It builds the allowlisted static assets, validates routing and the original tools, uploads a Worker version and promotes only that version. It then audits each sitemap URL, crawl and indexability signals, redirect behavior and a missing page. The workflow never changes DNS or the Worker Route.

The repository variable CLOUDFLARE_PRODUCTION_ENABLED controls automatic releases. The deployment credential is an encrypted environment secret in sellbetterai-cloudflare-production, with deployment access restricted to main. The temporary staging credential was revoked after validation.

Use the workflow's audit mode to recheck the live site without publishing. For a live smoke test, confirm the homepages, tool search, calculator, both forms, and www and HTTP redirects. Confirm separately that any authorized form test reached the intended inbox.

## Rollback

For a code or asset regression, roll back the production Worker to the last good version in Cloudflare. Confirm the standard smoke checks and run audit mode against the corresponding source revision where available.

If the Worker must be bypassed, remove or disable the apex Worker Route and keep the GitHub Pages origin records. Verify that HTTPS reaches GitHub Pages at the apex. If the Cloudflare proxy must also be bypassed, restore DNS-only for the preserved GitHub Pages records and verify the HTTPS www-to-apex redirect served by GitHub Pages. Restore the registrar nameservers only if Cloudflare DNS itself must be withdrawn, using the pre-cutover zone export and a compatible DNSSEC state.
