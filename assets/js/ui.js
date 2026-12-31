(() => {
"use strict";
if (window.PliesttUI) return;
const bus = new EventTarget();
const returnFocus = new WeakMap();
const actions = new Map();
let activeDialog = null;
let toastRegion = null;
const safely = (name, initializer) => {
try {
return initializer();
} catch (error) {
console.warn(`[Pliestt] ${name} не запущен.`, error);
return null;
}
};
const emit = (name, detail = {}) => {
bus.dispatchEvent(new CustomEvent(name, { detail }));
};
const on = (name, listener) => {
const handler = (event) => listener(event.detail, event);
bus.addEventListener(name, handler);
return () => bus.removeEventListener(name, handler);
};
const isOpen = (dialog) =>
!!dialog?.hasAttribute("open");
const openDialog = (dialog, trigger = document.activeElement) => {
if (!(dialog instanceof HTMLElement)) return false;
if (activeDialog && activeDialog !== dialog) closeDialog(activeDialog, false);
if (isOpen(dialog)) return true;
if(trigger?.closest?.(".main-nav")&&!trigger.offsetWidth)trigger=document.querySelector(".menu-button");
if(trigger instanceof HTMLElement)returnFocus.set(dialog,trigger);
document.body.classList.add("ui-overlay-open");
activeDialog = dialog;
if (typeof dialog.showModal === "function") dialog.showModal();
else {
dialog.setAttribute("open", "");
dialog.setAttribute("aria-modal", "true");
dialog.setAttribute("role", "dialog");
}
window.requestAnimationFrame(() => {
const target = dialog.querySelector(
"[autofocus], [data-dialog-close], button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
);
target?.focus({ preventScroll: true });
});
emit("dialog:open", { dialog });
return true;
};
const closeDialog = (dialog = activeDialog, restoreFocus = true) => {
if (!(dialog instanceof HTMLElement) || !isOpen(dialog)) return false;
if (typeof dialog.close === "function" && dialog.open) dialog.close();
else dialog.removeAttribute("open");
if (activeDialog === dialog) activeDialog = null;
if (!document.querySelector("dialog[open]")) {
document.body.classList.remove("ui-overlay-open");
}
if (restoreFocus) {
const target = returnFocus.get(dialog);
if (target?.isConnected) target.focus({ preventScroll: true });
}
emit("dialog:close", { dialog });
return true;
};
const bindDialog = (dialog) => {
if (!(dialog instanceof HTMLElement) || dialog.dataset.uiBound === "true") return;
dialog.dataset.uiBound = "true";
dialog.addEventListener("cancel", (event) => {
event.preventDefault();
closeDialog(dialog);
});
dialog.addEventListener("click", (event) => {
if (event.target === dialog || event.target.closest("[data-dialog-close]")) {
closeDialog(dialog);
}
});
};
const validAction = (name) =>
typeof name === "string" && /^[a-z][a-z0-9.-]{1,47}$/i.test(name);
const registerAction = (name, handler) => {
if (!validAction(name) || typeof handler !== "function") {
throw new TypeError("Некорректное действие интерфейса");
}
if (actions.has(name)) throw new Error(`Действие ${name} уже зарегистрировано`);
actions.set(name, handler);
emit("action:registered", { name });
return () => actions.delete(name);
};
const runAction = async (name, context = {}) => {
const handler = actions.get(name);
if (!handler) return false;
try {
await handler({ name, ...context });
emit("action:run", { name, ...context });
return true;
} catch (error) {
toast("Не удалось загрузить. Повторите попытку.",{tone:"error"});
emit("action:error", { name, error });
return false;
}
};
const getToastRegion = () => {
if (toastRegion?.isConnected) return toastRegion;
toastRegion = document.createElement("div");
toastRegion.className = "toast-region";
toastRegion.setAttribute("aria-live", "polite");
toastRegion.setAttribute("aria-atomic", "false");
document.body.append(toastRegion);
return toastRegion;
};
const toast = (message, options = {}) => {
if (typeof message !== "string" || !message.trim()) return () => {};
const region = getToastRegion();
const item = document.createElement("div");
item.className = `site-toast site-toast-${options.tone || "neutral"}`;
item.setAttribute("role", options.tone === "error" ? "alert" : "status");
const text = document.createElement("span");
text.textContent = message.trim();
const close = document.createElement("button");
close.type = "button";
close.setAttribute("aria-label", "Закрыть уведомление");
close.textContent = "×";
item.append(text, close);
const remove = () => {
window.clearTimeout(timer);
item.remove();
};
close.addEventListener("click", remove);
region.prepend(item);
while (region.children.length > 3) region.lastElementChild?.remove();
const timer = window.setTimeout(remove, Math.max(1600, options.duration || 3600));
return remove;
};
const JSON_LIMITS = new Map([
["/assets/data/changelog.json", 96 * 1024],
["/rid/wiki/search-index.json", 512 * 1024],
["/rid/wiki/search-sections.json",512*1024],
]);
const fetchJson = async (path) => {
const url = new URL(path, location.origin);
const limit = JSON_LIMITS.get(url.pathname);
if (url.origin !== location.origin || url.username || url.password || url.search || url.hash || !limit) throw new Error("JSON запрещён");
let lastError;
for (let attempt = 0; attempt < 2; attempt += 1) {
const controller = "AbortController" in window ? new AbortController() : null;
const timeout = controller && setTimeout(() => controller.abort(), 8000);
try {
const response = await fetch(url, { cache: "no-cache", credentials: "same-origin", redirect: "error", signal: controller?.signal });
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const type = response.headers.get("content-type") || "";
const size = Number(response.headers.get("content-length") || 0);
if (!/^application\/(?:[a-z0-9.+-]*\+)?json(?:\s*;|$)/i.test(type) || size > limit) throw new Error("Некорректный JSON");
const text = await response.text();
if (new Blob([text]).size > limit) throw new Error("JSON слишком большой");
return JSON.parse(text);
} catch (error) {
lastError = error;
if (attempt < 1) await new Promise((resolve) => setTimeout(resolve, 300));
} finally {
if (timeout) clearTimeout(timeout);
}
}
throw lastError;
};
document.addEventListener("click", (event) => {
if (!(event.target instanceof Element)) return;
const trigger = event.target.closest("[data-site-action]");
if (!(trigger instanceof HTMLElement) || trigger.matches(":disabled,[aria-disabled='true']")) return;
const name = trigger.dataset.siteAction;
if (!actions.has(name)) return;
event.preventDefault();
runAction(name, { trigger, event });
});
document.addEventListener("keydown", (event) => {
if (event.key === "Escape" && activeDialog && isOpen(activeDialog)) {
event.preventDefault();
closeDialog(activeDialog);
}
});
window.PliesttUI = Object.freeze({page:document.querySelector(".site-header,.wiki-nav")?document.body:document.documentElement,safely,emit,on,openDialog,closeDialog,bindDialog,registerAction,runAction,toast,fetchJson});
})();
