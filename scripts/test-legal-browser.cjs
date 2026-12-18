const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const groups=[{name:'privacy',pages:['/privacy.html','/de/datenschutz/','/fr/confidentialite/'],last:'#rights'},{name:'terms',pages:['/terms.html','/de/nutzungsbedingungen/','/fr/conditions-utilisation/'],last:'#refunds'}];
const locale=['en','de','fr'],mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
(async()=>{
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync(path.join(root,'legal-qa-results'),{recursive:true});
 try {
  for(const {name,pages,last} of groups){
  let baseline;
  for(let i=0;i<pages.length;i++){
   for(const width of [1440,390,320]){
    const page=await browser.newPage({viewport:{width,height:900}});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.hostname!=='sellbetterai.com')return route.abort();
     const file=path.join(root,url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname);
     if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
     return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
    });
    const res=await page.goto('https://sellbetterai.com'+pages[i],{waitUntil:'networkidle'});assert.equal(res.status(),200);
    const m=await page.evaluate(()=>{
     const main=document.querySelector('main');
     return {lang:document.documentElement.lang,sections:[...main.querySelectorAll('section')].map(e=>[e.id,[...e.querySelectorAll('*')].map(x=>x.tagName+'|'+x.className)]),h1:main.querySelectorAll('h1').length,anchors:[...main.querySelectorAll('a[href^="#"]')].map(e=>e.hash).filter(h=>!document.getElementById(h.slice(1))),width:document.documentElement.scrollWidth,overflow:[...main.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.trim().slice(0,60),right:e.getBoundingClientRect().right})).slice(0,8),canonical:document.querySelector('link[rel="canonical"]').href,alternates:[...document.querySelectorAll('link[hreflang]')].map(e=>e.hreflang+':'+e.href),links:[...document.querySelectorAll('.sb-language-control a')].map(e=>e.getAttribute('href')),email:!!document.querySelector('a[href^="mailto:"]')};
    });
    assert.equal(m.lang,locale[i]);assert.equal(m.h1,1);assert.equal(m.width,width,JSON.stringify(m));
    assert.deepEqual(m.anchors,[]);assert.deepEqual(m.overflow,[]);assert.deepEqual(errors,[]);
    assert.equal(m.canonical,'https://sellbetterai.com'+pages[i]);assert.equal(m.alternates.length,4);assert.deepEqual(m.links,pages.filter((_,j)=>j!==i));
    assert.equal(m.email,false);
    const localLinks=await page.locator('main a[href^="/"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
    for(const href of localLinks){const dest=href.split('#')[0];const file=path.join(root,dest.endsWith('/')?dest+'index.html':dest);assert.ok(fs.existsSync(file),`Missing local link: ${href}`);}
    if(name==='terms')assert.equal(await page.locator('#advertising-terms').count(),1);
    if(!baseline)baseline=m.sections;else assert.deepEqual(m.sections,baseline);
    if(width<600){await page.locator('.sb-menu-button').click();assert.equal(await page.locator('#mobile-menu').isVisible(),true);await page.locator('.sb-menu-button').click();assert.equal(await page.locator('#mobile-menu').isVisible(),false);}
    await page.screenshot({path:path.join(root,'legal-qa-results',name+'-'+locale[i]+'-'+width+'.png'),fullPage:true});
    await page.locator('.legal-quick-card').last().click();assert.equal(new URL(page.url()).hash,last);
    console.log(name,locale[i],width,'PASS');
    await page.close();
   }
  }
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
