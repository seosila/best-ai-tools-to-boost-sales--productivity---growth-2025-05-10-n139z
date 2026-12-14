#!/usr/bin/env python3
"""Ensure every public page keeps exactly the same header and footer."""
from pathlib import Path
import re,sys
ROOT=Path(__file__).resolve().parents[1]
header=(ROOT/'scripts/shared-header.txt').read_text().strip()
footer=(ROOT/'scripts/shared-footer.txt').read_text().strip()
pages=[p for p in ROOT.rglob('*.html') if '.git' not in p.parts and not p.name.startswith('google')]
issues=[]
for p in pages:
    s=p.read_text()
    if s.count(header)!=1 or s.count(footer)!=1:issues.append(str(p.relative_to(ROOT))+': shared shell differs')
    if re.search(r'mailto:',s,re.I):issues.append(str(p.relative_to(ROOT))+': direct email link')
    if s.count('id="main-content"')!=1:issues.append(str(p.relative_to(ROOT))+': missing or duplicate main landmark')
if issues:
    print('\n'.join(issues));sys.exit(1)
print(f'PASS: {len(pages)} pages share exactly one matching header and footer.')
