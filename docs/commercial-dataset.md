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
