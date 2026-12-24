(() => {
"use strict";
if (window.PliesttEasterEggs) return;
const ui = window.PliesttUI;
const STORAGE_KEY = "pliestt.game-stats.v1";
const LEGACY_KEYS = ["pliestt.easter-eggs.v2", "pliestt.easter-eggs.v1"];
const MAX_STORAGE_BYTES = 4096;
const MAX_GAMES = 8;
const MAX_STATS = 6;
const registry = new Map();
const triggerStates = new Map();
let stats = {};
const overlayBlocked = () =>
document.body.classList.contains("ui-overlay-open") ||
document.body.classList.contains("menu-open");
const isTyping = (target) =>
target instanceof HTMLElement &&
(target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
const validId = (value) =>
typeof value === "string" && /^[a-z0-9][a-z0-9._-]{1,63}$/i.test(value);
const validStatKey = (value) =>
typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,39}$/i.test(value);
const cleanValue = (value) =>
typeof value === "boolean" ||
(typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1e9) ||
(typeof value === "string" && value.length <= 128)
? value
: null;
const cleanStats = (value) =>
Object.fromEntries(
Object.entries(value && typeof value === "object" && !Array.isArray(value) ? value : {})
.filter(([id]) => validId(id) && id !== "mull-stabilizer")
.map(([id, record]) => {
const source = record?.stats && typeof record.stats === "object" ? record.stats : record;
const cleaned = Object.fromEntries(
Object.entries(source && typeof source === "object" && !Array.isArray(source) ? source : {})
.filter(([key]) => validStatKey(key))
.map(([key, item]) => [key, cleanValue(item)])
.filter(([, item]) => item !== null)
.slice(0, MAX_STATS),
);
return [id, cleaned];
})
.filter(([, record]) => Object.keys(record).length)
.slice(0, MAX_GAMES),
);
const readJson = (key, limit = MAX_STORAGE_BYTES) => {
try {
const raw = localStorage.getItem(key);
if (!raw) return null;
if (raw.length > limit) {
localStorage.removeItem(key);
return null;
}
return JSON.parse(raw);
} catch {
return null;
}
};
const saveStats = () => {
try {
stats = cleanStats(stats);
const serialized = JSON.stringify(stats);
if (serialized.length <= MAX_STORAGE_BYTES && Object.keys(stats).length) {
localStorage.setItem(STORAGE_KEY, serialized);
} else {
localStorage.removeItem(STORAGE_KEY);
}
LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
} catch {}
};
const loadStats = () => {
const current = readJson(STORAGE_KEY);
if (current) return cleanStats(current);
const legacy = readJson(LEGACY_KEYS[0], 64 * 1024);
return legacy ? cleanStats(legacy) : {};
};
const getStat = (id, key, fallback = null) => stats[id]?.[key] ?? fallback;
const setStat = (id, key, value) => {
const safeValue = cleanValue(value);
if (!validId(id) || !validStatKey(key) || safeValue === null) return false;
if (!stats[id]) {
if (Object.keys(stats).length >= MAX_GAMES) return false;
stats[id] = {};
}
if (!Object.hasOwn(stats[id], key) && Object.keys(stats[id]).length >= MAX_STATS) return false;
stats[id][key] = safeValue;
saveStats();
return true;
};
const resetTriggerState = () => {
triggerStates.forEach((state) => {
state.index = 0;
state.count = 0;
state.lastAt = 0;
state.target = null;
});
};
const activate = async (id, context = {}) => {
const definition = registry.get(id);
if (!definition) return false;
try {
return (await definition.run({
id,
context,
ui,
getStat: (key, fallback) => getStat(id, key, fallback),
setStat: (key, value) => setStat(id, key, value),
})) !== false;
} catch (error) {
console.warn(`[Pliestt] Скрытое действие ${id} не запущено.`, error);
return false;
}
};
const normalizeTrigger = (trigger) => {
if (!trigger || !["keys", "clicks", "clickSequence"].includes(trigger.type)) {
throw new TypeError("Неизвестный тип скрытого триггера");
}
const safe = { ...trigger };
safe.maxGap = Math.min(2500, Math.max(180, Number(safe.maxGap) || 900));
if (safe.type === "keys") {
const source = Array.isArray(safe.sequences) ? safe.sequences : [safe.sequence];
safe.sequences = source.map((sequence) => {
const minimum = safe.allowShort === true ? 3 : 4;
if (!Array.isArray(sequence) || sequence.length < minimum) {
throw new TypeError(`Клавиатурная последовательность должна содержать минимум ${minimum} клавиши`);
}
return sequence.map(String);
});
safe.caseInsensitive = safe.caseInsensitive !== false;
} else if (safe.type === "clicks") {
if (typeof safe.selector !== "string" || !safe.selector.trim()) {
throw new TypeError("Для кликового триггера нужен селектор");
}
safe.count = Math.min(12, Math.max(4, Number(safe.count) || 7));
} else {
if (typeof safe.selector !== "string" || !safe.selector.trim()) {
throw new TypeError("Для последовательности нажатий нужен селектор");
}
if (!Array.isArray(safe.sequence) || safe.sequence.length < 4) {
throw new TypeError("Последовательность нажатий должна содержать минимум четыре шага");
}
safe.sequence = safe.sequence.map(String);
safe.attribute = typeof safe.attribute === "string" ? safe.attribute : "data-easter-value";
}
return safe;
};
const register = (definition) => {
if (!definition || !validId(definition.id) || typeof definition.run !== "function") {
throw new TypeError("Некорректное описание скрытого действия");
}
if (registry.has(definition.id)) throw new Error(`Действие ${definition.id} уже зарегистрировано`);
const source = Array.isArray(definition.triggers) ? definition.triggers : [definition.trigger];
const triggers = source.map(normalizeTrigger);
triggers.forEach((trigger, index) => {
triggerStates.set(`${definition.id}:${index}`, { index: 0, count: 0, lastAt: 0, target: null });
});
registry.set(definition.id, {
id: definition.id,
allowWhenOverlay: definition.allowWhenOverlay === true,
triggers,
run: definition.run,
});
return () => {
registry.delete(definition.id);
triggers.forEach((_, index) => triggerStates.delete(`${definition.id}:${index}`));
};
};
const normalizedKey = (key, insensitive) =>
insensitive ? String(key).toLocaleLowerCase("ru-RU") : String(key);
document.addEventListener("keydown", (event) => {
if (event.defaultPrevented || event.repeat || isTyping(event.target)) return;
if (event.ctrlKey || event.metaKey || event.altKey) return;
const now = Date.now();
registry.forEach((definition) => {
if (overlayBlocked() && !definition.allowWhenOverlay) return;
definition.triggers.forEach((trigger, triggerIndex) => {
if (trigger.type !== "keys") return;
const state = triggerStates.get(`${definition.id}:${triggerIndex}`);
if (!state) return;
if (now - state.lastAt > trigger.maxGap) state.index = 0;
const key = normalizedKey(event.key, trigger.caseInsensitive);
const possible = trigger.sequences.filter((sequence) =>
normalizedKey(sequence[state.index], trigger.caseInsensitive) === key,
);
if (possible.length) {
state.index += 1;
state.lastAt = now;
if (possible.some((sequence) => state.index === sequence.length)) {
resetTriggerState();
activate(definition.id, { type: "keys", event });
}
} else {
const starts = trigger.sequences.some(
(sequence) => normalizedKey(sequence[0], trigger.caseInsensitive) === key,
);
state.index = starts ? 1 : 0;
state.lastAt = starts ? now : 0;
}
});
});
});
document.addEventListener("click", (event) => {
if (event.defaultPrevented || event.button !== 0 || isTyping(event.target)) return;
if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
if (!(event.target instanceof Element)) return;
const now = Date.now();
registry.forEach((definition) => {
if (overlayBlocked() && !definition.allowWhenOverlay) return;
definition.triggers.forEach((trigger, triggerIndex) => {
if (trigger.type === "keys") return;
const state = triggerStates.get(`${definition.id}:${triggerIndex}`);
if (!state) return;
const target = event.target.closest(trigger.selector);
if (!target) {
state.index = 0;
state.count = 0;
state.lastAt = 0;
state.target = null;
return;
}
if (trigger.type === "clicks") {
if (state.target !== target || now - state.lastAt > trigger.maxGap) state.count = 0;
state.target = target;
state.count += 1;
state.lastAt = now;
if (state.count >= trigger.count) {
resetTriggerState();
activate(definition.id, { type: "clicks", event, target });
}
return;
}
if (now - state.lastAt > trigger.maxGap) state.index = 0;
const value = target.getAttribute(trigger.attribute) || "";
if (value === trigger.sequence[state.index]) {
state.index += 1;
state.lastAt = now;
if (state.index === trigger.sequence.length) {
resetTriggerState();
activate(definition.id, { type: "clickSequence", event, target });
}
} else {
state.index = value === trigger.sequence[0] ? 1 : 0;
state.lastAt = state.index ? now : 0;
}
});
});
});
stats = loadStats();
saveStats();
window.PliesttEasterEggs = Object.freeze({
register,
activate,
getStat,
setStat,
reset: () => {
stats = {};
resetTriggerState();
try {
localStorage.removeItem(STORAGE_KEY);
LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
} catch {}
},
});
})();
