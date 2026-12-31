export function start(events){
 const root=document.documentElement,body=document.body,prefs=window.PliesttPreferences,ui=window.PliesttUI;
 const style=document.createElement("link");
 style.rel="stylesheet";
 style.href="/assets/css/atmosphere.css?v="+new URL(import.meta.url).searchParams.get("v");
 document.head.append(style);
 const media=matchMedia("(prefers-reduced-motion: reduce)");
 const reader=document.querySelector(".engels-reader,.wiki-article>.shell");
 const logo=document.querySelector(".brand,.wiki-nav-label");
 function layer(name){
  let node=body.querySelector(":scope > ."+name);
  if(!node){
   node=document.createElement("div");
   node.className=name;
   node.setAttribute("aria-hidden","true");
   body.append(node);
  }
  return node;
 }
 let since,remaining=60000,readingTimer,themeTimer,shade,observer,ring;
 function size(){
  const r=reader.getBoundingClientRect();
  shade.style.backgroundSize=Math.max(0,Math.min(180,r.left,root.clientWidth-r.right))+"px 100%";
 }
 function reading(enabled,active){
  clearTimeout(readingTimer);
  const now=performance.now();
  if(since!=null)remaining=Math.max(0,remaining-now+since);
  since=null;
  if(!enabled)remaining=60000;
  if(!enabled||!active){
   observer?.disconnect();
   if(!enabled)shade?.classList.remove("lit");
   return;
  }
  if(remaining>0){
   since=now;
   readingTimer=setTimeout(sync,Math.ceil(remaining));
   return;
  }
  shade??=layer("reading-shade");
  observer??=new ResizeObserver(size);
  observer.observe(reader);
  observer.observe(root);
  size();
  shade.getBoundingClientRect();
  shade.classList.add("lit");
 }
 function pulse(e){
  if(!e.isTrusted||e.defaultPrevented||!e.detail||!getSelection().isCollapsed||
   e.target.closest("a,button,select,textarea,input,label,summary,dialog,video,iframe,canvas,svg,[role],[tabindex]:not(body):not(main),[contenteditable],[data-site-action],.rid-map-shell,.kg-frame,.settings-field,p,li,h1,h2,h3,pre,table"))return;
  ring??=layer("tap-ring");
  ring.style.left=e.clientX-root.getBoundingClientRect().left+"px";
  ring.style.top=e.clientY+"px";
  ring.getAnimations().forEach(a=>a.cancel());
  ring.animate([{transform:"scale(.18)",opacity:1},{transform:"scale(1)",opacity:0}],{duration:460,easing:"ease-out"});
 }
 let winter=false,decor;
 function season(on){
  if(winter===on)return;
  winter=on;
  if(!on){decor?.stop();decor=null;return}
  window.PliesttActions.load("/assets/js/winter.js").then(m=>{
   if(winter&&!decor)decor=m.mount();
  }).catch(()=>{winter=false});
 }
 function theme(active){
  clearTimeout(themeTimer);
  const now=Date.now();
  let event,next=Infinity;
  if(active)for(const item of events){
   if(item.design==="winter"){
    next=Math.min(next,prefs.season());
    season(root.hasAttribute("data-winter")&&(navigator.onLine||!!navigator.serviceWorker?.controller));
    continue;
   }
   const start=Date.parse(item.start),end=Date.parse(item.end);
   if(!(end>start)||end<=now||!/^#[0-9a-f]{6}$/i.test(item.color))continue;
   next=Math.min(next,start>now?start:end);
   if(start<=now&&!event)event=item;
  }
  if(next<Infinity)themeTimer=setTimeout(sync,Math.min(next-now+1,2147483647));
  root.toggleAttribute("data-event",!!event);
  root.toggleAttribute("data-aura",!!event?.aura);
  if(event){
   root.style.setProperty("--event-color",event.color);
   if(event.aura)layer("ambient-a").classList.add("ambient");
  }else root.style.removeProperty("--event-color");
  if(logo){
   if(event?.mark)logo.dataset.mark=event.mark;
   else delete logo.dataset.mark;
  }
 }
 function sync(){
  const p=prefs.current(),enabled=p.effects==="on",active=!document.hidden;
  const still=p.motion==="reduced"||p.motion==="system"&&media.matches;
  root.toggleAttribute("data-still",still);
  root.toggleAttribute("data-paused",!active);
  if(reader)reading(enabled&&p.reader==="on"&&p.vignette==="on",active&&!document.querySelector("dialog[open]"));
  const themed=enabled&&p.events==="on"&&(!reader||p.reader!=="on"||p.readerEvents==="on");
  if(!themed)season(false);
  if(events.length){
   if(active&&!themed)prefs.season();
   theme(active&&themed);
   decor?.sync();
  }
  if(active&&enabled&&!still&&p.pulse==="on")document.addEventListener("click",pulse);
  else{
   document.removeEventListener("click",pulse);
   ring?.remove();ring=null;
  }
 }
 prefs.subscribe(sync);
 document.addEventListener("visibilitychange",sync);
 window.addEventListener("pageshow",sync);
 window.addEventListener("online",sync);
 media.addEventListener("change",sync);
 if(reader){
  ui.on("dialog:open",sync);
  ui.on("dialog:close",sync);
 }
 sync();
}
