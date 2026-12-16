(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.SBMarketingTools=api;if(typeof document!=='undefined')api.mount(document);}})(globalThis,function(){
'use strict';
const max=1e12;
function val(x,min=0,limit=max,integer=false){if(x===''||x==null||!Number.isFinite(Number(x))||Number(x)<min||Number(x)>limit||(integer&&!Number.isInteger(Number(x))))throw Error('invalid');return Number(x);}
const money=x=>val(x), count=(x,min=0)=>val(x,min,max,true), pct=x=>val(x,0,100);
function positive(x){if(x<=0)throw Error('zero');return x;}
function compute(tool,mode,v){
 let a,b,c,d,e,f,g,h, revenue,cost,profit, fees;
 switch(tool){
 case 'ctr':
 if(mode==='actual'){a=count(v.impressions,1);b=count(v.clicks);if(b>a)throw Error('bound');return [100*b/a,1000*b/a];}
 a=count(v.impressions,1);b=pct(v.rate);return [Math.ceil(a*b/100)];
 case 'cpl':
 a=money(v.spend);b=count(v.leads,1);c=count(v.qualified);if(c>b)throw Error('bound');d=pct(v.close);
 return [a/b,c?a/c:null,d?a/(b*d/100):null,b*d/100];
 case 'cac':
 a=money(v.marketing);b=money(v.sales);c=count(v.customers,1);d=money(v.paidSpend);e=count(v.paidCustomers);if(d>a||e>c)throw Error('bound');
 return [(a+b)/c,e?d/e:null,a+b];
 case 'margin':
 a=money(v.price);b=pct(v.discount);c=money(v.product);d=money(v.shipping);e=money(v.packaging);f=pct(v.feePct);g=money(v.fixedFee);h=money(v.ads);
 revenue=a*(1-b/100);fees=revenue*f/100+g;cost=c+d+e+fees+h;profit=revenue-cost;
 return [profit,revenue?profit/revenue*100:null,c?(revenue-c)/c*100:null,revenue?100*(revenue-c)/revenue:null,revenue,cost,fees];
 default:throw Error('invalid');
 }
}
function buildUrl(base,params){let u;try{u=new URL(base.trim());}catch{throw Error('url');}if(!['http:','https:'].includes(u.protocol)||!u.hostname||u.username||u.password)throw Error('url');for(const key of ['source','medium','campaign','term','content','id']){const value=String(params[key]??'').trim();if(['source','medium','campaign'].includes(key)&&!value)throw Error('required');if(value.length>300)throw Error('invalid');if(value)u.searchParams.set('utm_'+key,value);}return u.href;}
function csv(rows){return rows.map(row=>row.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\r\n');}
function mount(doc){
 const root=doc.querySelector('[data-sb-wave]');if(!root)return;
 const tool=root.dataset.sbWave,form=root.querySelector('form'),status=root.querySelector('[data-status]'),output=root.querySelector('[data-result]'),copy=root.querySelector('[data-copy]'),download=root.querySelector('[data-download]'),lang=doc.documentElement.lang.toLowerCase().split('-')[0],de=lang==='de',fr=lang==='fr',locale=fr?'fr-FR':de?'de-DE':'en-US';
 const messages=fr?{invalid:'Saisissez des valeurs valides dans les limites indiquées.',bound:'Les valeurs partielles ne peuvent pas dépasser le total.',zero:'Le dénominateur doit être supérieur à zéro.',url:'Saisissez une adresse HTTP ou HTTPS complète, sans identifiants.',required:'La source, le support et la campagne sont obligatoires.',copied:'Résultat copié.',failed:'Sélectionnez le résultat pour le copier manuellement.',na:'Non défini',range:'Saisissez au maximum 100 URL.'}:de?{invalid:'Bitte gültige Werte eingeben.',bound:'Teilwerte dürfen den Gesamtwert nicht übersteigen.',zero:'Der Nenner muss größer als null sein.',url:'Bitte eine vollständige HTTP- oder HTTPS-Adresse ohne Zugangsdaten eingeben.',required:'Quelle, Medium und Kampagne sind erforderlich.',copied:'Kopiert.',failed:'Bitte markieren und manuell kopieren.',na:'Nicht definiert',range:'Maximal 100 URLs auf einmal.'}:{invalid:'Enter valid values within the field limits.',bound:'Subset values cannot exceed the total.',zero:'The denominator must be greater than zero.',url:'Enter a complete HTTP or HTTPS URL without credentials.',required:'Source, medium and campaign are required.',copied:'Copied.',failed:'Select the result and copy manually.',na:'Not defined',range:'Enter at most 100 URLs.'};
 let last='', rows=[];
 function update(){last='';rows=[];status.textContent='';status.classList.remove('ft-error');copy.disabled=true;if(download)download.disabled=true;output.replaceChildren();
 const mode=form.querySelector('input[name=mode]:checked')?.value||'actual';
 for(const field of form.querySelectorAll('[data-mode]')){field.hidden=field.dataset.mode!==mode;for(const input of field.querySelectorAll('input'))input.disabled=field.hidden;}
 const v=Object.fromEntries(new FormData(form));
 try{
 if(tool==='utm'){
 const bases=v.urls.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!bases.length||bases.length>100)throw Error(bases.length?'range':'url');rows=bases.map(x=>[x,buildUrl(x,v)]);last=rows.map(x=>x[1]).join('\n');output.value=last;download.disabled=false;
 }else{
 const result=compute(tool,mode,v),labels=JSON.parse(root.dataset[mode==='target'?'targetOutputs':'outputs']),fmt=(x,t)=>x==null?messages.na:new Intl.NumberFormat(locale,t==='money'?{style:'currency',currency:v.currency,maximumFractionDigits:2}:t==='pct'?{maximumFractionDigits:2,minimumFractionDigits:0}:{maximumFractionDigits:2}).format(x)+(x!=null&&t==='pct'?(fr?'\u00a0%':'%'):'');
 if(result.some(x=>x!==null&&!Number.isFinite(x)))throw Error('invalid');
 const primary=doc.createElement('p');primary.className='ft-big-label';primary.textContent=labels[0][0];output.append(primary);const big=doc.createElement('output');big.className='ft-big';big.textContent=fmt(result[0],labels[0][1]);output.append(big);
 const dl=doc.createElement('dl');dl.className='ft-metrics';result.slice(1).forEach((x,i)=>{const div=doc.createElement('div');div.className='ft-metric';const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent=labels[i+1][0];dd.textContent=fmt(x,labels[i+1][1]);div.append(dt,dd);dl.append(div);});output.append(dl);
 last=result.map((x,i)=>labels[i][0]+': '+fmt(x,labels[i][1])).join('\n');
 }copy.disabled=false;
 }catch(error){if(tool==='utm')output.value='';status.textContent=messages[error.message]||messages.invalid;status.classList.add('ft-error');}
 }
 form.addEventListener('input',update);form.addEventListener('change',update);form.addEventListener('submit',e=>{e.preventDefault();update();});form.addEventListener('reset',()=>setTimeout(update,0));
 copy.addEventListener('click',async()=>{if(!last)return;try{await navigator.clipboard.writeText(last);status.textContent=messages.copied;}catch{status.textContent=messages.failed;}});
 if(download)download.addEventListener('click',()=>{if(!rows.length)return;const blob=new Blob(['\uFEFF'+csv([['destination_url','campaign_url'],...rows])],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download='utm-campaign-urls.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 update();
}
return {compute,buildUrl,csv,mount};
});
