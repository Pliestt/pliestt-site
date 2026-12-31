// Scope /rid/. Only navigation and static dependencies of manual saves can fall back.
const name="pliestt-reader-v1";
let fallbackUntil=0;
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==location.origin||r.headers.has("range"))return;
 const page=r.mode==="navigate";
 if(page?!/^\/rid\/(wiki|engels)\//.test(u.pathname):!u.pathname.startsWith("/assets/")||!["style","script","image"].includes(r.destination))return;
 const key=page?u.pathname.replace(/index\.html$/,""):r;
 e.respondWith((async()=>{
  // Slow or unavailable network must not trap the reader on a saved page.
  const saved=async()=>{
   const copy=await caches.match(key,{cacheName:name}).catch(()=>null);
   if(page&&copy)fallbackUntil=Date.now()+15000;
   return copy;
  };
  // A saved document must not pay a separate network timeout per script.
  if(!navigator.onLine||(!page&&u.searchParams.has("v")&&Date.now()<fallbackUntil)){
   const copy=await saved();
   if(copy)return copy;
  }
  const network=fetch(r).catch(()=>null);
  let timer;
  try{
   const fallback=new Promise(done=>{
    timer=setTimeout(()=>done(saved().then(copy=>copy||network)),6000);
   });
   const response=await Promise.race([network,fallback]);
   if(response&&response.status<500)return response;
   return await saved()||response||Response.error();
  }finally{clearTimeout(timer)}
 })());
});
