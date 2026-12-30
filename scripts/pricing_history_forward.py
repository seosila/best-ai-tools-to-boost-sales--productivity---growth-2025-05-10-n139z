"""Private, forward-only pricing history from explicitly verified observations.
Never converts a monitor fingerprint, failed fetch, or stale source into a price.
No legacy archive or commercial release is modified.
"""
import argparse
import datetime as dt
import json
from pathlib import Path
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit

FIELDS = "product_id product_name category official_url plan_name pricing_model price_status currency price_amount price_unit billing_frequency commitment_period monthly_equivalent annual_equivalent free_plan_available free_trial_available trial_duration_days tax_status market_region observation_month verified_date pricing_source_url".split()
KEY = "product_id plan_name pricing_model currency price_unit billing_frequency commitment_period tax_status market_region".split()
VALUE = ("price_status", "price_amount")

def price_key(row):
    return tuple(row[k] for k in KEY)

def value_key(row):
    amount = row["price_amount"]
    try:
        amount = Decimal(amount)
    except InvalidOperation:
        pass
    return row["price_status"], amount

def validate(item, start, today):
    if not isinstance(item, dict) or item.get("approval") != "approved" or not item.get("evidence_ref"):
        raise ValueError("Explicit reviewed evidence required")
    row = item["row"]
    if set(row) != set(FIELDS) or any(not isinstance(row[k], str) or not row[k].strip() for k in FIELDS):
        raise ValueError("Expected 22 populated fields")
    date = dt.date.fromisoformat(row["verified_date"])
    if not start <= date <= today or row["observation_month"] != date.isoformat()[:7]:
        raise ValueError("Observation outside forward-only period or wrong month")
    for field in ("pricing_source_url", "official_url"):
        url = urlsplit(row[field])
        if url.scheme != "https" or not url.hostname or url.username or url.password:
            raise ValueError("Official HTTPS URL required")
    status = row["price_status"]
    expected = {"quote_required":"quote_required", "not_disclosed":"not_disclosed", "included_in_subscription":"included_in_subscription"}
    if status in expected:
        if row["price_amount"] != expected[status]:
            raise ValueError("Non-numeric price status mismatch")
    elif status in ("published", "starting_price", "free"):
        try:
            amount = Decimal(row["price_amount"])
        except InvalidOperation as e:
            raise ValueError("Invalid listed price") from e
        if not amount.is_finite() or amount < 0 or (amount == 0) != (status == "free"):
            raise ValueError("Zero only for verified free offers")
        if status != "free" and (len(row["currency"]) != 3 or not row["currency"].isalpha() or not row["currency"].isupper()):
            raise ValueError("Verified original currency required")
        if status != "free" and row["currency"] not in ("USD", "EUR") and not item.get("currency_exception_reason"):
            raise ValueError("Nonpreferred currency requires documented exception")
    else:
        raise ValueError("Unknown price status")
    return row

def build(items, start, today):
    seen = {}
    for item in items:
        r = validate(item, start, today)
        key = (*price_key(r), r["verified_date"])
        if key in seen and seen[key] != r:
            raise ValueError("Conflicting same-date offer; resolve before ingestion")
        seen[key] = r
    observations = sorted(seen.values(), key=lambda r:(r["verified_date"], price_key(r)))
    current, history, monthly = {}, [], {}
    for r in observations:
        k = price_key(r)
        previous = current.get(k)
        if previous is not None and value_key(previous) != value_key(r):
            history.append({"previous":previous,"replacement":r,"change_observed_on":r["verified_date"]})
        current[k] = r
        # One verified observation per comparable offer/month, even when no price change.
        monthly.setdefault(r["observation_month"], {})[k] = r
    return {
        "status":"private_forward_observations_only",
        "observations":observations,
        "current":list(current.values()),
        "changes":history,
        "monthly_observed":{m:list(o.values()) for m,o in sorted(monthly.items())},
        "counts":{"observations":len(observations),"current":len(current),"changes":len(history),"months":len(monthly)},
        "limitations":"Missing or failed checks are not proof of an unchanged price. Monthly observations are actual dated evidence, not a complete commercial snapshot. Stage 5/6 baseline and release remain separate."
    }

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--policy",type=Path,required=True)
    p.add_argument("--input",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--dataset",required=True)
    a = p.parse_args()
    policy = json.loads(a.policy.read_text(encoding="utf-8"))
    if policy["schema_version"] != 1 or a.dataset not in policy["active_datasets"]:
        raise ValueError("Dataset not enabled")
    items = json.loads(a.input.read_text(encoding="utf-8"))
    result = build(items, dt.date.fromisoformat(policy["forward_from"]), dt.datetime.now(dt.timezone.utc).date())
    a.output.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(result["counts"])

if __name__ == "__main__":
    main()
