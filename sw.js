const C="bh-files";
const CORE=["./","index.html","manifest.json","fonts/fonts.css","icon-192.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).catch(()=>{}))});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  const p=u.pathname;
  if(u.searchParams.has("v"))return;
  if(r.mode==="navigate"||p.endsWith("/")||p.endsWith("/index.html")||p.endsWith("/files.json")||p.endsWith("/manifest.json")){e.respondWith(netFirst(r,r.mode==="navigate"||p.endsWith("/")||p.endsWith("/index.html")));return}
  e.respondWith(cacheFirst(r));
});
async function netFirst(r,isPage){
  const c=await caches.open(C);
  try{
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),5000);
    const x=await fetch(r.url,{signal:ctl.signal,cache:"no-store"});clearTimeout(t);
    if(x.ok&&isPage)await c.put("index.html",x.clone());
    return x;
  }catch(e){
    return (await c.match(isPage?"index.html":r.url,{ignoreSearch:true}))||(await c.match("index.html"))||Response.error();
  }
}
async function cacheFirst(r){
  const c=await caches.open(C);const key=r.url.split("#")[0].split("?")[0];
  let m=await c.match(key);
  if(!m){
    try{const x=await fetch(key);if(x.status!==200)return x;await c.put(key,x.clone());m=x}catch(e){return Response.error()}
  }
  const range=r.headers.get("range");
  if(range){
    const g=/bytes=(\d*)-(\d*)/.exec(range);const buf=await m.clone().arrayBuffer();const n=buf.byteLength;
    let s=g&&g[1]!==""?+g[1]:0,en=g&&g[2]!==""?Math.min(+g[2],n-1):n-1;
    if(g&&g[1]===""&&g[2]!==""){s=Math.max(0,n-+g[2]);en=n-1}
    return new Response(buf.slice(s,en+1),{status:206,headers:{"Content-Type":m.headers.get("Content-Type")||"application/octet-stream","Content-Range":`bytes ${s}-${en}/${n}`,"Content-Length":String(en-s+1),"Accept-Ranges":"bytes"}});
  }
  return m;
}
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c)return c.focus()}return self.clients.openWindow("./")}))});
