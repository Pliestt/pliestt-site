const name="pliestt-reader-v1",here=location.pathname.replace(/index\.html$/,"");
const article=document.querySelector(".engels-chapter-head,.wiki-article-header");
const library=window.PliesttReading;
const locked=fn=>navigator.locks?navigator.locks.request(name,fn):fn();
const hub=path=>path.startsWith("/rid/wiki/")?"/rid/wiki/":"/rid/engels/";
const meta="X-Reading";
let policy;
async function register(){
 const url="/rid/reading-sw.js";
 if(window.trustedTypes)policy??=trustedTypes.createPolicy("reading",{createScriptURL:()=>url});
 await navigator.serviceWorker.register(policy?policy.createScriptURL(url):url,{updateViaCache:"none"});
 await Promise.race([navigator.serviceWorker.ready,new Promise((_,fail)=>setTimeout(fail,15000,new Error()))]);
}
const el=(tag,text)=>{
 const node=document.createElement(tag);
 node.textContent=text;
 return node;
};
const asset=/^\/assets\/(?:js|css|img)\/[\w./?=&;-]+$/;
const validAsset=path=>typeof path==="string"&&asset.test(path)&&!path.includes("..");
function metadata(response,path){
 try{
  const item=JSON.parse(decodeURIComponent(response.headers.get(meta)));
  if(item.path===path&&typeof item.title==="string"&&Number.isSafeInteger(item.size)&&item.size>0&&
     Array.isArray(item.files)&&item.files.every(validAsset))return item;
 }catch{}
}
async function entries(cache){
 const keys=await cache.keys();
 return (await Promise.all(keys.map(async key=>{
  const {origin,pathname:path,search}=new URL(key.url);
  if(origin!==location.origin||search||!/^\/rid\/(wiki|engels)\/(?:[\w-]+\/)*$/.test(path))return;
  return metadata(await cache.match(key),path)||{path,broken:true,files:[],size:0};
 }))).filter(Boolean);
}
async function prune(cache){
 const index=await entries(cache),keep=new Set();
 if(index.some(item=>item.broken))return;
 for(const item of index)if(item.title){
  keep.add(item.path);
  keep.add(hub(item.path));
 }
 for(const item of index)if(keep.has(item.path))for(const url of item.files)keep.add(url);
 for(const key of await cache.keys()){
  const u=new URL(key.url);
  if(!keep.has(u.pathname+u.search))await cache.delete(key);
 }
}
async function download(path){
 const r=await fetch(path,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(18000)});
 const file=await r.blob();
 if(r.status!==200||!file.size||!(path.startsWith("/rid/")?file.type.includes("text/html"):
  path.startsWith("/assets/js/")?file.type.includes("javascript"):
  path.startsWith("/assets/css/")?file.type.includes("text/css"):file.type.startsWith("image/")))throw Error();
 return file;
}
function filesFor(html,v){
 const files=new Set();
 for(const match of html.matchAll(/<(?:script|img|link)\b[^>]*?\b(?:src|href)="(\/assets\/(?:js|css|img)\/[\w./?=&;-]+)"/g)){
  const file=match[1].replaceAll("&amp;","&");
  if(validAsset(file))files.add(file);
 }
 for(const file of ["js/offline.js","js/settings.js","css/remaining-ui-070.css","js/atmosphere.js"])
  files.add("/assets/"+file+"?v="+v+"&rev=20261202");
 for(const file of ["css/atmosphere.css","js/settings-effects.js"])files.add("/assets/"+file+"?v="+v);
 for(const suffix of ["","-low","-high"])files.add("/assets/img/grain"+suffix+".svg");
 if(document.documentElement.hasAttribute("data-winter")){
  files.add("/assets/img/frost.svg");
  files.add("/assets/js/winter.js?v="+v+"&rev=20261202");
  files.add("/assets/css/winter.css?v="+v);
 }
 return [...files];
}
async function stage(cache,path,title){
 const file=await download(path),html=await file.text();
 const version=html.match(/\/assets\/js\/actions\.js\?v=([\w.-]+)/)?.[1];
 if(!version||!html.includes("</html>")||!html.includes("Content-Security-Policy")||
    title&&!html.includes("/assets/js/reader.js?"))throw Error();
 const files=filesFor(html,version);
 const old=await cache.match(path);
 const info=metadata(old,path);
 const same=info&&JSON.stringify(files)===JSON.stringify(info.files)&&await old.text()===html;
 // Keep the old document until all new resources are available. Drain pending writes before prune.
 const keys=new Set((await cache.keys()).map(k=>k.url));
 const pending=files.filter(url=>!keys.has(location.origin+url));
 for(let i=0;i<pending.length;i+=4){
  const result=await Promise.allSettled(pending.slice(i,i+4).map(async url=>{
   const blob=await download(url);
   await cache.put(url,new Response(blob,{headers:{"X-Bytes":blob.size}}));
  }));
  const error=result.find(r=>r.status==="rejected");
  if(error)throw error.reason;
 }
 if(!same){
  if(title)title=html.match(/<h1[^>]*>([^<&]+)<\/h1>/)?.[1]||title;
  const info={path,title,files,size:file.size};
  await cache.put(path,new Response(file,{headers:{[meta]:encodeURIComponent(JSON.stringify(info))}}));
 }
}
const script=new URL(import.meta.url);
const currentVersion=item=>item?.files.some(file=>file.startsWith("/assets/js/actions.js?")&&
 new URL(file,location.origin).searchParams.get("v")===script.searchParams.get("v"));
export async function syncBook(){
 await locked(async()=>{
  if(!await caches.has(name))return;
  const cache=await caches.open(name);
  const list=(await entries(cache)).filter(item=>!item.broken&&item.path.startsWith("/rid/engels/")&&!currentVersion(item));
  if(!list.length)return;
  try{
   for(const item of list)await stage(cache,item.path,item.title);
  }finally{await prune(cache)}
 });
}
async function save(path,title,update=false){
 return locked(async()=>{
  const cache=await caches.open(name);
  if(update&&!await cache.match(path))return;
  try{
   const saved=update&&metadata(await cache.match(hub(path)),hub(path));
   if(!saved||!currentVersion(saved))await stage(cache,hub(path),"");
   await stage(cache,path,title);
  }finally{await prune(cache)}
 });
}
async function current(){
 return "caches" in window&&metadata(await caches.match(here,{cacheName:name}),here);
}
let trigger;
function indicate(on,busy=false,error=false){
 if(!trigger)return;
 trigger.toggleAttribute("data-saved",on);
 trigger.toggleAttribute("data-error",error);
 trigger.setAttribute("aria-busy",busy);
 trigger.title=error?(on?"Обновление не удалось. Копия сохранена":"Ошибка сохранения. Повторить"):
  busy?"Сохранение…":on?"Доступно офлайн. Управление копией":"Офлайн-чтение";
 trigger.setAttribute("aria-label",trigger.title);
 trigger.querySelector("path").setAttribute("d",error?"M12 4v10m0 4v1M4 22h16":
  busy?"M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4":
  on?"M4 11l5 5 11-11M4 20h16":"M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3");
}
async function refresh(error=false){
 try{indicate(!!await current(),false,error)}
 catch{indicate(false,false,true)}
}
export async function status(button){
 trigger=button;
 await refresh();
 async function check(){
  if(!navigator.onLine||!button.hasAttribute("data-saved"))return;
  try{await save(here,article.querySelector("h1").textContent.trim(),true);await refresh()}
  catch{await refresh(true)}
 }
 addEventListener("online",check);
 addEventListener("pageshow",async e=>{if(e.persisted){await refresh();check()}});
 if(button.hasAttribute("data-saved"))check();
}
export async function clear(){
 await locked(()=>caches.delete(name));
 if(trigger)indicate(false);
}
export function open(button){
 const dialog=library.listDialog("Офлайн-библиотека",button);
 const msg=el("p",""),head=dialog.firstElementChild;
 msg.setAttribute("role","status");
 dialog.append(msg);
 if(!("serviceWorker" in navigator&&"caches" in window)){
  msg.textContent="Для сохранения нужен HTTPS и доступ к хранилищу браузера.";
  return;
 }
 function action(label,fn,parent=dialog){
  const b=el("button",label);
  if(parent===dialog)b.className="offline-action";
  parent.append(b);
  b.onclick=async()=>{
   for(const node of dialog.querySelectorAll("button:not([data-dialog-close])"))node.disabled=true;
   msg.textContent="Подождите…";
   if(trigger)indicate(trigger.hasAttribute("data-saved"),true);
   try{await fn();await render();head.querySelector("button").focus()}
   catch(e){
    if(trigger)await refresh(true);
    msg.textContent=e.name==="QuotaExceededError"?"Недостаточно места в браузере.":"Операция не завершена. Проверьте подключение и доступ к хранилищу.";
    for(const node of dialog.querySelectorAll("button"))node.disabled=false;
   }
  };
  return b;
 }
 async function render(){
  const cache=await caches.open(name),all=await entries(cache),list=all.filter(x=>x.title);
  if(!dialog.open){if(trigger)indicate(list.some(x=>x.path===here));return}
  dialog.replaceChildren(head,msg);
  let bytes=all.reduce((n,x)=>n+x.size,0);
  for(const url of new Set(all.flatMap(x=>x.files)))bytes+=Number((await cache.match(url))?.headers.get("X-Bytes")||0);
  const local=list.some(x=>x.path===here);
  const broken=all.filter(x=>x.broken);
  msg.textContent=(article&&local?"Текущий материал доступен офлайн. ":"")+"Сохранено в этом браузере на "+location.hostname+": "+list.length+" · ≈ "+Math.ceil(bytes/1024)+" КБ";
  if(article){
   trigger=button;indicate(local);
   if(!local)action("Сохранить "+(here.startsWith("/rid/wiki/")?"статью":"главу"),async()=>{
    await register();
    await save(here,article.querySelector("h1").textContent.trim());
   });
  }
  if(broken.length){
   msg.textContent+=" Недоступны сведения о копиях: "+broken.length+". Откройте материал онлайн и сохраните его заново.";
   for(const item of broken)action("Удалить повреждённую запись "+item.path,()=>locked(async()=>{
    if(!metadata(await cache.match(item.path),item.path))await cache.delete(item.path);
    await prune(cache);
   }));
  }
  if(!list.length){
   dialog.append(el("p","Используйте стрелку загрузки на панели чтения. Видимость панели для книг и Wiki можно выбрать в настройках."));
   return;
  }
  action("Обновить",async()=>{
   let failed=false;
   for(const x of list){
    try{await save(x.path,x.title,true)}catch{failed=true}
   }
   if(failed)throw Error();
   for(const path of new Set(list.map(x=>hub(x.path))))await locked(async()=>{if(await cache.match(path)){await stage(cache,path,"");await prune(cache)}});
  });
  action("Очистить всё",async()=>{if(confirm("Удалить все офлайн-копии на этом сайте?"))await clear()});
  for(const x of list){
   const row=el("div",""),link=el("a",x.title);
   link.href=x.path;link.append(el("small",hub(x.path)==="/rid/wiki/"?"Rid Wiki":"Книга"));
   row.append(link);
   action("×",()=>locked(async()=>{await cache.delete(x.path);await prune(cache)}),row).setAttribute("aria-label","Удалить копию «"+x.title+"»");
   dialog.append(row);
  }
 }
 render().catch(()=>{msg.textContent="Хранилище браузера недоступно."});
}
