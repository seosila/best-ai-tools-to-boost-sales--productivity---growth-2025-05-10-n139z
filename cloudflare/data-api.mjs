const DATA_KEY = "api/v1/latest.json";
const MAX_BYTES = 2 * 1024 * 1024;
const PLANS = new Set(["BASIC", "PRO", "ULTRA", "MEGA"]);
const routes = {"/v1/tools":"tools","/v1/marketing-tools":"marketing","/v1/pricing":"pricing","/v1/integrations":"integrations"};
const enc = new TextEncoder();
const reply = (data,status=200,headers={}) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",...headers}});
const error = (status,message,headers) => reply({error:message},status,headers);
async function equal(a,b){
  if(typeof a!=="string" || typeof b!=="string" || !a || !b || a.length>512 || b.length>512) return false;
  const [x,y]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(a)),crypto.subtle.digest("SHA-256",enc.encode(b))]);
  return crypto.subtle.timingSafeEqual(x,y);
}
const lower = x=>String(x??"").toLowerCase();
function numberParam(params,key,defaultValue,min,max){
  const raw=params.get(key);
  if(raw===null)return defaultValue;
  if(!/^\d{1,7}$/.test(raw))throw new Error("Invalid "+key);
  const n=Number(raw);if(n<min||n>max)throw new Error("Invalid "+key);return n;
}
function textParam(params,key){
  const raw=params.get(key);if(raw===null)return "";
  if(raw.length>100)throw new Error("Invalid "+key);return lower(raw.trim());
}
const isDataset = d => d?.schema_version===1 && typeof d.source_snapshot_date==="string" && ["tools","marketing","pricing","integrations"].every(k=>Array.isArray(d[k]));
function sample(d){
  // Stable, bounded sample IDs from the first available tool in each of five categories.
  const ids=new Set(), cats=new Set();
  for(const r of d.tools){if(!cats.has(r.category_id)){cats.add(r.category_id);ids.add(r.product_id);}if(ids.size>=5)break;}
  return ids;
}
function selectedRows(ds,table,plan){
  const rows=ds[table];
  if(plan!=="BASIC")return rows;
  const ids=sample(ds);
  return rows.filter(r=>ids.has(r.product_id));
}
function queryRows(rows,table,params,plan){
  const allowed=new Set(["limit","offset","product_id","q","category"]);
  if(table==="pricing")for(const k of ["currency","billing_period","price_kind","since"])allowed.add(k);
  if(table==="integrations")for(const k of ["kind","status"])allowed.add(k);
  for(const k of params.keys())if(!allowed.has(k))throw new Error("Unsupported parameter: "+k);
  const limit=numberParam(params,"limit",plan==="BASIC"?5:20,1,plan==="BASIC"?5:50);
  const offset=numberParam(params,"offset",0,0,1000000);
  const product=textParam(params,"product_id"),q=textParam(params,"q"),category=textParam(params,"category");
  const matches=rows.filter(r=>{
    if(product && lower(r.product_id)!==product)return false;
    if(category && lower(r.category_id)!==category)return false;
    if(q && ![r.product_id,r.product_name,r.category_name,r.plan_name].some(x=>lower(x).includes(q)))return false;
    if(table==="pricing"){
      for(const k of ["currency","billing_period","price_kind"]){const f=textParam(params,k);if(f&&lower(r[k])!==f)return false;}
      const since=textParam(params,"since");if(since&&!/^\d{4}-\d{2}-\d{2}$/.test(since))throw new Error("Invalid since");
      if(since&&(!r.source_check_date||r.source_check_date<since))return false;
    }
    if(table==="integrations")for(const k of ["kind","status"]){const f=textParam(params,k);if(f&&lower(r[k])!==f)return false;}
    return true;
  });
  return {limit,offset,total:matches.length,results:matches.slice(offset,offset+limit)};
}
export default {
 async fetch(request,env){
  const u=new URL(request.url);
  if(request.method!=="GET")return error(405,"Method not allowed",{"Allow":"GET"});
  if(u.pathname==="/health")return reply({service:"ai-tools-saas-pricing-api",status:"online"});
  if(!env.RAPIDAPI_PROXY_SECRET || !(await equal(request.headers.get("X-RapidAPI-Proxy-Secret"),env.RAPIDAPI_PROXY_SECRET)))return error(401,"Unauthorized");
  const plan=request.headers.get("X-RapidAPI-Subscription")?.toUpperCase();
  if(!PLANS.has(plan))return error(403,"Subscription required");
  const match=u.pathname.match(/^\/v1\/tools\/([a-z0-9][a-z0-9-]{0,99})$/);
  const table=routes[u.pathname];
  if(!table&&!match&&u.pathname!=="/v1/metadata")return error(404,"Not found");
  try{
    const object=await env.DATASETS.get(DATA_KEY);
    if(!object||object.size>MAX_BYTES)return error(503,"Data snapshot unavailable");
    const ds=await object.json();
    if(!isDataset(ds))return error(503,"Data snapshot unavailable");
    const meta={source_snapshot_date:ds.source_snapshot_date,access:plan==="BASIC"?"sample":"full"};
    if(u.pathname==="/v1/metadata")return reply({...meta,available_counts:Object.fromEntries(Object.values(routes).map(k=>[k,selectedRows(ds,k,plan).length])),pricing:"Historical observations; dates are not effective dates; quote_required, not_disclosed and included_in_subscription are non-numeric amount states; not_applicable or not_disclosed currency/billing states are not prices; zero is not proof of ongoing free access.",integrations:"Documented means source-checked, not runtime-tested. Not confirmed does not mean absent."});
    if(match){
      const row=selectedRows(ds,"tools",plan).find(r=>r.product_id===match[1]);
      if(!row)return error(404,"Product not found");
      return reply({...meta,product:row});
    }
    const lookup=new Map(ds.tools.map(x=>[x.product_id,x]));
    const rows=selectedRows(ds,table,plan).map(r=>table==="pricing"||table==="integrations"?{...r,product_name:lookup.get(r.product_id)?.product_name??null,category_id:lookup.get(r.product_id)?.category_id??null,category_name:lookup.get(r.product_id)?.category_name??null}:r);
    try{return reply({...meta,...queryRows(rows,table,u.searchParams,plan)});}
    catch(e){return error(400,e.message);}
  }catch(e){console.error(JSON.stringify({event:"snapshot_failure",path:u.pathname,kind:e?.name||"Error"}));return error(503,"Data snapshot unavailable");}
 }
};