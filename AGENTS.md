# SellBetterAI development rules

## Canonical English template and locale parity (owner-approved)
- English is the canonical source for every page type: home, category, tool profile, contact, advertise, submission, calculators, guides, comparisons and legal pages.
- DE, FR and future locales must use the same component structure, layout, styling, order, imagery/logos, interactions and equivalent editorial content as the corresponding English page. Prefer shared templates/components instead of independently maintained markup. Do not fork layouts by language.
- Localize visible copy, accessible labels, metadata, structured data, date/number formatting and internal URLs. Maintain brand names and source links; language switchers must point to the equivalent locale page. Never substitute an English internal link when a corresponding localized URL exists.
- Keep approved outbound link relations (nofollow by default, only allowlisted exceptions), canonical URLs, reciprocal hreflang, sitemap inclusion and existing SEO/GEO/AEO safeguards intact. Do not invent vendor facts or claim hands-on testing.
- For any new page or structural/content change, update equivalent locales in the same change; check matching semantic DOM, component ordering, asset paths, functionality, localized links, metadata and desktop/mobile rendering. Run existing QA before publishing. Report exceptions explicitly and do not claim parity until verified.
- During the current staged conversion, limit changes to the page types approved by the owner; do not silently change unrelated pages.

## Editorial title consistency (owner-approved)
- Keep only the sidebar Related guides component on guide articles; do not add the duplicate bottom Read next card section.
- When changing an article H1, run `python3 scripts/sync-guide-titles.py --write` to synchronize its localized title-bearing links, guide listings, relevant card summaries, structured lists and existing llms.txt entries across the site. Keep article URLs, language switches and contextual links intact. Run the same command without `--write` to verify consistency before publication.

## New AI tools and category release gate
- Mandatory business-fit gate: approve new products only with a specific, evidence-backed business workflow and audience in sales, marketing/SEO/GEO, e-commerce, customer support or business productivity. AI/API/MCP availability or generic developer usefulness alone does not qualify; hold marginal fit for owner review. Existing listings are not removed without approval. Check official international pricing when regional rates differ; preserve dated regional evidence privately.
- Follow [the new tool publishing rule](docs/new-tool-publishing-rule.md). Maintain `data/category-taxonomy.json` schema v2 with primary assignments in display order, secondary canonical paths and their one-based placement positions, and the localized category base paths. Preserve established profile URLs.
- Run `node scripts/check-category-page-consistency.cjs` before publication; the prior Python command remains a compatibility entrypoint. A failure blocks the release. This static validator complements, not replaces, desktop/mobile browser and profile QA.

## Approved tool profile template (owner-approved)
- Use [the mandatory tool profile template rule](docs/tool-profile-template-rule.md), canonical English ChatGPT profile and shared profile stylesheet for every new tool and every approved profile migration. EN/DE/FR must be built together; preserve existing URLs and verify identical component structure and equivalent meaning.
- Obtain explicit owner decisions on package, Featured placement/duration and link treatment. Default nofollow; qualify compensated links as sponsored/nofollow; independent editorial follow only as an approved exact allowlist exception. Never assume a package alone grants a followed link.
- Run `node scripts/check-profile-template.cjs`; only explicitly grandfathered existing legacy profiles may retain old markup, until migrated. Never add new listings to the legacy list.

## Production SEO release gate
- Build with `node scripts/build-cloudflare.cjs` and run `python3 scripts/audit-seo.py`. Keep localized titles, descriptions, social metadata, structured data, canonical/hreflang, internal links and image attributes valid. `scripts/seo-html.cjs` normalizes production metadata; preserve its rules or migrate them into the source templates deliberately. Fix blocking audit findings before release. Length recommendations and optional relevant article images are not indexing requirements.

## Preferred pricing currencies (owner-approved, 2026-12-30)
- Across all datasets and every pricing collection (including tool profiles, provider research, pricing histories, API/MCP access fees and monitoring reviews), explicitly inspect official country/currency selectors before recording a price. Prefer actual vendor-published USD and EUR offers when available; capture both if offered, with market, source, checked date, billing interval and applicable taxes. Use a different original currency only if no official USD/EUR offer is available for that comparable plan/market scope; document the reason. Never infer vendor prices by converting another currency or by defaulting to the researcher's geolocation. Preserve previously observed regional prices privately as dated evidence; do not present them as the preferred current price. For free trials, quotas, quotes and undisclosed prices, preserve the actual terms rather than inventing amounts.
