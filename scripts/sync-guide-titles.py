#!/usr/bin/env python3
"""Synchronize editorial link labels from the localized destination H1.

Run with --write after an editorial title change, then without it to check.
Only tracked HTML and llms.txt are read; URLs and contextual prose are preserved.
"""
import argparse
import collections
import html
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
ARGS = argparse.ArgumentParser(description=__doc__)
ARGS.add_argument('--write', action='store_true')
WRITE = ARGS.parse_args().write
files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
sources = {p: (ROOT/p).read_bytes().decode('utf-8') for p in files if p.endswith('.html')}
def plain(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', s)).split())
def attr(s, n):
    m = re.search(r'(?<![\w-])'+n+r'\s*=\s*(["\'])(.*?)\1', s, re.S|re.I)
    return html.unescape(m[2]) if m else ''
def canon(p):
    return '/'+p.removesuffix('index.html') if p.endswith('/index.html') else '/'+p
def target(p, href):
    if not href or href.startswith('#'): return ''
    u = urlsplit(urljoin('https://sellbetterai.com'+canon(p), href))
    if u.netloc != 'sellbetterai.com': return ''
    return u.path.removesuffix('index.html') if u.path.endswith('/index.html') else u.path
def esc(s):
    return html.escape(s, quote=False)
def ea(s):
    return html.escape(s, quote=True)
guides = {}
descs = {}
for p, s in sources.items():
    if re.fullmatch(r'blog/(?!index\.html)[^/]+\.html|de/ratgeber/[^/]+/index\.html|fr/guides/[^/]+/index\.html', p):
        h = re.search(r'<h1\b[^>]*>(.*?)</h1>', s, re.S|re.I)
        assert h, p
        guides[canon(p)] = plain(h[1])
        descs[canon(p)] = next((attr(m[0], 'content') for m in re.finditer(r'<meta\b[^>]*>', s) if attr(m[0], 'name') == 'description'), '')
anchors = re.compile(r'(<a\b[^>]*>)(.*?)</a>', re.S|re.I)
bottom = re.compile(r'[ \t]*<section\b[^>]*class="guide-prototype-read-next"[^>]*>[\s\S]*?</section>\r?\n?', re.I)
arrow = re.compile(r'(\s*<span\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?</span>\s*)$', re.I)
counts = collections.Counter()
changed = {}
old_titles = collections.defaultdict(set)

# Collect old title labels from actual title-bearing positions first. This also
# catches obsolete full titles used in prose elsewhere on the site.
for p, s in sources.items():
    s = bottom.sub('', s)
    for m in anchors.finditer(s):
        t = target(p, attr(m[1], 'href'))
        if t not in guides: continue
        if 'guide-prototype-related' in attr(m[1], 'class').split() or re.search(r'<h[234]\b[^>]*>\s*$', s[max(0,m.start()-120):m.start()]):
            old_titles[t].add(plain(arrow.sub('',m[2])))

generic = re.compile(r'^(?:EN|DE|FR|English|Deutsch|Fran[çc]ais|Read (?:article|guide|the .*?)|Lire (?:le|la|l[’\']).*|Ratgeber lesen|Artikel lesen|Vergleich lesen|Vollständigen Bericht lesen|Mehr erfahren|En savoir plus|Learn more|Explore a comparison|Vergleich entdecken|Explorer un comparatif)[\s→↗»›]*$', re.I)
def set_attr(tag, key, value):
    return re.sub(r'(?<![\w-])'+key+r'\s*=\s*(["\'])(.*?)\1', lambda m: key+'="'+ea(value)+'"', tag, count=1, flags=re.S|re.I)

for p, original in sources.items():
    s = original
    own = canon(p)
    if own in guides:
        s, n = bottom.subn('', s)
        counts['read_next_removed'] += n
        # Current-page breadcrumbs must also reflect the destination title.
        s = re.sub(r'(<span\b[^>]*aria-current="page"[^>]*>)(.*?)</span>', lambda m: m[1]+esc(guides[own])+'</span>' if plain(m[2])!=guides[own] else m[0], s, flags=re.S|re.I)
    # Listing summaries should not describe obsolete scope when the title has changed.
    def card(m):
        block = m[0]
        h = re.search(r'<h3\b[^>]*>\s*<a\b([^>]*)>(.*?)</a>\s*</h3>', block, re.S|re.I)
        if h:
            t=target(p, attr(h[1],'href'))
            if t in guides and plain(h[2])!=guides[t] and descs[t]:
                block = block[:h.end()]+re.sub(r'(<p\b[^>]*>).*?</p>', lambda a:a[1]+esc(descs[t])+'</p>',block[h.end():],count=1,flags=re.S|re.I)
                counts['card_summaries']+=1
        return block
    s=re.sub(r'<article\b[^>]*class="(?:gi-entry|home-card home-guide)"[^>]*>.*?</article>',card,s,flags=re.S|re.I)
    def link(m):
        tag, body = m[1], m[2]
        t = target(p, attr(tag, 'href'))
        if t not in guides: return m[0]
        counts['article_links_audited'] += 1
        title = guides[t]
        classes = attr(tag, 'class').split()
        label = plain(arrow.sub('', body)).strip(' →↗»›')
        # A compact, unchanged pricing-report label is part of the shared footer,
        # not a title card; the production shell deliberately uses that wording.
        if t in {'/blog/ai-tools-pricing-report-2026.html','/de/ratgeber/ki-tools-preisstudie-2026/','/fr/guides/etude-des-prix-des-outils-ia-2026/'} and s.rfind('<footer',0,m.start())>s.rfind('</footer>',0,m.start()):
            return m[0]
        # Keep language selectors, image links, generic navigation and CTA wording.
        if 'gi-read' in classes:
            aria = attr(tag,'aria-label')
            prefix = aria.split(':',1)[0]+': ' if ':' in aria else ''
            if aria and prefix and aria != prefix+title: tag=set_attr(tag,'aria-label',prefix+title)
        elif 'profile-resource' in classes:
            body=re.sub(r'(<strong\b[^>]*>)(.*?)</strong>',lambda a:a[1]+esc(title)+'</strong>' if plain(a[2])!=title else a[0],body,count=1,flags=re.S|re.I)
        elif 'ft-tool-card' in classes:
            h=re.search(r'<h3\b[^>]*>(.*?)</h3>',body,re.S|re.I)
            if h and plain(h[1])!=title:
                body=body[:h.end()]+re.sub(r'(<p\b[^>]*>).*?</p>',lambda a:a[1]+esc(descs[t])+'</p>',body[h.end():],count=1,flags=re.S|re.I) if descs[t] else body
                body=re.sub(r'(<h3\b[^>]*>).*?</h3>',lambda a:a[1]+esc(title)+'</h3>',body,count=1,flags=re.S|re.I)
        elif label and not generic.fullmatch(label) and not re.search(r'<(?:img|svg|h[1-6]|p|strong|div)\b',body,re.I):
            before=s[:m.start()]
            in_paragraph=before.rfind('<p')>before.rfind('</p>')
            start=s[max(0,m.start()-120):m.start()]
            heading=bool(re.search(r'<h[234]\b[^>]*>\s*$',start))
            if ('guide-prototype-related' in classes or heading or not in_paragraph or label in old_titles[t]) and label!=title:
                suffix=arrow.search(body)
                body=esc(title)+(suffix[1] if suffix else '')
        # Only update attributes which are article names, not language labels.
        for key in ('title','aria-label'):
            value=attr(tag,key)
            if value and value!=title and value in old_titles[t]:
                tag=set_attr(tag,key,title)
        result=tag+body+'</a>'
        if result!=m[0]:counts['links_updated']+=1
        return result
    s=anchors.sub(link,s)
    # Keep structured lists in sync without altering unrelated JSON-LD.
    def schema(m):
        obj=json.loads(m[2])
        def walk(v):
            if isinstance(v,list):
                return sum(walk(x) for x in v)
            if not isinstance(v,dict):return 0
            n=0
            if v.get('@type')=='ListItem' and isinstance(v.get('name'),str):
                href=v.get('url') or v.get('item')
                if isinstance(href,str):
                    t=target(p,href)
                    if t in guides and v['name']!=guides[t]:
                        v['name']=guides[t]; n+=1
            return n+sum(walk(x) for x in v.values())
        n=walk(obj)
        counts['schema_titles_updated']+=n
        return m[1]+json.dumps(obj,ensure_ascii=False,separators=(',',':'))+m[3] if n else m[0]
    s=re.sub(r'(<script\b[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)',schema,s,flags=re.S|re.I)
    if s!=original:changed[p]=s

p='llms.txt'
original=(ROOT/p).read_bytes().decode('utf-8')
def markdown(m):
    t=target(p,m[2])
    if t not in guides or m[1]==guides[t]:return m[0]
    counts['llms_titles_updated']+=1
    return '['+guides[t]+']('+m[2]+')'
s=re.sub(r'\[([^\]\n]+)\]\((https://sellbetterai\.com/[^)]+)\)',markdown,original)
if s!=original:changed[p]=s
print(json.dumps({'html_pages_checked':len(sources),'article_titles':len(guides),'files_changed':len(changed),**counts},ensure_ascii=False,indent=2))
if WRITE:
    for p,s in changed.items():(ROOT/p).write_bytes(s.encode('utf-8'))
elif changed:
    raise SystemExit('Run with --write to synchronize editorial titles.')
