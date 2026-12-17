"""Independently audit public HTML hyperlinks before deploy, optionally live."""
import argparse
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET
import time

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'.cloudflare-dist'
SITE='https://sellbetterai.com/'
INTERNAL={'sellbetterai.com','www.sellbetterai.com'}
EXCEPTIONS=json.loads((ROOT/'scripts/editorial-link-exceptions.json').read_text(encoding='utf-8'))

class Links(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.external=[]
        self.internal=[]
    def handle_starttag(self,tag,attrs):
        if tag not in ('a','area'): return
        a=dict(attrs)
        if 'href' not in a or a['href'] is None: return
        href=a['href']
        try: u=urlsplit(urljoin(SITE,href))
        except ValueError: return
        if u.scheme.lower() not in ('http','https'): return
        tokens=frozenset((a.get('rel') or '').lower().split())
        if (u.hostname or '').lower().rstrip('.') in INTERNAL:
            self.internal.append((href,tokens))
        else:
            self.external.append((href,tokens,(u.hostname or '').lower()))
def parse(html):
    p=Links()
    p.feed(html)
    p.close()
    return p

def payload(p):
    return Counter(href for href,_,_ in p.external)

def check(source,output,label,file):
    assert payload(source)==payload(output), f'External href changed: {label}'
    remaining=Counter(EXCEPTIONS.get(str(file),{}))
    expected=Counter()
    for href,tokens,_ in source.external:
        t=set(tokens)-{'dofollow'}
        follow=remaining[href]>0 and not ({'sponsored','ugc'} & t)
        if follow:
            remaining[href]-=1
            t.discard('nofollow')
        else:
            t.add('nofollow')
        expected[(href,frozenset(t))]+=1
    actual=Counter((href,tokens) for href,tokens,_ in output.external)
    assert expected==actual, f'{label}: rel policy mismatch; missing={expected-actual}, unexpected={actual-expected}'
    assert not (Counter(source.internal)-Counter(output.internal)),f'{label}: internal links changed'


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--live',action='store_true')
    args=parser.parse_args()
    files=sorted(DIST.rglob('*.html'))
    assert files,'Build the site first'
    counts=Counter()
    langs={'EN':Counter(),'DE':Counter(),'FR':Counter()}
    domains=Counter()
    for path in files:
        rel=path.relative_to(DIST)
        source=parse((ROOT/rel).read_text(encoding='utf-8-sig'))
        output=parse(path.read_text(encoding='utf-8-sig'))
        check(source,output,rel,rel)
        stats=Counter(pages=1,external_links=len(output.external),pages_with_external=bool(output.external),source_missing_nofollow=sum('nofollow' not in t for _,t,_ in source.external),sponsored_links=sum('sponsored' in t for _,t,_ in output.external),editorial_follow=sum('nofollow' not in t for _,t,_ in output.external),nofollow_links=sum('nofollow' in t for _,t,_ in output.external))
        counts.update(stats)
        langs['DE' if str(rel).startswith('de/') else 'FR' if str(rel).startswith('fr/') else 'EN'].update(stats)
        domains.update(h for _,_,h in output.external)
    for lang,stats in langs.items(): print(f'{lang}: {dict(stats)}')
    print(f'TOTAL: {dict(counts)}; unique external domains: {len(domains)}; unapproved external follow links: 0',flush=True)
    if args.live:
        ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
        urls=[e.text for p in (DIST/'sitemap.xml',DIST/'de/sitemap.xml',DIST/'fr/sitemap.xml') for e in ET.parse(p).findall('s:url/s:loc',ns)]
        assert len(urls)==len(set(urls))
        def verify(url):
            try:
                path=urlsplit(url).path.lstrip('/')
                path=path+'index.html' if not path or path.endswith('/') else path
                expected=parse((DIST/path).read_text(encoding='utf-8-sig'))
                with urlopen(Request(url,headers={'User-Agent':'SellBetterAI outbound link audit'}),timeout=20) as res:
                    assert res.status==200 and res.geturl()==url
                    live=parse(res.read().decode('utf-8-sig'))
                check(expected,live,url,path)
                return url,'',(len(live.external),sum('nofollow' not in t for _,t,_ in live.external))
            except Exception as e:
                return url,str(e),(0,0)
        remaining=urls
        verified={}
        for delay in (0,3,8):
            if delay: time.sleep(delay)
            with ThreadPoolExecutor(max_workers=8) as pool:
                results=list(pool.map(verify,remaining))
            for u,err,n in results:
                if not err: verified[u]=n
            remaining=[u for u,err,n in results if err]
            if not remaining: break
        for u,err,n in results:
            if err: print('FAIL',u,err)
        print(f'LIVE: {len(verified)}/{len(urls)} canonical pages; {sum(n[0] for n in verified.values())} external hyperlinks verified; {sum(n[1] for n in verified.values())} approved editorial follow links, {sum(n[0]-n[1] for n in verified.values())} nofollow links; zero unapproved follow links.',flush=True)
        assert not remaining,'Live outbound link audit failed'
if __name__=='__main__': main()
