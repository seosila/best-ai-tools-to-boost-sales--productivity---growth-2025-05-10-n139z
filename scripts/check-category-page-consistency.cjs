'use strict';
// Static category release gate. No dependencies; intentionally validates the
// controlled cat-* template rather than acting as a general HTML parser.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const site = 'https://sellbetterai.com';
const locales = ['en', 'de', 'fr'];
const preview = process.argv.includes('--preview'); // source previews omit individual profile files
const read = p => fs.readFileSync(path.join(root, p), 'utf8').replace(/^\uFEFF/, '');
const file = p => path.join(root, p.replace(/^\//, '') + (p.endsWith('/') ? 'index.html' : ''));
const decode = s => s.replace(/&(?:amp|quot|apos|lt|gt|#39);/g, e => ({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&lt;':'<','&gt;':'>'}[e]));
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].slice(1).map(m => [m[1], decode(m[2] ?? m[3] ?? m[4] ?? '')]));
const tags = (html, name) => [...html.matchAll(new RegExp('<'+name+'\\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>','gi'))].map(m => attrs(m[0]));
const cls = (a, c) => (a.class || '').split(/\s+/).includes(c);
const only = (items, label) => {assert.equal(items.length, 1, label); return items[0];};
const capture = (h,re,label) => {const m=h.match(re);assert.ok(m,label);return m[1];};
const options = (html,id) => [...capture(html,new RegExp('<select\\b[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</select>'),'missing '+id).matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)].map(m=>{const a=attrs('<option'+m[1]+'>');return a.value ?? decode(m[2].trim());});
const structure = h => [...h.matchAll(/<([a-z][\w-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)].map(m=>{const a=attrs(m[0]);return [m[1],a.class||'',a.id||''];});
const taxonomy = JSON.parse(read('data/category-taxonomy.json'));
assert.equal(taxonomy.schemaVersion, 2);
const categories = taxonomy.groups.flatMap(g=>g.categories);
assert.ok(categories.length);
assert.equal(new Set(categories.map(c=>c.id)).size,categories.length,'duplicate category id');
const sitemaps = Object.fromEntries(locales.map(l=>[l,new Set([...read(l==='en'?'sitemap.xml':l+'/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>decode(m[1])))]));
const primary = new Map(), categoryPaths = Object.fromEntries(locales.map(l=>[l,new Set()]));
for(const c of categories){
  assert.equal(c.path,c.localePaths.en,'canonical English category');
  for(const l of locales){const p=c.localePaths[l];assert.ok(p?.startsWith('/')&&p.endsWith('/'),'invalid locale category path');assert.ok(!categoryPaths[l].has(p),'duplicate category path '+p);categoryPaths[l].add(p);}
  assert.ok(c.primaryProfiles.length,'empty category '+c.path);
  for(const slug of c.primaryProfiles){
    assert.match(slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const en=(c.profileBasePath||c.path)+slug+'/';
    assert.ok(!primary.has(en),'duplicate primary assignment '+en);
    primary.set(en,Object.fromEntries(locales.map(l=>[l,(l==='en'?(c.profileBasePath||c.path):c.localePaths[l])+slug+'/'])));
  }
}
let pages=0,placements=0;
const issues=[];
for(const c of categories){
  const cards=c.primaryProfiles.map(s=>(c.profileBasePath||c.path)+s+'/');
  const secondary=[...(c.secondaryProfiles||[])].sort((a,b)=>a.position-b.position);
  for(const v of secondary){assert.ok(primary.has(v.path),'unregistered secondary '+v.path);assert.ok(!cards.includes(v.path),'duplicate placement '+v.path);assert.ok(Number.isInteger(v.position)&&v.position>=1&&v.position<=cards.length+1,'invalid placement position');cards.splice(v.position-1,0,v.path);}
  let reference;
  for(const l of locales){
    const p=c.localePaths[l], url=site+p;
    try {
      assert.ok(sitemaps[l].has(url),'category missing from sitemap');
      const html=fs.readFileSync(file(p),'utf8');
      assert.equal(only(tags(html,'html'),'html element').lang,l,'page language');
      assert.equal(tags(html,'title').length,1,'title count');
      assert.ok(only(tags(html,'meta').filter(a=>a.name==='description'),'description count').content?.trim(),'empty meta description');
      assert.equal(only(tags(html,'link').filter(a=>a.rel==='canonical'),'canonical count').href,url);
      const alt=tags(html,'link').filter(a=>a.rel==='alternate'&&a.hreflang);
      assert.equal(alt.length,4,'hreflang count');
      assert.deepEqual(Object.fromEntries(alt.map(a=>[a.hreflang,a.href])),{en:site+c.path,de:site+c.localePaths.de,fr:site+c.localePaths.fr,'x-default':site+c.path});
      for(const a of tags(html,'meta').filter(a=>['robots','googlebot','bingbot'].includes(a.name))) assert.ok(!/noindex/i.test(a.content),'noindex category');
      for(const [tag,k] of [['header','sb-site-header'],['footer','sb-footer'],['main','cat-main'],['nav','cat-breadcrumb']]) only(tags(html,tag).filter(a=>cls(a,k)),k);
      for(const asset of ['/assets/css/site.css','/assets/css/category-redesign.css',(l==='en'?'/assets/js/site-nav.js':l==='de'?'/de/assets/site-de.js':'/fr/assets/site-fr.js'),'/assets/js/category-filter.js']){
        const elements=asset.endsWith('.css')?tags(html,'link').map(a=>a.href):tags(html,'script').map(a=>a.src);
        assert.equal(elements.filter(s=>s?.split('?')[0]===asset).length,1,'missing or duplicate asset '+asset);
        assert.ok(fs.existsSync(file(asset)), 'missing asset '+asset);
      }
      const main=capture(html,/<main\b[^>]*>([\s\S]*?)<\/main>/i,'main content');
      assert.equal(tags(main,'h1').length,1,'H1 count');
      assert.deepEqual(tags(main,'section').map(a=>a.class?.split(' ')[0]),['cat-hero','cat-list','cat-info','cat-related','cat-faq'],'section order');
      assert.ok(!/<style\b|\sstyle\s*=/i.test(main),'inline style in category content');
      for(const id of ['cat-grid','cat-query','cat-filter-toggle','cat-extra-filters','cat-workflow','cat-pricing','cat-sort','cat-count','cat-reset','cat-empty','cat-empty-reset']) assert.equal(structure(main).filter(x=>x[2]===id).length,1,'missing/duplicate '+id);
      assert.ok(tags(main,'details').length>0,'FAQ missing');
      const expected=cards.map(en=>primary.get(en)[l]);
      const list=[...main.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)].filter(m=>cls(attrs('<article'+m[1]+'>'),'cat-card'));
      assert.equal(list.length,expected.length,'card count');
      const total=Number(capture(main,/<strong\b[^>]*data-total[^>]*>(\d+)<\/strong>/,'total counter'));
      assert.equal(total,list.length,'static total counter');
      assert.ok(capture(main,/<p\b[^>]*id="cat-count"[^>]*>([\s\S]*?)<\/p>/,'result count').match(new RegExp('(?:^|\\D)'+total+'(?:\\D|$)')),'visible count incorrect');
      const wf=options(main,'cat-workflow'), prices=options(main,'cat-pricing'), sort=options(main,'cat-sort');
      assert.deepEqual(sort,['default','asc','desc'],'sort keys');
      const cardData=list.map((m,i)=>{
        const a=attrs('<article'+m[1]+'>'), body=m[2];
        assert.ok(a['data-name']&&a['data-workflow']&&a['data-pricing'],'missing card metadata');
        assert.equal(a['data-order'],String(i),'card order');
        assert.ok(wf.includes(a['data-workflow']),'workflow filter missing '+a['data-workflow']);
        assert.ok(prices.includes(a['data-pricing']),'pricing filter missing '+a['data-pricing']);
        const link=only(tags(body,'a').filter(a=>cls(a,'cat-link')),'card CTA');
        assert.equal(link.href,expected[i],'profile link for '+a['data-name']);
        const title=capture(body,/<h3\b[^>]*>([\s\S]*?)<\/h3>/,'card title');
        assert.equal(only(tags(title,'a'),'title link').href,expected[i]);
        const logo=only(tags(body,'img'),'card logo');
        assert.ok(logo.alt?.trim()&&logo.src?.startsWith('/assets/'),'logo/alt missing');
        assert.ok(fs.existsSync(file(logo.src)),'logo file missing '+logo.src);
        assert.ok(sitemaps[l].has(site+link.href),'profile missing from sitemap '+link.href);
        if(!preview) assert.ok(fs.existsSync(file(link.href)),'profile file missing '+link.href);
        assert.ok(capture(body,/<p\b[^>]*class="cat-description"[^>]*>([\s\S]*?)<\/p>/,'card description').trim(),'empty card description');
        return [a['data-name'],a['data-workflow'],a['data-pricing'],a['data-order'],logo.src];
      });
      assert.deepEqual(new Set(wf.filter(Boolean)),new Set(cardData.map(x=>x[1])),'stale workflow options');
      assert.deepEqual(new Set(prices.filter(Boolean)),new Set(cardData.map(x=>x[2])),'stale pricing options');
      const schema=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const j=JSON.parse(m[1]);return j['@graph']||[j];});
      const itemList=only(schema.filter(x=>x['@type']==='ItemList'),'ItemList');
      assert.equal(itemList.numberOfItems,total,'ItemList count');
      assert.deepEqual(itemList.itemListElement.map(x=>[x.position,x.name,x.url]),expected.map((x,i)=>[i+1,cardData[i][0],site+x]),'ItemList entries, names, order, local links');
      for(const a of tags(main,'a')){
        if(!a.href||a.href.startsWith('#'))continue;
        assert.ok(a.href.startsWith('/')&&sitemaps[l].has(site+a.href.split('#')[0]),'invalid or wrong-locale internal link '+a.href);
      }
      const signature={main:structure(main),cards:cardData,workflow:wf,prices,sort};
      if(l==='en')reference=signature;
      else assert.deepEqual(signature,reference,'EN template or card/filter parity');
      pages++; placements+=list.length;
    } catch(e){issues.push(p+': '+e.message);}
  }
}
// Directory landing pages must expose exactly the registered categories in
// the approved order, with accurate no-JS category counts.
for(const l of locales){
  try{
    const directory=read({en:'tools.html',de:'de/ki-tools/index.html',fr:'fr/outils-ia/index.html'}[l]);
    const links=tags(directory,'a').filter(a=>cls(a,'directory-category')).map(a=>a.href);
    assert.deepEqual(links,categories.map(c=>c.localePaths[l]),'directory category order or membership');
    const counters=[...directory.matchAll(/<span\b[^>]*data-category-count="([^"]+)"[^>]*>(\d+)<\/span>/g)].map(m=>[m[1],Number(m[2])]);
    assert.deepEqual(counters,categories.map(c=>[c.path,c.primaryProfiles.length+(c.secondaryProfiles||[]).length]),'directory fallback counts');
  }catch(e){issues.push(l+' directory: '+e.message);}
}
// Find indexed tool profiles that were not registered as primary, even if a
// new submission accidentally omitted every category card.
for(const l of locales){
  const known=new Set([...primary.values()].map(p=>p[l]));
  for(const c of categories){
    const base=l==='en'?(c.profileBasePath||c.path):c.localePaths[l];
    for(const url of sitemaps[l]){
      if(!url.startsWith(site+base))continue;
      const tail=url.slice((site+base).length);
      if(/^[^/]+\/$/.test(tail)&&!known.has(base+tail))issues.push('Unregistered '+l+' profile: '+base+tail);
    }
  }
}

 // Cross-surface catalog integrity: every published profile must be discoverable,
 // even without JavaScript on the directory counters.
let recentReference;
for(const l of locales){
  try{
    const home=read({en:'index.html',de:'de/index.html',fr:'fr/index.html'}[l]);
    const directory=read({en:'tools.html',de:'de/ki-tools/index.html',fr:'fr/outils-ia/index.html'}[l]);
    const search=read({en:'search.html',de:'de/suche/index.html',fr:'fr/recherche/index.html'}[l]);
    for(const [en,p] of primary){
      const needle=l==='en'?p[l].slice(1):p[l];
      assert.ok(search.includes(needle),'profile missing from search '+p[l]);
    }
    for(const html of [home,directory]){
      const stat=capture(html,/data-stat="profiles"[^>]*>(\d+)/,'missing static profile count');
      assert.equal(Number(stat),primary.size,'static profile count');
    }
    const recent=capture(home,/<section[^>]*aria-labelledby="recently-added"[^>]*>([\s\S]*?)<\/section>/,'recent tools section');
    const links=[...new Set(tags(recent,'a').map(a=>a.href).filter(h=>[...primary.values()].some(p=>p[l]===h)))];
    assert.equal(links.length,4,'four unique recent profiles');
    const order=links.map(h=>[...primary].find(([en,p])=>p[l]===h)[0]);
    if(l==='en')recentReference=order;else assert.deepEqual(order,recentReference,'recent locale parity');
    const schema=JSON.parse(capture(home,/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,'homepage schema'));
    const list=schema['@graph'].find(n=>n['@id']?.endsWith('#recent'));
    assert.deepEqual(list.itemListElement.map(n=>n.url),links.map(h=>site+h),'recent schema parity');
  }catch(e){issues.push(l+' catalog: '+e.message);}
}

if(issues.length){console.error('FAIL: '+issues.length+' issue(s)\n'+issues.map(x=>'- '+x).join('\n'));process.exitCode=1;}
else console.log('PASS: '+pages+' category pages, '+categories.length+' categories, '+primary.size+' unique profiles, '+placements+' localized card placements'+(preview?' (preview: profile file existence not checked)':''));
