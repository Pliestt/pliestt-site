(() => {
"use strict";
const ui=window.PliesttUI, prefs=window.PliesttPreferences, library=window.PliesttReading;
const book=document.querySelector(".engels-prose");
const text=book || document.querySelector(".wiki-article-content");
if(!text || !ui || !prefs || !library)return;
const root=document.documentElement,page=ui.page;
const path=location.pathname.replace(/index\.html$/,"");
const heading=document.querySelector(".engels-chapter-head,.wiki-article-header");
const nav=document.querySelector(".site-header,.wiki-nav");
const groups=book?[book]:[...text.querySelectorAll(".wiki-article-section")];
const blocks=groups.flatMap(group=>[...group.querySelectorAll("h2,h3,p,li,tr")]
 .filter(el=>!el.parentElement.closest("li")&&el.textContent.trim())
 .map((el,block)=>({el,block:book?Number(el.id.slice(2))-1:block,section:group.id||"chapter"})));
function canonical(p){
 if(book&&p?.section==="chapter"){
  const id=document.getElementById("p-"+(p.block+1))?.closest("p")?.id;
  if(id)return {...p,block:Number(id.slice(2))-1};
 }
 return p;
}
if(!blocks.length)return;
const bar=document.createElement("nav");
bar.className="reader-tools";
bar.setAttribute("aria-label","Управление чтением");
heading.before(bar);
function control(label,icon,action){
 const button=document.createElement("button");
 button.type="button";
 button.title=label;
 button.setAttribute("aria-label",label);
 if(icon){
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  const line=document.createElementNS(svg.namespaceURI,"path");
  line.setAttribute("d",icon);
  svg.append(line);
  button.append(svg);
 }
 const span=document.createElement("span");
 span.textContent=label;
 button.append(span);
 button.addEventListener("click",()=>action(button));
 bar.append(button);
 return button;
}
const shell=bar.parentElement;
const motion=()=>root.dataset.motion==="full"||
 (root.dataset.motion!=="reduced"&&!matchMedia("(prefers-reduced-motion: reduce)").matches);
function change(update){
 if(!motion())return update();
 if(document.startViewTransition){
  document.startViewTransition(update);
 }else{
  const x=bar.getBoundingClientRect().left;
  update();
  bar.animate?.([{translate:(x-bar.getBoundingClientRect().left)+"px 0",opacity:.5},{translate:"0 0",opacity:1}],{duration:200});
 }
}
const foldKey=book?"bookFold":"wikiFold";
let folded,travel;
const fold=control("Свернуть панель","M15 5l-7 7 7 7",()=>{
 const x=bar.getBoundingClientRect().left;
 prefs.save({...prefs.current(),[foldKey]:folded?"off":"on"});
 const dx=x-bar.getBoundingClientRect().left;
 if(motion()&&dx&&bar.animate){
  travel=bar.animate([{transform:"translateX("+dx+"px)"},{transform:"none"}],
   {duration:240,easing:"cubic-bezier(.22,.7,.22,1)"});
 }
});
const toc=document.querySelector(".wiki-article-toc");
const small=matchMedia("(max-width:1000px)");
let placeIndex;
if(toc){
 const details=document.createElement("details"),summary=document.createElement("summary");
 summary.textContent="Содержание статьи";
 details.className="reader-index";
 details.append(summary,toc);
 text.before(details);
 const sidebar=document.querySelector(".wiki-article-sidebar");
 placeIndex=()=>{
  const inline=small.matches||(bar.hidden&&root.dataset.reader==="on");
  if(inline&&toc.parentElement!==details)details.append(toc);
  if(!inline&&toc.parentElement!==sidebar)sidebar.prepend(toc);
 };
}
const contents=control("Оглавление","M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5",button=>{
 if(book){location.assign("/rid/engels/");return}
 const list=library.listDialog("Содержание статьи",button);
 for(const link of document.querySelectorAll(".wiki-article-toc a")){
  const item=link.cloneNode(true);
  item.addEventListener("click",()=>{
   ui.closeDialog(list,false);
   const target=document.getElementById(item.hash.slice(1));
   if(target){
    target.tabIndex=-1;
    target.focus({preventScroll:true});
   }
  });
  list.append(item);
 }
});
if(!book)contents.setAttribute("aria-haspopup","dialog");
const mode=control("Чтение","M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",()=>change(()=>{
 prefs.save({...prefs.current(),reader:root.dataset.reader==="on"?"off":"on"});
}));
const settings=control("Aa","",async button=>{
 const api=await window.PliesttActions.settings();
 api.open(button,"reading");
});
settings.setAttribute("aria-label","Настройки чтения и шрифтов");
settings.title="Настройки чтения и шрифтов";
settings.setAttribute("aria-haspopup","dialog");
const save=control("Сохранить","M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5Z",()=>{
 const point=capture();
 const existing=match(point);
 if(existing){
  if(library.remove(existing))ui.toast("Закладка удалена.");
  return;
 }
 const block=locate(point);
 const note=block?block.el.textContent.slice(point.char,point.char+88).trim().replace(/#$/,""):"Начало";
 library.add({...point,path,title:heading.querySelector("h1").textContent.trim(),note});
});
const shelf=control("Закладки","M3 4h4v16H3zM10 4h3v16h-3zM16 5l3-1 3 15-3 1z",library.open);
shelf.setAttribute("aria-haspopup","dialog");
const offline=library.download(control);
bar.append(contents);
const up=document.querySelector(".back-to-top");
const compact=matchMedia("(max-width:720px)");
let marks=[];
function refresh(){
 marks=Object.entries(library.marks()).filter(([,p])=>p.path===path).map(([id,p])=>[id,canonical(p)]);
 showMark(capture());
}
function match(p){

 const candidates=marks.filter(([,m])=>m.section===p.section&&m.block===p.block);
 if(!candidates.length)return;
 const exact=candidates.find(([,m])=>m.char===p.char);
 if(exact)return exact[0];
 const block=locate(p);
 if(!block)return;
 const {line,length}=lineReader(block.el);
 return candidates.find(([,m])=>m.char<length&&p.char<length&&
  Math.abs(line(m.char).top-line(p.char).top)<4)?.[0];
}
function showMark(p){
 const here=!!match(p);
 save.setAttribute("aria-pressed",String(here));
 save.title=here?"Удалить закладку":"Сохранить место";
 save.setAttribute("aria-label",save.title);
 save.lastElementChild.textContent=here?"Сохранено":"Сохранить";
}
const top=el=>el.getBoundingClientRect().top+page.scrollTop;
const stickyTop=()=>nav.offsetHeight+12;
const marker=()=>stickyTop()+bar.offsetHeight+16;
const bounds=()=>({start:Math.max(0,top(heading)-marker()),end:groups.at(-1).getBoundingClientRect().bottom+page.scrollTop});
window.PliesttReader=Object.freeze({bounds,marker,change});
const locate=p=>blocks.find(b=>b.section===p.section && b.block===p.block);

function lineReader(el){
 const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
 const nodes=[];
 let length=0,node;
 while((node=walk.nextNode())){
  if(!node.length||node.parentElement.closest("button"))continue;
  nodes.push({node,start:length});
  length+=node.length;
 }
 const range=document.createRange();
 function line(index){
  const {node,start}=nodes.findLast(n=>n.start<=index);
  range.setStart(node,index-start);
  range.setEnd(node,index-start+1);
  return range.getBoundingClientRect();
 }
 return {line,length};
}
function capture(){
 const y=marker(),{start,end}=bounds();
 const progress=Math.max(0,Math.min(1,(page.scrollTop-start)/Math.max(1,end-page.clientHeight-start)));
 const base={progress,updated:Date.now(),offset:0,char:0};
 if(text.getBoundingClientRect().top>y+48)return {...base,section:"top"};
 let lo=0,hi=blocks.length-1;
 while(lo<hi){
  const mid=(lo+hi)>>1;
  if(blocks[mid].el.getBoundingClientRect().bottom<=y)lo=mid+1;
  else hi=mid;
 }
 const {el,block,section}=blocks[lo];
 const {line,length}=lineReader(el);
 lo=0;hi=length-1;
 while(lo<hi){
  const mid=(lo+hi)>>1;
  if(line(mid).bottom<=y)lo=mid+1;
  else hi=mid;
 }
 const rect=length?line(lo):el.getBoundingClientRect();
 const offset=Math.round(Math.max(-32,Math.min(48,rect.top-y)));
 return {...base,block,section,char:lo,offset};
}
let last,dirty=false,timer,ready=false,adjusting=false,frame;
bar.addEventListener("click",()=>{if(dirty)savePosition()},true);
function restore(p){
 const target=locate(p);
 let destination=0;
 if(target){
  const {line,length}=lineReader(target.el);
  const rect=length?line(Math.min(p.char||0,length-1)):target.el.getBoundingClientRect();
  destination=page.scrollTop+rect.top-marker()-p.offset;
 }else if(p.section!=="top"){
  const section=groups.find(g=>g.id===p.section);
  destination=section?top(section)+p.offset:(page.scrollHeight-page.clientHeight)*p.progress;
 }
 adjusting=true;
 page.scrollTo({top:destination,behavior:"instant"});
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  last=p;
  adjusting=false;
  showMark(p);
 });
}
function savePosition(){
 clearTimeout(timer);
 if(!ready||!dirty)return;
 if(!adjusting)last=capture();
 dirty=false;
 showMark(last);
 if(root.dataset.resume==="on")library.put(path,last);
}

let slide;
function alignPanel(animate){
 const rect=bar.getBoundingClientRect(),edge=stickyTop();

 const host=!bar.hidden&&!folded&&compact.matches&&rect.top>=edge-.5?bar:document.body;
 if(up&&up.parentElement!==host){
  if(host===bar)offline.before(up);else host.append(up);
  ui.emit("reader:layout",{});
 }
 if(book||bar.hidden||folded)return;
 const stuck=rect.top<=edge+.5;
 if(!animate)slide?.cancel();
 if(bar.classList.contains("is-stuck")===stuck)return;
 slide?.cancel();
 bar.classList.toggle("is-stuck",stuck);
 if(!animate||!ready||root.dataset.reader==="on"||!motion())return;
 const dx=rect.left-bar.getBoundingClientRect().left;
 if(Math.abs(dx)>1&&bar.animate)slide=bar.animate([{transform:"translateX("+dx+"px)"},{transform:"none"}],
  {duration:180,easing:"ease-out"});
}
function layout(){
 bar.hidden=root.dataset[book?"bookPanel":"wikiPanel"]==="off";
 contents.hidden=root.dataset.reader!=="on";
 placeIndex?.();
 folded=root.dataset[foldKey]==="on";
 travel?.cancel();
 slide?.cancel();
 bar.classList.toggle("can-fold",ready&&motion());
 bar.classList.toggle("is-folded",folded);
 bar.style.translate="none";
 if(folded){

  const left=shell.getBoundingClientRect().left;
  const target=compact.matches?12:Math.max(12,left-82);
  bar.style.translate=target-bar.getBoundingClientRect().left+"px";
 }
 fold.title=folded?"Развернуть панель":"Свернуть панель";
 fold.setAttribute("aria-label",fold.title);
 fold.setAttribute("aria-expanded",String(!folded));
 root.style.setProperty("--header-height",nav.offsetHeight+"px");
 root.style.setProperty("--reader-offset",marker()+"px");
 mode.setAttribute("aria-pressed",String(root.dataset.reader==="on"));
 mode.title=root.dataset.reader==="on"?"Выйти из режима чтения":"Режим чтения";
 alignPanel(false);
 ui.emit("reader:layout",{});
}
function reflow(){
 layout();
 if(ready&&last&&last.section!=="top")restore(last);
}
ui.on("reading:cleared",()=>{dirty=false;clearTimeout(timer)});
ui.on("marks:change",refresh);
window.addEventListener("storage",refresh);
window.addEventListener("pageshow",refresh);
let previous=prefs.current();
prefs.subscribe(p=>{
 const changed=Object.keys(p).some(k=>k!=="sections"&&p[k]!==previous[k]);
 previous=p;
 if(changed)folded!==(p[foldKey]==="on")?layout():reflow();
});
if(window.ResizeObserver){
 const sizes=new ResizeObserver(()=>{
  if(root.style.getPropertyValue("--reader-offset")!==marker()+"px"||
     root.style.getPropertyValue("--header-height")!==nav.offsetHeight+"px")layout();
 });
 sizes.observe(nav);
 sizes.observe(bar);
}
let width=innerWidth;
window.addEventListener("resize",()=>{
 if(width!==innerWidth){
  width=innerWidth;
  reflow();
 }else layout();
});
page.addEventListener("scroll",()=>{
 if(!bar.hidden&&(!book||compact.matches))requestAnimationFrame(()=>alignPanel(true));
 if(!ready||adjusting)return;
 dirty=true;
 clearTimeout(timer);
 timer=setTimeout(savePosition,180);
},{passive:true});
window.addEventListener("pagehide",savePosition);
document.addEventListener("visibilitychange",()=>{if(document.hidden)savePosition()});
function bookmark(){
 const id=location.hash.match(/^#bookmark-(\d+)$/)?.[1];
 if(!id)return;
 const mark=library.marks()[id];
 if(mark?.path!==path)return;
 history.replaceState(history.state,"",location.pathname+location.search);
 return canonical(mark);
}
window.addEventListener("hashchange",()=>{
 const point=bookmark();
 if(point){
  clearTimeout(timer);
  restore(point);
  dirty=false;
  if(root.dataset.resume==="on")library.put(path,{...point,updated:Date.now()});
 }
});
layout();
const saved=bookmark()||(!location.hash&&root.dataset.resume==="on"&&canonical(library.get(path)));
if(saved)history.scrollRestoration="manual";
let interrupted=false;
const stop=()=>{interrupted=true};
for(const type of ["wheel","pointerdown","keydown"])addEventListener(type,stop,{once:true,passive:true});
document.fonts.ready.then(()=>requestAnimationFrame(()=>{
 if(saved&&!interrupted)restore(saved);
 else if(!interrupted&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
 last=saved&&!interrupted?saved:capture();
 refresh();
 requestAnimationFrame(()=>{ready=true;bar.classList.toggle("can-fold",motion())});
}));
})();

