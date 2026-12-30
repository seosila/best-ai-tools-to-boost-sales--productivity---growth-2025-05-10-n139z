# Approved AI tool profile template — SellBetterAI

**Owner approved: 18 December 2026.** English ChatGPT profile is the canonical visual and structural reference: `tools/chatbots-and-virtual-agents/chatgpt/index.html`. Use the same shared stylesheet `assets/css/profile-redesign.css` for all new and subsequently redesigned tool profiles.

## Mandatory layout and components
1. Profile hero: breadcrumb, authentic local logo with localized alt, tool name (one H1), developer/vendor, category and truthful price-model labels, concise value proposition and intro, primary official-site CTA, pricing jump link, evidence-check date and editorial methodology.
2. At a glance: starting price/model (or “Check pricing” if unverified), intended audience/use case, platforms, team access and API/integrations as relevant; never invent unavailable facts.
3. On-this-page navigation: sticky sidebar on desktop and compact links on mobile. Preserve the same ordered section IDs and shared layout across all locales.
4. Overview (`overview`): what the tool does and honest editorial assessment.
5. Key features (`features`): visual feature cards backed by source evidence.
6. Business use cases (`use-cases`): relevant audiences and specific workflows.
7. Pricing and plans (`pricing`): accurate plan/model cards, currency, billing interval, verified pricing date, official pricing link. If exact prices are unavailable, explain the model and link to vendor. No fabricated tiers.
8. Pros and limitations (`pros-cons`): balanced, evidence-based advantages and constraints.
9. Getting started (`getting-started`): practical steps; appropriate internal resource link where relevant.
10. Data, privacy and integrations (`privacy`): documented controls and integrations, no unsupported assurances.
11. Related tools and guides (`alternatives`): relevant existing localized profiles, not falsely equivalent competitors; links to genuinely relevant resources.
12. Frequently asked questions (`faq`): concise factual answers, working accessible disclosure elements.
13. Official sources and editorial notes (`sources`): primary sources, last verified date, limitations of assessment. Do not claim testing, ratings, user counts or endorsement without evidence.

Use original brand logo, consistent component order, color, typography, spacing, responsive grids, button contrast, accessible controls and common site header/footer. The number of cards, plans and questions can vary by product, but EN/DE/FR equivalents must use the same structure, order, imagery and meaning. Translate naturally, including accessible labels, metadata, currency and dates; localize internal URLs, retain valid official source URLs, self-canonicals, reciprocal hreflang, sitemap inclusion, and accurate SoftwareApplication/Breadcrumb structured data. Never copy a competitor's content or add invented review scores.

## Owner-controlled commercial status and link policy

**Mandatory tracked Visit CTA:** retain the latest safe official product URL with UTM parameters and destination fragment supplied in the original Gmail/form request or subsequent verified submitter reply. If separate EN/DE/FR links are supplied, apply each to its matching locale; otherwise reuse the same URL for all three. Keep clean official URLs in schema and source records, preserve canonical/hreflang and existing approved rel treatment, never publish secret/personal tracking parameters or unverified redirects, and verify the exact CTA href on all three live profiles. See [new tool publishing rule](new-tool-publishing-rule.md) for the complete intake and release gate.
For every new submission, record the package chosen, owner-approved listing status, destination, link treatment and (if applicable) Featured start/end dates **before** publication. The owner explicitly determines whether a listing is Featured, standard/basic, premium, or another approved package. Do not infer Featured or followed status from payment, tool name, or a request by a submitter. Featured placement is a separate approved time-bound promotion, synchronized on all three locales and removed at expiry. Clearly disclose paid placements and sponsored content; neither payment nor featured status implies a favorable editorial assessment.

- Basic/standard: default external vendor link is `rel="nofollow noopener noreferrer"`; commercial or compensated links use `rel="sponsored nofollow noopener noreferrer"` (Google prefers sponsored for paid links). Internal links are ordinary internal navigation.
- Owner may specify an editorial follow exception for an independent, non-compensated link. Never add a literal `rel="dofollow"`: omit nofollow only following explicit owner approval, documented editorial rationale and exact per-page/per-URL allowlist in `scripts/editorial-link-exceptions.json`, with corresponding EN/DE/FR runtime policy and tests. Do not automatically follow a paid or sponsored link merely because a premium package is selected. This preserves current approved editorial exceptions and Google's paid-link qualification guidance.
- If the requested commercial terms conflict with the SEO policy, pause and flag the conflict to the owner rather than silently changing the existing commercial offer or links.
- A new profile receives no Featured placement or follow exception unless the owner has approved that specific treatment. ChatGPT has no Featured or new follow exception from this redesign.

## Release gate
Use `node scripts/check-profile-template.cjs` before deployment, in addition to category validation, outbound-link tests and desktop/mobile browser QA. The explicit legacy list `scripts/legacy-profile-template-paths.json` contains only the 67 existing unconverted tools at approval; never add a new tool to this list. Remove an entry when its three profiles are migrated. All new tools must use the new template on all three locales and be registered in the taxonomy, search, sitemaps and category grids per `docs/new-tool-publishing-rule.md`. Approved EN template and shared stylesheet remain the reference unless the owner approves changes. Do not mass-redesign old tools without approval.

Google guidance: https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links

## Optional verified product media
When the submitter provides an authorized product screenshot, gallery or video, incorporate it identically in all three localized profiles, with localized alt text, responsive media and lazy loading. Omit the optional media when rights or authenticity are unclear; link to official materials instead. Preserve the mandatory section order and nofollow policy.

## Billing interval comparison (owner-approved)
When the vendor offers both monthly and annual subscriptions, show the monthly-billed price and the annual-billed total for each applicable tier separately, along with the annual monthly equivalent when useful. Clearly distinguish annual upfront billing, promotional and renewal rates, taxes, quota periods and lifetime or usage-based charges. Verify current official pricing, label calculated or ambiguous amounts, omit unverified amounts and link to checkout; never imply an annual equivalent is a monthly-billed subscription. Keep the same price information across EN/DE/FR.

For authorized YouTube demonstrations, use the same accessible, responsive click-to-load player on all locales, disclose that loading connects to YouTube, and provide the original watch link and product guide as fallback. Never autoplay before a visitor activates the player.

## Preferred pricing currencies (owner-approved, 2026-12-30)
- Across all datasets and every pricing collection (including tool profiles, provider research, pricing histories, API/MCP access fees and monitoring reviews), explicitly inspect official country/currency selectors before recording a price. Prefer actual vendor-published USD and EUR offers when available; capture both if offered, with market, source, checked date, billing interval and applicable taxes. Use a different original currency only if no official USD/EUR offer is available for that comparable plan/market scope; document the reason. Never infer vendor prices by converting another currency or by defaulting to the researcher's geolocation. Preserve previously observed regional prices privately as dated evidence; do not present them as the preferred current price. For free trials, quotas, quotes and undisclosed prices, preserve the actual terms rather than inventing amounts.
