const assert = require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../assets/js/marketing-tools-wave1.js'),'utf8');
class MockFormData{constructor(form){this.entries=Object.entries(form.values)}[Symbol.iterator](){return this.entries[Symbol.iterator]()}}
const mod={exports:{}};
new Function('module','FormData',src)(mod,MockFormData);
const {compute,buildUrl,mount}=mod.exports;
const margin={price:100,discount:10,product:30,shipping:5,packaging:2,feePct:3,fixedFee:.3,ads:8,currency:'EUR'};
assert.equal(compute('margin','actual',margin)[0],42);
assert.ok(Math.abs(compute('margin','actual',margin)[1]-46.666666666666664)<1e-8);
assert.equal(compute('margin','actual',{...margin,price:0,product:0})[1],null);
assert.equal(compute('margin','actual',{...margin,product:0})[2],null);
assert.ok(compute('margin','actual',{...margin,product:200})[0]<0);
assert.throws(()=>compute('margin','actual',{...margin,discount:101}));
assert.deepEqual(compute('ctr','actual',{impressions:20000,clicks:300}),[1.5,15]);
assert.deepEqual(compute('ctr','target',{impressions:20000,rate:2}),[400]);
assert.throws(()=>compute('ctr','actual',{impressions:1,clicks:2}));
assert.deepEqual(compute('cpl','actual',{spend:600,leads:120,qualified:40,close:10}),[5,15,50,12]);
assert.deepEqual(compute('cpl','actual',{spend:600,leads:120,qualified:0,close:0}),[5,null,null,0]);
assert.deepEqual(compute('cac','actual',{marketing:8000,sales:2000,customers:100,paidSpend:4000,paidCustomers:40}),[100,100,10000]);
assert.throws(()=>compute('cac','actual',{marketing:8000,sales:2000,customers:100,paidSpend:9000,paidCustomers:40}));
const utm={urls:'https://example.com/landing?x=1#test',source:'newsletter',medium:'email',campaign:'winter_sale'};
assert.equal(buildUrl(utm.urls,utm),'https://example.com/landing?x=1&utm_source=newsletter&utm_medium=email&utm_campaign=winter_sale#test');
assert.throws(()=>buildUrl('javascript:alert(1)',utm));
const cases=[
 ['margin','calculateur-marge-ecommerce',margin,'42,00'],
 ['ctr','calculateur-ctr',{impressions:20000,clicks:300},'1,5'],
 ['cpl','calculateur-cpl',{spend:600,leads:120,qualified:40,close:10,currency:'EUR'},'5,00'],
 ['cac','calculateur-cac',{marketing:8000,sales:2000,customers:100,paidSpend:4000,paidCustomers:40,currency:'EUR'},'100,00'],
 ['utm','generateur-utm',utm,'utm_source=newsletter']
];
const mk=()=>({children:[],textContent:'',className:'',disabled:false,append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},classList:{remove(){},add(){}},addEventListener(){}});
const decode=s=>s.replace(/&quot;/g,'"').replace(/&amp;/g,'&');
for(const [tool,slug,values,expected] of cases){
 const html=fs.readFileSync(path.join(__dirname,'../fr/outils-gratuits',slug,'index.html'),'utf8');
 assert.match(html,/<html lang="fr">/);assert.doesNotMatch(html,/<meta name="robots" content="[^"]*noindex/);assert.match(html,/<link rel="alternate" hreflang="fr"/);
 const attrs=html.match(/data-outputs="([^"]*)" data-target-outputs="([^"]*)"/);
 const result=mk(),status=mk(),copy=mk(),download=mk();
 const form={values,querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
 const root={dataset:{sbWave:tool,outputs:decode(attrs[1]),targetOutputs:decode(attrs[2])},querySelector(s){return {form,'[data-status]':status,'[data-result]':result,'[data-copy]':copy,'[data-download]':tool==='utm'?download:null}[s]}};
 const doc={documentElement:{lang:'fr'},querySelector(){return root},createElement:mk};
 mount(doc);
 assert.equal(copy.disabled,false,tool);assert.equal(status.textContent,'',tool);
 const primary=tool==='utm'?result.value:result.children[1]?.textContent;
 assert.ok(primary.includes(expected),tool+': '+primary);
 console.log(tool+': '+primary);
}
console.log('French wave-one math and mocked render tests passed.');
