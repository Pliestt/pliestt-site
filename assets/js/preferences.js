(()=>{
"use strict";
const key="pliestt.preferences.v1",format="pliestt-settings",root=document.documentElement;
const fonts="default sans serif dyslexic",level="normal low high";
const choices={
 motion:"system full reduced",text:"normal small large",
 pageFont:fonts,bookFont:fonts,wikiFont:fonts,
 intensity:level,grainPower:level,grainSize:level,grainDensity:level,
 reading:"normal narrow wide",leading:"normal compact airy",readSize:"normal small large xl"
};
const defaults=Object.freeze({
 ...Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v.split(" ")[0]])),
 effects:"on",grain:"on",mist:"off",readerEvents:"off",pulse:"off",vignette:"on",events:"on",garland:"on",
 reader:"off",bookPanel:"on",wikiPanel:"off",bookFold:"off",wikiFold:"off",
 mapPanel:"off",mapInspect:"off",mapLayers:"default",sections:"interface",
 focusRings:"on",progress:"on",backToTop:"on",resume: "off",sectionTools:"on"
});
function sanitize(source){
 const p={...defaults};
 for(const k in p){
  const v=source?.[k];
  if(typeof v!=="string")continue;
  if(k==="mapLayers"||k==="sections"?/^[a-z,-]{0,180}$/.test(v):(choices[k]||"on off").split(" ").includes(v))p[k]=v;
 }
 return p;
}
let state;
const load=()=>({...state});
const on=k=>state[k]==="on";
const preview=isSecureContext&&location.protocol==="http:"&&new URLSearchParams(location.search).get("winter")==="1";
function season(){
 const now=new Date(),y=now.getFullYear();
 const dates=[new Date(y,0,8),new Date(y,2,1),new Date(y,11,1),new Date(y,11,25),new Date(y+1,0,8)];
 const i=dates.findIndex(d=>d>now),holiday=preview||i===0||i===4;
 const reading=on("reader")&&/^\/rid\/(wiki|engels)\/[^/]+\/[^/]+\//.test(location.pathname);
 const winter=(preview||i!==2)&&on("events")&&on("effects")&&(!reading||on("readerEvents"));
 root.toggleAttribute("data-holidays",holiday);
 root.toggleAttribute("data-winter",winter);
 root.toggleAttribute("data-lights",winter&&holiday&&on("garland"));
 return +dates[i];
}
function apply(p){
 state=sanitize(p);
 for(const k in state)if(!k.endsWith("Font")&&!k.startsWith("map")&&k!=="sections")root.dataset[k]=state[k];
 const path=location.pathname;
 root.dataset.font=path.startsWith("/rid/wiki/")?state.wikiFont:path.startsWith("/rid/engels/")?state.bookFont:state.pageFont;
 season();
 return load();
}
function save(p){
 const next=apply(p);
 try{
  if(p===defaults)localStorage.removeItem(key);
  else localStorage.setItem(key,JSON.stringify(next));
 }catch{
  window.PliesttUI?.toast("Настройки действуют только до перезагрузки. Хранилище недоступно.",{tone:"error"});
 }
 dispatchEvent(new CustomEvent("pliestt:preferenceschange",{detail:next}));
 return next;
}
function restore(data){
 const wrapped=Object.hasOwn(data??{},"format");
 if(wrapped&&(data.format!==format||data.version!==1))throw TypeError("Неподдерживаемая копия");
 const p=wrapped?data.settings:data;
 const keys=Object.keys(defaults).filter(k=>Object.hasOwn(p??{},k));
 if(!keys.length)throw TypeError("Нет настроек сайта");
 const clean=sanitize(p);
 if(keys.some(k=>p[k]!==clean[k]))throw TypeError("Недопустимое значение настройки");
 return save({...state,...p});
}
function subscribe(fn){
 const listener=e=>fn({...e.detail});
 addEventListener("pliestt:preferenceschange",listener);
 return ()=>removeEventListener("pliestt:preferenceschange",listener);
}
try{
 const raw=localStorage.getItem(key);
 apply(raw&&raw.length<=8192?JSON.parse(raw):defaults);
}catch{apply(defaults)}
if(on("effects")&&on("grain"))new Image().src="/assets/img/grain"+({low:"-low",high:"-high"}[state.grainDensity]||"")+".svg";
if(root.hasAttribute("data-winter")){
 const frost=new Image();
 frost.fetchPriority="high";
 frost.src="/assets/img/frost.svg";
}
window.PliesttPreferences=Object.freeze({defaults,load,current:load,save,apply,subscribe,season,reset:()=>save(defaults),restore,export:()=>({format,version:1,settings:load()})});
})();

if(location.hostname==="www.pliestt.su"&&navigator.onLine)addEventListener("load",()=>import("/assets/js/analytics.js?v=7bb2195374").catch(()=>{}),{once:true});
