const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { integrateAnalytics, snippet } = require('./analytics-html.cjs');
const source = fs.readFileSync(path.join(__dirname,'../assets/js/analytics-consent.js'),'utf8');
assert.equal(integrateAnalytics('index.html','<html><head><title>x</title></head></html>'),'<html><head>\n'+snippet+'\n<title>x</title></head></html>');
assert.equal(integrateAnalytics('google123abc.html','google-site-verification: google123abc.html'),'google-site-verification: google123abc.html');
assert.throws(()=>integrateAnalytics('index.html','<head><script src="https://www.googletagmanager.com/gtm.js?id=GTM-abc"></script></head>'),/Existing Google tag/);
function fake(host, initial, lang='en') {
  const elements=[], storage = new Map(), headScripts=[], attrs={};
  if(initial)storage.set('sb.analyticsConsent.v1',JSON.stringify({choice:initial,expires:Date.now()+10000}));
  const element = tag => {
    const e={tag,children:[],listeners:{},attributes:{},hidden:false,
      append(...children){this.children.push(...children)},appendChild(c){this.append(c);if(this===head&&c.tag==='script')headScripts.push(c);return c},
      setAttribute(k,v){this.attributes[k]=v},addEventListener(k,v){this.listeners[k]=v},focus(){}};
    elements.push(e);return e;
  };
  const head=element('head'), body=element('body');
  const document={head,body,documentElement:{lang},cookie:'',readyState:'complete',
    querySelector(s){return s.startsWith('script')?headScripts[0]||null:null},createElement:element};
  const location={hostname:host,reloads:0,reload(){this.reloads++}};
  const window={addEventListener(){}};
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  vm.runInNewContext(source,{document,window,localStorage,location,Date,JSON});
  return {elements,headScripts,window,storage,location,click(label){const e=elements.find(e=>e.textContent===label&&e.tag==='button');assert.ok(e,label);e.listeners.click();}};
}
const first=fake('sellbetterai.com',null);
assert.equal(first.headScripts.length,0);
first.click('Reject analytics');assert.equal(first.headScripts.length,0);
first.click('Cookie settings');first.click('Accept analytics');
assert.equal(first.headScripts.length,1);
assert.equal(first.headScripts[0].src,'https://www.googletagmanager.com/gtm.js?id=GTM-5XN5VJCC');
assert.equal(first.window.dataLayer[0][2].analytics_storage,'denied');
assert.equal(first.window.dataLayer[1][2].analytics_storage,'granted');
assert.equal(first.window.dataLayer[1][2].ad_storage,'denied');
first.click('Cookie settings');first.click('Accept analytics');assert.equal(first.headScripts.length,1);
first.click('Cookie settings');first.click('Reject analytics');assert.equal(first.location.reloads,1);
assert.equal(fake('sellbetterai.com','granted','de').headScripts.length,1);
assert.equal(fake('sellbetterai.com','denied','fr').headScripts.length,0);
assert.equal(fake('preview.workers.dev','granted').headScripts.length,0);
const root=path.join(__dirname,'../.cloudflare-dist');
let checked=0;
function walk(dir) {
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const abs=path.join(dir,entry.name);
    if(entry.isDirectory())walk(abs);
    else if(entry.name.endsWith('.html')&&!/^google[a-f0-9]+\.html$/i.test(entry.name)){
      const html=fs.readFileSync(abs,'utf8');
      assert.equal((html.match(/data-google-tag-id="GTM-5XN5VJCC"/g)||[]).length,1,abs);
      assert.match(html,/<head(?:\s[^>]*)?>\s*<link rel="stylesheet" href="\/assets\/css\/analytics-consent\.css[^"]*">\s*<script src="\/assets\/js\/analytics-consent\.js[^"]*" data-google-tag-id="GTM-5XN5VJCC">/i,abs);
      checked++;
    }
  }
}
walk(root);assert.ok(checked>0);
console.log('Analytics consent, no duplicate, preview block and '+checked+' built HTML documents passed.');
