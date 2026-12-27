"""Private free-access & quoted-price companions: sync source, retain research, exact-row release gate."""
import argparse, csv, datetime as dt, hashlib, json, re
from pathlib import Path
from urllib.parse import urlsplit
from collections import defaultdict

FREE_RE = re.compile(r'\bfree\b|\btrial\b|^\$0(?:\D|$)|^0\s*(?:BDT|NOK)', re.I)
def digest(obj):
    return hashlib.sha256(json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def write(p,x): p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def is_free(r):
    return r['price_kind']=='free_or_zero_as_listed' or bool(FREE_RE.search(r['plan_name']+' '+r['price_as_listed']))
def valid_source(r):
    try:
        d=dt.date.fromisoformat(r['checked_on']); u=urlsplit(r['source_url'])
        return bool(u.scheme=='https' and u.hostname and not u.username and not u.password and d<=dt.datetime.now(dt.timezone.utc).date())
    except (ValueError,TypeError,KeyError): return False
def fact_id(row):
    return digest(row)
def project(free,quote,scope):
    maps={(r['product_id'],r['kind'],r['source_url'],r['checked_on']):r['scope_code'] for r in scope}
    rows=[]
    for c in free['current_checks']:
        key=(c['product_id'],c['kind'],c['source_url'],c['checked_on'])
        if key not in maps: continue # scope must be explicitly reviewed
        row={k:c.get(k) for k in ('product_id','kind','source_url','checked_on','allowance_quantity','allowance_unit','allowance_reset','trial_duration_days','card_required','allowance_expiration_days','automatic_charge')}
        row['scope_code']=maps[key]
        # Credit expiration is not itself proof of trial duration.
        if c['product_id']=='floowed': row['trial_duration_days']=None
        row['table']='free_access'
        rows.append({'fact_id':fact_id(row),**row})
    for c in quote['current_checks']:
        row={k:c.get(k) for k in ('product_id','plan_name','source_url','checked_on','quote_model','pricing_basis','contract_term','minimum_quantity','minimum_unit','public_amount','currency')}
        row['table']='quoted_price'
        rows.append({'fact_id':fact_id(row),**row})
    ids=[r['fact_id'] for r in rows]
    if len(ids)!=len(set(ids)):raise ValueError('Duplicate companion fact')
    return rows
def approved(rows,registry,products):
    if registry.get('schema_version')!=1:raise ValueError('Bad companion rights schema')
    valid={x['fact_id']:x for x in registry['approvals']}
    if len(valid)!=len(registry['approvals']):raise ValueError('Duplicate companion approval')
    out=[]
    for row in rows:
        right=valid.get(row['fact_id'])
        if row['product_id'] not in products or not valid_source(row) or not right:continue
        if right.get('status')!='approved' or right.get('scope')!='commercial_redistribution' or right.get('row_sha256')!=digest(row) or not right.get('evidence_ref') or not right.get('reviewer') or not right.get('basis'):continue
        out.append(row)
    return out
def csvwrite(p,rows):
    fields=list(dict.fromkeys(k for r in rows for k in r))
    with p.open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields);w.writeheader()
        def safe(v):
            if isinstance(v,(dict,list)): return json.dumps(v,ensure_ascii=False)
            if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')):return "'"+v
            return v
        w.writerows({k:safe(v) for k,v in r.items()} for r in rows)
def run(source,free,quote,scope,rights,directory_rights):
    manifest=read(source/'manifest.json')
    for n in ('products.json','price-history.json'):
        if hashlib.sha256((source/n).read_bytes()).hexdigest()!=manifest['files'][n]: raise ValueError('Source checksum mismatch')
    products=read(source/'products.json'); history=read(source/'price-history.json')
    pids={r['product_id'] for r in products}
    if len(pids)!=len(products):raise ValueError('Duplicate product')
    # Source historical observations are cumulative; never overwrite curated evidence or change its original date.
    hist={r['observation_id']:r for r in history}
    for seed in (free,quote):
        if any(r['observation_id'] not in hist for r in seed['historical_evidence']):raise ValueError('Curated observation missing from cumulative source')
    oldfree={r['observation_id']:r for r in free['historical_evidence']}
    freehist=[{**r,'classification':oldfree.get(r['observation_id'],{}).get('classification','new_source_signal_needs_review')} for r in history if is_free(r) or r['observation_id'] in oldfree]
    quotehist=[r for r in history if r['price_kind']=='quote_or_contact']
    free_by=defaultdict(list);quote_by=defaultdict(list);fh=defaultdict(list);qh=defaultdict(list)
    prev={r['product_id']:r for r in free['products']}
    for r in free['current_checks']:free_by[r['product_id']].append(r)
    for r in quote['current_checks']:quote_by[r['product_id']].append(r)
    for r in freehist:fh[r['product_id']].append(r['observation_id'])
    for r in quotehist:qh[r['product_id']].append(r['observation_id'])
    fs=[];qs=[]
    for p in products:
        pid=p['product_id']; old=prev.get(pid,{})
        fs.append(dict(product_id=pid,product_name=p['product_name'],category_id=p['category_id'],historical_profile_free_status=p['ongoing_free_access'],historical_profile_trial_status=p['trial_status'],historical_profile_checked_on=p['free_trial_source_check_date'],historical_observation_ids=fh[pid],reviewed_ongoing_free_status=old.get('ongoing_free_access','unknown'),reviewed_trial_status=old.get('trial_status','unknown'),current_source_checks=free_by[pid],review_status='provider_source_checked_some_fields' if free_by[pid] else ('historical_evidence_needs_review' if fh[pid] or p['ongoing_free_access'] in ('documented','included in host product') or p['trial_status']=='documented' else 'not_established')))
        qs.append(dict(product_id=pid,product_name=p['product_name'],category_id=p['category_id'],historical_observation_ids=qh[pid],current_source_checks=quote_by[pid],review_status='provider_source_checked_some_plans' if quote_by[pid] else ('historical_quote_signal_needs_review' if qh[pid] else 'not_established')))
    # Use the same directory identity gate as the main release; companion facts themselves retain exact approval.
    from release_datasets import DIRECTORY_RELEASE_FIELDS, approvals, classify, catalog_fact_policy
    today=dt.datetime.now(dt.timezone.utc).date()
    dr=approvals(directory_rights)
    policy=catalog_fact_policy(directory_rights,today)
    allowed={p['product_id'] for p in products if classify('ai-tools-directory',{k:p[k] if p[k] not in ('','undated') else None for k in DIRECTORY_RELEASE_FIELDS},dr,today,catalog_policy=policy)=='approved'}
    cand=project(free,quote,scope)
    cleared=approved(cand,rights,allowed)
    tables={'free-access-products':fs,'free-access-evidence':freehist,'quoted-price-products':qs,'quoted-price-evidence':quotehist,'pricing-companion-candidates':cand,'pricing-companion-cleared':cleared}
    for name,rows in tables.items():
        write(source/(name+'.json'),rows);csvwrite(source/(name+'.csv'),rows)
    report={'schema_version':1,'status':'private_not_published','source_commit':manifest['source_commit'],'snapshot_date':manifest['snapshot_date'],'products':len(products),'free_historical_rows':len(freehist),'quote_historical_rows':len(quotehist),'free_verified_facts':len(free['current_checks']),'quote_verified_facts':len(quote['current_checks']),'candidate_facts':len(cand),'cleared_free_facts':sum(r['table']=='free_access' for r in cleared),'cleared_quote_facts':sum(r['table']=='quoted_price' for r in cleared),'new_website_signals_need_review':sum(r['classification']=='new_source_signal_needs_review' for r in freehist),'limitations':['Public site edits supply historical signals, not automatic provider verification.','Current provider facts remain tied to their original check dates.','Exact-row approval is required for new or changed commercial facts.','No prices are imputed for custom offers.']}
    write(source/'pricing-companion-report.json',report)
    manifest['table_counts'].update({k:len(v) for k,v in tables.items()})
    manifest['pricing_companion']=report
    manifest['files']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(source.iterdir()) if p.name!='manifest.json'}
    write(source/'manifest.json',manifest)
    print(json.dumps(report))
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('source','free','quote','scope','rights','directory-rights'):p.add_argument('--'+arg,type=Path,required=True)
    a=p.parse_args();run(a.source,read(a.free),read(a.quote),read(a.scope),read(a.rights),read(a.directory_rights))
