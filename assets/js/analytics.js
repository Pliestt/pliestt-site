// Loaded only by the www profile. Never import this choice from a settings backup.
const src="https://static.cloudflareinsights.com/beacon.min.js";
if(location.origin==="https://www.pliestt.su" && !document.getElementById("analytics-choice") &&
   document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content.includes(src)) setup();

function setup(){
 const key="pliestt.analytics.v1",lifetime=180*86400000;
 const read=()=>{
  try{
   const [choice,until]=localStorage.getItem(key).split(":");
   if(["yes","no"].includes(choice)&&Number(until)>Date.now())return choice;
  }catch{}
 };
 const make=(tag,text)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  return el;
 };
 const button=text=>{
  const el=make("button",text);
  el.type="button";
  return el;
 };
 const map=document.querySelector(".rid-map-panel-content");
 const footer=document.querySelector(".footer-actions");
 const css=make("link");
 css.rel="stylesheet";
 css.href=import.meta.url.replace("/js/analytics.js","/css/analytics.css");
 const styles=new Promise(done=>css.onload=css.onerror=done);
 if(!footer)document.head.append(css);
 const open=button("Аналитика");
 open.id="analytics-choice";
 open.className=map?"rid-map-layer-bulk":"footer-action";
 open.setAttribute("aria-controls","analytics-panel");
 (map||footer||document.body).append(open);
 let panel,accept,decline,status,started=false,blocked=false,showing=false;
 function start(){
  if(started||!navigator.onLine||document.visibilityState!=="visible")return;
  if(blocked){location.reload();return}
  if(window.__cfBeacon||document.querySelector('script[data-cf-beacon],script[src*="static.cloudflareinsights.com/beacon.min.js"]'))return;
  const script=make("script");
  script.type="module";
  script.dataset.cfBeacon=JSON.stringify({token:"b4df28f0a2e14fe8ba506b9995b3d2f7",spa:false});
  const policy=window.trustedTypes?.createPolicy("analytics",{createScriptURL:()=>src});
  script.src=policy?policy.createScriptURL(src):src;
  started=true;
  document.body.append(script);
 }
 function stop(){
  if(!started||blocked)return;
  // Removing the script alone would leave its page-hide listener active.
  const policy=make("meta");
  policy.httpEquiv="Content-Security-Policy";
  policy.content="connect-src 'self'";
  document.head.append(policy);
  blocked=true;
 }
 function close(){
  showing=false;
  if(panel?.contains(document.activeElement))open.focus({preventScroll:true});
  if(panel)panel.hidden=true;
  open.setAttribute("aria-expanded","false");
 }
 function choose(value){
  try{localStorage.setItem(key,value+":"+(Date.now()+lifetime))}catch{}
  close();
  if(value==="yes")start();else stop();
 }
 async function show(manual){
  showing=true;
  if(!css.isConnected)document.head.append(css);
  await styles;
  if(!showing)return;
  if(!panel){
   panel=make("section");
   panel.id="analytics-panel";
   panel.setAttribute("aria-labelledby","analytics-title");
   const title=make("strong","Аналитика сайта");
   title.id="analytics-title";
   const text=make("p","Разрешить Cloudflare Web Analytics измерять посещаемость и скорость сайта без cookies? Сервис получает адрес страницы, источник перехода и показатели загрузки.");
   const details=make("a","Какие данные получает Cloudflare");
   details.href="https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/";
   details.target="_blank";
   details.rel="noopener noreferrer";
   status=make("p");
   const actions=make("div");
   accept=button("Принять");
   decline=button("Отказаться");
   accept.onclick=()=>choose("yes");
   decline.onclick=()=>choose("no");
   actions.append(accept,decline);
   panel.append(title,text,details,status,actions);
   document.body.append(panel);
  }
  const state=read();
  status.textContent=(state?state==="yes"?"Включено. ":"Выключено. ":"")+"Выбор на 180 дней. Изменить можно "+(map?"в меню «Слои и поиск»":"внизу страницы")+" → «Аналитика».";
  panel.hidden=false;
  open.setAttribute("aria-expanded","true");
  if(manual)accept.focus({preventScroll:true});
 }
 open.onclick=()=>showing?close():show(true);
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&panel&&!panel.hidden&&!document.querySelector("dialog[open]"))close();
 });
 function sync(){
  const state=read();
  if(state==="yes")start();else stop();
  if(state)close();else if(!panel)show(false);
 }
 window.addEventListener("storage",e=>{if(e.key===key||e.key===null)sync()});
 window.addEventListener("pageshow",e=>{if(e.persisted)sync()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&read()==="yes")start()});
 sync();
}
