(() => {
"use strict";
const ui=window.PliesttUI;
const preferences=window.PliesttPreferences;
if (!ui || !preferences) return;
const POSITION_KEY="pliestt.reading-positions.v1";
const MAX_POSITIONS = 256;
const MAX_STORAGE_BYTES = 64 * 1024;
const MAX_BOOKMARK_BYTES = 256 * 1024;
const limit=key=>key===POSITION_KEY?MAX_STORAGE_BYTES:MAX_BOOKMARK_BYTES;
const MAX_AGE = 1000 * 60 * 60 * 24 * 90;
const root=document.documentElement,page=ui.page,scroller=page===root?window:page;
let state=preferences.current();
const motionBehavior=()=>{
const mode=state.motion || root.dataset.motion || "system";
const reduced =
mode ==="reduced" ||
(mode ==="system" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
return reduced ? "auto" : "smooth";
};
const MARKS="pliestt.bookmarks.v1";
const validPath=path=>typeof path==="string" && /^\/rid\/(?:wiki|engels)\/(?:[a-z0-9_-]+\/)+$/i.test(path);
const validPosition=p=>p && typeof p.section==="string" && /^[a-z0-9_-]{1,100}$/i.test(p.section)
 && Number.isFinite(p.offset) && Math.abs(p.offset)<100000
 && p.progress>=0 && p.progress<=1 && Number.isFinite(p.progress)
 && Number.isSafeInteger(p.updated)
 && [p.block,p.char].every(v=>v===undefined||Number.isSafeInteger(v)&&v>=0&&v<1000000);
const damaged=new Set();
function read(key){
damaged.delete(key);
try{
const raw=localStorage.getItem(key);
if(!raw)return {};
if(raw.length>limit(key))throw Error();
const data=JSON.parse(raw);
if(!data||typeof data!=="object"||Array.isArray(data))throw Error();
return Object.fromEntries(Object.entries(data).filter(([id,p])=>
 validPosition(p)&&(key===MARKS
 ? /^\d{10,16}$/.test(id)&&validPath(p.path)&&typeof p.title==="string"&&typeof p.note==="string"
 : validPath(id)&&Date.now()-p.updated<MAX_AGE)));
}catch{damaged.add(key);return {}}
}
function write(key,items){
try{
if(damaged.has(key))throw Error();
const raw=JSON.stringify(items);
if(new Blob([raw]).size>limit(key))throw Error();
localStorage.setItem(key,raw);
return true;
}catch{
ui.toast("Не удалось записать данные чтения.",{tone:"error"});
return false;
}
}
const element=(tag,text="")=>{
const node=document.createElement(tag);
node.textContent=text;
return node;
};
function listDialog(title,trigger){
const dialog=element("dialog"),header=element("header"),close=element("button","×");
dialog.className="reading-list";
dialog.setAttribute("aria-label",title);
close.setAttribute("aria-label","Закрыть");
close.dataset.dialogClose="";
header.append(element("h2",title),close);
dialog.append(header);
document.body.append(dialog);
ui.bindDialog(dialog);
dialog.addEventListener("close",()=>dialog.remove(),{once:true});
ui.openDialog(dialog,trigger);
return dialog;
}
function remove(id){
const items=read(MARKS);
delete items[id];
if(!write(MARKS,items))return false;
ui.emit("marks:change",{});
return true;
}
function open(trigger){
const list=listDialog("Мои закладки",trigger);
const empty=()=>list.append(element("p","Нажмите «Сохранить» в панели чтения главы или статьи."));
const entries=Object.entries(read(MARKS)).reverse();
if(!entries.length)empty();
for(const [id,p] of entries){
const row=element("div"),link=element("a"),del=element("button","×");
link.href=p.path+"#bookmark-"+id;
link.append(element("small",p.path.startsWith("/rid/wiki/")?"Rid Wiki":"Книга"),element("strong",p.title),element("span",p.note));
link.addEventListener("click",()=>ui.closeDialog(list));
del.setAttribute("aria-label","Удалить закладку «"+p.title+"»");
del.title="Удалить закладку";
del.addEventListener("click",()=>{
if(!remove(id))return;
const next=row.nextElementSibling||row.previousElementSibling;
row.remove();
if(!list.querySelector("a"))empty();
next.querySelector("button").focus();
});
row.append(link,del);
list.append(row);
}
}
window.PliesttReading=Object.freeze({
count:()=>Object.keys(read(POSITION_KEY)).length,
get:path=>read(POSITION_KEY)[path],
put(path,p){
if(!validPath(path)||!validPosition(p))return;
const {section,block,char,offset,updated,progress}=p;
const positions={...read(POSITION_KEY),[path]:{section,block,char,offset,updated,progress}};
const recent=Object.entries(positions).sort((a,b)=>b[1].updated-a[1].updated);
write(POSITION_KEY,Object.fromEntries(recent.slice(0,MAX_POSITIONS)));
},
clear(all=false){
try{
localStorage.removeItem(POSITION_KEY);
if(all)localStorage.removeItem(MARKS);
}catch{return false}
ui.emit("reading:cleared",{});
if(all)ui.emit("marks:change",{});
},
marks:()=>read(MARKS),
add(p){
if(!validPath(p.path)||!validPosition(p))return;
if(write(MARKS,{...read(MARKS),[Date.now()]:p})){
ui.emit("marks:change",{});
ui.toast("Закладка сохранена.");
}
},
remove,open,listDialog,download
});
const shelf=document.querySelector(".engels-utilities,.id7-wiki-main .wiki-utilities");
if(shelf){
const button=element("button","Мои закладки");
button.className="button button-secondary reading-shelf";
button.addEventListener("click",()=>open(button));
shelf.prepend(button);
 const b=element("button","Офлайн-библиотека");
 b.className="button button-secondary offline-shelf";
 b.setAttribute("aria-haspopup","dialog");
 b.onclick=()=>openOffline(b);
 shelf.append(b);
 if(shelf.matches(".engels-utilities")&&navigator.serviceWorker?.controller&&navigator.onLine)
  offline().then(m=>m.syncBook()).catch(()=>ui.toast("Не удалось обновить офлайн-копии книги."));
}
function offline(){return window.PliesttActions.load("/assets/js/offline.js")}
function openOffline(b){
 offline().then(m=>m.open(b)).catch(()=>ui.toast("Хранилище недоступно."));
}
function download(control){
 const b=control("Офлайн","M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3",openOffline);
 b.className="offline-open";
 b.setAttribute("aria-haspopup","dialog");
 offline().then(m=>m.status(b)).catch(()=>{b.title="Хранилище недоступно"});
 return b;
}
const pageTop=(element) => element.getBoundingClientRect().top + page.scrollTop;
const copyText=async (text) => {
if (navigator.clipboard?.writeText && window.isSecureContext) {
await navigator.clipboard.writeText(text);
return;
}
const field=document.createElement("textarea");
field.value=text;
field.setAttribute("readonly","");
field.className="copy-fallback";
document.body.append(field);
field.select();
const copied=document.execCommand("copy");
field.remove();
if (!copied) throw new Error("Копирование недоступно");
};
const createReadingProgress=() => {
if (document.querySelector(".reading-progress")) return;
const up=document.querySelector(".back-to-top");
if(up){
 up.title="Вернуться к началу страницы";
 up.onclick=()=>page.scrollTo({top:0,behavior:motionBehavior()});
}
const bar=document.createElement("div");
bar.className="reading-progress";
bar.setAttribute("aria-hidden","true");
const fill=document.createElement("span");
bar.append(fill);
document.body.append(bar);
let frame=0;
const update=() => {
frame=0;
if(up){
 const visible=state.backToTop==="on"&&(up.parentElement.classList.contains("reader-tools")||page.scrollTop>Math.max(720,innerHeight*.9));
 up.classList.toggle("is-visible",visible);
 up.setAttribute("aria-hidden",!visible);
 up.tabIndex=visible?0:-1;
}
const bounds=window.PliesttReader?.bounds();
const length=page.scrollHeight-page.clientHeight;
const max=bounds?bounds.end-page.clientHeight-bounds.start:length;
const enabled=state.progress==="on"&&length>0;
bar.classList.toggle("is-enabled",enabled&&(bounds?max>0:max>Math.max(720,innerHeight*.65)));
const range=max>0?max:length;
bar.value=enabled?Math.min(1,Math.max(0,(page.scrollTop-(bounds&&max>0?bounds.start:0))/range)):0;
fill.style.transform="scaleX("+bar.value+")";
bar.lamps?.();
};
const requestUpdate=() => {
if (!frame) frame=window.requestAnimationFrame(update);
};
scroller.addEventListener("scroll",requestUpdate,{ passive: true });
window.addEventListener("resize",requestUpdate);
window.addEventListener("load",requestUpdate,{once:true});
if(page!==root&&!page.classList.contains("rid-map-body")){
 const save=()=>{
  if(!location.hash&&history.state?.y!==page.scrollTop)
   history.replaceState({...history.state,y:page.scrollTop},"");
 };
 const restore=()=>{
  const y=history.state?.y;
  if(!location.hash&&Number.isFinite(y)&&!(window.PliesttReader&&state.resume==="on"))
   page.scrollTo({top:y,behavior:"instant"});
 };
 page.addEventListener("scrollend",save);
 addEventListener("pagehide",save);
 addEventListener("pageshow",restore);
 addEventListener("popstate",()=>requestAnimationFrame(restore));
}
const observer=new ResizeObserver(requestUpdate);
for(const el of document.querySelectorAll("body>main,body>section,body>footer"))observer.observe(el);
ui.on("reader:layout",requestUpdate);

preferences.subscribe((next) => {
state=next;
requestUpdate();
});
requestUpdate();
};
const setupWikiArticle=() => {
const article=document.querySelector(".wiki-article");
const content=article?.querySelector(".wiki-article-content");
if (!article || !content) return;
const sections=[...content.querySelectorAll(".wiki-article-section[id],h3[id]")];
if (!sections.length) return;
const tocLinks=new Map(
[...article.querySelectorAll(".wiki-article-toc a[href^='#']")]
.map((link) => [decodeURIComponent(link.hash.slice(1)),link])
.filter(([id]) => id),
);
let previousSection;
const updateActiveSection=() => {
if (state.sectionTools ==="off") {
if(previousSection===null)return;
previousSection=null;
sections.forEach((section) => section.classList.remove("is-current"));
tocLinks.forEach((link) => {
link.classList.remove("is-active");
link.removeAttribute("aria-current");
});
return;
}
const marker=page.scrollTop + (window.PliesttReader?.marker() ?? 130) + 24;
let lo=0,hi=sections.length;
while(lo+1<hi){
const mid=(lo+hi)>>1;
if(pageTop(sections[mid])<=marker)lo=mid;
else hi=mid;
}
const active=sections[lo];
if(active===previousSection)return;
previousSection=active;
const currentSection=active.closest(".wiki-article-section");
sections.forEach((section) => section.classList.toggle("is-current",section ===currentSection));
tocLinks.forEach((link,id) => {
const selected=id ===active.id;
link.classList.toggle("is-active",selected);
if (selected) link.setAttribute("aria-current","location");
else link.removeAttribute("aria-current");
});
};
let activeFrame=0;
const requestActiveUpdate=() => {
if (!activeFrame) {
activeFrame=window.requestAnimationFrame(() => {
activeFrame=0;
updateActiveSection();
});
}
};
scroller.addEventListener("scroll",requestActiveUpdate,{ passive: true });
window.addEventListener("resize",requestActiveUpdate);
ui.on("reader:layout",requestActiveUpdate);
sections.forEach((section) => {
const heading=section.querySelector(":scope > h2");
if (!heading) return;
const button=document.createElement("button");
button.className="wiki-section-link";
button.type="button";
button.textContent="#";
button.setAttribute("aria-label",`Скопировать ссылку на раздел «${heading.textContent.trim()}»`);
button.addEventListener("click",async () => {
const url=new URL(window.location.href);
url.hash=section.id;
try {
await copyText(url.href);
ui.toast("Ссылка на раздел скопирована.", { tone: "success" });
} catch {
ui.toast("Не удалось скопировать ссылку.", { tone: "error" });
}
});
heading.append(button);
});
preferences.subscribe((next) => {
state=next;
requestActiveUpdate();
root.classList.toggle("section-tools-disabled",state.sectionTools ==="off");
});
root.classList.toggle("section-tools-disabled",state.sectionTools ==="off");
updateActiveSection();
};
ui.safely("прогресс чтения",createReadingProgress);
ui.safely("удобства статей Wiki",setupWikiArticle);
})();
