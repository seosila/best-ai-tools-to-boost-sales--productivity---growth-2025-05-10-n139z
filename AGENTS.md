# SellBetterAI development rules

## Canonical English template and locale parity (owner-approved)
- English is the canonical source for every page type: home, category, tool profile, contact, advertise, submission, calculators, guides, comparisons and legal pages.
- DE, FR and future locales must use the same component structure, layout, styling, order, imagery/logos, interactions and equivalent editorial content as the corresponding English page. Prefer shared templates/components instead of independently maintained markup. Do not fork layouts by language.
- Localize visible copy, accessible labels, metadata, structured data, date/number formatting and internal URLs. Maintain brand names and source links; language switchers must point to the equivalent locale page. Never substitute an English internal link when a corresponding localized URL exists.
- Keep approved outbound link relations (nofollow by default, only allowlisted exceptions), canonical URLs, reciprocal hreflang, sitemap inclusion and existing SEO/GEO/AEO safeguards intact. Do not invent vendor facts or claim hands-on testing.
- For any new page or structural/content change, update equivalent locales in the same change; check matching semantic DOM, component ordering, asset paths, functionality, localized links, metadata and desktop/mobile rendering. Run existing QA before publishing. Report exceptions explicitly and do not claim parity until verified.
- During the current staged conversion, limit changes to the page types approved by the owner; do not silently change unrelated pages.
