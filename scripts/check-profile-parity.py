#!/usr/bin/env python3
"""Check that the localised profile main markup follows its English original.

Run from repository root: python scripts/check-profile-parity.py
Use --only SLUG SLUG ... to check a staged subset during the migration.
The full check intentionally reports outstanding legacy profiles until converted.
Content accuracy and desktop/mobile rendering require separate editorial and browser QA.
"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://sellbetterai.com"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}

def sitemap(file):
    return {urlsplit(n.text).path for n in ET.parse(ROOT / file).findall(".//s:loc", NS)}

class Profile(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.active = False
        self.shape = []
        self.links = []
        self.alternates = {}
        self.canonical = None
        file = ROOT / (path.lstrip("/") + ("index.html" if path.endswith("/") else ""))
        self.feed(file.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and a.get("rel") == "alternate" and a.get("hreflang"):
            self.alternates[a["hreflang"]] = urlsplit(a.get("href", "")).path
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "main":
            self.active = True
        if not self.active:
            return
        self.shape.append((tag, tuple((a.get("class") or "").split()),
                           a.get("id"), a.get("src"), a.get("width"), a.get("height")))
        if tag == "a" and "href" in a:
            self.links.append(urljoin(ORIGIN + self.path, a["href"]))

    def handle_endtag(self, tag):
        if self.active and tag not in VOID:
            self.shape.append(("/" + tag,))
        if tag == "main":
            self.active = False

def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", nargs="+", help="English profile slugs to check")
    args = parser.parse_args()
    en = sitemap("sitemap.xml")
    locales = {l: sitemap(l + "/sitemap.xml") for l in ("de", "fr")}
    profiles = sorted(p for p in en if p.startswith("/tools/") and len(p.strip("/").split("/")) == 3)
    if args.only:
        requested = set(args.only)
        profiles = [p for p in profiles if p.rstrip("/").split("/")[-1] in requested]
        if len(profiles) != len(requested):
            parser.error("Unknown or duplicate profile slug")
    problems = []
    count = 0
    for p in profiles:
        source = Profile(p)
        for lang, urls in locales.items():
            dest = source.alternates.get(lang)
            if dest not in urls:
                problems.append((p, lang, "missing localized sitemap URL"))
                continue
            local = Profile(dest)
            count += 1
            if not source.shape or local.shape != source.shape:
                problems.append((dest, lang, "main structure/classes/assets differ"))
            if local.canonical != ORIGIN + dest or local.alternates != source.alternates:
                problems.append((dest, lang, "canonical or hreflang differs"))
            internal = [x for x in local.links if urlsplit(x).netloc == urlsplit(ORIGIN).netloc]
            if any(urlsplit(x).path not in urls for x in internal):
                problems.append((dest, lang, "main links outside localized sitemap"))
            external = lambda profile: [x for x in profile.links if urlsplit(x).netloc != urlsplit(ORIGIN).netloc]
            if external(local) != external(source):
                problems.append((dest, lang, "external link sequence differs"))
    for item in problems:
        print(" | ".join(item))
    print(f"Checked {count} localized profiles; {len(problems)} parity issues")
    return bool(problems)

if __name__ == "__main__":
    raise SystemExit(run())
