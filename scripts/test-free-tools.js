/* Run: node scripts/test-free-tools.js */
const assert = require('node:assert/strict');
const {cpmCalc, roasCalc, makePrompt} = require('../assets/js/free-tools.js');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
near(cpmCalc('cpm',500,100000,NaN),5);
near(cpmCalc('spend',NaN,50000,5),250);
near(cpmCalc('impressions',250,NaN,5),50000);
assert.equal(cpmCalc('cpm',50,0,NaN),null);
assert.equal(cpmCalc('cpm',-1,500,NaN),null);
assert.equal(cpmCalc('impressions',50,NaN,0),null);
assert.equal(cpmCalc('cpm',0,500,NaN),0);
const input={price:100,cogs:40,shipping:10,feePercent:5,feeFixed:0,refunds:0,other:5,vat:0,includeVat:false,target:10};
let r=roasCalc(input);
near(r.breakEven,2.5); near(r.maxCPA,40); near(r.targetROAS,100/30); near(r.targetCPA,30);
r=roasCalc({...input,price:120,includeVat:true,vat:20,refunds:10});
near(r.revenue,90); near(r.margin,29);
assert.equal(roasCalc({...input,cogs:100}).breakEven,null);
assert.equal(roasCalc({...input,target:50}).targetROAS,null);
assert.equal(roasCalc({...input,refunds:101}),null);
assert.equal(roasCalc({...input,price:0}),null);
for (const type of ['seo','ads','email','product','social','sales','general']) {
 for (const lang of ['en','de']) {
  const prompt=makePrompt(lang,{type,goal:'Test goal',audience:'Test audience',constraints:'No fictional data'});
  assert.ok(prompt.includes('Test goal') && prompt.includes('Test audience') && prompt.includes('No fictional data'));
  assert.ok(prompt.includes(lang==='de'?'Rolle:':'Role:'));
 }
}
console.log('Free Tools calculation and bilingual prompt tests passed.');
