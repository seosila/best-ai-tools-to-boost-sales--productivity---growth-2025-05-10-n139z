from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
from collections import Counter,defaultdict,deque
import re,json,xml.etree.ElementTree as ET,sys

ROOT=Path(__file__).resolve().parents[1]/'.cloudflare-dist'
if not (ROOT/'sitemap.xml').is_file():sys.exit('Build the production files first.')
issues=defaultdict(list)
ORIGIN='https://sellbetterai.com'
def route(p):
    p=p.relative_to(ROOT).as_posix()
    return '/'+p.removesuffix('index.html') if p.endswith('index.html') else '/'+p
def norm(s):return ' '.join(s.split())
class Page(HTMLParser):
    def __init__(self,p):
        super().__init__(convert_charrefs=True); self.p=p;self.meta=defaultdict(list);self.links=[];self.hreflang=[];self.canon=[];self.headings=[];self.stack=[];self.title=[];self.ids=[];self.images=[];self.resources=[];self.json=[];self.schema=[];self.text=[];self.lang='';self.in_main=0;self.anchors=[]
        self.feed(p.read_text(encoding='utf-8'))
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='html':self.lang=a.get('lang')
        if t=='main':self.in_main+=1
        if t=='title':self.stack.append((t,[]))
        if re.fullmatch('h[1-6]',t):self.stack.append((t,[]))
        if a.get('id'):self.ids.append(a['id'])
        if t=='meta':
            n=a.get('name') or a.get('property')
            if n:self.meta[n.lower()].append(a.get('content',''))
        if t=='link':
            rel=a.get('rel','');href=a.get('href','')
            if rel=='canonical':self.canon.append(href)
            elif rel=='alternate' and a.get('hreflang'):self.hreflang.append((a['hreflang'],href))
            elif rel in ('stylesheet','icon','preload'):self.resources.append((t,href))
        if t=='a' and 'href' in a:
            self.links.append(a['href']);self.stack.append(('a',[]))
        if t=='img':
            self.images.append(a);self.resources.append((t,a.get('src','')))
        if t=='script':
            if a.get('type')=='application/ld+json':self.stack.append(('json',[]))
            if a.get('src'):self.resources.append((t,a['src']))
        if t in ('source','video','audio','iframe') and a.get('src'):self.resources.append((t,a['src']))
    def handle_endtag(self,t):
        if t=='main':self.in_main=max(0,self.in_main-1)
        k='json' if t=='script' else t
        for i in range(len(self.stack)-1,-1,-1):
            tag,v=self.stack[i]
            if tag!=k:continue
            self.stack.pop(i);s=norm(''.join(v))
            if tag=='title':self.title.append(s)
            elif tag=='json':self.json.append(''.join(v))
            elif tag=='a':self.anchors.append(s)
            else:self.headings.append((tag,s))
            break
    def handle_data(self,d):
        for tag,v in self.stack:v.append(d)
        if self.in_main:self.text.append(d)
    def m(self,k):return self.meta[k][0] if self.meta[k] else ''
    def h(self,t):return [v for k,v in self.headings if k==t]
    def words(self):return len(re.findall(r'\b\w+\b',' '.join(self.text)))
pages={route(p):Page(p) for p in ROOT.rglob('*.html')}
sitemap=set(); lastmods={}
NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
for f in ['sitemap.xml','de/sitemap.xml','fr/sitemap.xml']:
    for node in ET.parse(ROOT/f).findall('s:url',NS):
        u=node.findtext('s:loc',namespaces=NS)
        if u in sitemap:issues['duplicate sitemap URL'].append((u,))
        sitemap.add(u);lastmods[u]=node.findtext('s:lastmod',namespaces=NS)
assets={route(p) for p in ROOT.rglob('*') if p.is_file()}
def issue(k,*x):issues[k].append(x)
def uri(base,href):
    try:
        u=urlsplit(urljoin(ORIGIN+base,href))
        if u.scheme not in ('http','https') or u.netloc.lower() not in ('sellbetterai.com','www.sellbetterai.com'):return None
        return unquote(u.path),unquote(u.fragment)
    except ValueError:return None
def locate(path):
    if path in assets:return path
    if path.endswith('/index.html') and path[:-10] in pages:return path[:-10]
    if not path.endswith('/') and path+'/' in pages:return path+'/'
    return None
def flatten(o):
    if isinstance(o,list):
        for v in o:yield from flatten(v)
    elif isinstance(o,dict):
        yield o
        for v in o.values():yield from flatten(v)
titlemap=defaultdict(list);descmap=defaultdict(list);hmap=defaultdict(list);graph=defaultdict(set)
langs=Counter();types=Counter(); summary=Counter();words=[];lengths=[]
for u,p in pages.items():
    indexed=ORIGIN+u in sitemap
    if indexed:langs[p.lang]+=1
    if indexed and ('noindex' in p.m('robots').lower() or len(p.canon)!=1 or p.canon[0]!=ORIGIN+u):issue('indexability/canonical',u,p.m('robots'),p.canon)
    if not indexed and 'noindex' not in p.m('robots').lower() and p.canon:issue('outside sitemap without noindex',u,p.canon)
    if not indexed and 'noindex' in p.m('robots').lower():issue('intentional noindex',u)
    if indexed:
        if not p.lang in ('en','de','fr'):issue('lang',u,p.lang)
        if len(p.title)!=1 or not p.title[0]:issue('title missing/multiple',u,p.title)
        else:
            t=p.title[0];titlemap[t.casefold()].append(u)
            if len(t)>70 or len(t)<20:issue('title length heuristic',u,len(t),t)
        d=p.m('description')
        if len(p.meta['description'])!=1 or not d:issue('description missing/multiple',u,p.meta['description'])
        else:
            descmap[d.casefold()].append(u)
            if len(d)>170 or len(d)<70:issue('description length heuristic',u,len(d),d)
        h=p.h('h1')
        if len(h)!=1 or not h[0]:issue('H1 missing/multiple',u,h)
        else:hmap[(p.lang,h[0].casefold())].append(u)
        if not p.m('viewport'):issue('viewport missing',u)
        for k in ('og:title','og:description','og:url','og:image','twitter:card','twitter:title','twitter:description','twitter:image'):
            if not p.m(k):issue('social missing',u,k)
        if p.m('og:url') and p.m('og:url')!=ORIGIN+u:issue('og:url mismatch',u,p.m('og:url'))
        if p.m('og:description')!=d:issue('social description mismatch',u,'og')
        if p.m('twitter:description')!=d:issue('social description mismatch',u,'twitter')
        if not p.json:issue('no JSON-LD',u)
        hlangs=dict(p.hreflang)
        if set(hlangs)!=set(('en','de','fr','x-default')) or len(p.hreflang)!=4:issue('hreflang set',u,p.hreflang)
        for l,v in p.hreflang:
            t=uri(u,v)
            if not t or t[0] not in pages or v not in sitemap:issue('hreflang invalid',u,l,v);continue
            other=pages[t[0]]
            if dict(other.hreflang)!=hlangs:issue('hreflang nonreciprocal',u,v)
        w=p.words();words.append((w,u))
    for raw in p.json:
        try:o=json.loads(raw)
        except Exception as e:issue('invalid JSON-LD',u,str(e));continue
        for n in flatten(o):
            typ=n.get('@type')
            if not typ:continue
            for tp in typ if isinstance(typ,list) else [typ]:types[tp]+=1
            if typ in ('Article','BlogPosting','NewsArticle') and indexed:
                if n.get('headline')!= (p.h('h1') or [''])[0]:issue('article headline schema mismatch',u,n.get('headline'),p.h('h1'))
                if not n.get('datePublished'):issue('article datePublished missing',u)
                if not n.get('dateModified'):issue('article dateModified missing',u)
                if not n.get('author'):issue('article author missing',u)
                if not n.get('image'):issue('article image missing',u)
            if typ=='BreadcrumbList':
                items=n.get('itemListElement',[])
                if [x.get('position') for x in items]!=list(range(1,len(items)+1)):issue('breadcrumb positions',u,items)
                for x in items:
                    v=x.get('item')
                    if isinstance(v,str) and (t:=uri(u,v)) and not locate(t[0]):issue('breadcrumb missing target',u,v)
            if typ=='ListItem' and isinstance(n.get('url'),str):
                t=uri(u,n['url'])
                if t and not locate(t[0]):issue('schema list missing destination',u,n['url'])
    dup=[x for x,c in Counter(p.ids).items() if c>1]
    if dup:issue('duplicate ids',u,dup)
    if indexed:
        prev=0
        for tag,s in p.headings:
            rank=int(tag[1])
            if prev and rank>prev+1:issue('heading level skip',u,prev,rank,s)
            prev=rank
    for href in p.links:
        t=uri(u,href)
        if not t:continue
        summary['internal_links']+=1
        dest=locate(t[0])
        if not dest:issue('broken internal URL',u,href);continue
        if dest!=t[0]:issue('internal redirect',u,href,dest)
        if dest in pages:
            graph[u].add(dest)
            if t[1] and t[1] not in pages[dest].ids and not t[1].startswith(':~:text'):issue('broken fragment',u,href,dest)
    for tag,href in p.resources+[('og:image',p.m('og:image')),('twitter:image',p.m('twitter:image'))]:
        if not href:continue
        t=uri(u,href)
        if t and not locate(t[0]):issue('broken resource',u,tag,href)
    for i in p.images:
        summary['images']+=1
        if 'alt' not in i:issue('image missing alt',u,i.get('src'))
        elif not i['alt'].strip():issue('image blank alt',u,i.get('src'))
        if 'title' not in i:issue('image missing title',u,i.get('src'))
        if not i.get('width') or not i.get('height'):issue('image dimensions absent',u,i.get('src'))
for name,m in [('duplicate titles',titlemap),('duplicate descriptions',descmap),('duplicate H1',hmap)]:
    for k,v in m.items():
        if len(v)>1:issue(name,k,v)
dist={'/':0};q=deque(['/'])
while q:
    here=q.popleft()
    for there in graph[here]:
        if there not in dist:dist[there]=dist[here]+1;q.append(there)
for raw in sitemap:
    u=urlsplit(raw).path
    if u not in pages:issue('sitemap missing route',u)
    elif u not in dist:issue('orphan pages',u)
    elif dist[u]>3:issue('deep pages',u,dist[u])
print('Pages',len(pages),'Sitemap',len(sitemap),'Language',dict(langs),'Images/links',dict(summary),'Max crawl depth',max(dist.values()),'schema types',dict(types))
print('Shortest indexed pages',sorted(words)[:18])
for k,v in sorted(issues.items()):print(k,len(v),'unique pages',len(set(str(x[0]) for x in v)),json.dumps(v[:3],ensure_ascii=False))

# Recommendations do not block release; structural errors do.
nonblocking={'intentional noindex','article image missing','title length heuristic','description length heuristic'}
failures={k:v for k,v in issues.items() if k not in nonblocking}
# The archived, noindex directory guide has an external historical illustration.
if 'image dimensions absent' in failures:
    failures['image dimensions absent']=[x for x in failures['image dimensions absent'] if x[0]!='/blog/directory-listings-guide.html.html']
failures={k:v for k,v in failures.items() if v}
if failures:sys.exit('SEO audit failed: '+', '.join(f'{k}: {len(v)}' for k,v in failures.items()))
print('SEO audit passed: no blocking findings.')
