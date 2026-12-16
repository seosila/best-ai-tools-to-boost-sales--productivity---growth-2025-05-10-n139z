# Free Tools phase 1 — 16 December 2026

Scope: five independent browser-only utilities, English and German at launch. Existing directory profiles, sponsored listings, contact forms, analytics and deployment configuration untouched.

| EN primary intent | DE primary intent | Distinction |
|---|---|---|
| CTR calculator / click-through rate calculator | CTR-Rechner / Klickrate berechnen | Impressions and clicks, target clicks; not CPC or conversion rate |
| Cost per lead calculator / CPL calculator | CPL-Rechner / Kosten pro Lead berechnen | Leads and qualification, predicted ad cost per customer; not arbitrary actions |
| CAC calculator / customer acquisition cost calculator | CAC-Rechner / Kundenakquisitionskosten berechnen | Fully allocated blended acquisition and ad-only paid CAC; not CPA |
| UTM builder / campaign URL builder | UTM-Generator / UTM-Parameter erstellen | Generates campaign URLs, batch CSV, preserves query and fragment |
| Ecommerce profit margin calculator | E-Commerce-Gewinnmargen-Rechner / Deckungsbeitrag berechnen | Per-order costs, fees, discount, contribution; not campaign ROAS or marketing ROI |

Evidence: existing EN/DE sitemaps and free-tools hubs had seven utilities, none of these five dedicated tools. Search results show distinct tool intent: Lyniti CTR calculator, GoByto CPL calculator, ACT customer acquisition guide (formula), Google Analytics campaign URL documentation, Shopify profit margin calculator, Ergora ecommerce margin calculator. The German terms are localized target terms, not verified paid keyword volume. Exact volumes, difficulty, and rankings remain unverified. No new paid API or external service.

Technical: ten static pages with unique H1/title/description and original EN/DE explanations, canonical and reciprocal hreflang, WebApplication/Breadcrumb structured data; 12 cards in each existing free-tools hub, homepage links, links to adjacent existing calculators, two updated sitemaps. Calculations and URL generation run locally, without network calls. UTM links retain non-UTM parameters and fragments and support up to 100 URLs. Existing optional tags are preserved if no replacement value is entered. No claims that metrics guarantee future performance.

QA: run `node --test tests/marketing-tools-wave1.test.cjs`. Verify all ten pages on a preview with desktop and mobile width, input validation, mode switching, result copy, UTM CSV, locale formatting, menu and language switch. Confirm all ten production URLs and both sitemaps after approved deployment. Local Chromium executable was unavailable; browser QA must be completed on hosted preview before live merge.
