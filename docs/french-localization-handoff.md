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
- Actual browser/mobile interaction, copy/reset, full repository production test suite, crawl and live staging are **not yet tested**.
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

Added seven remaining French tools (CPM, CPC, conversion rate, CPA, ROAS, marketing ROI, AI prompt generator) and all 12 cards in the French hub. Shared runtimes keep formulas unchanged, use fr-FR formatting and French status/copy labels. Prompt templates and tone/format values are in French. EUR is preselected and ROAS uses an illustrative, editable VAT input. `node scripts/test-french-tools-wave2.cjs` covers CPM/ROAS formula fixtures, all seven prompt templates, and all 15 performance calculator modes in mocked DOM. Real browser and full repository tests remain pending. No production or indexability changes.
