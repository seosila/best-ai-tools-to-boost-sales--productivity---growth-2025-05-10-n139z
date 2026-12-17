const assert=require('node:assert/strict');
const {qualifyOutbound}=require('./commercial-html.cjs');
const fixtures=[
 ['<a href="https://vendor.example/path">Vendor</a>','<a href="https://vendor.example/path" rel="nofollow">Vendor</a>'],
 ["<a REL='noopener sponsored DOFOLLOW' href='//vendor.example/path'>Paid</a>","<a rel=\"noopener sponsored nofollow\" href='//vendor.example/path'>Paid</a>"],
 ['<a href=https://vendor.example/path/>Unquoted</a>','<a href=https://vendor.example/path/ rel="nofollow">Unquoted</a>'],
 ['<area href="https://vendor.example/" />','<area href="https://vendor.example/"  rel="nofollow"/>'],
 ['<a href="https&#58;//vendor.example/" title="x > y">Entity</a>','<a href="https&#58;//vendor.example/" title="x > y" rel="nofollow">Entity</a>'],
 ['<a href="HTTPS://SELLBETTERAI.COM/de/">Internal</a>','<a href="HTTPS://SELLBETTERAI.COM/de/">Internal</a>'],
 ['<a href="//www.sellbetterai.com/de/">Internal</a>','<a href="//www.sellbetterai.com/de/">Internal</a>'],
 ['<a href="mailto:test@example.com">Email</a>','<a href="mailto:test@example.com">Email</a>'],
 ['<a href="/blog/" data-href="https://vendor.example/">Internal</a>','<a href="/blog/" data-href="https://vendor.example/">Internal</a>'],
 ['<script>let s=\'<a href="https://vendor.example/">fake</a>\'</script>','<script>let s=\'<a href="https://vendor.example/">fake</a>\'</script>'],
 ['<!-- <a href="https://vendor.example/">fake</a> -->','<!-- <a href="https://vendor.example/">fake</a> -->'],
 ['<a href="https://vendor.example/" rel="ugc noreferrer nofollow">Already</a>','<a href="https://vendor.example/" rel="ugc noreferrer nofollow">Already</a>']
];
for(const [input,expected] of fixtures){const result=qualifyOutbound(input);assert.equal(result,expected,input);assert.equal(qualifyOutbound(result),result,'idempotence');}
console.log('Outbound link fixtures passed: '+fixtures.length);

const fs=require('node:fs'),path=require('node:path');
const exceptions=require('./editorial-link-exceptions.json');
const root=path.resolve(__dirname,'..');
const approved='https://developers.google.com/search/docs/fundamentals/ai-optimization-guide';
const page='blog/geo-vs-seo-vs-aeo.html';
const link='<a href="'+approved+'">Editorial</a>';
const sponsored='<a href="'+approved+'" rel="sponsored">Paid</a>';
assert.equal(qualifyOutbound(link,page),link);
assert.equal(qualifyOutbound(link+link+link,page),link+link+link.replace('>Editorial',' rel="nofollow">Editorial'));
assert.match(qualifyOutbound(link,'tools/seo-ai-tools/semrush/index.html'),/rel="nofollow"/);
assert.match(qualifyOutbound(sponsored,page),/rel="sponsored nofollow"/);
assert.match(qualifyOutbound(link.replace('>Editorial',' rel="nofollow noopener">Editorial'),page),/rel="noopener"/);
assert.match(qualifyOutbound(link.replace('>Editorial',' rel="ugc">Editorial'),page),/rel="ugc nofollow"/);
assert.equal(Object.values(exceptions).flatMap(Object.values).reduce((a,b)=>a+b,0),49);
assert.equal(new Set(Object.values(exceptions).flatMap(Object.keys)).size,17);
for(const [file,lang] of [['assets/js/site-nav.js','en'],['de/assets/site-de.js','de'],['fr/assets/site-fr.js','fr']]){
 const js=fs.readFileSync(path.join(root,file),'utf8');
 const embedded=JSON.parse(js.match(/const editorialExceptions\s*=\s*(\{[^\n]+\});/)[1]);
 const expected=Object.fromEntries(Object.entries(exceptions).filter(([k])=>(k.startsWith('de/')?'de':k.startsWith('fr/')?'fr':'en')===lang).map(([k,v])=>['/'+k.replace(/index\.html$/,''),v]));
 assert.deepEqual(embedded,expected,'Runtime policy mismatch: '+file);
}
console.log('Editorial exception tests passed: 49 approved instances, 17 distinct URLs; EN/DE/FR runtime policy matches; paid/UGC remain nofollow.');

