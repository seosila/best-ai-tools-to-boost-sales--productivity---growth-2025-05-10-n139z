# SellBetterAI

**Bilingual AI software directory, free marketing calculators and original research for business users.**

[![Live site](https://img.shields.io/badge/Live-sellbetterai.com-635bce)](https://sellbetterai.com/) [![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20DE-475569)](https://sellbetterai.com/de/) [![Hosting](https://img.shields.io/badge/Hosting-Cloudflare%20Workers-f38020)](https://sellbetterai.com/)

[English site](https://sellbetterai.com/) · [Deutsch](https://sellbetterai.com/de/) · [Free Tools](https://sellbetterai.com/free-tools/) · [Guides & Insights](https://sellbetterai.com/blog/) · [Pricing Research](https://sellbetterai.com/blog/ai-tools-pricing-report-2026.html)

SellBetterAI helps sales, marketing, ecommerce and business teams compare software, understand pricing and limitations, and calculate campaign performance directly in their browser. The project combines technical SEO, international content architecture, AI-assisted web development, editorial research, and generative/answer engine optimization (GEO/AEO).

## Screenshots

Captured from the live site on 15 December 2026.

### English homepage

[![SellBetterAI English homepage with the AI tool search](assets/sellbetterai-home-en.jpg)](https://sellbetterai.com/)

### German homepage

[![SellBetterAI German homepage with localized AI tool search](assets/sellbetterai-home-de.jpg)](https://sellbetterai.com/de/)

### ROAS calculator

[![ROAS calculator showing example campaign inputs and break-even ROAS](assets/sellbetterai-roas-calculator.jpg)](https://sellbetterai.com/free-tools/roas-calculator/)

## Project at a glance

Repository snapshot: **15 December 2026**. Counts are based on the canonical URLs in the two XML sitemaps; inclusion is not a claim of search engine indexation.

| Component | English | German | Total |
| --- | ---: | ---: | ---: |
| AI and marketing software profiles | 68 | 68 | 136 |
| Editorial guides, comparisons and research reports | 40 | 40 | 80 |
| Original free tool pages | 7 | 7 | 14 |
| URLs in XML sitemaps | 144 | 144 | 288 |

The English directory has 18 indexable category/hub URLs. The two language editions share a visual identity and reciprocal language navigation, while using localized copy and their own canonical URLs.

## Free marketing tools

All seven tools run in the browser without signup, an API key or a metered AI API. Currency selection changes display units, not exchange rates.

| Tool | Function | German |
| --- | --- | --- |
| [CPM Calculator](https://sellbetterai.com/free-tools/cpm-calculator/) | Cost per thousand impressions, budget and impressions | [TKP-Rechner](https://sellbetterai.com/de/kostenlose-tools/tkp-rechner/) |
| [CPC Calculator](https://sellbetterai.com/free-tools/cpc-calculator/) | Click cost, budget, forecast and maximum CPC | [CPC-Rechner](https://sellbetterai.com/de/kostenlose-tools/cpc-rechner/) |
| [Conversion Rate Calculator](https://sellbetterai.com/free-tools/conversion-rate-calculator/) | Conversion rate, required traffic, forecasts and comparison | [Conversion-Rate-Rechner](https://sellbetterai.com/de/kostenlose-tools/conversion-rate-rechner/) |
| [CPA Calculator](https://sellbetterai.com/free-tools/cpa-calculator/) | Acquisition/action cost, forecasts and maximum CPA | [CPA-Rechner](https://sellbetterai.com/de/kostenlose-tools/cpa-rechner/) |
| [ROAS Calculator](https://sellbetterai.com/free-tools/roas-calculator/) | ROAS, break-even ROAS and campaign economics | [ROAS-Rechner](https://sellbetterai.com/de/kostenlose-tools/roas-rechner/) |
| [Marketing ROI Calculator](https://sellbetterai.com/free-tools/marketing-roi-calculator/) | Contribution-based ROI and budget comparisons | [Marketing-ROI-Rechner](https://sellbetterai.com/de/kostenlose-tools/marketing-roi-rechner/) |
| [AI Prompt Generator](https://sellbetterai.com/free-tools/ai-prompt-generator/) | Editable, template-based prompts for business workflows | [KI-Prompt-Generator](https://sellbetterai.com/de/kostenlose-tools/ki-prompt-generator/) |

The prompt generator assembles structured templates; it does not call a generative model. Calculators publish their formulas, assumptions, examples and limitations in HTML.

## Original research and editorial standards

The [AI Tools Pricing Report 2026](https://sellbetterai.com/blog/ai-tools-pricing-report-2026.html) analyzes the documented pricing evidence for 59 directory products, including recurring free access, trials, billing units and selected price examples.

- [German research edition](https://sellbetterai.com/de/ratgeber/ki-tools-preisstudie-2026/)
- [Download the CSV evidence dataset](https://sellbetterai.com/data/ai-tools-pricing-2026.csv) ([repository file](data/ai-tools-pricing-2026.csv))
- [Editorial methodology](https://sellbetterai.com/how-we-choose-tools.html) · [Redaktionelle Kriterien](https://sellbetterai.com/de/redaktionelle-kriterien/)

The dataset is a dated directory sample, not a representative market survey or live pricing feed. Missing evidence is not a negative finding. The report distinguishes previous profile research from additional provider-source checks.

## Case study: building a discoverable bilingual web product

**Objective:** turn a curated AI directory into a useful research and utility platform, with organic search and AI-assisted discovery as complementary acquisition channels.

**Research and implementation:** keyword and competitor research informed the category architecture, comparison content and calculator selection. The project was redesigned, localized for German-speaking users, and extended with seven original tools, topic clusters, internal links and a downloadable research dataset.

**Technical SEO:** distinct EN/DE canonicals, reciprocal hreflang, separate XML sitemaps, crawl rules, descriptive metadata, breadcrumbs, structured data and contextual internal linking. Published URL paths are preserved during editorial and layout updates.

**GEO and AEO:** consistent publisher identity and editorial principles; static, product-specific quick-answer sections on all 118 product-profile pages; reproducible calculator formulas; source-linked research; Article, Dataset and DataDownload structured data on the research pages; a curated bilingual [llms.txt](https://sellbetterai.com/llms.txt). The llms.txt file is supplementary documentation, not a guaranteed ranking or citation mechanism.

**Validation and outcomes:** 68 bilingual profile pairs, seven bilingual utility pairs, 80 editorial/research pages and 288 sitemap URLs. Calculation and static markup checks were performed during development. These are implementation deliverables, not claims of traffic growth, ranking improvement or AI citations. Search performance and AI visibility require ongoing measurement.

**Project ownership:** Maria / [SEO SILA](https://github.com/seosila), combining digital marketing, technical SEO, research, localization, product direction and AI-assisted implementation.

## Technology

- Static HTML, CSS and vanilla JavaScript; selected English pages use Tailwind CSS via CDN.
- Shared design components, localized navigation and client-side directory search.
- Cloudflare Workers Static Assets on the Free plan, deployed from GitHub Actions.
- Formspree contact and tool submission workflows; bilingual Advertise pages and one-time Revolut checkout links after form submission. Payment confirmation is manual.
- Python and Node.js validation scripts; no application build or package installation is required to serve the site.
- Google Search Console and Bing Webmaster Tools for search monitoring; OpenSEO used for research.

## Deployment

GitHub Actions builds the public assets and publishes changes from `main` to the `sellbetterai` Worker. The production route `sellbetterai.com/*` serves the site and the Cloudflare redirect rule sends `www` to the apex while preserving the path and query string. Hostinger remains the domain registrar. GitHub Pages stays configured as the fail-open origin and rollback target.

The [production workflow](.github/workflows/cloudflare-production.yml) verifies the canonical sitemap routes, HTML metadata, crawl directives, HTTPS redirects and a representative 404. See the [production cutover and rollback guide](docs/cloudflare-production-cutover.md).

## Repository structure

```text
.
├── index.html                    # English homepage
├── tools.html / search.html      # Directory and client-side search
├── tools/<category>/<tool>/      # English profiles and category hubs
├── blog/                         # English guides and original research
├── free-tools/                   # Seven English utility pages
├── de/                           # German homepage, categories and profiles
│   ├── ratgeber/                 # German editorial content
│   ├── kostenlose-tools/         # German utilities
│   ├── assets/                   # German shared styles and scripts
│   └── sitemap.xml
├── assets/
│   ├── css/                      # Site, tool logo and free-tool styles
│   ├── js/                       # Navigation and calculation logic
│   └── logos/                    # Local logo assets and provenance
├── data/
│   ├── category-taxonomy.json
│   └── ai-tools-pricing-2026.csv
├── scripts/                      # Validation scripts and legacy shell references
├── about.html / how-we-choose-tools.html
├── contact.html / submit.html
├── privacy.html / terms.html
├── robots.txt / sitemap.xml / llms.txt
└── CNAME
```

## Run locally

From the repository root:

```sh
python -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/) and [http://localhost:8000/de/](http://localhost:8000/de/). Normal internet access may be required for CDN styling. Do not send live form submissions as part of routine local testing.

## Validation

Available repository checks:

```sh
node scripts/test-free-tools.js
python scripts/check_tool_profile_consistency.py
python scripts/check_category_page_consistency.py
python scripts/check_shared_shell.py
git diff --check
```

The Node test covers the original CPM, ROAS and prompt-generator logic. The four newer calculators use `assets/js/performance-calculators.js`; their formula and simulated interface checks were performed during development and are not included in that original test script. The Python layout checks and shared-shell templates originated with the English site; review their scope against the current bilingual layout before treating them as comprehensive coverage. Also verify the actual rendered EN/DE pages, links, language switcher, small-screen layout, input errors, reset and copy behavior. A documentation edit does not establish that the full suite has passed.

## Add or update a tool

1. Verify the vendor's official product and pricing sources. Distinguish documented facts from evaluation guidance and actual hands-on tests.
2. Maintain paired English and German profiles, unique titles/descriptions, one H1, source links, localized quick answers, reciprocal hreflang and self-canonicals.
3. Add relevant category cards and update client-side search data, taxonomy and any manually maintained counts. Preserve the shared visual identity.
4. Include useful indexable pages in the appropriate sitemap; do not promote unfinished categories or query-dependent search results.
5. Where appropriate, update related guides and llms.txt. Use local logo assets with documented provenance or the existing text fallback.

## Tool profile layout rule

**Required for every file at `tools/<category>/<tool>/index.html`: all tool profiles must use the same shared visual template.** Tool-specific facts and section copy may differ, but the page shell, spacing, card treatment, typography, breadcrumb, logo frame, and brand palette must not drift between profiles.

- Use `body.sb-page`, the shared `sb-site-header` and `sb-footer`, the skip link, and the shared navigation script.
- Use the same main container: `container mx-auto px-4 py-10 sm:py-14 max-w-4xl`.
- Use the same profile card: `bg-white rounded-xl shadow-sm p-6 sm:p-8 space-y-8`.
- Keep one H1 with `text-3xl sm:text-4xl font-bold mb-4`, the shared breadcrumb styling, and the `tool-logo-frame tool-logo-frame--profile mb-4` logo/fallback component.
- Use the established purple/gray palette and shared button styles. Do not introduce per-tool color themes, alternate card shadows, one-off spacing, inline styles, or page-specific CSS.
- A change to shared profile layout or styling must be applied consistently to all profiles in the same change. Preserve each profile's URL, canonical, robots/indexation, title, description, breadcrumb destinations, substantive copy, and vendor logo/assets unless a separate approved task explicitly calls for a change.
- Before opening a PR that adds or changes profiles, run `python scripts/check_tool_profile_consistency.py`. The check is intended to catch layout drift early.

## Category page layout rule

**Required for every file at `tools/<category>/index.html`: all category pages must use the same shared visual shell and component styling.** Category-specific information, comparison tables, tool counts, and editorial sections may differ, but the header, page width and spacing, breadcrumb, title/intro typography, cards, borders, shadows, buttons, and brand palette must remain consistent.

- Use `body.sb-category-page`, the shared `sb-site-header` and `sb-footer`, the skip link, shared site CSS, and the shared navigation script.
- Use the same main container: `container mx-auto px-4 py-10 sm:py-14 max-w-5xl`.
- Use the same breadcrumb class: `flex flex-wrap gap-2 text-sm mb-8`; use one H1 with `text-3xl sm:text-4xl font-bold mt-2 mb-4` and a consistent category header spacing of `mb-10`.
- Use neutral gray borders and surfaces for cards and callouts, the shared purple accent for links and actions, and the shared `.sb-button` style for primary actions. Avoid category-specific color themes, one-off widths, spacing, shadows, or button treatments.
- Coming-soon categories use the same shell and breadcrumb/header layout, but remain clearly marked as coming soon and keep their existing `noindex, follow` directive until useful listings are added.
- Preserve each category's URL, canonical, title, description, Open Graph/Twitter metadata, robots/indexation directive, breadcrumb destinations, substantive copy, tool links, and listing assets. Do not add or remove sitemap entries as part of a visual consistency change.
- Before opening a PR that adds or changes category pages, run `python scripts/check_category_page_consistency.py`.

## Category taxonomy

`data/category-taxonomy.json` records the approved parent groups, display labels, existing category paths, and primary profile assignments. Keep this registry aligned with the static homepage and directory cards, category breadcrumbs, canonical URLs, and sitemap. Each profile should have one primary category; related links may cross-link to other relevant workflows. Do not promote empty categories or change existing profile URLs as part of taxonomy-only work.


### Directory-first category sequence

Category pages should use one directory-first sequence: breadcrumb and concise introduction, tool listings, then workflow guidance, comparisons, buying advice, and related resources. Tool listings use consistent card surfaces and a responsive three-column desktop, two-column tablet, and one-column mobile grid. Keep category-specific editorial content and comparison tables where useful, but do not place long guidance sections before primary tool listings. Empty categories remain clearly marked as coming soon and do not gain fabricated listings. Preserve canonical URLs, titles, descriptions, robots directives, structured metadata, profile URLs, and sitemap behavior when updating layouts.

## SEO, editorial and deployment guardrails

- Canonical host: `https://sellbetterai.com/`. Keep both sitemaps synchronized with their language editions and preserve existing paths.
- `robots.txt` permits crawling and references both XML sitemaps. Search results and unfinished categories remain excluded from indexation when appropriate.
- Use the established shared header/footer for each language. Legacy English reference snippets are in `scripts/shared-header.txt` and `scripts/shared-footer.txt`; account for localized navigation and newer resource links rather than overwriting them mechanically.
- Keep claims, prices and source dates accurate. Never invent reviews, ratings, test results or authors.
- Contact and submission forms use Formspree. Never expose the recipient email address or secret credentials in published markup.
- Review changes on a branch, inspect diffs, and verify the production deployment before marking a release complete. Preserve canonical paths, redirects and search directives.
- Brand and product marks identify their respective owners; inclusion does not imply affiliation or endorsement.

## Project links

[SellBetterAI](https://sellbetterai.com/) · [Contact](https://sellbetterai.com/contact.html) · [Submit a tool](https://sellbetterai.com/submit.html) · [SEO SILA portfolio](https://github.com/seosila)

### Outbound link policy

The Cloudflare static build qualifies external HTTP(S) hyperlinks with `rel="nofollow"` by default across all public HTML. The approved follow exceptions are 22 citations to eight exact official Google/OpenAI URLs across ten EN/DE articles, plus 18 specific unpaid editorial tool profile links (one per language for nine products); these are configured in `scripts/editorial-link-exceptions.json` with per-page occurrence limits. A matching link marked sponsored or UGC is never exempt. New pages, product listings and unapproved URLs remain nofollow unless explicitly approved and recorded in the page-and-URL allowlist. Existing `sponsored`, `ugc`, `noopener` and `noreferrer` tokens are retained; paid promotional or affiliate links must also be labelled `sponsored`. Internal URLs and navigation remain unchanged. The production pipeline independently audits the entire built HTML corpus before deployment and verifies link attributes on the public sitemap URLs after deployment. The GitHub Pages fallback applies the same policy in its shared navigation scripts.

