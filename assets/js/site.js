(()=>{
"use strict";
const {safely,page}=window.PliesttUI;
const reduced=()=>{
 const m=document.documentElement.dataset.motion;
 return m==="reduced"||m!=="full"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
};
const normalizeText=(value)=>
(value || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();
document.addEventListener("pointerdown", ({ target })=>{
if (!target.matches("input, textarea")) return;
target.dataset.pointerFocus = "";
});
document.addEventListener("focusout", ({ target })=>{
if (target.matches("[data-pointer-focus]")) delete target.dataset.pointerFocus;
});
safely("главное меню", ()=>{
const button = document.querySelector(".menu-button");
const nav = document.getElementById("main-nav");
if (!button || !nav) return;
const label = button.querySelector(".sr-only");
const isOpen=()=> button.getAttribute("aria-expanded") === "true";
const closeMenu=(restoreFocus = false)=>{
button.setAttribute("aria-expanded", "false");
page.classList.remove("menu-open");
if (label) label.textContent = "Открыть меню";
if (restoreFocus) button.focus({ preventScroll: true });
};
const openMenu=()=>{
button.setAttribute("aria-expanded", "true");
page.classList.add("menu-open");
if (label) label.textContent = "Закрыть меню";
};
button.addEventListener("click", ()=> (isOpen() ? closeMenu() : openMenu()));
nav.addEventListener("click", (event)=>{
if(event.target.closest("a,button"))closeMenu();
});
document.addEventListener("click", (event)=>{
if(!isOpen())return;
if (!nav.contains(event.target) && !button.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event)=>{
if (event.key === "Escape" && isOpen()) {
event.preventDefault();
closeMenu(true);
}
});
addEventListener("resize",()=>{if(!button.offsetWidth)closeMenu()});
document.addEventListener("focusin",e=>{
 if(isOpen()&&e.target!==button&&!nav.contains(e.target))closeMenu();
});
addEventListener("pageshow", ()=> closeMenu());
});
safely("анимации появления", ()=>{
const reveals = [...document.querySelectorAll(".reveal")];
if (!reveals.length) return;
if (reduced() || !("IntersectionObserver" in window)) {
reveals.forEach((item)=> item.classList.add("is-visible"));
return;
}
document.documentElement.classList.add("reveal-ready");
const observer = new IntersectionObserver(
(entries)=>{
entries.forEach((entry)=>{
if (!entry.isIntersecting) return;
entry.target.classList.add("is-visible");
observer.unobserve(entry.target);
});
},
{ rootMargin: "0px 0px -8%", threshold: 0.08 },
);
reveals.forEach((item)=> observer.observe(item));
});
safely("поиск официальных ссылок", ()=>{
const search = document.getElementById("links-search");
if (!search) return;
const cards = [...document.querySelectorAll("[data-link-card]")];
const sections = [...document.querySelectorAll("[data-link-section]")];
const empty = document.querySelector("[data-links-empty]");
const status = document.getElementById("links-search-status");
const clear = document.querySelector(".links-search-clear");
const apply=()=>{
const query = normalizeText(search.value);
let visible = 0;
cards.forEach((card)=>{
const match =
!query || normalizeText(card.dataset.search || card.textContent).includes(query);
card.hidden = !match;
if (match) visible += 1;
});
sections.forEach((section)=>{
section.hidden = !section.querySelector("[data-link-card]:not([hidden])");
});
if (empty) empty.hidden = visible !== 0;
if (status) {
status.textContent = query
? `Найдено ссылок: ${visible}`
: "Поиск работает по названию, адресу и назначению.";
}
if (clear) clear.hidden = !query;
};
search.addEventListener("input", apply);
search.addEventListener("keydown", (event)=>{
if (event.key !== "Escape") return;
search.value = "";
apply();
search.blur();
});
clear?.addEventListener("click", ()=>{
search.value = "";
apply();
search.focus();
});
document.addEventListener("keydown", (event)=>{
const tag = document.activeElement?.tagName;
if (
event.key === "/" &&
!event.ctrlKey &&
!event.metaKey &&
!event.altKey &&
tag !== "INPUT" &&
tag !== "TEXTAREA"
) {
event.preventDefault();
search.focus();
}
});
apply();
});
safely("поиск терминов", ()=>{
const search = document.getElementById("wiki-glossary-search");
if (!search) return;
const items = [...document.querySelectorAll("[data-glossary-item]")];
const count = document.getElementById("wiki-glossary-count");
const apply=()=>{
const query = normalizeText(search.value);
let visible = 0;
items.forEach((item)=>{
const match =
!query || normalizeText(item.dataset.search || item.textContent).includes(query);
item.hidden = !match;
if (match) visible += 1;
});
if (count) count.textContent = `Показано терминов: ${visible}`;
};
search.addEventListener("input", apply);
apply();
});
safely("фильтры",()=>{
const q=document.querySelector("#links-search,#wiki-glossary-search,#wiki-search");
if(!q)return;
const cat=document.querySelector("#wiki-search-category");
let typing=false;
function save(input){
 const u=new URL(location.href),p=u.searchParams;
 if(q.value)p.set("q",q.value.slice(0,200));else p.delete("q");
 if(cat&&cat.value!=="all")p.set("category",cat.value);else p.delete("category");
 if(u.href!==location.href)history[input&&typing?"replaceState":"pushState"](null,"",u);
 typing=input;
}
q.addEventListener("input",e=>{if(e.isTrusted)save(true)});
q.onblur=()=>typing=false;
q.addEventListener("keydown",e=>{if(e.key==="Escape")queueMicrotask(()=>save(false))});
cat?.addEventListener("change",()=>save(false));
document.querySelector(".links-search-clear,[data-wiki-search-clear]")?.addEventListener("click",()=>setTimeout(()=>save(false)));
function restore(){
 typing=false;
 const p=new URLSearchParams(location.search);
 q.value=(p.get("q")||"").slice(0,200);
 if(cat){cat.value=p.get("category");if(!cat.value)cat.value="all"}
 q.dispatchEvent(new Event("input"));
}
addEventListener("popstate",()=>setTimeout(restore));
if(/[?&](q|category)=/.test(location.search))addEventListener("DOMContentLoaded",restore);
});
safely("контактный email", ()=>{
document.querySelectorAll("[data-contact-email]").forEach((link)=>{
const user = link.dataset.contactUser;
const domain = link.dataset.contactDomain;
const label = link.querySelector("[data-contact-email-label]");
if (!user || !domain || !label) return;
const address = `${user}@${domain}`;
label.textContent = address;
link.href = `mailto:${address}`;
});
});
safely("мобильная навигация Wiki", ()=>{
document.querySelectorAll(".wiki-nav-mobile details").forEach((details)=>{
const summary = details.querySelector("summary");
const panel = details.querySelector(".wiki-nav-mobile-grid");
if (!summary || !panel) return;
let animation = null;
let expanded = details.open;
const cancel=()=>{
if (!animation) return;
animation.onfinish = null;
animation.cancel();
animation = null;
};
const finish=()=>{
details.open = expanded;
details.classList.remove("is-closing");
cancel();
};
const setOpen=(next, animate = true)=>{
const style = details.open ? getComputedStyle(panel) : null;
const from = style ? { opacity: style.opacity, transform: style.transform } : { opacity: 0, transform: "translateY(-6px)" };
expanded = next;
cancel();

if (!animate || reduced() || typeof panel.animate !== "function") { finish(); return; }
details.open = true;
details.classList.toggle("is-closing", !next);
animation = panel.animate([from, { opacity: next ? 1 : 0, transform: next ? "translateY(0)" : "translateY(-6px)" }], { duration: 180, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
animation.onfinish = finish;
};
summary.addEventListener("click", (event)=>{ event.preventDefault(); setOpen(!expanded); });
document.addEventListener("click", (event)=>{
if (expanded && !details.contains(event.target)) setOpen(false);
});
details.addEventListener("keydown", (event)=>{
if (event.key !== "Escape" || !details.open) return;
event.preventDefault(); setOpen(false); summary.focus();
});
details.querySelectorAll("a").forEach((link)=> link.addEventListener("click", ()=> setOpen(false, false)));
});
});
safely("оформление",()=>{
const prefs=window.PliesttPreferences,{load}=window.PliesttActions;

const events=[{design:"winter"}];
let visual,clouds;
const nav=document.querySelector(".site-header,.wiki-nav");
if(nav){
 const size=()=>document.documentElement.style.setProperty("--header-height",nav.offsetHeight+"px");
 size();
 new ResizeObserver(size).observe(nav);
 if(!page.classList.contains("rid-map-body")){
  nav.addEventListener("wheel",e=>{
   if(!e.ctrlKey&&!e.target.closest(".wiki-nav-mobile-grid,.menu-open"))
    page.scrollBy({top:e.deltaY*(e.deltaMode===1?18:e.deltaMode? page.clientHeight:1),behavior:"instant"});
  },{passive:true});
  page.tabIndex=-1;
  addEventListener("keydown",e=>{
   if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||page.matches(".menu-open"))return;
   const k=e.key;
   if(e.target===page&&/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| )$/.test(k))page.focus({preventScroll:true});
   else if(nav.contains(e.target)&&!e.target.closest(".wiki-nav-mobile-grid")){
    const h=page.clientHeight*.9;
    const top={PageUp:-h,PageDown:h,Home:-page.scrollHeight,End:page.scrollHeight,ArrowUp:-40,ArrowDown:40}[k];
    if(top){e.preventDefault();page.scrollBy({top})}
   }
  });
 }
}
function apply(p){
 if(!clouds&&p.effects==="on"&&p.mist==="on"&&page.matches(".rid-map-body"))
  clouds=load("/assets/js/rid-clouds.js").catch(()=>{clouds=null});
 if(!visual&&p.effects==="on"&&(p.pulse==="on"||
 p.vignette==="on"&&p.reader==="on"&&document.querySelector(".engels-prose,.wiki-article")||events.length&&p.events==="on")){
 visual=load("/assets/js/atmosphere.js").then(m=>m.start(events)).catch(()=>{visual=null});
 }
}
apply(prefs.current());
prefs.subscribe(apply);
});
})();
