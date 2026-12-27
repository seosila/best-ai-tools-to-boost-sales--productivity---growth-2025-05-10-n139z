#!/usr/bin/env python3
"""Low-volume pricing page change signals; never treats a hash as verified pricing."""
import argparse
import datetime as dt
import hashlib
from html.parser import HTMLParser
import ipaddress
import json
import re
import socket
import time
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser

AGENT="SellBetterAIPriceMonitor"
MAX_BYTES=2_000_000
PRICE=re.compile(r"(?:US\$|\$|€|£|\b(?:USD|EUR|GBP)\s*)\s*\d[\d,.]*(?:\s*/\s*(?:mo(?:nth)?|yr|year|user|seat))?",re.I)
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kw):
        return None
class Visible(HTMLParser):
    def __init__(self):
        super().__init__(); self.skip=[];self.parts=[]
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style","template","noscript"):self.skip.append(tag)
    def handle_endtag(self,tag):
        if self.skip and tag==self.skip[-1]:self.skip.pop()
    def handle_data(self,data):
        if not self.skip:self.parts.append(data)

def fingerprint(raw):
    p=Visible();p.feed(raw)
    text=" ".join(" ".join(p.parts).split())
    # Record only a digest of pricing-related text windows, not entire vendor HTML.
    windows=[text[max(0,m.start()-36):min(len(text),m.end()+42)] for m in PRICE.finditer(text)]
    if not windows:return "",0
    return hashlib.sha256(json.dumps(windows,ensure_ascii=False).encode()).hexdigest(),len(windows)

def public_url(url):
    u=urlsplit(url)
    if u.scheme!="https" or not u.hostname or u.username or u.password or u.port not in (None,443):
        raise ValueError("unsupported URL")
    addresses=socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM)
    if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
        raise ValueError("nonpublic address")
    return u

def fetch(url):
    public_url(url)
    opener=build_opener(ProxyHandler({}),NoRedirect())
    with opener.open(Request(url,headers={"User-Agent":AGENT+"/1.0","Accept":"text/html,text/plain","Accept-Encoding":"identity"}),timeout=12) as resp:
        raw=resp.read(MAX_BYTES+1)
        if len(raw)>MAX_BYTES:raise ValueError("response too large")
        ctype=resp.headers.get_content_type()
        if ctype not in ("text/html","text/plain","application/xhtml+xml"):raise ValueError("unsupported content")
        return raw.decode(resp.headers.get_content_charset() or "utf-8",errors="replace")

def as_utc(value):
    try:
        d=dt.datetime.fromisoformat(value.replace("Z","+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
    except (AttributeError,TypeError,ValueError):
        return None

def run(sources,prior,now,fetcher=fetch,resolver=public_url,delay=2):
    results=[];state=dict(prior);robots={};blocked_hosts=set()
    current=as_utc(now)
    if current is None:raise ValueError("invalid check timestamp")
    for src in sources:
        pid,url=src["product_id"],src["source_url"]
        row={"product_id":pid,"source_url":url,"checked_at":now,"status":"pending_source_review"}
        if not url:row["status"]="missing_source"
        elif src.get("automated_check_approved") is True and src.get("terms_review_date"):
            interval=src.get("check_interval_days")
            reviewed=as_utc(src["terms_review_date"])
            if interval not in (7,30) or reviewed is None or reviewed>current:
                row["status"]="invalid_source_policy";results.append(row);continue
            if current-reviewed>=dt.timedelta(days=90):
                row["status"]="terms_review_due";results.append(row);continue
            old=state.get(pid,{})
            last=as_utc(old.get("last_attempt_at")) if old.get("last_attempt_source_url")==url else None
            if last and current.date()-last.date()<dt.timedelta(days=interval):
                row["status"]="not_due"
                row["next_due_on"]=(last.date()+dt.timedelta(days=interval)).isoformat()
                results.append(row);continue
            # Record failures and successful attempts alike to avoid daily retries.
            state[pid]={**old,"last_attempt_at":now,"last_attempt_source_url":url}
            origin=""
            try:
                u=resolver(url);origin=f"https://{u.netloc}"
                if origin in blocked_hosts:raise ValueError("host temporarily deferred")
                if origin not in robots:
                    try:
                        parser=RobotFileParser()
                        parser.parse(fetcher(origin+"/robots.txt").splitlines())
                        robots[origin]=parser
                    except HTTPError as e:
                        if e.code not in (404,410):raise
                        robots[origin]=None
                parser=robots[origin]
                if parser and not parser.can_fetch(AGENT,url):
                    row["status"]="robots_disallowed"
                elif parser and (parser.crawl_delay(AGENT) or 0)>delay:
                    row["status"]="crawl_delay_requires_review"
                elif parser and parser.request_rate(AGENT):
                    row["status"]="rate_policy_requires_review"
                else:
                    # Low volume; read only the approved URL once, never follow redirects.
                    time.sleep(delay)
                    digest,count=fingerprint(fetcher(url))
                    if not digest:row["status"]="no_visible_price_signal"
                    else:
                        old=state.get(pid,{})
                        row["status"]="baseline_signal" if old.get("source_url")!=url or not old.get("digest") else ("same_signal" if old["digest"]==digest else "change_candidate")
                        row["price_tokens"]=count
                        # Keep pending differences until a reviewer explicitly clears them.
                        row["review_pending"]=bool(old.get("review_pending") or row["status"] in ("baseline_signal","change_candidate"))
                        state[pid]={**state[pid],"source_url":url,"digest":digest,"last_signal_at":now,"review_pending":row["review_pending"]}
            except HTTPError as e:
                row["status"]="unavailable_http_"+str(e.code)
                if e.code in (401,403,429) and origin:blocked_hosts.add(origin)
            except (ValueError,OSError,UnicodeError):
                row["status"]="unavailable_needs_review"
        results.append(row)
    return state,results

def main():
    a=argparse.ArgumentParser()
    a.add_argument("--sources",type=Path,required=True);a.add_argument("--prior",type=Path,required=True);a.add_argument("--output",type=Path,required=True)
    args=a.parse_args()
    args.output.mkdir(parents=True,exist_ok=False)
    sources=json.loads(args.sources.read_text());prior=json.loads(args.prior.read_text())
    if not isinstance(sources,list) or not isinstance(prior,dict):raise ValueError("invalid source/state file")
    if len({r["product_id"] for r in sources})!=len(sources):raise ValueError("duplicate source record")
    state,results=run(sources,prior,dt.datetime.now(dt.timezone.utc).isoformat())
    (args.output/"state.json").write_text(json.dumps(state,indent=2)+"\n")
    (args.output/"review.json").write_text(json.dumps(results,indent=2)+"\n")
    from collections import Counter
    print(dict(Counter(r["status"] for r in results)))
if __name__=="__main__":main()
