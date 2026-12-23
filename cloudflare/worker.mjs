import {handleForms} from "./forms.mjs";
// Preview only: preserve canonical paths without automatic HTML redirects.
async function routeAsset(path, fetchAsset){
  if(path.endsWith("/"))return {response:await fetchAsset(path+"index.html")};
  const direct=await fetchAsset(path);
  if(direct.status!==404||/\.[^/]+$/.test(path))return {response:direct};
  const index=await fetchAsset(path+"/index.html");
  if(index.status===200)return {redirect:path+"/"};
  return {response:direct};
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith("/api/forms/")) return handleForms(request,env);
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response("Method Not Allowed", {status:405, headers:{"Allow":"GET, HEAD","X-Robots-Tag":"noindex"}});
    }
    const url = new URL(request.url);
    if (url.pathname === "/blog.html") {
      url.pathname = "/blog/";
      return new Response(null, {status:308, headers:{Location:url.href,"X-Robots-Tag":"noindex"}});
    }
    const getAsset = path => {
      const target = new URL(request.url);
      target.pathname = path;
      return env.ASSETS.fetch(new Request(target, request));
    };
    const result = await routeAsset(url.pathname, getAsset);
    if (result.redirect) {
      url.pathname = result.redirect;
      return new Response(null, {status:308, headers:{Location:url.href,"X-Robots-Tag":"noindex"}});
    }
    const response = result.response;
    const headers = new Headers(response.headers);
    // Do not index temporary workers.dev host. Remove only during production promotion.
    headers.set("X-Robots-Tag", "noindex");
    return new Response(request.method==="HEAD"?null:response.body, {status:response.status,statusText:response.statusText,headers});
  }
};
