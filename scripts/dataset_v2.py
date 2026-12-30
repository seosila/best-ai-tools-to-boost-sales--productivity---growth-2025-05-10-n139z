"""Additional private dataset tables. No network requests or publication."""
import datetime as dt
import hashlib
import html
import json
import re
from urllib.parse import urlsplit

PRICE_FIELDS = ["observation_id", "product_id", "plan_name", "price_as_listed",
                "amount", "currency", "billing_label", "billing_period",
                "price_kind", "source_check_date", "first_collected_date",
                "evidence_type", "source_url", "profile_url", "source_commit"]
PRODUCT_EXTRA = ["group_id", "secondary_category_ids", "feature_labels", "use_case_labels",
                 "profile_modified_date", "pricing_source_url", "pricing_source_check_date",
                 "api_status", "mcp_status", "api_documentation_candidates",
                 "mcp_documentation_candidates", "api_authentication", "api_rate_limits",
                 "api_access_pricing", "mcp_transport", "mcp_authentication",
                 "integration_details", "ongoing_free_access", "trial_status",
                 "free_trial_source_check_date"]
LINK_FIELDS = ["product_id", "interface_type", "documentation_url", "link_label",
               "evidence_status", "profile_url", "collected_date"]
SECTIONS = {
    "marketing": {"content-copywriting", "advertising-creative", "social-media",
                  "seo-organic-search", "email-marketing", "geo-ai-search-visibility",
                  "landing-pages", "email-outreach", "video-multimedia", "cro-experimentation"},
    "sales-crm": {"sales-intelligence", "crm-sales-automation", "email-outreach"},
    "ecommerce": {"store-operations-retention", "pricing-revenue"},
    "seo-geo": {"seo-organic-search", "geo-ai-search-visibility"},
}

def txt(raw):
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", raw or "")).split())

def section(raw, name):
    return next(iter(re.findall(r'<section\b[^>]*\bid="' + re.escape(name) +
                                r'"[^>]*>(.*?)</section>', raw, re.S)), "")

def tag(raw, name):
    m = re.search(r"<" + name + r"\b[^>]*>(.*?)</" + name + ">", raw, re.S)
    return txt(m.group(1)) if m else ""

def class_content(raw, tag_name, cls):
    m = re.search(r"<" + tag_name + r'\b[^>]*\bclass="[^"]*\b' + cls +
                  r'\b[^"]*"[^>]*>(.*?)</' + tag_name + ">", raw, re.S)
    return m.group(1) if m else ""

def anchor_links(raw, weburl):
    for m in re.finditer(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>(.*?)</a>', raw, re.S):
        url = weburl(html.unescape(m.group(1)))
        if url and urlsplit(url).hostname not in ("sellbetterai.com", "www.sellbetterai.com"):
            yield url, txt(m.group(2))

def checked_date(intro):
    m = re.search(r"\b(?:checked|verified)\s+([A-Za-z]+ \d{1,2}, \d{4})", intro, re.I)
    if not m:
        return ""
    try:
        return dt.datetime.strptime(m.group(1), "%B %d, %Y").date().isoformat()
    except ValueError:
        return ""

def normalize_price(raw, billing, context):
    # Keep complex, multiple, usage-based and uncertain currencies as raw text.
    # Never convert an annual-paid monthly equivalent to an annual cash price.
    m = re.fullmatch(r"(?:from\s+)?(US\$|\$|€|£|USD\s*|EUR\s*|GBP\s*)\s*([0-9]+(?:,[0-9]{3})*(?:\.\d+)?)\s*(?:\+|/\s*(?:mo(?:nth)?|yr|year|month|seat/year|user/month))?", raw, re.I)
    currency, amount = "", ""
    if m:
        symbol = m.group(1).strip().upper()
        currency = {"US$": "USD", "€": "EUR", "£": "GBP", "USD": "USD", "EUR": "EUR", "GBP": "GBP"}.get(symbol, "")
        if symbol == "$" and re.search(r"\bUSD\b", context, re.I):
            currency = "USD"
        # $ alone is ambiguous; retain it in raw price even if amount is numeric.
        amount = m.group(2).replace(",", "")
    combined = raw + " " + billing
    periods = set()
    if re.search(r"/\s*(?:mo(?:nth)?)(?:\b|$)|\b(?:monthly|per month)\b", combined, re.I):
        periods.add("month")
    if re.search(r"/\s*(?:yr|year)\b|\b(?:annual(?:ly)?|yearly|per year)\b", combined, re.I):
        periods.add("year")
    # Mixed month/year can mean an annual commitment or two distinct offers.
    period = next(iter(periods)) if len(periods) == 1 else ""
    if re.search(r"\bone[- ]time\b", combined, re.I) and not periods:
        period = "one_time"
    if re.fullmatch(r"(?:free|\$0|€0|£0)", raw, re.I):
        amount = "0"
        kind = "free_or_zero_as_listed"
    elif m:
        kind = "starting_price" if re.search(r"\bfrom\b|\+", combined, re.I) else "listed_amount"
    elif re.search(r"\d", raw):
        kind = "complex_raw_price"
    elif re.search(r"quote|custom|contact|request", raw, re.I):
        kind = "quote_or_contact"
    else:
        kind = "not_numeric"
    return amount, currency, period, kind

def observation(product_id, plan, price, billing, source_date, today, evidence, source_url, profile_url, revision, context="", currency_override=""):
    amount, currency, period, kind = normalize_price(price, billing, context)
    if currency_override and re.fullmatch(r"\d+(?:\.\d+)?", price):
        amount, currency = price, currency_override
        kind = "free_or_zero_as_listed" if float(price) == 0 else ("starting_price" if re.search(r"\bfrom\b", billing, re.I) else "listed_amount")
    if evidence == "provider_documented_price":
        explicit_period = billing.removesuffix(" from")
        if explicit_period in ("month_billed_annually", "per_interaction", "per_outcome", "per_100_sessions", "per_contact", "per_email"):
            period = explicit_period
        if price == "Not disclosed":
            amount, currency, kind = "", "", "not_disclosed"
        elif price == "Included":
            amount, currency, kind = "", "", "included_in_subscription"
    stable = {"product_id": product_id, "plan_name": plan, "price_as_listed": price,
              "amount": amount, "currency": currency, "billing_label": billing,
              "billing_period": period, "price_kind": kind, "source_check_date": source_date,
              "evidence_type": evidence, "source_url": source_url, "profile_url": profile_url}
    # Derived fields may improve without creating a fabricated source observation.
    identity = {k:v for k,v in stable.items() if k not in ("amount", "currency", "billing_period", "price_kind")}
    oid = hashlib.sha256(json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {"observation_id": oid, **stable, "first_collected_date": today, "source_commit": revision}

def extract_profile(raw, product_id, url, group_id, secondary, modified, today, revision, weburl):
    pr = section(raw, "pricing")
    intro = txt(class_content(pr, "p", "profile-section-intro"))
    date = checked_date(intro)
    # Select only a link explicitly designated as official pricing, rather than any vendor URL.
    pricing_url = next((u for u,l in anchor_links(pr, weburl) if re.search(r"\bofficial pricing\b", l, re.I)), "")
    cards = re.findall(r'<article\b[^>]*\bclass="[^"]*\bprofile-price-card\b[^"]*"[^>]*>(.*?)</article>', pr, re.S)
    if not cards:
        raise ValueError("missing recognized pricing cards; update parser before publishing")
    prices = []
    for card in cards:
        plan = tag(card, "h4")
        block = class_content(card, "div", "profile-price")
        price, billing = tag(block, "strong"), tag(block, "span")
        if not plan or not price:
            raise ValueError("incomplete recognized price card")
        prices.append(observation(product_id, plan, price, billing, date, today,
                       "profile_price_card", pricing_url, url, revision, intro + " " + txt(pr)))
    links = []
    seen = set()
    for u, label in anchor_links(raw, weburl):
        parts = re.split(r"[/._-]+", urlsplit(u).path.lower())
        hostname = urlsplit(u).hostname or ""
        api_candidate = "api" in parts or hostname.startswith("api.") or bool(re.search(r"\bAPI (?:docs|documentation|reference)\b", label, re.I))
        mcp_candidate = "mcp" in parts or hostname.startswith("mcp.") or bool(re.search(r"\bMCP (?:docs|documentation|connector|server)\b", label, re.I))
        # Only evidence of a link, not verified API support. Ignore unrelated general developer docs.
        for kind, flag in (("api", api_candidate), ("mcp", mcp_candidate)):
            if flag and (kind,u) not in seen:
                seen.add((kind,u))
                links.append(dict(zip(LINK_FIELDS, [product_id,kind,u,label,"profile_link_candidate",url,today])))
    extra = {
        "group_id": group_id, "secondary_category_ids": "; ".join(sorted(secondary)),
        "feature_labels": "; ".join(txt(s) for s in re.findall(r"<h3\b[^>]*>(.*?)</h3>", section(raw, "features"), re.S)),
        "use_case_labels": "; ".join(txt(s) for s in re.findall(r"<h3\b[^>]*>(.*?)</h3>", section(raw, "use-cases"), re.S)),
        "profile_modified_date": modified, "pricing_source_url": pricing_url,
        "pricing_source_check_date": date,
        "api_status": "link_candidate" if any(l["interface_type"] == "api" for l in links) else "not_checked",
        "mcp_status": "link_candidate" if any(l["interface_type"] == "mcp" for l in links) else "not_checked",
        "api_documentation_candidates": "; ".join(l["documentation_url"] for l in links if l["interface_type"] == "api"),
        "mcp_documentation_candidates": "; ".join(l["documentation_url"] for l in links if l["interface_type"] == "mcp"),
        "api_authentication": "", "api_rate_limits": "", "api_access_pricing": "",
        "mcp_transport": "", "mcp_authentication": "", "integration_details": "",
        "ongoing_free_access": "not_checked", "trial_status": "not_checked", "free_trial_source_check_date": ""
    }
    return extra, prices, links

def merge_history(previous, current):
    # Preserve the original collection date and all superseded observations.
    history = {}
    for r in [*previous, *current]:
        if set(r) != set(PRICE_FIELDS) or not re.fullmatch(r"[a-f0-9]{64}", r["observation_id"]):
            raise ValueError("invalid prior observation schema")
        old = history.get(r["observation_id"])
        if old is None:
            history[r["observation_id"]] = r
        elif old["first_collected_date"] > r["first_collected_date"]:
            history[r["observation_id"]] = r
    return sorted(history.values(), key=lambda r: (r["product_id"],r["source_check_date"],r["plan_name"],r["observation_id"]))
