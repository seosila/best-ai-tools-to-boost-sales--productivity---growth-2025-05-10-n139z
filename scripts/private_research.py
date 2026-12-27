"""Validated, private-only provider research intake; never rewrites website content."""
import datetime as dt
from pathlib import Path
import json
from urllib.parse import urlsplit

FIELDS = ["product_id","kind","checked_date","source_url","status","plan_name","price_raw",
          "currency","billing_label","authentication","transport","endpoint_url","rate_limits","access_pricing","notes"]

def url_ok(s):
    try:
        u=urlsplit(s)
        return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password
    except ValueError:
        return False

def research_rows(path, product_ids, root):
    if path is None:
        return []
    path=path.resolve()
    if root==path or root in path.parents:
        raise ValueError("private research must be outside repository")
    rows=json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows,list):
        raise ValueError("private research must be a list")
    unique={}
    for r in rows:
        if not isinstance(r,dict) or set(r)!=set(FIELDS) or not all(isinstance(v,str) for v in r.values()):
            raise ValueError("invalid private research record fields")
        if r["product_id"] not in product_ids or r["kind"] not in ("api","mcp","price"):
            raise ValueError("invalid research product or kind")
        if not url_ok(r["source_url"]) or (r["endpoint_url"] and not url_ok(r["endpoint_url"])):
            raise ValueError("invalid source or endpoint URL")
        if dt.date.fromisoformat(r["checked_date"]) > dt.date.today():
            raise ValueError("future research date")
        if r["status"] not in ("documented","not_confirmed","unavailable","needs_review"):
            raise ValueError("invalid research status")
        if r["kind"]=="price" and r["status"]=="documented" and not (r["plan_name"] and r["price_raw"] and r["billing_label"]):
            raise ValueError("verified price must include plan, raw amount, and billing label")
        if r["currency"] and (len(r["currency"])!=3 or not r["currency"].isalpha() or not r["currency"].isupper()):
            raise ValueError("invalid currency")
        k=(r["product_id"],r["kind"],r["plan_name"],r["billing_label"],r["currency"],r["checked_date"])
        if k in unique and unique[k]!=r:
            raise ValueError("conflicting research on same date")
        unique[k]=r
    return sorted(unique.values(),key=lambda r:(r["checked_date"],r["product_id"],r["kind"],r["plan_name"],r["billing_label"]))

def merge_research(products, rows):
    byid={p["product_id"]:p for p in products}
    interface_latest={}
    price_latest={}
    price_changes=[]
    for r in rows:
        if r["kind"] in ("api","mcp"):
            interface_latest[(r["product_id"],r["kind"])]=r
        elif r["status"]=="documented":
            k=(r["product_id"],r["plan_name"],r["billing_label"],r["currency"])
            old=price_latest.get(k)
            if old is None or old["price_raw"]!=r["price_raw"]:
                price_changes.append(r)
            price_latest[k]=r
    for (pid,kind),r in interface_latest.items():
        p=byid[pid]
        p[kind+"_status"]="provider_documented" if r["status"]=="documented" else r["status"]
        p[kind+"_authentication"]=r["authentication"]
        p[kind+"_source_url"]=r["source_url"]
        p[kind+"_checked_date"]=r["checked_date"]
        p[kind+"_endpoint_url"]=r["endpoint_url"]
        if kind=="api":
            p["api_rate_limits"]=r["rate_limits"]
            p["api_access_pricing"]=r["access_pricing"]
        else:
            p["mcp_transport"]=r["transport"]
            p["mcp_access_pricing"]=r["access_pricing"]
    return list(interface_latest.values()),list(price_latest.values()),price_changes
