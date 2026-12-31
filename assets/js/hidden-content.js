(() => {
"use strict";
const ui = window.PliesttUI;
const eggs = window.PliesttEasterEggs;
if (!ui || !eggs) return;
const ownUrl = new URL(document.currentScript?.src || window.location.href);
const rawVersion = ownUrl.searchParams.get("v") || "";
const version = /^[a-z0-9.-]{1,32}$/i.test(rawVersion) ? rawVersion : "";
const ALLOWED_MODULES = new Set([
"/assets/js/minigames.js",
"/assets/js/minigames-escape.js",
"/assets/js/minigames-extra.js",
"/assets/js/gravity.js",
]);
const ALLOWED_STYLES = new Set([
"/assets/css/hidden-content.css",
"/assets/css/minigames.css",
]);
const assetUrl = (path, allowed) => {
if (!allowed.has(path)) throw new Error("Скрытый ресурс не разрешён");
return `${path}${version ? `?v=${encodeURIComponent(version)}` : ""}`;
};
const modules = new Map();
const styles = new Map();
const loadModule = (path) => {
if (!modules.has(path)) {
const task = import(assetUrl(path, ALLOWED_MODULES)).catch((error) => {
modules.delete(path);
throw error;
});
modules.set(path, task);
}
return modules.get(path);
};
const loadStyle = (path) => {
if (styles.has(path)) return styles.get(path);
const existing = document.querySelector(`link[data-lazy-style="${path}"]`);
if (existing) return Promise.resolve(existing);
const task = new Promise((resolve, reject) => {
const link = document.createElement("link");
link.rel = "stylesheet";
link.href = assetUrl(path, ALLOWED_STYLES);
link.dataset.lazyStyle = path;
link.addEventListener("load", () => resolve(link), { once: true });
link.addEventListener("error", () => {
styles.delete(path);
link.remove();
reject(new Error(`Не удалось загрузить ${path}`));
}, { once: true });
document.head.append(link);
});
styles.set(path, task);
return task;
};
const hiddenStyle = () => loadStyle("/assets/css/hidden-content.css");
const gameBase = async () => {
await Promise.all([
hiddenStyle(),
loadStyle("/assets/css/minigames.css"),
loadModule("/assets/js/minigames.js"),
]);
};
const show42 = () => {
document.querySelector(".reference-42")?.remove();
const overlay = document.createElement("div");
overlay.className = "reference-42";
overlay.setAttribute("aria-live", "polite");
const number = document.createElement("strong");
number.textContent = "42";
overlay.append(number);
document.body.append(overlay);
document.body.classList.add("reference-42-active");
window.setTimeout(() => document.body.classList.remove("reference-42-active"), 900);
window.setTimeout(() => overlay.remove(), 2800);
};
let fairyDialog = null;
const showFairyTale = (trigger) => {
if (!fairyDialog) {
fairyDialog = document.createElement("dialog");
fairyDialog.className = "site-dialog reference-dialog fairy-dialog";
fairyDialog.setAttribute("aria-labelledby", "fairy-title");
const panel = document.createElement("div");
panel.className = "site-dialog-panel reference-panel";
const close = document.createElement("button");
close.type = "button";
close.className = "site-dialog-close";
close.dataset.dialogClose = "";
close.setAttribute("aria-label", "Закрыть окно");
close.textContent = "×";
const particles = document.createElement("div");
particles.className = "fairy-particles";
particles.setAttribute("aria-hidden", "true");
const fragment = document.createDocumentFragment();
for (let i = 0; i < 12; i += 1) {
const particle = document.createElement("i");
particle.style.setProperty("--i", String(i));
fragment.append(particle);
}
particles.append(fragment);
const kicker = document.createElement("span");
kicker.className = "site-dialog-kicker";
kicker.textContent = "Страница за пределами маршрута";
const title = document.createElement("h2");
title.id = "fairy-title";
title.textContent = "Эта жизнь — плохая сказка.";
const text = document.createElement("p");
text.textContent = "И этой страницы в ней тоже нет.";
panel.append(close, particles, kicker, title, text);
fairyDialog.append(panel);
ui.bindDialog(fairyDialog);
document.body.append(fairyDialog);
}
ui.openDialog(fairyDialog, trigger);
};
const showKoshka = () => {
document.querySelector(".koshka-chat")?.remove();
const chat = document.createElement("div");
chat.className = "koshka-chat";
chat.setAttribute("role", "status");
const fragment = document.createDocumentFragment();
["You fucking noobs", "Кошка", "Кошка", "Кошка", "Кошка", "Кошка"].forEach((message, index) => {
const line = document.createElement("p");
line.style.setProperty("--delay", `${index * 0.34}s`);
line.textContent = message;
fragment.append(line);
});
chat.append(fragment);
document.body.append(chat);
window.setTimeout(() => chat.remove(), 5400);
};
const show67=()=>{document.querySelector(".reference-67")?.remove();const o=document.createElement("div");o.className="reference-67";document.body.append(o);window.setTimeout(()=>o.remove(),2600);};
const show704 = () => {
document.querySelector(".connected-704")?.remove();
const detail = document.createElement("div");
detail.className = "connected-704";
detail.setAttribute("role", "status");
detail.textContent = "SevenZeroFour connected.";
document.body.append(detail);
window.setTimeout(() => detail.remove(), 3300);
};
eggs.register({
id: "gravity-mode",
allowWhenOverlay: true,
trigger: { type: "clicks", selector: ".changelog-entry.is-current .changelog-version", count: 6, maxGap: 850 },
run: async () => {
await hiddenStyle();
await loadModule("/assets/js/gravity.js");
return window.PliesttGravity?.start?.() !== false;
},
});
eggs.register({
id: "reference-42",
trigger: { type: "keys", sequence: ["4", "2", "4", "2"], maxGap: 1300 },
run: async () => { await hiddenStyle(); show42(); },
});
eggs.register({
id: "bad-fairy-tale",
trigger: { type: "clicks", selector: ".error-identity h1", count: 5, maxGap: 850 },
run: async ({ context }) => { await hiddenStyle(); showFairyTale(context?.target || document.activeElement); },
});
eggs.register({
id: "koshka",
trigger: { type: "keys", sequences: [[..."КОШКА"], [..."KOWKA"]], maxGap: 1500, caseInsensitive: true },
run: async () => { await hiddenStyle(); showKoshka(); },
});
eggs.register({id: "reference-67",trigger:{type:"keys",sequence:["0","6","7"],allowShort:true},run:async()=>{await hiddenStyle();show67();}});
eggs.register({
id: "connected-704",
trigger: { type: "keys", sequence: ["7", "0", "4"], maxGap: 1200, allowShort: true },
run: async () => { await hiddenStyle(); show704(); },
});
eggs.register({
id: "pliestt-signal",
trigger: { type: "keys", sequence: [..."PLIESTT"], maxGap: 1500, caseInsensitive: true },
run: async ({ context }) => {
await gameBase();
return window.PliesttSignal?.open?.(context?.event?.target || document.activeElement) !== false;
},
});
eggs.register({
id: "404-escape",
trigger: {
type: "clickSequence",
selector: "[data-404-digit]",
attribute: "data-404-digit",
sequence: ["4", "0", "4", "0", "4"],
maxGap: 1500,
},
run: async ({ context }) => {
await gameBase();
await loadModule("/assets/js/minigames-escape.js");
return window.PliesttEscape?.open?.(context?.target || document.activeElement) !== false;
},
});
eggs.register({
id: "static-route",
triggers: [
{ type: "keys", sequence: [..."STATIC"], maxGap: 1500, caseInsensitive: true },
{ type: "clicks", selector: ".footer-site-meta", count: 5, maxGap: 900 },
],
run: async ({ context }) => {
await gameBase();
await loadModule("/assets/js/minigames-extra.js");
return window.PliesttStaticRoute?.open?.(context?.event?.target || context?.target || document.activeElement) !== false;
},
});
try {
if (window.sessionStorage.getItem("pliestt.gravity.active") === "1") {
hiddenStyle().then(() => loadModule("/assets/js/gravity.js")).catch(() => {});
}
} catch {
}
})();
