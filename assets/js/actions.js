(() => {
"use strict";
const ui = window.PliesttUI;
if (!ui || window.PliesttActions) return;
const ownUrl = new URL(document.currentScript?.src || window.location.href);
const rawVersion = ownUrl.searchParams.get("v") || "";
const version = /^[a-z0-9.-]{1,32}$/i.test(rawVersion) ? rawVersion : "";
const ALLOWED_MODULES = new Set([
"/assets/js/settings.js",
"/assets/js/changelog.js",
"/assets/js/rid-globe.js",
"/assets/js/atmosphere.js","/assets/js/rid-clouds.js","/assets/js/winter.js","/assets/js/offline.js",
]);
const modules = new Map();
const assetUrl = (path) => {
if (!ALLOWED_MODULES.has(path)) throw new Error("Модуль интерфейса не разрешён");
return `${path}?v=${encodeURIComponent(version)}&rev=20261202`;
};
const load = (path) => {
if (!modules.has(path)) {
const task = import(assetUrl(path)).catch((error) => {
modules.delete(path);
throw error;
});
modules.set(path, task);
}
return modules.get(path);
};
const settings = async () => {
await load("/assets/js/settings.js");
return window.PliesttSettings;
};
const changelog = async () => {
await load("/assets/js/changelog.js");
return window.PliesttChangelog;
};
ui.registerAction("settings.open", async ({ trigger }) => {
const api = await settings();
api?.open?.(trigger);
});
ui.registerAction("changelog.open", async ({ trigger }) => {
const api = await changelog();
api?.open?.(trigger);
});
document.addEventListener("keydown", async (event) => {
if (!event.altKey || event.ctrlKey || event.metaKey || event.key.toLowerCase() !== "s") return;
event.preventDefault();
try {
const api = await settings();
api?.toggle?.(document.activeElement);
} catch (error) {
ui.toast("Настройки недоступны.",{tone:"error"});
}
});
document.querySelectorAll("[data-site-action='settings.open']").forEach((trigger) => {
trigger.setAttribute("aria-haspopup", "dialog");
trigger.setAttribute("aria-controls", "site-settings");
});
document.querySelectorAll("[data-changelog-open]").forEach((trigger) => {
trigger.setAttribute("aria-haspopup", "dialog");
trigger.setAttribute("aria-controls", "site-changelog");
});
window.PliesttActions = Object.freeze({ settings, changelog, load, globe: () => load("/assets/js/rid-globe.js") });
})();
