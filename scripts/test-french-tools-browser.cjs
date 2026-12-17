// Real browser checks for the French draft. No deployment, network APIs or credentials.
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), base = '/fr/outils-gratuits/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
 if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 if(!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
});
const extraRoutes=["/fr/outils-ia/","/fr/outils-ia/outils-ia-vente/","/fr/outils-ia/crm-automatisation-vente/","/fr/outils-ia/prospection-email/","/fr/outils-ia/outils-ia-marketing/","/fr/outils-ia/redaction-ia/","/fr/outils-ia/creation-publicitaire-ia/","/fr/outils-ia/outils-reseaux-sociaux/","/fr/outils-ia/outils-seo-ia/","/fr/outils-ia/email-marketing-ia/","/fr/outils-ia/outils-geo/","/fr/outils-ia/creation-landing-pages/","/fr/outils-ia/outils-video-ia/","/fr/outils-ia/outils-ia-ecommerce/","/fr/outils-ia/optimisation-prix/","/fr/outils-ia/service-client-ia/","/fr/outils-ia/analyse-donnees/","/fr/outils-ia/optimisation-conversion/","/fr/outils-ia/assistants-ia/","/fr/","/fr/recherche/"];
const profileRoutes=["/fr/outils-ia/assistants-ia/chatgpt/","/fr/outils-ia/outils-ia-vente/apollo/","/fr/outils-ia/outils-ia-vente/clay/","/fr/outils-ia/outils-ia-vente/gong/","/fr/outils-ia/outils-ia-vente/lusha/","/fr/outils-ia/outils-ia-vente/avoma/","/fr/outils-ia/outils-ia-vente/lavender/","/fr/outils-ia/crm-automatisation-vente/hubspot-sales-hub/","/fr/outils-ia/crm-automatisation-vente/salesforce-sales-cloud/","/fr/outils-ia/prospection-email/instantly/","/fr/outils-ia/prospection-email/smartlead/","/fr/outils-ia/prospection-email/lemlist/","/fr/outils-ia/prospection-email/woodpecker/","/fr/outils-ia/outils-ia-ecommerce/shopify-sidekick/","/fr/outils-ia/outils-ia-ecommerce/klaviyo/","/fr/outils-ia/outils-ia-ecommerce/rebuy/","/fr/outils-ia/outils-ia-ecommerce/prisync/","/fr/outils-ia/service-client-ia/gorgias/","/fr/outils-ia/service-client-ia/tidio/","/fr/outils-ia/service-client-ia/intercom-fin/","/fr/outils-ia/service-client-ia/freshdesk/","/fr/outils-ia/outils-seo-ia/semrush/","/fr/outils-ia/outils-seo-ia/surfer-seo/","/fr/outils-ia/outils-seo-ia/screaming-frog-seo-spider/","/fr/outils-ia/outils-geo/peec-ai/","/fr/outils-ia/outils-geo/otterly-ai/","/fr/outils-ia/outils-geo/profound/","/fr/outils-ia/creation-publicitaire-ia/canva-magic-studio/"];
const cases={
 'calculateur-marge-ecommerce':['42,00','[data-result] .ft-big','price'],
 'calculateur-ctr':['1,5','[data-result] .ft-big','impressions'],
 'calculateur-cpl':['5,00','[data-result] .ft-big','spend'],
 'calculateur-cac':['100,00','[data-result] .ft-big','marketing'],
 'generateur-utm':['utm_source=newsletter','[data-result]'],
 'calculateur-cpm':['5,00','[data-out="primary"]','spend'],
 'calculateur-cpc':['0,50','[data-primary]','spend'],
 'calculateur-taux-conversion':['3','[data-primary]','visitors'],
 'calculateur-cpa':['20,00','[data-primary]','spend'],
 'calculateur-roas':['2,03','[data-out="primary"]','price'],
 'calculateur-roi-marketing':['200','[data-primary]','spend'],
 'generateur-prompts-ia':['Rôle:','[data-prompt-output]']
};
const result=async loc=>loc.evaluate(el=>(['INPUT','TEXTAREA'].includes(el.tagName)?el.value:el.textContent).trim());
const results=[],outDir=path.resolve(process.env.QA_OUTPUT||'browser-qa-results');
fs.mkdirSync(outDir,{recursive:true});
async function check(browser,width,height,tag,origin,slug){
 const context=await browser.newContext({viewport:{width,height},isMobile:tag!=='desktop',hasTouch:tag!=='desktop',deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(5000);
 const errors=[],missing=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))missing.push(r.status()+' '+r.url());});page.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url());});
 // The calculator is fully local. Don't send test input or requests to third parties.
 await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 const item={tag,slug:slug||'hub',checks:[],failures:[],results:[]};let url=origin+(slug.startsWith('/')?slug:base+(slug?slug+'/':''));
 async function test(name,fn){try{await fn();item.checks.push(name);}catch(e){item.failures.push(name+': '+e.message.slice(0,350));}}
 try{
  const resp=await page.goto(url,{waitUntil:'load',timeout:15000});assert.equal(resp.status(),200);
  await test('layout',async()=>{const d=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector('main').getBoundingClientRect().width,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang}));assert.equal(d.lang,'fr');assert.equal(d.h1,1);assert.ok(d.scroll<=d.w+2,JSON.stringify(d));});
  if(tag!=='desktop')await test('mobile menu',async()=>{const b=page.locator('.sb-menu-button');await b.click();assert.equal(await b.getAttribute('aria-expanded'),'true');assert.ok(await page.locator('#mobile-menu').isVisible());await b.click();assert.equal(await b.getAttribute('aria-expanded'),'false');});
  await test('French shell and local links',async()=>{assert.equal(await page.locator('.sb-site-header .sb-brand').getAttribute('href'),'/fr/');assert.equal(await page.locator('.sb-footer .sb-brand').getAttribute('href'),'/fr/');const targets=await page.locator('a[href]').evaluateAll(anchors=>anchors.map(a=>new URL(a.getAttribute('href'),document.baseURI)).filter(u=>u.origin===location.origin).map(u=>u.pathname));for(const target of new Set(targets)){let p=path.join(root,target);if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');assert.ok(fs.existsSync(p),target);}});
  if(slug.startsWith('/')){
    if(profileRoutes.includes(slug))await test('localized profile, source links and language switch',async()=>{assert.equal(await page.locator('article.fr-profile').count(),1);assert.equal(await page.locator('#tool-at-a-glance').count(),1);assert.ok(await page.locator('.fr-profile img').count()>0);assert.ok(await page.locator('.fr-sources a').count()>0);assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');assert.ok((await page.locator('link[rel=canonical]').getAttribute('href')).endsWith(slug));const links=page.locator('article a[href^="http"]');for(const link of await links.all())assert.match(await link.getAttribute('rel'),/\bnofollow\b/);assert.equal(await page.locator('.sb-language-control a[hreflang=en]').count(),1);assert.equal(await page.locator('.sb-language-control a[hreflang=de]').count(),1);assert.equal(await page.locator('script[type="application/ld+json"]').count(),1);});
    else if(slug==='/fr/')await test('home and submit search',async()=>{assert.equal(await page.locator('.sb-tool-list-card').count(),8);assert.equal(await page.locator('.sb-tool-list-card[href^="/fr/"]').count(),8);assert.equal(await page.locator('.ft-tool-card').count(),3);await page.locator('#query').fill('marge');await Promise.all([page.waitForURL('**/fr/recherche/?query=marge'),page.locator('form[role=search] button').click()]);assert.match(await page.locator('#fr-search-status').innerText(),/résultat/);assert.ok(await page.locator('a[data-search-entry]:visible').filter({hasText:'Calculateur de marge e-commerce'}).count());await page.goto(url);});
    else if(slug==='/fr/outils-ia/')await test('18 categories',async()=>{assert.equal(await page.locator('a.sb-category-card').count(),18);for(const section of ['sales','marketing','ecommerce','cross-functional'])assert.ok(await page.locator('#'+section).count());});
    else if(slug==='/fr/recherche/')await test('98 results and live French search',async()=>{assert.equal(await page.locator('[data-search-entry]').count(),98);const input=page.locator('#query');await input.fill('MARGE');assert.ok(await page.locator('a[data-search-entry]:visible').filter({hasText:'Calculateur de marge e-commerce'}).count());await input.fill('apollo');assert.equal(await page.locator('[data-search-entry]:visible').count(),1);assert.equal(await page.locator('[data-search-entry]:visible').getAttribute('href'),'/fr/outils-ia/outils-ia-vente/apollo/');await input.fill('xyznoresult123');assert.ok(await page.locator('#fr-search-empty').isVisible());await input.fill('referencement');assert.ok(await page.locator('[data-search-entry]:visible').count()>0);await input.fill('');assert.equal(await page.locator('[data-search-entry]:visible').count(),98);});
    else await test('category profiles',async()=>{const links=page.locator('main a[hreflang=en]');for(const link of await links.all())assert.match(await link.innerText(),/\(EN\)/);assert.ok(await page.locator('main a.sb-category-card').count()>0);});
  }else if(!slug){
   await test('12 hub cards',async()=>{const paths=await page.locator('a.ft-tool-card').evaluateAll(a=>a.map(x=>new URL(x.href).pathname));assert.equal(paths.length,12);assert.equal(new Set(paths).size,12);for(const s of Object.keys(cases))assert.ok(paths.includes(base+s+'/'),s);});
  }else{
   const [expected,selector,invalidField]=cases[slug],loc=page.locator(selector),prompt=slug==='generateur-prompts-ia',utm=slug==='generateur-utm';
   if(prompt){await page.locator('[name=goal]').fill('Créer une campagne test');await page.locator('[name=tone]').selectOption({label:'Professionnel'});await page.locator('button[type=submit]').click();}
   await test('initial calculation',async()=>{let value=await result(loc);item.results.push(value.slice(0,180));assert.ok(value.includes(expected),'expected '+expected+'; got '+value);});
   await test('copy',async()=>{const copy=page.locator('[data-copy]');assert.ok(await copy.isEnabled());await copy.click();let clip=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(clip.length>0,'empty clipboard');assert.match(await page.locator('[data-status]').innerText(),/copi/i);if(prompt)assert.match(clip,/Créer une campagne test/);});
   if(utm)await test('CSV download',async()=>{const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-download]').click()]);assert.match(dl.suggestedFilename(),/\.csv$/);const p=await dl.path();assert.match(fs.readFileSync(p,'utf8'),/utm_source=newsletter/);});
   if(!prompt&&!utm){
    await test('input invalid and reset',async()=>{const field=page.locator('form input[name="'+invalidField+'"]:visible:enabled').first();const original=await field.inputValue();await field.fill('-1');await page.waitForTimeout(100);assert.ok(await page.locator('[data-copy]').isDisabled(),'copy still enabled on invalid value');await page.locator('button[type=reset]').click();await page.waitForTimeout(100);assert.equal(await field.inputValue(),original);assert.ok(await page.locator('[data-copy]').isEnabled());});
    const radios=page.locator('form input[type=radio]');if(await radios.count()>1)await test('all calculator modes',async()=>{for(const r of await radios.all()){await r.check();await page.waitForTimeout(40);const v=await result(loc);assert.ok(v&&v!=='—',String(await r.getAttribute('value'))+': '+v);item.results.push(v);}});
   }
   if(prompt)await test('prompt reset',async()=>{await page.locator('button[type=reset]').click();await page.waitForTimeout(100);assert.equal(await result(loc),'');assert.ok(await page.locator('[data-copy]').isDisabled());});
   if(utm)await test('UTM invalid and reset',async()=>{const field=page.locator('form textarea').first();await field.fill('javascript:alert(1)');await page.waitForTimeout(100);assert.ok(await page.locator('[data-copy]').isDisabled());await page.locator('button[type=reset]').click();await page.waitForTimeout(100);assert.ok(await page.locator('[data-copy]').isEnabled());});
  }
  await test('no JS errors or local resource failures',()=>{assert.equal(errors.length,0,errors.join('; '));assert.equal(missing.length,0,missing.join('; '));assert.equal(failed.length,0,failed.join('; '));});
  await page.screenshot({path:path.join(outDir,(slug.startsWith('/')?slug.replace(/\//g,'-').replace(/^-|-$/g,''):(slug||'hub'))+'-'+tag+'.png'),fullPage:true});
 }catch(e){item.failures.push(e.message.slice(0,350));}
 results.push(item);console.log(tag,slug||'hub',item.failures.length?'FAIL '+item.failures.join(' | '):'PASS',item.results[0]||'');await context.close();
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  for(const [w,h,tag] of [[1440,900,'desktop'],[390,844,'mobile'],[320,700,'narrow']]){
   const slugs=['',...Object.keys(cases),...extraRoutes,...profileRoutes];
   // Sequential contexts prevent the clipboard test from racing across pages.
   for(const slug of slugs)await check(browser,w,h,tag,origin,slug);
  }
  fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(results,null,2));const passed=results.filter(x=>!x.failures.length).length;console.log('PASS',passed,'/',results.length);
  if(passed!==results.length)process.exitCode=1;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
