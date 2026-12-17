# French localization — handoff (17 Dec 2026)

## Baseline from main before this branch

Sitemaps `sitemap.xml` and `de/sitemap.xml` contain **149 URLs each, 298 total**. These are repository sitemap entries, not a claim of indexation or current HTTP availability.

| Item | EN | DE |
|---|---:|---:|
| Product profiles | 68 | 68 |
| Editorial guides/hubs | 41 | 41 |
| Free tools (excluding hubs) | 12 | 12 |
| Sitemap URLs | 149 | 149 |

The existing README's 7-tool and 288-URL snapshot predates the latest tools. Do not copy its counts into new locale content. Production publishes from main only; this feature branch does not publish. No sitemap, robots, llms.txt, canonical EN/DE HTML, or existing link policy was changed.

## Tool pairs and planned FR URL map

All EN paths start with `/free-tools/`, DE paths with `/de/kostenlose-tools/`, and proposed FR paths with `/fr/outils-gratuits/`.

| EN slug | DE slug | FR slug (proposed until final review) | Status |
|---|---|---|---|
| cpm-calculator | tkp-rechner | calculateur-cpm | Branch draft |
| cpc-calculator | cpc-rechner | calculateur-cpc | Branch draft |
| conversion-rate-calculator | conversion-rate-rechner | calculateur-taux-conversion | Branch draft |
| cpa-calculator | cpa-rechner | calculateur-cpa | Branch draft |
| roas-calculator | roas-rechner | calculateur-roas | Branch draft |
| marketing-roi-calculator | marketing-roi-rechner | calculateur-roi-marketing | Branch draft |
| ai-prompt-generator | ki-prompt-generator | generateur-prompts-ia | Branch draft |
| ctr-calculator | ctr-rechner | calculateur-ctr | Branch draft |
| cost-per-lead-calculator | cpl-rechner | calculateur-cpl | Branch draft |
| cac-calculator | cac-rechner | calculateur-cac | Branch draft |
| utm-builder | utm-generator | generateur-utm | Branch draft |
| ecommerce-profit-margin-calculator | e-commerce-gewinnmargen-rechner | calculateur-marge-ecommerce | Branch draft |

French terminological distinction: **taux de marge** = gross product margin / product cost; **taux de marque** = gross product margin / discounted ex-tax revenue. Contribution margin includes the entered variable charges; it is not net profit. The same browser-side mathematical functions are reused, with French UI strings, locale formatting and EUR preselection.

## Keyword decisions from the two Planner rounds (FR)
- Start with the existing margin tool; seed cluster: calculer marge brute, calculer taux de marge, calculateur taux de marge, calculateur marge commerciale. The research returned rounded 5,000/month estimates for these terms; do not sum overlapping variants. Validate current FR organic result pages before adding separate landing pages.
- The existing ROAS page already covers break-even ROAS, target ROAS and maximum CPA. Preserve it; do not make competing duplicate pages.
- The existing margin tool covers markup and discount/variable-cost effects. Consider whether a reverse selling-price calculator or fixed-cost break-even calculator is a distinct intent; FR calculer seuil de rentabilité has a rounded 5,000/month signal.
- Platform fees / eBay / Shopify / Amazon / Etsy candidates remain subject to organic SERP gap and fees-source validation. Do not hard-code current fee rates without verification.
- Google Ads competition is not organic SEO difficulty.

## Branch changes and checks

- All twelve localized draft tool pages and the French free-tools hub; French menu script; all three shared calculator runtimes support FR messages and number formatting. Existing EN and DE formula paths preserved.
- Local Node test `node scripts/test-french-tools.cjs` passed formula fixtures, zero/invalid inputs, UTM URL encoding and mocked French rendering (margin 42,00 €, CTR 1,5 %, CPL 5,00 €, CAC 100,00 €, UTM output). `node --check fr/assets/site-fr.js` passed. Internal HTML link targets in the six pages matched either an existing source sitemap or the draft route set.
- Chromium browser/mobile QA completed: 39/39 page/viewport checks passed (1440×900, 390×844, 320×700), including calculation, copy/reset, invalid input, mode changes, mobile menu, UTM CSV export, no horizontal overflow, no local resource or console JS errors. Full production test suite, visual screenshot review, crawl and live staging remain pending.
- Drafts intentionally use noindex/nofollow and are not in the live EN/DE hreflang, sitemaps or llms.txt; the current static build allowlist excludes `fr/`. Keep that deployment gate until the preview/release plan is approved. Temporary FR shell points to available EN/DE sections explicitly; no links to untranslated FR routes.
- GSC baseline could not be collected through OpenSEO: its SellBetterAI project returned not_connected. No metrics were fabricated.

## Next session — continue without rebuilding the work
1. Retrieve GSC baseline through the user's working GSC integration, or connect the OpenSEO property when approved.
2. All twelve tool pages are drafted. Review native French copy; verify accessibility, copy/reset, real-browser locale and responsive layout; migrate FR shell to real FR routes as they become available.
3. Build the full EN → DE → FR URL map by verifying existing hreflang pairs; localize FR home, directory/category pages, profiles, guides, search and filters, contact and commercial/legal pages. Preserve EN/DE.
4. Validate FR SERPs and narrow keyword map first before approving any new standalone calculator.
5. Update build/preview workflow for isolated FR QA; remove temporary noindex only for complete pages upon approval. Add reciprocal hreflang, FR sitemap, robots, llms, schema, internal links and localized metadata. Update CI/production audit to use FR sitemap too.
6. Run all old tests + French tests, inspect browser desktop/mobile and preview, confirm all canonical URL responses, submit PR for approval and only then publish from main.

**Do not merge this draft as-is.** It is an initial implementation, not a complete French edition.

## Wave two completed

Added seven remaining French tools (CPM, CPC, conversion rate, CPA, ROAS, marketing ROI, AI prompt generator) and all 12 cards in the French hub. Shared runtimes keep formulas unchanged, use fr-FR formatting and French status/copy labels. Prompt templates and tone/format values are in French. EUR is preselected and ROAS uses an illustrative, editable VAT input. `node scripts/test-french-tools-wave2.cjs` covers CPM/ROAS formula fixtures, all seven prompt templates, and all 15 performance calculator modes in mocked DOM. Real Chromium tests passed as documented below; full repository tests remain pending. No production or indexability changes.

## Real browser QA — 17 Dec 2026

- Successful [GitHub Actions run #2](https://github.com/seosila/best-ai-tools-to-boost-sales--productivity---growth-2025-05-10-n139z/actions/runs/50034639088), tested commit `fb5685c2c3f6bf009035bc7865aaae6e6f3427b0`.
- 13 pages × 3 viewport sizes = **39/39 passed**: desktop 1440×900, mobile 390×844, narrow mobile 320×700. Playwright drove actual headless Chromium on the runner, serving the branch over localhost. No production deployment or external network requests from test pages.
- Examples verified: margin 42,00 €, CTR 1,5 %, CPL 5,00 €, CAC 100,00 €, CPM 5,00 €, CPC 0,50 €, conversion 3 %, CPA 20,00 €, break-even ROAS 2,03×, ROI 200 %, French prompt, UTM URL and downloadable CSV. Checked all mode controls, invalid inputs, reset, clipboard, mobile menu, hub links, French lang and one H1, no horizontal overflow or JavaScript/local-resource errors.
- Screenshots and JSON report are available as the `french-browser-qa` artifact of run #2 through 24 Dec 2026. Individual screenshots not manually reviewed in this session; no physical-device/Safari/Firefox QA claimed.
- Workflow only runs the French feature branch; main/Cloudflare unchanged. Next: French home/navigation, directory and content localization; then reciprocal hreflang, sitemap and release QA.

## Wave three — French site shell and catalog

- Added French home, AI directory, 18 French category pages and a static search page: 21 new HTML pages, 34 French HTML pages total. Updated all 13 existing French free-tool pages to link to the French home, catalog and categories.
- Search contains 98 entries: 12 free tools, 18 categories, 68 profile links derived from EN sitemap. Profiles remain in English with explicit EN indication, and guides, contact, commercial and legal links explicitly point to available EN pages. These categories are a draft, not a fully localized catalog.
- Shared CSS and original EN/DE files remain unchanged. All new pages use noindex/nofollow and future self-canonical. No release sitemap, reciprocal hreflang, or build allowlist changes.
- Static comparison against EN/DE sitemaps and FR route list: no unresolved page links or duplicate H1s. Browser suite extended to 34 routes × 3 sizes (102 checks) including navigation, category links, search form/query, live search and no-result state. Actual run outcome to be recorded after execution.
- Next: translate 68 actual profiles, guide hub and articles, commercial/legal/contact pages, replace fallbacks, preserve source data and link policy, then final SEO/GEO/AEO and release checks.

### Wave three browser QA result

- Successful [GitHub Actions run](https://github.com/seosila/best-ai-tools-to-boost-sales--productivity---growth-2025-05-10-n139z/actions/runs/50036178426), tested commit `f93363270a687d4861fc02b19d5501d653b30052`: **102/102 passed** across 34 pages and three real Chromium viewport sizes. Regression-tested all existing calculators; tested home query submission, 98-entry live search (case/accent normalization, zero results), all 18 categories, consistent navigation, mobile menu, each local link's presence, one H1, FR language, no horizontal overflow or local resource/JS failures.
- Screenshots and JSON report were uploaded. Local executor startup failed, so individual visual inspection was not performed. No live Cloudflare deployment, production regression suite or physical device/other browser checks were done.
- `docs/french-profile-url-map.md` records 68 unique EN/DE sitemap slug matches and proposed FR profile routes; verify actual source reciprocal hreflang and each profile before localization. Draft remains gated from production.

## Wave four — first 28 French product profiles

- 28 localized profile pages added, based on repository EN/DE source profiles and vendor sources already documented there; 62 FR HTML pages total. Source EN/DE hreflang confirmed reciprocally for all 28 pairs. Original logos and official destinations retained, French metadata, semantic summary, usage, pricing, caveats, practical evaluation, sources, breadcrumbs and WebPage/Thing schema. Historical prices explicitly attributed to source checks, not re-verified or independent tests. All selected profiles use default static nofollow links as well as existing FR runtime policy. The 9 goodwill link exceptions are not part of this batch.
- Homepage's 8 featured profiles now all link to French. Catalog/category/search cards updated to French routes for existing drafts and retain explicit EN fallback elsewhere. Search has 98 entries; 28 localized profiles, 40 pending.
- No production/main modifications, no FR sitemap, reciprocal FR hreflang or publish gate change. Browser suite extended to 62 pages × 3 widths; result pending. Source URL map identifies completion status; remaining profiles and guides, service/legal pages, final editorial review, full SEO and live release checks still pending.

### Wave four QA

Run 50038843767, commit e1b76168b1b41b01bce4c5c4b9df8e852db77674: 186/186 real Chromium checks passed across 62 pages at three widths. Browser artifacts stored in GitHub Actions. No live deployment.

## Wave five — all 68 profiles

- Localized the remaining 40 product profiles, for **68/68** profile drafts and 102 FR pages total. Verified reciprocal EN/DE source hreflang for every actual pair; preserved source logo assets, source links, pricing context, editorial disclaimers, localized titles/meta, WebPage/Thing/breadcrumb schema. Pricing remains source-based, not newly checked.
- All profile cards and related product links now target FR. All 98 search entries now target FR. Guides, commercial/legal/contact links remain visibly marked EN until localized.
- Nine goodwill outbound link exceptions mirrored exactly (one approved destination each, other links nofollow). Static markup and FR runtime use the same exact page and URL counts; shared EN/DE build policy unaffected. Integrate exceptions into production build/audit configuration at final FR release.
- No production/main modification; FR still noindex, excluded from production build. Extended Chromium suite to 102 pages × 3 widths including all 68 profile links and exception policy. Final wave test outcome pending.

### Wave five QA — 17 Dec 2026

- Successful [GitHub Actions run 50040086971](https://github.com/seosila/best-ai-tools-to-boost-sales--productivity---growth-2025-05-10-n139z/actions/runs/50040086971), tested commit `6b211b2692601d23a6cb9e24eaf5a4dea110024e`: **306/306 passed** (102 FR pages, desktop 1440 × 900, mobile 390 × 844, narrow 320 × 700), including 68 profiles, all local targets, search, full calculator interactions, menu, no horizontal overflow, no local resource / JS errors and exact nine editorial outbound link exceptions.
- Screenshots and JSON report artifact 17109715307 generated. Individual manual visual review still pending (local Chromium wrapper was present but corresponding binary was missing). No physical device or live production QA claimed.
- Static verification: 68 distinct profile titles/descriptions/canonicals, 68 reciprocal EN/DE source hreflang pairs; all 98 search items point to FR; all 9 exact exceptions present once in markup; all other profile links to external sites are nofollow. No external vendor facts newly verified. All 102 FR pages still noindex and production build gate preserved.
- `docs/french-editorial-service-url-map.md` records 48 verified reciprocal EN/DE pairs (guide hub + 40 articles + 7 service/commercial/legal pages) and proposed French routes. These pages are not yet translated; they are the next task.

## Partial French release — 17 Dec 2026

Owner approved publishing the completed portion before localizing remaining guides. 101 indexable French pages plus the noindex French search page are in the release build. 101 reciprocal EN/DE/FR sets use matching canonical URLs, language switches and x-default EN. FR sitemap + robots + llms updated. Exact nine French editorial link exceptions are included in the static build and live audit. Untranslated articles, contact, commercial and legal pages remain available only in EN/DE; French navigation labels EN fallbacks. Existing EN and DE sitemap URLs and body content remain intact except adding FR language links and alternate metadata to matched pages. Native copy review remains pending; historical vendor pricing has not been reverified. Deployment and audit state will be recorded after confirmation.
