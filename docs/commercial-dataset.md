# Private directory dataset, v2
The canonical English primary profiles and taxonomy are the source. The website stays separate: it displays only the latest editorially approved prices. Localized profile content stays in parity. No historical files belong in the website, public repository, or public workflow artifacts.

## Build
Run `python3 scripts/build-commercial-dataset.py --output /tmp/sba-dataset --revision "$(git rev-parse HEAD)"` with an empty output directory outside the repository. To extend durable history, pass `--previous-history /private/path/price-history.json`. Run `python3 -m unittest discover -s scripts -p test_dataset_v2.py`.

## Tables and source semantics
- products: one row per product, unique slug, primary and secondary categories, website, publisher, feature/use-case labels, profile modification date, price source and check date, API/MCP fields and candidate links. Unchecked fields are blank or not_checked.
- current-pricing: latest price cards in the profiles, one record per card, including raw price, billing label, amount/currency/period only where unambiguous, source check date and URL. "Current" means current in the checked-out website, not independently live-verified.
- listed-offers: additional schema.org offer evidence with no invented billing basis.
- archived-pricing: original dated report; missing numeric prices remain missing.
- price-history: cumulative deduplicated observations containing card evidence, schema offers and nonempty archived examples. One product/plan may have several evidence rows; this is not a count of unique prices. Source check date is not price effective date; collection date is not provider verification. Complex monthly/annual price expressions remain raw until reviewed. Do not use as a market price-change feed without normalization.
- api-mcp-link-candidates and ai-tools-api-mcp-candidates: leads for manual verification; a linked page does not establish availability or paid plan, rate limits, auth or transport.
- ai-marketing-tools, ai-sales-crm-tools, ai-ecommerce-tools, ai-seo-geo-tools: overlapping product views based on documented category sets in dataset_v2.py. No additional product duplication in the master.
- manifest: counts and file checksums.

## Publication and price maintenance
For each new or updated tool: check provider price and billing terms using the official page, record date, currency, monthly and annual commitment separately where exposed, seat/account/credit limits and region where known. Do not carry forward invented prices or assume missing API/MCP is unsupported. When approved, update the English profile and matching locales together; exporter takes a private snapshot of the revised listing and preserves prior observations. A separate scheduled provider verification process still needs to be designed and approved. GitHub pushes alone do not watch vendor websites, and concurrency can coalesce rapid queued runs; publish price changes sequentially until per-commit capture is implemented. Review evidence and distribution rights before commercial publication.

## Private storage (not activated)
After user approval, provision a dedicated private R2 bucket with no public domain/access and bucket-scoped read/write credentials. Upload the baseline price-history.json to history/latest.json manually before setting secrets (verified baseline saved privately). Set GitHub repository secrets DATASET_R2_ACCESS_KEY_ID, DATASET_R2_SECRET_ACCESS_KEY, DATASET_R2_ENDPOINT, DATASET_R2_BUCKET. Workflow fails closed if prior history cannot be retrieved, retains a unique ZIP per successful run, then updates cumulative history. Without all secrets only validation runs; no dataset is published or retained. No external service, billing, secrets, or production deploy was enabled by this PR.

## Editorial separation and proposed monitoring cadence
Keep the current approved public profile template unchanged. During new-tool research, publish only fields required by the existing template in EN/DE/FR parity. Additional factual research (API/MCP availability, documentation, authentication, rate limits, access pricing, integration details, research dates and source URLs) must be ingested directly into a private enrichment table keyed by product_id, not published merely to enable export. The private enrichment intake and merge still need implementation and access controls before activation; the existing exporter only derives evidence and candidates from published profiles.
For existing tools, establish an initial provider-verified baseline in batches and enrich missing fields progressively. Proposed price cycle: lightweight weekly checks of official pricing sources; prioritize confirmed changes and inaccessible/ambiguous pages for focused review; monthly review of unresolved or stale records. Recheck API/MCP and other non-price details at a lower frequency (e.g. quarterly) or on relevant product announcements. No complete re-research for each price check. Record check timestamp, source, status (unchanged, change candidate, verified change, inaccessible/unknown), and comparable plan, currency, billing commitment and unit. Unchanged prices update last-checked metadata privately without a new price-change event; changes retain the old observation and add a verified new observation. Do not update website prices based on an unverified diff or failed request. For confirmed changes, prepare a GitHub update on all three locales with the existing template, review and deploy only after the owner's approval. The weekly check and private enrichment intake are proposed, not yet live.

## Implemented private intake and weekly monitor (not activated)
The v3 exporter accepts --private-research outside the repository, validates source URL, check date, record kind and explicit status, merges provider-documented API/MCP records into private exports, and keeps verified pricing independent from public profile pricing. Identical successive documented plan prices update latest verification metadata without new verified-price history observations. Research entries are append-only in research/latest.json; use a single reviewer and preserve earlier records. Do not commit private data.
Seed the private R2 bucket using the private seed archive: price-history.json -> history/latest.json; research.json -> research/latest.json; monitor-sources.json -> research/monitor-sources.json; monitor-state.json -> monitor/latest.json. The weekly workflow is scheduled Monday 06:17 UTC only on main. It reads the manually reviewed allowlist, checks robots, respects scope and rate policies, performs bounded static HTML reads, and stores digest signals and review records only in private R2. No external fetch is made for unapproved URLs. Missing or inaccessible pages, dynamic pricing and changed/unchanged signals do not establish verified prices. Review and update private research explicitly; never deploy automatically. The initial dry run identified 130 source URLs pending review and one missing URL; no provider requests were made by the monitor. New listings require adding their source to the private review queue. R2 account activation, private bucket, scoped credentials, seed upload and approval to merge remain necessary.

## Preferred pricing currencies (owner-approved, 2026-12-30)
- Across all datasets and every pricing collection (including tool profiles, provider research, pricing histories, API/MCP access fees and monitoring reviews), explicitly inspect official country/currency selectors before recording a price. Prefer actual vendor-published USD and EUR offers when available; capture both if offered, with market, source, checked date, billing interval and applicable taxes. Use a different original currency only if no official USD/EUR offer is available for that comparable plan/market scope; document the reason. Never infer vendor prices by converting another currency or by defaulting to the researcher's geolocation. Preserve previously observed regional prices privately as dated evidence; do not present them as the preferred current price. For free trials, quotas, quotes and undisclosed prices, preserve the actual terms rather than inventing amounts.

## Complete approved pricing fields (2026-12-30)
The commercial pricing export retains its 12 columns. After validation and rights approval, encode quote amounts as `quote_required`, explicitly undisclosed prices as `not_disclosed`, and included pricing as `included_in_subscription`. For currency and billing period, use `not_applicable` for free/included offers without a specified unit and `not_disclosed` where not published. Numeric zero is reserved for verified free/zero offers. Explicit provider-documented billing units include `month_billed_annually` (monthly equivalent with annual commitment), `per_interaction`, `per_outcome`, `per_100_sessions`, `per_contact` and `per_email`. Do not convert currencies or infer unavailable prices. Raw history and rights hashes remain separate from the complete release representation. Consumers must check `price_kind` before numeric arithmetic; all amounts remain strings. Every approved pricing row must have all 12 fields populated; unresolved candidate observations stay private.

## Owner-approved commercial standard: AI Software Pricing v2 (2026-12-30)

This is the target commercial schema, not a declaration that the current v1 release has migrated. The owner approved two customer-facing tables. The existing 12-column v1 export, private R2 research, historical source observations, and rights decisions remain intact until a tested v2 release is available.

### Deliverables
- **Monthly Snapshot** — `ai-software-pricing-YYYY-MM.csv` (and JSON): latest eligible observation on or before the month cutoff for each comparable product, plan, market/region, currency, pricing model, unit, billing frequency and commitment. Distinct monthly/annual offers, regional prices, usage-based offers and explicitly documented promotions must not be merged. Do not present an observation made on one date as proof of an unchanged price throughout the whole month. Keep the actual verification date, including older evidence if the offer has not been rechecked.
- **Historical Data** — `ai-software-pricing-history.csv` (and JSON): dated, comparable, approved price observations; preserve legitimate updates, source dates and provenance. Deduplicate repeated evidence of the same offer/date; never erase independent dated observations or replace their original dates with processing dates. Keep internal observation IDs and links to raw evidence in R2.
- **Data Dictionary** — supporting file, not a third commercial data table: definitions, valid values, units, calculation rules, examples, missing-value meanings, source methodology and known limitations.

### Customer-facing fields (ordered; shared by both tables)

| Field | Definition |
|---|---|
| product_id | Stable product identifier |
| product_name | Human-readable software name |
| category | Canonical customer-readable category |
| official_url | Official software website |
| plan_name | Vendor plan/tier name with material offer distinctions (such as trial, promotion or included access) retained |
| pricing_model | Subscription, one_time, usage_based, free, included, quote, or not_disclosed |
| price_status | Published, starting_price, free, quote_required, not_disclosed, or included_in_subscription |
| currency | Vendor-published ISO 4217 currency or explicit not_applicable/not_disclosed |
| price_amount | Actual advertised amount as shown for the offer; no invented monetary amount |
| price_unit | Pricing basis such as account, user, channel, outcome, 100_sessions, 15_second_credit, or other explicit vendor unit |
| billing_frequency | Charge/billing interval or explicit usage/one_time/not_applicable/not_disclosed status |
| commitment_period | Actual contract term (e.g. 12_months) or not_applicable/not_disclosed |
| monthly_equivalent | Comparable monthly monetary equivalent, if mathematically justified |
| annual_equivalent | Comparable annual monetary equivalent, if mathematically justified |
| free_plan_available | yes/no/not_confirmed based on explicit evidence; a trial is not an ongoing free plan |
| free_trial_available | yes/no/not_confirmed based on explicit evidence |
| trial_duration_days | Verified duration in days, not_applicable or not_disclosed |
| tax_status | included/excluded/not_disclosed/not_applicable |
| market_region | Verified pricing market or not_disclosed; do not infer Global merely from absence of a selector |
| observation_month | YYYY-MM of actual source verification, not export date |
| verified_date | ISO YYYY-MM-DD source check date |
| pricing_source_url | Official plan/pricing evidence HTTPS URL |

### Normalization and quality
- Never confuse an advertised monthly equivalent under an annual commitment with a month-to-month plan or an annual total. Derive comparable equivalents only with a known, recurring unit and period; disclose formulas (monthly times 12, annual divided by 12) and that annual-equivalent arithmetic is not a vendor annual offer. For usage-based, one-time, free and non-numeric offers where equivalent is not meaningful, use not_applicable; use not_disclosed where required facts are missing. Do not extrapolate usage, consumption, taxes or seats.
- Explicitly distinguish free ongoing access, trials, included-in-subscription access, contact-for-quote and not-disclosed pricing. Zero is reserved for explicitly verified zero-cost offers. Use explicit statuses rather than blanks or fake amounts. Consumers must check status before arithmetic, and CSV and JSON must agree.
- Apply the approved USD/EUR-first currency rule, capture both actual official offers where available, preserve source market and tax basis; use another original currency only for documented exceptions. No currency conversion substituted for vendor prices.
- Preserve raw research and rights-gating. For existing data: migrate the existing approved observations, triage quality-held evidence (including supplementary evidence and possible duplicates) and research missing facts. Excluded prices remain private unless their exclusion is explicitly reconsidered. Do not turn uncertain facts into approved records to achieve coverage.
- Release gates: 22 expected fields, no empty cells (valid explicit states only); stable row identity and no unintended duplicates; all marketed tools covered; official source and actual observation date for each eligible row; correct amounts, price unit, billing and commitment semantics; verified CSV/JSON parity plus integration tests for DatasetPort downloads, API and MCP. Report actual numeric coverage and status counts distinctly from field completeness and tool coverage. Keep v1 operational until v2 is tested and versioned; do not silently change existing customer contracts or activate sales.
