(() => {
"use strict";
const STORAGE_KEY = "pliestt.preferences.v1";
const FORMAT = "pliestt-settings";
const FORMAT_VERSION = 1;
const MAX_STORED_BYTES = 8192;
const DEFAULTS = Object.freeze({
motion: "system",
effects: "on",
text: "normal",
reading: "normal",
progress: "on",
backToTop: "on",
resume: "off",
sectionTools: "on",
});
const ALLOWED = Object.freeze({
motion: new Set(["system", "full", "reduced"]),
effects: new Set(["on", "off"]),
text: new Set(["normal", "large"]),
reading: new Set(["normal", "wide"]),
progress: new Set(["on", "off"]),
backToTop: new Set(["on", "off"]),
resume: new Set(["on", "off"]),
sectionTools: new Set(["on", "off"]),
});
const isPlainObject = (value) =>
Boolean(value) && typeof value === "object" && !Array.isArray(value);
const sanitize = (value) => {
const source = isPlainObject(value) ? value : {};
return Object.fromEntries(
Object.entries(DEFAULTS).map(([key, fallback]) => [
key,
ALLOWED[key].has(source[key]) ? source[key] : fallback,
]),
);
};
let currentState = null;
const readStored = () => {
try {
const raw = window.localStorage.getItem(STORAGE_KEY) || "{}";
if (raw.length > MAX_STORED_BYTES) {
window.localStorage.removeItem(STORAGE_KEY);
return { ...DEFAULTS };
}
return sanitize(JSON.parse(raw));
} catch {
return { ...DEFAULTS };
}
};
const load = () => ({ ...(currentState || readStored()) });
const apply = (preferences) => {
const safe = sanitize(preferences);
const root = document.documentElement;
root.dataset.motion = safe.motion;
root.dataset.effects = safe.effects;
root.dataset.text = safe.text;
root.dataset.reading = safe.reading;
root.dataset.progress = safe.progress;
root.dataset.backToTop = safe.backToTop;
root.dataset.resume = safe.resume;
root.dataset.sectionTools = safe.sectionTools;
currentState = safe;
return { ...safe };
};
const notify = (state) => {
window.dispatchEvent(new CustomEvent("pliestt:preferenceschange", { detail: { ...state } }));
};
const save = (preferences) => {
const safe = apply(preferences);
try {
window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
} catch {
}
notify(safe);
return safe;
};
const reset = () => {
try {
window.localStorage.removeItem(STORAGE_KEY);
} catch {
}
const safe = apply(DEFAULTS);
notify(safe);
return safe;
};
const exportData = () => ({
format: FORMAT,
version: FORMAT_VERSION,
settings: load(),
});
const restore = (payload) => {
if (!isPlainObject(payload)) {
throw new TypeError("Резервная копия должна быть JSON-объектом");
}
const wrapped = Object.prototype.hasOwnProperty.call(payload, "format");
if (wrapped && payload.format !== FORMAT) {
throw new TypeError("Неизвестный формат резервной копии");
}
if (wrapped && payload.version !== FORMAT_VERSION) {
throw new TypeError("Версия резервной копии не поддерживается");
}
const source = wrapped ? payload.settings : payload;
if (!isPlainObject(source)) {
throw new TypeError("В резервной копии отсутствуют настройки");
}
const hasKnownKey = Object.keys(DEFAULTS).some((key) =>
Object.prototype.hasOwnProperty.call(source, key),
);
if (!hasKnownKey) throw new TypeError("В резервной копии нет поддерживаемых параметров");
return save(source);
};
const subscribe = (listener) => {
if (typeof listener !== "function") return () => {};
const handler = (event) => listener({ ...event.detail });
window.addEventListener("pliestt:preferenceschange", handler);
return () => window.removeEventListener("pliestt:preferenceschange", handler);
};
apply(readStored());
window.PliesttPreferences = Object.freeze({
defaults: DEFAULTS,
load,
save,
reset,
apply,
subscribe,
current: load,
export: exportData,
restore,
});
})();
