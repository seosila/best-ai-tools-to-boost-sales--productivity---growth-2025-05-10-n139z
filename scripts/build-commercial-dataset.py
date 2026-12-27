#!/usr/bin/env python3
"""Build a private, factual EN catalogue snapshot from approved directory profiles."""
import argparse
import csv
import datetime as dt
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

from dataset_v2 import (PRICE_FIELDS, PRODUCT_EXTRA, LINK_FIELDS, SECTIONS,
                        extract_profile, observation, merge_history)

from private_research import FIELDS as RESEARCH_FIELDS, research_rows, merge_research

BASE = "https://sellbetterai.com"
FIELDS = ["product_id", "product_name", "category_id", "category_name", "group",
          "official_url", "profile_url", "publisher_name", "operating_system"] + PRODUCT_EXTRA + ["api_source_url","api_checked_date","api_endpoint_url","mcp_source_url","mcp_checked_date","mcp_endpoint_url","mcp_access_pricing"]
OFFER_FIELDS = ["product_id", "plan_name", "price_as_listed", "currency",
                "billing_basis", "source_url", "profile_url", "snapshot_date"]
ARCHIVE_FIELDS = ["product_id", "tool", "category", "ongoing_free_access",
                  "trial_documented", "price_example_as_recorded", "billing_basis",
                  "source_check_date", "evidence_basis", "official_source", "profile_url"]

class Profile(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.canonicals, self.robots, self.nodes = [], [], []
        self.script = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonicals.append(a.get("href"))
        if tag == "meta" and (a.get("name") or "").lower() in ("robots", "googlebot"):
            self.robots.append(a.get("content") or "")
        if tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self.script = []

    def handle_data(self, data):
        if self.script is not None:
            self.script.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.script is not None:
            self.nodes.extend(flatten(json.loads("".join(self.script))))
            self.script = None

def flatten(value):
    if isinstance(value, list):
        for v in value:
            yield from flatten(v)
    elif isinstance(value, dict):
        yield value
        yield from flatten(value.get("@graph"))

def typed(node, name):
    kind = node.get("@type", [])
    return name == kind or isinstance(kind, list) and name in kind

def plain(value):
    if isinstance(value, (str, int, float)):
        return str(value).strip()
    if isinstance(value, list):
        return "; ".join(filter(None, (plain(x) for x in value)))
    return ""

def weburl(url):
    if not isinstance(url, str):
        return ""
    p = urlsplit(url)
    if p.scheme not in ("https", "http") or not p.hostname or p.username or p.password:
        return ""
    q = [(k, v) for k, v in parse_qsl(p.query, keep_blank_values=True)
         if not k.lower().startswith("utm_")]
    return urlunsplit((p.scheme, p.netloc, p.path, urlencode(q), ""))

def csvwrite(path, fields, rows):
    # Prevent spreadsheet formula injection without changing the JSON representation.
    def safe(v):
        return "'" + v if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")) else v
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows({k: safe(v) for k, v in row.items()} for row in rows)

def run(root, output, revision, previous_history=None, private_research=None):
    root, output = root.resolve(), output.resolve()
    if output == root or root in output.parents:
        raise ValueError("Output must be outside the repository")
    if output.exists() and any(output.iterdir()):
        raise ValueError("Output must be empty")
    today = dt.datetime.now(dt.timezone.utc).date().isoformat()
    taxonomy = json.loads((root / "data/category-taxonomy.json").read_text())
    products, offers, archive, current, api_links = [], [], [], [], []
    secondary = {}
    for g in taxonomy["groups"]:
        for c in g["categories"]:
            for item in c.get("secondaryProfiles", []):
                secondary.setdefault(BASE + item["path"], []).append(c["id"])
    ids, urls = set(), {}
    errors = []
    for g in taxonomy["groups"]:
        for c in g["categories"]:
            for slug in c["primaryProfiles"]:
                path = (c.get("profileBasePath") or c["path"]) + slug + "/"
                url = BASE + path
                try:
                    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug) or slug in ids or url in urls:
                        raise ValueError("duplicate or invalid identifier")
                    p = Profile()
                    file = (root / path.lstrip("/") / "index.html").resolve()
                    if root not in file.parents:
                        raise ValueError("invalid profile path")
                    raw = file.read_text(encoding="utf-8")
                    p.feed(raw)
                    if p.canonicals != [url] or any(re.search(r"\b(noindex|none)\b", r, re.I) for r in p.robots):
                        raise ValueError("noncanonical or noindex")
                    apps = [n for n in p.nodes if typed(n, "SoftwareApplication")]
                    if len(apps) != 1:
                        raise ValueError("expected one SoftwareApplication")
                    a = apps[0]
                    name, official = plain(a.get("name")), weburl(a.get("url"))
                    if not name or not official:
                        raise ValueError("missing name or official URL")
                    pub = a.get("publisher")
                    product = dict(zip(FIELDS[:9], [slug, name, c["id"], c["label"], g["label"],
                        official, url, plain(pub.get("name")) if isinstance(pub, dict) else "",
                        plain(a.get("operatingSystem"))]))
                    page = next((n for n in p.nodes if typed(n, "WebPage")), {})
                    extra, cards, links = extract_profile(raw, slug, url, g["id"], secondary.get(url, []),
                        plain(page.get("dateModified")), today, revision, weburl)
                    product.update(extra)
                    products.append(product)
                    current.extend(cards)
                    api_links.extend(links)
                    ids.add(slug)
                    urls[url] = slug
                    plans = a.get("offers") or []
                    if isinstance(plans, dict):
                        plans = [plans]
                    for plan in plans:
                        if not isinstance(plan, dict) or not typed(plan, "Offer"):
                            continue
                        price = plain(plan.get("price"))
                        if not price:
                            continue
                        # Schema.org price alone does NOT prove monthly/annual billing.
                        offers.append(dict(zip(OFFER_FIELDS, [slug, plain(plan.get("name")),
                            price, plain(plan.get("priceCurrency")), "not established",
                            weburl(plan.get("url")), url, today])))
                except (OSError, ValueError, TypeError, KeyError) as e:
                    errors.append(f"{slug}: {e}")
    if errors:
        raise ValueError("Profile validation failed:\n" + "\n".join(errors))
    with (root / "data/ai-tools-pricing-2026.csv").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            url = r["profile_url"]
            if url in urls:
                archive.append({"product_id": urls[url], **{k: r[k] for k in ARCHIVE_FIELDS[1:]}})
    for product in products:
        matching = [r for r in archive if r["product_id"] == product["product_id"]]
        if matching:
            r = max(matching, key=lambda x: x["source_check_date"])
            product.update(ongoing_free_access=r["ongoing_free_access"], trial_status=r["trial_documented"],
                           free_trial_source_check_date=r["source_check_date"])
    for product in products:
        for field in FIELDS:
            product.setdefault(field,"")
    research = research_rows(private_research, ids, root)
    interfaces, verified_prices, verified_changes = merge_research(products, research)
    verified_history = [observation(r["product_id"], r["plan_name"], r["price_raw"], r["billing_label"],
                            r["checked_date"], today, "provider_documented_price", r["source_url"],
                            next(p["profile_url"] for p in products if p["product_id"]==r["product_id"]),
                            revision, r["currency"], currency_override=r["currency"]) for r in verified_changes]
    history_seed = [observation(r["product_id"], "", r["price_example_as_recorded"],
                        r["billing_basis"], r["source_check_date"], today, "archived_price_example",
                        weburl(r["official_source"]), r["profile_url"], revision)
                        for r in archive if r["price_example_as_recorded"].strip() not in ("", "—", "-")]
    # Structured offers come from the same profile snapshot as its pricing section.
    # Use its explicit source-check date, not the collection date: this preserves
    # the corrected observation identities and avoids regenerating undated copies.
    # The schema offers are still supplementary profile evidence, not independent
    # provider verification or proof of a separate plan/billing commitment.
    pricing_dates = {p["product_id"]: p["pricing_source_check_date"] for p in products}
    schema_observations = [observation(r["product_id"], r["plan_name"], r["price_as_listed"],
                           r["billing_basis"], pricing_dates[r["product_id"]], today, "profile_schema_offer",
                           r["source_url"], r["profile_url"], revision, currency_override=r["currency"])
                           for r in offers]
    previous = json.loads(previous_history.read_text(encoding="utf-8")) if previous_history else []
    history = merge_history(previous, current + history_seed + schema_observations + verified_history)
    current = merge_history([], current)
    if not products:
        raise ValueError("Empty directory")
    products.sort(key=lambda r: r["product_id"])
    offers.sort(key=lambda r: (r["product_id"], r["plan_name"], r["price_as_listed"]))
    archive.sort(key=lambda r: (r["product_id"], r["source_check_date"]))
    output.mkdir(parents=True, exist_ok=True)
    tables = [("products", FIELDS, products), ("listed-offers", OFFER_FIELDS, offers),
              ("archived-pricing", ARCHIVE_FIELDS, archive), ("current-pricing", PRICE_FIELDS, current),
              ("price-history", PRICE_FIELDS, history), ("api-mcp-link-candidates", LINK_FIELDS, api_links),
              ("private-provider-research", RESEARCH_FIELDS, research), ("verified-pricing", RESEARCH_FIELDS, verified_prices),
              ("verified-api-mcp", RESEARCH_FIELDS, [r for r in interfaces if r["status"]=="documented"]),
              ("ai-tools-api-mcp-candidates", FIELDS, [p for p in products if p["api_status"] == "link_candidate" or p["mcp_status"] == "link_candidate"])]
    for name, categories in SECTIONS.items():
        tables.append(("ai-" + name + "-tools", FIELDS, [p for p in products
                       if {p["category_id"], *p["secondary_category_ids"].split("; ")} & categories]))
    for name, fields, rows in tables:
        csvwrite(output / (name + ".csv"), fields, rows)
        (output / (name + ".json")).write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    manifest = {"schema_version": 3, "source_commit": revision, "snapshot_date": today,
        "products": len(products), "listed_offers": len(offers), "archived_pricing": len(archive),
        "current_price_cards": len(current), "price_history_observations": len(history),
        "api_mcp_link_candidates": len(api_links),
        "table_counts": {name:len(rows) for name, fields, rows in tables},
        "files": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(output.iterdir())},
        "limitations": ["Internal candidate; not licensed for distribution by this export.",
                        "Price cards and schema offers are as listed, not fresh provider verification; only explicit source dates are used.",
                        "API/MCP links are candidates; availability, limits, auth and pricing require provider verification.",
                        "Historical observations can overlap across evidence types; not unique price points or effective dates.",
                        "Private prior history must be supplied to preserve superseded observations across builds.",
                        "Archived pricing retains original source-check dates; not a complete price history."]}
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Validated {len(products)} products, {len(current)} price cards, {len(history)} historical observations and {len(api_links)} API/MCP link candidates")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--revision", default="unknown")
    parser.add_argument("--previous-history", type=Path)
    parser.add_argument("--private-research", type=Path)
    args = parser.parse_args()
    run(args.root, args.output, args.revision, args.previous_history, args.private_research)
