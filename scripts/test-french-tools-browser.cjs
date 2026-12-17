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
 const item={tag,slug:slug||'hub',checks:[],failures:[],results:[]};let url=origin+base+(slug?slug+'/':'');
 async function test(name,fn){try{await fn();item.checks.push(name);}catch(e){item.failures.push(name+': '+e.message.slice(0,350));}}
 try{
  const resp=await page.goto(url,{waitUntil:'load',timeout:15000});assert.equal(resp.status(),200);
  await test('layout',async()=>{const d=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,main:document.querySelector('main').getBoundingClientRect().width,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang}));assert.equal(d.lang,'fr');assert.equal(d.h1,1);assert.ok(d.scroll<=d.w+2,JSON.stringify(d));});
  if(tag!=='desktop')await test('mobile menu',async()=>{const b=page.locator('.sb-menu-button');await b.click();assert.equal(await b.getAttribute('aria-expanded'),'true');assert.ok(await page.locator('#mobile-menu').isVisible());await b.click();assert.equal(await b.getAttribute('aria-expanded'),'false');});
  if(!slug){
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
  await page.screenshot({path:path.join(outDir,(slug||'hub')+'-'+tag+'.png'),fullPage:true});
 }catch(e){item.failures.push(e.message.slice(0,350));}
 results.push(item);console.log(tag,slug||'hub',item.failures.length?'FAIL '+item.failures.join(' | '):'PASS',item.results[0]||'');await context.close();
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  for(const [w,h,tag] of [[1440,900,'desktop'],[390,844,'mobile'],[320,700,'narrow']]){
   const slugs=['',...Object.keys(cases)];
   // Sequential contexts prevent the clipboard test from racing across pages.
   for(const slug of slugs)await check(browser,w,h,tag,origin,slug);
  }
  fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(results,null,2));const passed=results.filter(x=>!x.failures.length).length;console.log('PASS',passed,'/',results.length);
  if(passed!==results.length)process.exitCode=1;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
