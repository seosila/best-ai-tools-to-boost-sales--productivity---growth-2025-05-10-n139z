"""Private versioned export and exact-row redistribution gate. Standard library only."""
import argparse
import csv
import datetime as dt
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

FIELDS = {
    "ai-tools-directory": ("products", "product_id product_name category_id category_name group group_id official_url profile_url profile_modified_date ongoing_free_access trial_status free_trial_source_check_date pricing_source_url pricing_source_check_date"),
    "ai-marketing-tools": ("ai-marketing-tools", "product_id product_name category_id category_name group group_id official_url profile_url profile_modified_date ongoing_free_access trial_status free_trial_source_check_date pricing_source_url pricing_source_check_date"),
    "ai-software-pricing": ("price-history", "observation_id product_id plan_name price_as_listed amount currency billing_period price_kind source_check_date first_collected_date evidence_type source_url profile_url"),
    "ai-tools-api-mcp": ("private-provider-research", "product_id kind status checked_date source_url authentication transport endpoint_url rate_limits access_pricing notes"),
}
# Directory and marketing first editions: seller-confirmed independent factual identifiers
# and internal classification. Keep richer candidate data private.
DIRECTORY_RELEASE_FIELDS = ("product_id", "product_name", "category_id", "category_name", "group", "group_id", "official_url", "profile_url")
PRICE_RELEASE_FIELDS = ("observation_id", "product_id", "plan_name", "amount", "currency", "billing_period", "price_kind", "source_check_date", "first_collected_date", "evidence_type", "source_url", "profile_url")
def release_field_names(name, fields):
    if name in ("ai-tools-directory", "ai-marketing-tools"):
        return list(DIRECTORY_RELEASE_FIELDS)
    if name == "ai-software-pricing":
        return list(PRICE_RELEASE_FIELDS)
    return fields
def release_projection(name, fields, row):
    selected = release_field_names(name, fields)
    result = {k: row[k] for k in selected}
    if name == "ai-tools-api-mcp" and result["status"] != "documented":
        # Unknown/review/unavailable rows describe research status, not usable integrations.
        for key in ("authentication","transport","endpoint_url","rate_limits","access_pricing"):
            result[key] = None
    return selected, result
def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
def digest(obj):
    return hashlib.sha256(canonical(obj)).hexdigest()
def rowid(name, row):
    if name == "ai-software-pricing":
        return row["observation_id"]
    if name == "ai-tools-api-mcp":
        return row["product_id"] + ":" + row["kind"]
    return row["product_id"]
def validated_date(s):
    try:
        return dt.date.fromisoformat(s)
    except (TypeError, ValueError):
        return None
def latest_interface_observations(rows, snapshot_date):
    """Project dated research history to one current observation per product/interface."""
    cutoff = validated_date(snapshot_date)
    if cutoff is None:
        raise ValueError("Invalid source snapshot date")
    seen = {}
    latest = {}
    for row in rows:
        key = (row["product_id"], row["kind"])
        date = validated_date(row["checked_date"])
        if not key[0] or key[1] not in ("api", "mcp") or date is None or date > cutoff:
            raise ValueError("Invalid interface observation identity or date")
        same_day = (*key, date)
        if same_day in seen and seen[same_day] != row:
            raise ValueError("Conflicting interface observations on same date")
        seen[same_day] = row
        if key not in latest or date > latest[key][0]:
            latest[key] = (date, row)
    return [latest[key][1] for key in sorted(latest)]

def load_candidates(source):
    manifest = json.loads((source / "manifest.json").read_text())
    for name in {v[0] for v in FIELDS.values()}:
        p = source / (name + ".json")
        if hashlib.sha256(p.read_bytes()).hexdigest() != manifest["files"].get(p.name):
            raise ValueError("Source manifest mismatch")
    tables = {}
    products = json.loads((source / "products.json").read_text())
    ids = {r["product_id"] for r in products}
    if len(ids) != len(products) or not ids:
        raise ValueError("Invalid canonical product IDs")
    for name, (table, fields) in FIELDS.items():
        fields = fields.split()
        rows = json.loads((source / (table + ".json")).read_text())
        if table == "private-provider-research":
            rows = [r for r in rows if r["kind"] in ("api", "mcp")]
        # Historical records for removed products remain in source history, not release candidates.
        rows = [r for r in rows if r["product_id"] in ids]
        if table == "private-provider-research":
            rows = latest_interface_observations(rows, manifest["snapshot_date"])
        data = []
        for r in rows:
            record = {k: None if r[k] in ("", "undated") else r[k] for k in fields}
            if any(v is not None and not isinstance(v,(str,int,float,bool)) for v in record.values()):
                raise ValueError("Non-scalar field")
            for value in record.values():
                if isinstance(value,str) and re.search(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",value):
                    raise ValueError("Potential email in release input")
            data.append(record)
        keys = [rowid(name,r) for r in data]
        if any(not k for k in keys) or len(keys) != len(set(keys)):
            raise ValueError("Duplicate or empty release row ID")
        tables[name] = (fields, sorted(data,key=lambda r:rowid(name,r)))
    return manifest,tables

def approvals(registry):
    if registry.get("schema_version") != 1 or not isinstance(registry.get("approvals"),list):
        raise ValueError("Invalid rights registry")
    allowed = {}
    for r in registry["approvals"]:
        key=(r["dataset"],r["row_id"])
        if key in allowed or r["dataset"] not in FIELDS or r.get("status") not in ("approved","excluded","pending"):
            raise ValueError("Invalid or duplicate rights decision")
        if r["status"]=="approved":
            if not re.fullmatch(r"[a-f0-9]{64}",r.get("row_sha256","")) or r.get("scope") != "commercial_redistribution" or not str(r.get("reviewer","")).strip() or not str(r.get("evidence_ref","")).strip() or not str(r.get("basis","")).strip() or not validated_date(r.get("reviewed_on")):
                raise ValueError("Incomplete redistribution approval")
            if validated_date(r["reviewed_on"]) > dt.datetime.now(dt.timezone.utc).date():
                raise ValueError("Future approval")
            if r.get("expires_on") is not None and not validated_date(r["expires_on"]):
                raise ValueError("Invalid expiry")
        allowed[key]=r
    return allowed

PRICE_FACT_POLICY = "owner_confirmed_public_factual_prices_v1"
CATALOG_FACT_POLICY = "owner_confirmed_published_catalog_facts_v1"

def price_fact_policy(registry, today):
    return enabled_fact_policy(registry,today,"pricing_fact_policy",PRICE_FACT_POLICY)

def catalog_fact_policy(registry,today):
    return enabled_fact_policy(registry,today,"catalog_fact_policy",CATALOG_FACT_POLICY)

def enabled_fact_policy(registry,today,key,policy_id):
    policy=registry.get(key)
    if policy is None:
        return False
    if not isinstance(policy,dict) or policy.get("id")!=policy_id or policy.get("scope")!="commercial_redistribution" or not isinstance(policy.get("enabled"),bool):
        raise ValueError("Invalid fact policy")
    date=validated_date(policy.get("reviewed_on"))
    if not date or date>today or not str(policy.get("evidence_ref","")).strip():
        raise ValueError("Incomplete fact policy")
    return policy["enabled"]

PRICE_PERIODS = ("month","year","one_time","month_billed_annually","per_interaction","per_outcome","per_100_sessions","per_contact","per_email")

def complete_price_release(row):
    """Serialize known non-numeric states only after quality and rights approval."""
    result = dict(row)
    kind = result["price_kind"]
    if kind in ("quote_or_contact", "not_disclosed", "included_in_subscription"):
        result["amount"] = {"quote_or_contact":"quote_required","not_disclosed":"not_disclosed","included_in_subscription":"included_in_subscription"}[kind]
    for field in ("currency","billing_period"):
        if result[field] is None:
            result[field] = "not_applicable" if kind in ("free_or_zero_as_listed","included_in_subscription") else "not_disclosed"
    if any(value is None or value == "" for value in result.values()):
        raise ValueError("Incomplete approved price record")
    return result

def price_release_eligible(row,today):
    try:
        url=urlsplit(row["source_url"])
        date=validated_date(row["source_check_date"])
        collected=validated_date(row["first_collected_date"])
        if not (row["evidence_type"] in ("profile_price_card","provider_documented_price")
                and isinstance(row["plan_name"],str) and bool(row["plan_name"].strip())
                and date is not None and collected is not None and date<=today and collected<=today
                and url.scheme=="https" and bool(url.hostname) and not url.username and not url.password):
            return False
        kind=row["price_kind"]
        value=row["amount"]
        currency=row["currency"]
        period=row["billing_period"]
        # Quotes have no numeric price; zero observations are plan-level facts,
        # not proof of unlimited ongoing free access. Do not invent missing units.
        if kind=="quote_or_contact":
            return value is None and currency is None and period in (None,*PRICE_PERIODS)
        if kind in ("not_disclosed","included_in_subscription"):
            return (row["evidence_type"]=="provider_documented_price" and value is None and currency is None
                    and period in (None,*PRICE_PERIODS))
        if value is None:
            return False
        amount=Decimal(str(value))
        if not amount.is_finite():
            return False
        if kind=="free_or_zero_as_listed":
            return (amount==0 and (currency is None or bool(re.fullmatch(r"[A-Z]{3}",currency)))
                    and period in (None,*PRICE_PERIODS))
        return (amount>0 and bool(re.fullmatch(r"[A-Z]{3}",currency or ""))
                and period in PRICE_PERIODS
                and kind in ("listed_amount","starting_price"))
    except (InvalidOperation,ValueError,TypeError,KeyError):
        return False
def interface_release_eligible(row,today):
    try:
        url=urlsplit(row["source_url"])
        date=validated_date(row["checked_date"])
        return (row["kind"] in ("api","mcp") and row["status"] in ("documented","not_confirmed","needs_review","unavailable")
                and bool(row["product_id"]) and date is not None and date<=today
                and url.scheme=="https" and bool(url.hostname) and not url.username and not url.password)
    except (ValueError,TypeError,KeyError):
        return False
def directory_release_eligible(row):
    try:
        if not all(isinstance(row[k],str) and row[k].strip() for k in DIRECTORY_RELEASE_FIELDS):
            return False
        slug=row["product_id"]
        profile=urlsplit(row["profile_url"])
        official=urlsplit(row["official_url"])
        return (bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*",slug))
                and profile.scheme=="https" and profile.netloc=="sellbetterai.com"
                and profile.path.startswith("/tools/") and profile.path.endswith("/"+slug+"/")
                and not profile.query and not profile.fragment
                and official.scheme in ("https","http") and bool(official.hostname)
                and not official.username and not official.password)
    except (ValueError,TypeError,KeyError):
        return False

def automatic_interface_projection(row):
    # Source-checked, normalized research fields only. Raw free-form research notes
    # are not included in the scope of automatic commercial redistribution.
    result=dict(row)
    result["notes"]=None
    endpoint=result.get("endpoint_url")
    if endpoint:
        try:
            u=urlsplit(endpoint)
            if u.scheme!="https" or not u.hostname or u.username or u.password or u.query or u.fragment:
                result["endpoint_url"]=None
        except ValueError:
            result["endpoint_url"]=None
    # Do not pass through strings that look like actual credentials.
    for field in ("authentication","transport","rate_limits","access_pricing"):
        v=result.get(field)
        if isinstance(v,str) and (re.search(r"(?i)(?:sk-|ghp_|github_pat_|AIza)[A-Za-z0-9_-]{12,}",v) or re.search(r"(?i)(?:token|secret|api[_ -]?key)\s*[:=]\s*[A-Za-z0-9_-]{16,}",v)):
            result[field]=None
    return result

def catalog_automatic_allowed(name,row):
    if name in ("ai-tools-directory","ai-marketing-tools"):
        return directory_release_eligible(row)
    return name=="ai-tools-api-mcp"
def classify(name,row,decisions,today,pricing_policy=False,catalog_policy=False):
    if catalog_policy and name in ("ai-tools-directory","ai-marketing-tools") and not directory_release_eligible(row):
        return "data_quality_hold"
    if name=="ai-tools-api-mcp" and not interface_release_eligible(row,today):
        return "data_quality_hold"
    if name=="ai-software-pricing" and not price_release_eligible(row,today):
        return "data_quality_hold"
    d=decisions.get((name,rowid(name,row)))
    if not d:
        if name=="ai-software-pricing" and pricing_policy:return "approved"
        if catalog_policy and catalog_automatic_allowed(name,row):return "approved"
        return "pending"
    if d["status"]=="pending":return "pending"
    if d["status"]=="excluded":return "excluded"
    if d.get("expires_on") and validated_date(d["expires_on"])<today:return "expired"
    if d["row_sha256"]!=digest(row):
        if catalog_policy and catalog_automatic_allowed(name,row):return "approved"
        return "changed_requires_review"
    return "approved"

def csv_bytes(fields,rows):
    buf=io.StringIO(newline="")
    w=csv.DictWriter(buf,fieldnames=fields)
    w.writeheader()
    def cell(v):
        if v is None:return ""
        if isinstance(v,str) and v.lstrip().startswith(("=","+","-","@")):return "'"+v
        return v
    w.writerows({k:cell(v) for k,v in r.items()} for r in rows)
    return buf.getvalue().encode("utf-8")

def archive(path, tables, meta):
    contents={}
    for name,(fields,rows) in tables.items():
        contents[name+"/data.csv"]=csv_bytes(fields,rows)
        contents[name+"/data.json"]=canonical(rows)+b"\n"
    m={**meta,"sha256":{k:hashlib.sha256(v).hexdigest() for k,v in contents.items()}}
    contents["manifest.json"]=canonical(m)+b"\n"
    with zipfile.ZipFile(path,"x",compression=zipfile.ZIP_DEFLATED) as z:
        for k,v in sorted(contents.items()):
            info=zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0))
            info.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(info,v)
    with zipfile.ZipFile(path) as z:
        if z.testzip() is not None:raise ValueError("Archive verification failed")
        for k,v in m["sha256"].items():
            if hashlib.sha256(z.read(k)).hexdigest()!=v:raise ValueError("Archive hash mismatch")
    return m

def run(source,registry_path,output):
    manifest,tables=load_candidates(source)
    registry=json.loads(registry_path.read_text())
    decisions=approvals(registry)
    today=dt.datetime.now(dt.timezone.utc).date()
    pricing_policy=price_fact_policy(registry,today)
    catalog_policy=catalog_fact_policy(registry,today)
    output.mkdir(parents=True,exist_ok=False)
    approved,counts,review_queue={},{},[]
    for name,(fields,rows) in tables.items():
        chosen=[]
        count={}
        release_fields = release_field_names(name, fields)
        for row in rows:
            _,release_row=release_projection(name,fields,row)
            decision=decisions.get((name,rowid(name,release_row)))
            exact=bool(decision and decision.get("status")=="approved" and decision.get("row_sha256")==digest(release_row))
            if catalog_policy and name=="ai-tools-api-mcp" and not exact:
                release_row=automatic_interface_projection(release_row)
            status=classify(name,release_row,decisions,today,pricing_policy,catalog_policy)
            count[status]=count.get(status,0)+1
            entry={"dataset":name,"row_id":rowid(name,release_row),"row_sha256":digest(release_row),"status":status}
            if status=="approved":
                if exact:entry["approval_basis"]="exact_row"
                elif name=="ai-software-pricing":entry["approval_basis"]=PRICE_FACT_POLICY
                else:entry["approval_basis"]=CATALOG_FACT_POLICY
            review_queue.append(entry)
            if status=="approved":
                chosen.append(complete_price_release(release_row) if name=="ai-software-pricing" else release_row)
        approved[name]=(release_fields,chosen)
        counts[name]={"candidate":len(rows),"approved":len(chosen),"statuses":count}
    meta={"schema_version":1,"source_commit":manifest["source_commit"],"source_snapshot_date":manifest["snapshot_date"],
          "source_manifest_sha256":digest(manifest),"rights_registry_sha256":digest(registry),
          "reviewed_as_of":today.isoformat(),"pricing_fact_policy":PRICE_FACT_POLICY if pricing_policy else None,"catalog_fact_policy":CATALOG_FACT_POLICY if catalog_policy else None,"counts":counts,"directory_release_fields":list(DIRECTORY_RELEASE_FIELDS),"marketing_release_fields":list(DIRECTORY_RELEASE_FIELDS),"price_release_fields":list(PRICE_RELEASE_FIELDS),"limitations":["Dates are observations, not effective dates; price observations may overlap.","Zero prices describe the recorded plan, not unlimited or ongoing free access. Quote/contact amounts use quote_required; explicitly undisclosed or included amounts use not_disclosed or included_in_subscription. Missing currency/billing uses not_applicable or not_disclosed, never invented numbers. Public factual price policy does not grant rights to vendor text or services; explicit row decisions remain authoritative.","Published catalogue identity and source-checked interface facts may be covered by the owner-scoped policy; automatically released interface rows omit free-form research notes. Documented interfaces are not runtime tested; not_confirmed and needs_review do not imply absence; unavailable is limited to the source scope and date.","CSV escapes spreadsheet-sensitive prefixes; JSON retains values.","No publication or checkout is performed."]}
    archive(output/"candidate.zip",tables,{**meta,"status":"private_candidate_not_for_distribution"})
    (output/"review-queue.json").write_bytes(canonical(review_queue)+b"\n")
    # Even rights-approved exports remain PRIVATE and require separate go-live approval.
    directory_ids={r["product_id"] for r in approved["ai-tools-directory"][1]}
    if any(rows for _,rows in approved.values()):
        # A pricing or interface row must have an approved directory identity for usable joins.
        directory_ids={r["product_id"] for r in approved["ai-tools-directory"][1]}
        for name in ("ai-marketing-tools","ai-software-pricing","ai-tools-api-mcp"):
            fields,rows=approved[name]
            joined=[r for r in rows if r["product_id"] in directory_ids]
            counts[name]["approved_with_directory_join"]=len(joined)
            approved[name]=(fields,joined)
        if directory_ids:
            archive(output/"cleared-private.zip",approved,{**meta,"status":"rights_registry_cleared_private_not_published"})
    # A single private, atomic runtime projection; never use candidate data.
    # Explicitly omit free-form research notes from all API responses.
    runtime_names={"ai-tools-directory":"tools","ai-marketing-tools":"marketing","ai-software-pricing":"pricing","ai-tools-api-mcp":"integrations"}
    runtime={k:[{a:b for a,b in row.items() if a!="notes"} for row in approved[name][1] if row["product_id"] in directory_ids] for name,k in runtime_names.items()}
    runtime.update(schema_version=1,source_snapshot_date=manifest["snapshot_date"],source_commit=manifest["source_commit"])
    (output/"api-v1.json").write_bytes(canonical(runtime)+b"\n")
    (output/"report.json").write_bytes(canonical({**meta,"cleared_private_created":(output/"cleared-private.zip").exists()})+b"\n")
    print("Release gate completed; candidate retained privately; approved rows:",sum(len(r) for _,r in approved.values()))
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--source",type=Path,required=True);p.add_argument("--registry",type=Path,required=True);p.add_argument("--output",type=Path,required=True)
    a=p.parse_args();run(a.source,a.registry,a.output)
