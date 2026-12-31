(() => {
"use strict";
const ui = window.PliesttUI;
const eggs = window.PliesttEasterEggs;
if (!ui || !eggs) return;
const originalTitle = document.title;
let titleOwner = null;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const randomInt = (max) => {
if (window.crypto?.getRandomValues) {
const value = new Uint32Array(1);
window.crypto.getRandomValues(value);
return value[0] % max;
}
return Math.floor(Math.random() * max);
};
const randomSeed = () => {
if (window.crypto?.getRandomValues) {
const value = new Uint32Array(1);
window.crypto.getRandomValues(value);
return value[0] || 1;
}
return Math.floor(Math.random() * 0xffffffff) || 1;
};
const seededRandom = (seed) => {
let state = Number(seed) >>> 0 || 1;
return () => {
state ^= state << 13;
state ^= state >>> 17;
state ^= state << 5;
return (state >>> 0) / 4294967296;
};
};
const createDialog = (id, title, kicker, className = "") => {
const dialog = document.createElement("dialog");
dialog.className = `site-dialog minigame-dialog ${className}`.trim();
dialog.id = id;
dialog.setAttribute("aria-labelledby", `${id}-title`);
const panel = document.createElement("div");
panel.className = "site-dialog-panel minigame-panel";
const header = document.createElement("header");
header.className = "site-dialog-header";
const heading = document.createElement("div");
heading.className = "site-dialog-heading";
const label = document.createElement("span");
label.className = "site-dialog-kicker";
label.textContent = kicker;
const h2 = document.createElement("h2");
h2.id = `${id}-title`;
h2.textContent = title;
heading.append(label, h2);
const close = document.createElement("button");
close.type = "button";
close.className = "site-dialog-close";
close.dataset.dialogClose = "";
close.setAttribute("aria-label", "Закрыть миниигру");
close.textContent = "×";
header.append(heading, close);
const body = document.createElement("div");
body.className = "minigame-body";
panel.append(header, body);
dialog.append(panel);
ui.bindDialog(dialog);
document.body.append(dialog);
return { dialog, body, heading: h2 };
};
const setTitle = (owner, value) => {
titleOwner = owner;
document.title = value;
};
const restoreTitle = (owner) => {
if (titleOwner !== owner) return;
titleOwner = null;
document.title = originalTitle;
};
window.PliesttMinigames = Object.freeze({
createDialog,
clamp,
randomInt,
randomSeed,
seededRandom,
setTitle,
restoreTitle,
});
let signal = null;
const openSignal = (trigger) => {
if (!signal) {
const { dialog, body } = createDialog("signal-game", "Pliestt Signal", "Миниигра · память", "signal-dialog");
const intro = document.createElement("p");
intro.className = "minigame-intro";
intro.textContent = "Запомни последовательность сигналов и повтори её. Каждый завершённый раунд добавляет один шаг.";
const stats = document.createElement("div");
stats.className = "minigame-stats";
const score = document.createElement("span");
const best = document.createElement("span");
stats.append(score, best);
const phase = document.createElement("strong");
phase.className = "minigame-phase";
const status = document.createElement("p");
status.className = "minigame-status";
status.setAttribute("aria-live", "polite");
const grid = document.createElement("div");
grid.className = "signal-grid";
grid.setAttribute("aria-label", "Панель сигналов");
const pads = Array.from({ length: 4 }, (_, index) => {
const button = document.createElement("button");
button.type = "button";
button.className = `signal-pad signal-pad-${index + 1}`;
button.dataset.signal = String(index);
button.setAttribute("aria-label", `Сигнал ${index + 1}, клавиша ${index + 1}`);
grid.append(button);
return button;
});
const start = document.createElement("button");
start.type = "button";
start.className = "button button-primary minigame-start";
start.textContent = "Начать попытку";
body.append(intro, stats, phase, status, grid, start);
const state = {
dialog, score, best, phase, status, pads, start,
sequence: [], inputIndex: 0, completed: 0,
mode: "idle", pausedMode: null, token: 0, timers: new Set(),
};
const updateStats = () => {
state.score.textContent = `Счёт: ${state.completed}`;
state.best.textContent = `Лучший: ${eggs.getStat("pliestt-signal", "best", 0)}`;
if (dialog.open) setTitle("signal", `Signal — ${state.completed}`);
};
const setPhase = (label, text) => {
state.phase.textContent = label;
state.status.textContent = text;
};
const wait = (delay) => new Promise((resolve) => {
const timer = window.setTimeout(() => {
state.timers.delete(timer);
resolve();
}, delay);
state.timers.add(timer);
});
const clearTimers = () => {
state.token += 1;
state.timers.forEach((timer) => window.clearTimeout(timer));
state.timers.clear();
state.pads.forEach((pad) => pad.classList.remove("is-lit"));
};
const flash = async (index, token) => {
const duration = Math.max(190, 380 - state.completed * 11);
state.pads[index].classList.add("is-lit");
await wait(duration);
if (token !== state.token) return false;
state.pads[index].classList.remove("is-lit");
await wait(Math.max(90, 150 - state.completed * 3));
return token === state.token;
};
const finish = (message) => {
clearTimers();
state.mode = "idle";
state.pads.forEach((pad) => { pad.disabled = true; });
const oldBest = Number(eggs.getStat("pliestt-signal", "best", 0)) || 0;
if (state.completed > oldBest) eggs.setStat("pliestt-signal", "best", state.completed);
setPhase("Сигнал потерян", message);
state.start.textContent = "Новая попытка";
state.start.hidden = false;
updateStats();
};
const showSequence = async (addStep = true) => {
if (addStep) state.sequence.push(randomInt(4));
state.mode = "showing";
state.inputIndex = 0;
state.pads.forEach((pad) => { pad.disabled = true; });
setPhase("Смотри", "Запоминай последовательность.");
updateStats();
const token = ++state.token;
await wait(380);
for (const index of state.sequence) {
if (token !== state.token || !dialog.open || state.mode !== "showing") return;
if (!(await flash(index, token))) return;
}
if (token !== state.token || !dialog.open || state.mode !== "showing") return;
state.mode = "input";
setPhase("Повтори", "Твоя очередь. Используй панели или клавиши 1–4.");
state.pads.forEach((pad) => { pad.disabled = false; });
};
const startGame = () => {
clearTimers();
state.sequence = [];
state.inputIndex = 0;
state.completed = 0;
state.pausedMode = null;
state.start.hidden = true;
showSequence(true);
};
const resumeGame = () => {
state.start.hidden = true;
if (state.pausedMode === "input") {
state.mode = "input";
setPhase("Повтори", "Попытка продолжена.");
state.pads.forEach((pad) => { pad.disabled = false; });
} else {
showSequence(false);
}
state.pausedMode = null;
};
const handleInput = async (index) => {
if (state.mode !== "input") return;
const token = state.token;
const pad = state.pads[index];
pad.classList.add("is-lit");
window.setTimeout(() => pad.classList.remove("is-lit"), 150);
if (state.sequence[state.inputIndex] !== index) {
finish("Последовательность не совпала. Попробуй ещё раз.");
return;
}
state.inputIndex += 1;
if (state.inputIndex !== state.sequence.length) return;
state.completed = state.sequence.length;
state.mode = "between";
state.pads.forEach((item) => { item.disabled = true; });
setPhase("Принято", "Последовательность подтверждена.");
updateStats();
await wait(470);
if (token === state.token && dialog.open && state.mode === "between") showSequence(true);
};
state.pads.forEach((pad, index) => pad.addEventListener("click", () => handleInput(index)));
start.addEventListener("click", () => state.mode === "paused" ? resumeGame() : startGame());
document.addEventListener("keydown", (event) => {
if (!dialog.open || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
const index = Number(event.key) - 1;
if (index < 0 || index > 3) return;
event.preventDefault();
handleInput(index);
});
ui.on("dialog:close", ({ dialog: closed }) => {
if (closed !== dialog) return;
clearTimers();
state.mode = "idle";
restoreTitle("signal");
});
document.addEventListener("visibilitychange", () => {
if (!document.hidden || !dialog.open || !["showing", "input", "between"].includes(state.mode)) return;
state.pausedMode = state.mode === "input" ? "input" : "showing";
clearTimers();
state.mode = "paused";
state.pads.forEach((pad) => { pad.disabled = true; });
setPhase("Пауза", "Вкладка была скрыта. Продолжи попытку вручную.");
state.start.textContent = "Продолжить";
state.start.hidden = false;
});
signal = state;
}
signal.sequence = [];
signal.inputIndex = 0;
signal.completed = 0;
signal.mode = "idle";
signal.pausedMode = null;
signal.pads.forEach((pad) => { pad.disabled = true; });
signal.phase.textContent = "Готовность";
signal.status.textContent = "Нажми «Начать попытку», когда будешь готов.";
signal.start.textContent = "Начать попытку";
signal.start.hidden = false;
signal.score.textContent = "Счёт: 0";
signal.best.textContent = `Лучший: ${eggs.getStat("pliestt-signal", "best", 0)}`;
ui.openDialog(signal.dialog, trigger);
};
window.PliesttSignal = Object.freeze({ open: openSignal });
})();
