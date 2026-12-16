const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rootDir=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(rootDir,p),'utf8');
const free= require('../assets/js/free-tools.js');
assert.equal(free.cpmCalc('cpm',500,100000,5),5);
assert.equal(free.cpmCalc('spend',0,100000,5),500);
assert.equal(free.cpmCalc('impressions',250,0,5),50000);
assert.equal(free.cpmCalc('cpm',500,0,5),null);
const r=free.roasCalc({price:100,cogs:60,shipping:0,feePercent:0,feeFixed:0,refunds:0,other:0,vat:0,target:10});
assert.equal(r.breakEven,2.5);assert.equal(r.maxCPA,40);assert.ok(Math.abs(r.targetROAS-100/30)<1e-10);
assert.equal(free.roasCalc({price:100,cogs:120,shipping:0,feePercent:0,feeFixed:0,refunds:0,other:0,vat:0,target:10}).breakEven,null);
for(const type of ['seo','ads','email','product','social','sales','general']){
 const p=free.makePrompt('fr',{type,goal:'Créer une campagne',tone:'Professionnel',format:'Tableau'});
 assert.match(p,/^Rôle:/);assert.match(p,/Tâche:/);assert.match(p,/Objectif: Créer une campagne/);assert.match(p,/Format de sortie: Tableau/);assert.match(p,/N’invente pas/);
}
assert.match(free.makePrompt('en',{type:'seo',goal:'Test'}),/^Role:/);
assert.match(free.makePrompt('de',{type:'seo',goal:'Test'}),/^Rolle:/);
const perf=read('assets/js/performance-calculators.js');
const fixtures=[
 ['cpc','calculateur-cpc',{actual:0.5,budget:500,forecast:600,max:1}],
 ['cr','calculateur-taux-conversion',{actual:3,forecast:150,visitors:5000,compare:1}],
 ['cpa','calculateur-cpa',{actual:20,budget:2000,forecast:25,max:25}],
 ['roi','calculateur-roi-marketing',{actual:200,target:3000,compare:5500/3000*100-200}]
];
const attr=(tag,key)=>new RegExp(key+'="([^"]*)"').exec(tag)?.[1];
const node=()=>({textContent:'',children:[],append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},classList:{toggle(){}},addEventListener(){}});
for(const [id,slug,expected] of fixtures){
 const html=read('fr/outils-gratuits/'+slug+'/index.html');
 const groups=[...html.matchAll(/<fieldset data-mode-fields="([^"]+)" data-outputs="([^"]*)"[^>]*>([\s\S]*?)<\/fieldset>/g)].map(m=>{const ins=[...m[3].matchAll(/<input\b[^>]+>/g)].map(match=>{const tag=match[0];return {name:attr(tag,'name'),valueAsNumber:Number(attr(tag,'value')),dataset:{kind:attr(tag,'data-kind')},checkValidity:()=>true};});return {dataset:{modeFields:m[1],outputs:m[2].replace(/&quot;/g,'"')},querySelectorAll:()=>ins};});
 assert.ok(groups.length>=3,slug);
 for(const group of groups){
  const mode=group.dataset.modeFields;const label=node(),output=node(),status=node(),copy=node(),metrics=node();
  const form={elements:{mode:{value:mode},currency:{value:'EUR'}},querySelectorAll:()=>groups,addEventListener(){}};
  const page={dataset:{performanceTool:id},querySelector:s=>({form,'[data-status]':status,'[data-copy]':copy,'[data-primary]':output,'[data-primary-label]':label,'[data-metrics]':metrics})[s]};
  const doc={documentElement:{lang:'fr'},querySelectorAll:()=>[page],createElement:node};
  new Function('document',perf)(doc);
  assert.equal(copy.disabled,false,slug+': '+mode+': '+status.textContent);
  const defs=JSON.parse(group.dataset.outputs),kind=defs[0].type;
  if(mode in expected){const num=expected[mode],opts={maximumFractionDigits:4};if(kind==='money'){opts.style='currency';opts.currency='EUR';opts.minimumFractionDigits=2;}
   const rendered=new Intl.NumberFormat('fr-FR',opts).format(num)+(kind==='pct'?'\u00a0%':kind==='pp'?(Math.abs(num)===1?' point de pourcentage':' points de pourcentage'):'');
   assert.equal(output.textContent,rendered,slug+' '+mode);}
  assert.ok(label.textContent.length);
  console.log(slug,mode,output.textContent);
 }
}
console.log('French wave two: math, prompt localization and all performance modes rendered in mock DOM.');
