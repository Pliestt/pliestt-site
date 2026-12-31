(() => {
"use strict";
const root=document.querySelector(".knowledge");
const el=id=>document.getElementById("kg-"+id);
const canvas=root.querySelector("canvas"), ctx=canvas.getContext("2d");
const query=el("query"), results=el("results"), type=el("type"), legend=el("legend");
const detail=el("detail"), links=el("links"), tip=el("tip"), near=el("near");
const colors=["#92d6ff","#bd9bff","#63dfbc","#799fff","#a5db75","#ffbd71","#ff8faa","#dbb69e","#62d6ed","#ef91eb"];
const kinds=["Иерархия","Прямые связи","Ссылки в тексте"];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const norm=s=>s.toLowerCase().replaceAll("ё","е").trim();
const button=(label,click)=>{
 const b=document.createElement("button");
 b.textContent=label;
 b.onclick=click;
 return b;
};
const reduced=()=>document.documentElement.dataset.motion==="reduced"||
 (document.documentElement.dataset.motion!=="full"&&matchMedia("(prefers-reduced-motion: reduce)").matches);
async function load(){
 const r=await fetch(root.dataset.source,{signal:AbortSignal.timeout?.(12000),redirect:"error"});
 if(!r.ok)throw Error();
 return r.json();
}
load().catch(async()=>{
 await new Promise(done=>setTimeout(done,500));
 return load();
}).then(start).catch(()=>{el("total").textContent="Не удалось открыть граф. Обновите страницу."});

function start({categories,nodes,edges}){
 const all=nodes.map(([cat,slug,title,x,y,aliases=[]],id)=>({
  id,cat,title,x,y,key:categories[cat][0]+"/"+slug,color:colors[cat%colors.length],
  words:norm([title,...aliases,slug].join(" ")),degree:0
 }));
 const pairs=edges.map(([i,j,mask])=>{
  all[i].degree++;all[j].degree++;
  return {a:all[i],b:all[j],mask};
 });
 const ordered=[...all].sort((a,b)=>b.degree-a.degree);
 const alphabet=[...all].sort((a,b)=>a.title.localeCompare(b.title,"ru"));
 let category=-1,selected=null,hover=null,visible,lines,neighbors;
 let w,h,portrait,dpr,base,camera,frame,transition,font,size;
 const position=n=>portrait?[n.y*1.24,n.x]:[n.x,n.y];
 const screen=n=>{
  const [x,y]=position(n);
  return [(x-camera.x)*camera.z+w/2,(y-camera.y)*camera.z+h/2];
 };
 function bounds(list){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const n of list){
   const [x,y]=position(n);
   left=Math.min(x,left);right=Math.max(x,right);
   top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  return {x:(left+right)/2,y:(top+bottom)/2,z:Math.min((w-72)/Math.max(120,right-left),(h-72)/Math.max(120,bottom-top))};
 }
 const limit=z=>clamp(z,base*.7,Math.max(5,base*8));
 function drawSoon(){
  if(!frame)frame=requestAnimationFrame(draw);
 }
 function move(to,animate=true){
  clearTip();
  transition=animate&&camera&&!reduced()?{from:camera,to,start:performance.now()}:null;
  if(!transition)camera=to;
  drawSoon();
 }
 function fit(animate=true){
  const box=bounds(visible.length?visible:all);
  move({...box,z:limit(box.z)},animate);
 }
 function focus(n,animate=true){
  const [x,y]=position(n);
  const z=limit(Math.max(base*1.75,camera.z));
  move({x,y:y+(w<720?55:0)/z,z},animate);
 }
 function zoom(factor,x=w/2,y=h/2){
  const z=limit(camera.z*factor);
  const step=1/camera.z-1/z;
  move({x:camera.x+(x-w/2)*step,y:camera.y+(y-h/2)*step,z},false);
 }
 function resize(){
  const rotate=portrait;
  w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  portrait=h>w*1.1;
  dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const old=base;
  base=bounds(all).z;
  if(!camera)fit(false);
  else{
   const {x,y,z}=camera;
   move({x:rotate===portrait?x:y,y:rotate===portrait?y:x,z:base===old?z:limit(z*base/old)},false);
  }
  font=getComputedStyle(root).fontFamily;
  size=parseFloat(getComputedStyle(document.documentElement).fontSize)*.79;
 }
 function draw(time){
  frame=0;
  if(transition){
   const {from,to,start}=transition,t=1-(1-clamp((time-start)/220,0,1))**3;
   const lerp=k=>from[k]+(to[k]-from[k])*t;
   camera={x:lerp("x"),y:lerp("y"),z:lerp("z")};
   if(t<1)drawSoon();else{camera=to;transition=null}
  }
  ctx.lineJoin="round";
  ctx.clearRect(0,0,w,h);
  for(const n of visible){
   [n.px,n.py]=screen(n);
   n.r=clamp(2.6+Math.sqrt(n.degree)*1.05,3.5,10)*clamp(Math.sqrt(camera.z),.77,1.45);
  }
  // Muted background first, then the edges incident to the chosen node.
  for(const active of selected?[false,true]:[false]){
   for(const {a,b,mask} of lines){
    if((a===selected||b===selected)!==active)continue;
    if(Math.max(a.px,b.px)<0||Math.max(a.py,b.py)<0||Math.min(a.px,b.px)>w||Math.min(a.py,b.py)>h)continue;
    const kind=mask & +type.value;
    ctx.strokeStyle=active?(a===selected?b:a).color:a.cat===b.cat?a.color:"#9cb8d2";
    ctx.globalAlpha=active ? .78 : selected ? .045 : a.cat===b.cat ? .29 : .2;
    ctx.lineWidth=active?1.7:1;
    ctx.setLineDash(kind&1?[]:kind&2?[6,4]:[1.5,4]);
    ctx.beginPath();ctx.moveTo(a.px,a.py);ctx.lineTo(b.px,b.py);ctx.stroke();
   }
  }
  ctx.setLineDash([]);
  const boxes=[],labels=[];
  for(const n of visible){
   const {px:x,py:y,color}=n;
   if(x<-20||x>w+20||y<-20||y>h+20)continue;
   const hot=n===selected||n===hover;
   const lit=!selected||hot||neighbors.has(n);
   const r=n.r+(hot?2:0);
   ctx.beginPath();ctx.arc(x,y,r+4,0,Math.PI*2);
   ctx.fillStyle=color;ctx.globalAlpha=lit ? (hot ? .32 : .1) : .025;ctx.fill();
   if(hot){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.globalAlpha=1;ctx.stroke()}
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
   ctx.globalAlpha=lit?1:.21;ctx.fill();ctx.strokeStyle="#091019";ctx.lineWidth=1.2;ctx.stroke();
   if(lit){
    boxes.push([x-r,y-r,x+r,y+r]);
    if(n===selected)labels.unshift(n);else labels.push(n);
   }
  }
  ctx.globalAlpha=1;ctx.textAlign="center";ctx.textBaseline="middle";
  const gap=Math.max(16,size*1.4);
  const max=Math.max(5,Math.floor(w*h/43000*Math.sqrt(camera.z/base)));
  let count=0;
  for(const n of labels){
   if(count>=max)break;
   const strong=n===selected;
   ctx.font=(strong?"700 ":"550 ")+size+"px "+font;
   let label=n.title;
   const space=Math.min(w-38,strong?320:185);
   if(ctx.measureText(label).width>space){
    if(!strong&&camera.z<base*1.3)continue;
    while(label.length>1&&ctx.measureText(label+"…").width>space)label=label.slice(0,-1);
    label+="…";
   }
   const half=ctx.measureText(label).width/2+5;
   const x=clamp(n.px,half+6,w-half-6);
   for(const sign of [1,-1]){
    const y=n.py+sign*(n.r+gap*.75);
    if(y<gap/2||y>h-gap/2||x+half>w-64&&y<164)continue;
    if(!strong&&Math.abs(x-n.px)>half*.6)continue;
    if(!strong&&boxes.some(([l,t,r,b])=>x+half>l&&x-half<r&&y+gap/2>t&&y-gap/2<b))continue;
    ctx.strokeStyle="#0b111a";ctx.lineWidth=4;ctx.strokeText(label,x,y);
    ctx.fillStyle=strong?"#fff":"#d8e3ec";ctx.fillText(label,x,y);
    boxes.push([x-half,y-gap/2,x+half,y+gap/2]);count++;break;
   }
  }
 }
 function hit(x,y){
  let best=null,d=Infinity;
  for(const n of visible){
   const distance=Math.hypot(n.px-x,n.py-y);
   if(distance<Math.max(15,n.r+5)&&distance<d){best=n;d=distance}
  }
  return best;
 }
 function row(n,info){
  const b=button(n.title,()=>choose(n));
  const small=document.createElement("small");
  small.textContent=info;
  b.style.setProperty("--dot",n.color);
  b.append(small);
  return b;
 }
 function toggleLinks(open){
  links.hidden=!open;
  near.setAttribute("aria-expanded",String(open));
  links.replaceChildren();
  if(open)for(const [n,mask] of neighbors){
   links.append(row(n,kinds.filter((_,i)=>mask&(1<<i)).join(" · ")));
  }
 }
 function details(){
  neighbors=new Map();
  detail.hidden=!selected;
  toggleLinks(false);
  if(!selected)return;
  for(const {a,b,mask} of lines){
   if(a===selected||b===selected)neighbors.set(a===selected?b:a,mask);
  }
  el("name").textContent=selected.title;
  el("category").textContent=categories[selected.cat][1];
  el("category").style.color=selected.color;
  el("link").href="/rid/wiki/"+selected.key+"/";
  near.textContent="Связи · "+neighbors.size;
  near.disabled=!neighbors.size;
 }
 function refresh(){
  const filtered=ordered.filter(n=>category<0||n.cat===category);
  const possible=new Set(filtered), used=new Set();
  lines=pairs.filter(({a,b,mask})=>{
   if(!(mask & +type.value)||!possible.has(a)||!possible.has(b))return false;
   used.add(a);used.add(b);return true;
  });
  visible=type.value==="7"?filtered:filtered.filter(n=>used.has(n));
  if(!visible.includes(selected))selected=null;
  el("total").textContent=visible.length?"Объекты · "+visible.length+"     Связи · "+lines.length:"Нет связей с такими фильтрами";
  for(const b of legend.children)b.setAttribute("aria-pressed",String(+b.value===category));
  drawSoon();
 }
 function closeSearch(){
  results.hidden=true;query.setAttribute("aria-expanded","false");
 }
 function choose(n,animate=true,restore=false){
  closeSearch();query.blur();query.value="";
  if(n&&!visible.includes(n)){
   category=-1;type.value="7";refresh();
  }
  selected=n;
  details();
  if(n){
   focus(n,animate);
   if(document.activeElement===document.body)canvas.focus({preventScroll:true});
  }else drawSoon();
  const url=new URL(location.href),p=url.searchParams;
  if(n)p.set("object",n.key);else p.delete("object");
  if(category>=0)p.set("category",categories[category][0]);else p.delete("category");
  if(type.value!=="7")p.set("type",type.value);else p.delete("type");
  const href=url.href.replace(/([?&]object=[a-z0-9_-]+)%2F/i,"$1/");
  if(href!==location.href)history[restore?"replaceState":"pushState"](null,"",href);
 }
 function filter(cat){
  category=cat;refresh();choose(selected);if(!selected)fit();
 }
 for(let i=-1;i<categories.length;i++){
  const b=button(i<0?"Все":categories[i][1],()=>filter(category===i?-1:i));
  b.value=i;
  if(i>=0)b.style.setProperty("--dot",colors[i%colors.length]);
  legend.append(b);
 }
 type.onchange=()=>filter(category);
 el("reset").onclick=()=>{type.value="7";selected=null;filter(-1)};
 el("close").onclick=()=>choose(null);
 near.onclick=()=>toggleLinks(links.hidden);
 el("fit").onclick=()=>fit();
 el("in").onclick=()=>zoom(1.35);
 el("out").onclick=()=>zoom(1/1.35);

 function search(){
  const q=norm(query.value);
  const found=alphabet.filter(n=>n.words.includes(q));
  found.sort((a,b)=>Number(norm(b.title).startsWith(q))-Number(norm(a.title).startsWith(q)));
  results.replaceChildren(...found.map(n=>row(n,categories[n.cat][1])));
  if(!found.length)results.textContent="Ничего не найдено";
  results.hidden=false;results.scrollTop=0;
  query.setAttribute("aria-expanded","true");
 }
 query.oninput=search;
 query.onfocus=search;
 query.onclick=search;
 query.parentElement.onkeydown=e=>{
  if(e.key==="Enter"&&e.target===query&&!results.hidden){e.preventDefault();results.firstElementChild?.click()}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
   e.preventDefault();
   if(results.hidden)search();
   const next=e.target===query?results.firstElementChild:e.key==="ArrowDown"?e.target.nextElementSibling:e.target.previousElementSibling;
   (next||query).focus();
  }
 };
 document.addEventListener("pointerdown",e=>{if(!query.parentElement.contains(e.target))closeSearch()});
 document.addEventListener("focusin",e=>{if(!query.parentElement.contains(e.target))closeSearch()});
 document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||document.querySelector("dialog[open]"))return;
  if(!results.hidden){query.focus();closeSearch()}
  else if(!links.hidden)toggleLinks(false);
  else choose(null);
 });

 const pointers=new Map();
 let tap=null;
 function clearTip(){
  if(hover){hover=null;tip.hidden=true;canvas.style.cursor="";drawSoon()}
 }
 function inspect(x,y){
  const n=hit(x,y);
  if(n===hover)return;
  clearTip();
  if(!n)return;
  hover=n;canvas.style.cursor="pointer";
  tip.textContent=n.title;tip.hidden=false;
  tip.style.left=clamp(n.px-tip.offsetWidth/2,6,w-tip.offsetWidth-6)+"px";
  tip.style.top=(n.py<tip.offsetHeight+24?n.py+20:n.py-tip.offsetHeight-20)+"px";
  drawSoon();
 }
 function gesture(){
  const [a,b]=pointers.values();
  if(!b)return {...a,d:1};
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 // The canvas already handles taps via Pointer Events. Suppress emulated mouse
 // gestures here so a quick tap on the next control is delivered after a pinch.
 canvas.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  clearTip();transition=null;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,point(e));
  tap=pointers.size===1?point(e):null;
 };
 canvas.onpointermove=e=>{
  const p=point(e);
  if(!pointers.has(e.pointerId)){
   if(e.pointerType==="mouse"&&!pointers.size)inspect(p.x,p.y);
   return;
  }
  if(tap&&Math.hypot(tap.x-p.x,tap.y-p.y)<5)return;
  tap=null;
  const a=gesture();
  pointers.set(e.pointerId,p);
  const b=gesture(),z=limit(camera.z*b.d/a.d);
  move({x:camera.x+(a.x-w/2)/camera.z-(b.x-w/2)/z,
        y:camera.y+(a.y-h/2)/camera.z-(b.y-h/2)/z,z},false);
 };
 canvas.onpointerup=e=>{
  if(pointers.delete(e.pointerId)&&tap){
   const p=point(e);
   if(Math.hypot(p.x-tap.x,p.y-tap.y)<8)choose(hit(p.x,p.y));
  }
  tap=null;
 };
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(pointers.delete(e.pointerId))tap=null;
 };
 canvas.onpointerleave=clearTip;
 canvas.addEventListener("wheel",e=>{
  e.preventDefault();
  const p=point(e);
  zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-240,240)*.002),p.x,p.y);
 },{passive:false});
 canvas.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(delta)move({...camera,x:camera.x+delta[0]*60/camera.z,y:camera.y+delta[1]*60/camera.z},false);
  else if(["+","=","-"].includes(e.key))zoom(e.key==="-" ? .8 : 1.25);
  else if(e.key==="Home")fit();
  else return;
  e.preventDefault();
 };
 function fromArticle(){
  const p=new URLSearchParams(location.search),key=p.get("object");
  category=categories.findIndex(c=>c[0]===p.get("category"));
  type.value=["1","2","4"].includes(p.get("type"))?p.get("type"):"7";
  refresh();
  const n=all.find(n=>n.key===key);
  choose(n||null,false,true);
  if(!n)fit(false);
 }
 refresh();resize();fromArticle();
 new ResizeObserver(resize).observe(canvas);
 window.addEventListener("popstate",fromArticle);
 window.PliesttPreferences?.subscribe(resize);
}
})();

