# New AI tool publishing rule — SellBetterAI

**Scope:** every new AI software listing, including free, premium and featured submissions. English is the canonical template; DE and FR are required equivalents.

## 1. Intake and editorial approval
- Record product name, official URL, unique slug, short description, primary business use case, pricing model, current vendor documentation / pricing source URLs, date checked, original logo and its provenance, and listing/package status. Record payment confirmation and featured start/end dates privately if applicable; never publish private payment or contact details.
- Check for an existing profile, relevance to business users, accurate product identity and working vendor website. If the evidence is insufficient, keep the listing in draft; do not invent facts, reviews, ratings, tests or prices. Use “Check pricing” when not confirmed.
- Select exactly one primary category from the approved public directory. Secondary category listings are allowed when genuinely relevant; link to the same canonical profile, never create a duplicate profile or count it twice globally.
- Preserve established URLs. Do not silently add an empty category or move existing profiles. Update the category taxonomy, including primary and documented secondary assignments. When the taxonomy is stale, reconcile it with the live approved directory before relying on it.

## 2. Build all three localized product profiles
- The approved mandatory shared design, sections, package and link treatment are defined in [the tool profile template rule](tool-profile-template-rule.md). Use the English ChatGPT page as the canonical reference and `assets/css/profile-redesign.css`. Check the owner-approved package, Featured status and exact link treatment before release.
- Create EN, DE and FR profiles from the approved current profile template; identical layout, sections, imagery, editorial meaning and functionality. Localize copy, title, meta description, headings, accessible labels, breadcrumbs, schema, links and formatting, using existing localized routes.
- Store the original logo locally; use meaningful alt text and validate the asset. Do not hotlink a logo or copy a competitor's editorial text.
- Include substantiated product features, intended audience, limitations, pricing model, usage limits if known, source links and last-checked date. Documentation-based research is not hands-on testing.
- Add a self-referencing canonical and reciprocal EN/DE/FR/x-default hreflang, relevant structured data, internal links to the category and related profiles/guides, and the correct outbound-link treatment. Follow the existing outbound editorial exception and paid/sponsored disclosure policy; no automatic exception for a commercial listing.

## 3. Sync the catalog in one release
- Add the product to the existing category grids in all three languages using the approved .cat-card markup, same order, original logo, localized name/description/use-case/price label and note, canonical filter keys (data-workflow, data-pricing, data-order), and links to the appropriate local profile. Add filter options only where supported by actual cards. Preserve all earlier products.
- Update category static counts (including no-JS), ItemList numberOfItems and positions, and any relevant table/content/structured-data references. For approved secondary categories, update all three grids and the cross-list count mapping in directory-stats.js as applicable.
- Add the new profile to the three localized search indexes. Confirm name and relevant localized search terms return it; no duplicate results for secondary assignment.
- Update Recently added AI tools on all three homepages (same product order, newest approved publication first, retain the agreed number of cards), and its matching ItemList. Do not change Featured AI Tools simply because a tool is new. Apply featured placement only when explicitly approved or the paid featured period is confirmed; review its removal at expiry, preserve sponsor labelling and avoid duplicated entries within a section.
- Add the three canonical URLs to EN/DE/FR XML sitemaps with accurate lastmod. Update sitemap-backed and static fallback counts on homepage, Tools directory and affected category pages; verify the unique tool total increases by one, however many categories list it. Review llms.txt and other curated/hardcoded directory counts for accuracy; do not imply that every tool is included in curated llms.txt or historical research.
- Keep historical pricing-report samples unchanged unless a new edition is explicitly commissioned. Do not edit unrelated pages.

## 4. Release gate
- Stage as a single coordinated change. Verify all three product profiles return expected statuses and have correct titles, H1, canonical, reciprocal hreflang, schema, indexability, images, localized navigation and source links.
- Compare affected categories across languages: same product IDs, order, logo, card structure and filter keys; correct localized visible copy, links, search, price and use-case filters, no-results/reset, sorting, counts and ItemList.
- Test desktop and mobile layouts (including narrow screens); verify all added URLs and links in the relevant sitemaps, and regression-check the existing catalog. Run the category and profile template validators (`node scripts/check-category-page-consistency.cjs` and `node scripts/check-profile-template.cjs`) and current repository/build QA.
- Show a concise draft/review summary to the owner (product, category, price model, listing package and affected pages). Never deploy an unapproved listing or a partial EN/DE/FR release.
- Publish to Cloudflare only after owner's explicit publishing approval, then verify the production workflow, new live profiles and overall public URL audit. Report URLs and any exceptions or failures.

## Operational note
Current static pages and search indexes need coordinated updates; the sitemap-backed counters alone do not add a card or a search entry. For future automation, use one validated tool record (locale copy, source evidence, category IDs, pricing/usage keys, logo, featured status and dates) as the source for generating product pages, category cards, search indexes, sitemap entries and recent listings. Introduce a release validator that rejects inconsistent locale or count data before deployment. Until implemented, perform the checklist manually for every tool.

## Approved media handling
- Preserve the original product identity: use a verified official logo and record its source. Use submitted product screenshots, gallery assets, or demonstration videos when available and authorized for republication or embedding. Do not copy third-party creative assets without permission. Prefer locally optimized WebP for suitable screenshots, meaningful localized alt text, lazy loading, and the same media and section order across EN/DE/FR. Embed public videos only when embedding is permitted; otherwise use the authorized source link. Never imply that illustrative images are product screenshots.
