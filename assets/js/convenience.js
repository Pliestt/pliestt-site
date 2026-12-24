(() => {
"use strict";
const ui = window.PliesttUI;
const preferences = window.PliesttPreferences;
if (!ui || !preferences) return;
const POSITION_KEY = "pliestt.reading-positions.v1";
const MAX_POSITIONS = 12;
const MAX_AGE = 1000 * 60 * 60 * 24 * 90;
const MAX_STORAGE_BYTES = 16 * 1024;
const root = document.documentElement;
let state = preferences.current();
const motionBehavior = () => {
const mode = state.motion || root.dataset.motion || "system";
const reduced =
mode === "reduced" ||
(mode === "system" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
return reduced ? "auto" : "smooth";
};
const validPosition = (path, value) => {
if (
typeof path !== "string" ||
!/^\/rid\/wiki\/[a-z0-9/-]+\/$/i.test(path) ||
!value ||
typeof value !== "object" ||
Array.isArray(value)
) {
return null;
}
const section = typeof value.section === "string" && /^[a-z0-9_-]{1,80}$/i.test(value.section)
? value.section
: "";
const offset = Number(value.offset);
const progress = Number(value.progress);
const updated = Number(value.updated);
if (
!section ||
!Number.isFinite(offset) || Math.abs(offset) > 100000 ||
!Number.isFinite(progress) || progress < 0 || progress > 1 ||
!Number.isFinite(updated) || updated <= 0
) {
return null;
}
return { section, offset: Math.round(offset), progress, updated: Math.round(updated) };
};
const safeStorage = {
read() {
try {
const raw = window.localStorage.getItem(POSITION_KEY) || "{}";
if (raw.length > MAX_STORAGE_BYTES) {
window.localStorage.removeItem(POSITION_KEY);
return {};
}
const parsed = JSON.parse(raw);
if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
return Object.fromEntries(
Object.entries(parsed)
.map(([path, value]) => [path, validPosition(path, value)])
.filter(([, value]) => value),
);
} catch {
return {};
}
},
write(value) {
try {
const serialized = JSON.stringify(value);
if (serialized.length <= MAX_STORAGE_BYTES) {
window.localStorage.setItem(POSITION_KEY, serialized);
}
} catch {}
},
clear() {
try {
window.localStorage.removeItem(POSITION_KEY);
} catch {}
},
};
const cleanPositions = () => {
const now = Date.now();
return Object.fromEntries(
Object.entries(safeStorage.read())
.filter(([, value]) => value && now - Number(value.updated || 0) < MAX_AGE)
.sort((a, b) => Number(b[1].updated || 0) - Number(a[1].updated || 0))
.slice(0, MAX_POSITIONS),
);
};
const clearPositions = () => {
safeStorage.clear();
ui.emit("reading:cleared", {});
};
window.PliesttReading = Object.freeze({
count: () => Object.keys(cleanPositions()).length,
clear: clearPositions,
});
const pageTop = (element) => element.getBoundingClientRect().top + window.scrollY;
const copyText = async (text) => {
if (navigator.clipboard?.writeText && window.isSecureContext) {
await navigator.clipboard.writeText(text);
return;
}
const field = document.createElement("textarea");
field.value = text;
field.setAttribute("readonly", "");
field.className = "copy-fallback";
document.body.append(field);
field.select();
const copied = document.execCommand("copy");
field.remove();
if (!copied) throw new Error("Копирование недоступно");
};
const createReadingProgress = () => {
if (document.querySelector(".reading-progress")) return;
const bar = document.createElement("div");
bar.className = "reading-progress";
bar.setAttribute("aria-hidden", "true");
const fill = document.createElement("span");
bar.append(fill);
document.body.append(bar);
let frame = 0;
const update = () => {
frame = 0;
const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const longPage = max > Math.max(720, window.innerHeight * 0.65);
const enabled = state.progress !== "off" && longPage;
bar.classList.toggle("is-enabled", enabled);
fill.style.transform = `scaleX(${enabled && max ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
};
const requestUpdate = () => {
if (!frame) frame = window.requestAnimationFrame(update);
};
window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", requestUpdate);
window.addEventListener("load", requestUpdate, { once: true });
preferences.subscribe((next) => {
state = next;
requestUpdate();
});
requestUpdate();
};
const improveBackToTop = () => {
const button = document.querySelector(".back-to-top");
if (!button) return;
button.title = "Вернуться к началу страницы";
let frame = 0;
const update = () => {
frame = 0;
const threshold = Math.max(720, window.innerHeight * 0.9);
const visible = state.backToTop !== "off" && window.scrollY > threshold;
button.classList.toggle("is-visible", visible);
button.setAttribute("aria-hidden", visible ? "false" : "true");
button.tabIndex = visible ? 0 : -1;
};
const requestUpdate = () => {
if (!frame) frame = window.requestAnimationFrame(update);
};
window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", requestUpdate);
preferences.subscribe((next) => {
state = next;
requestUpdate();
});
button.addEventListener("click", () =>
window.scrollTo({ top: 0, behavior: motionBehavior() }),
);
update();
};
const setupWikiArticle = () => {
const article = document.querySelector(".wiki-article");
const content = article?.querySelector(".wiki-article-content");
if (!article || !content) return;
const sections = [...content.querySelectorAll(".wiki-article-section[id]")];
if (!sections.length) return;
const tocLinks = new Map(
[...article.querySelectorAll(".wiki-article-toc a[href^='#']")]
.map((link) => [decodeURIComponent(link.hash.slice(1)), link])
.filter(([id]) => id),
);
const updateActiveSection = () => {
if (state.sectionTools === "off") {
sections.forEach((section) => section.classList.remove("is-current"));
tocLinks.forEach((link) => {
link.classList.remove("is-active");
link.removeAttribute("aria-current");
});
return;
}
const marker = window.scrollY + Math.min(220, window.innerHeight * 0.28);
let active = sections[0];
sections.forEach((section) => {
if (pageTop(section) <= marker) active = section;
});
sections.forEach((section) => section.classList.toggle("is-current", section === active));
tocLinks.forEach((link, id) => {
const selected = id === active.id;
link.classList.toggle("is-active", selected);
if (selected) link.setAttribute("aria-current", "location");
else link.removeAttribute("aria-current");
});
};
let activeFrame = 0;
const requestActiveUpdate = () => {
if (!activeFrame) {
activeFrame = window.requestAnimationFrame(() => {
activeFrame = 0;
updateActiveSection();
});
}
};
window.addEventListener("scroll", requestActiveUpdate, { passive: true });
window.addEventListener("resize", requestActiveUpdate);
sections.forEach((section) => {
const heading = section.querySelector(":scope > h2");
if (!heading) return;
const button = document.createElement("button");
button.className = "wiki-section-link";
button.type = "button";
button.textContent = "#";
button.setAttribute("aria-label", `Скопировать ссылку на раздел «${heading.textContent.trim()}»`);
button.addEventListener("click", async () => {
const url = new URL(window.location.href);
url.hash = section.id;
try {
await copyText(url.href);
ui.toast("Ссылка на раздел скопирована.", { tone: "success" });
} catch {
ui.toast("Не удалось скопировать ссылку.", { tone: "error" });
}
});
heading.append(button);
});
const path = window.location.pathname;
const readPositions = () => cleanPositions();
const removePosition = () => {
const positions = readPositions();
if (positions[path]) {
delete positions[path];
safeStorage.write(positions);
}
};
const savePosition = () => {
if (state.resume === "off") return;
const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
const progress = Math.min(1, Math.max(0, window.scrollY / max));
if (progress < 0.06 || progress > 0.96) {
if (progress > 0.96) removePosition();
return;
}
const marker = window.scrollY + 150;
let current = sections[0];
sections.forEach((section) => {
if (pageTop(section) <= marker) current = section;
});
const positions = readPositions();
positions[path] = {
section: current.id,
offset: Math.round(window.scrollY - pageTop(current)),
progress: Math.round(progress * 1000) / 1000,
updated: Date.now(),
};
safeStorage.write(
Object.fromEntries(
Object.entries(positions)
.sort((a, b) => Number(b[1].updated || 0) - Number(a[1].updated || 0))
.slice(0, MAX_POSITIONS),
),
);
};
let saveTimer = 0;
const scheduleSave = () => {
window.clearTimeout(saveTimer);
saveTimer = window.setTimeout(savePosition, 700);
};
window.addEventListener("scroll", scheduleSave, { passive: true });
window.addEventListener("pagehide", savePosition);
const stored = readPositions()[path];
const canResume =
state.resume !== "off" &&
!window.location.hash &&
stored &&
Number(stored.progress) >= 0.1 &&
Number(stored.progress) <= 0.92 &&
Date.now() - Number(stored.updated || 0) < MAX_AGE;
let resumePanel = null;
if (canResume) {
const target = sections.find((section) => section.id === stored.section) || sections[0];
const title = target.querySelector("h2")?.childNodes[0]?.textContent?.trim() || "статье";
const panel = document.createElement("aside");
resumePanel = panel;
panel.className = "reading-resume";
panel.setAttribute("aria-label", "Продолжить чтение");
const copy = document.createElement("div");
copy.className = "reading-resume-copy";
const kicker = document.createElement("span");
kicker.textContent = "Позиция сохранена";
const message = document.createElement("p");
message.textContent = `Вы остановились у раздела «${title}» — примерно ${Math.round(Number(stored.progress) * 100)}% статьи.`;
copy.append(kicker, message);
const actions = document.createElement("div");
actions.className = "reading-resume-actions";
const resume = document.createElement("button");
resume.type = "button";
resume.className = "button button-primary";
resume.textContent = "Продолжить";
const dismiss = document.createElement("button");
dismiss.type = "button";
dismiss.className = "button button-ghost";
dismiss.textContent = "Не сейчас";
actions.append(resume, dismiss);
panel.append(copy, actions);
const header = article.querySelector(".wiki-article-header");
header?.insertAdjacentElement("afterend", panel);
resume.addEventListener("click", () => {
const top = Math.max(0, pageTop(target) + Number(stored.offset || 0));
panel.remove();
resumePanel = null;
window.scrollTo({ top, behavior: motionBehavior() });
});
dismiss.addEventListener("click", () => {
panel.remove();
resumePanel = null;
});
}
ui.on("reading:cleared", () => {
resumePanel?.remove();
resumePanel = null;
});
preferences.subscribe((next) => {
state = next;
requestActiveUpdate();
if (state.resume === "off") {
resumePanel?.remove();
resumePanel = null;
clearPositions();
}
root.classList.toggle("section-tools-disabled", state.sectionTools === "off");
});
root.classList.toggle("section-tools-disabled", state.sectionTools === "off");
updateActiveSection();
};
ui.safely("прогресс чтения", createReadingProgress);
ui.safely("возврат к началу", improveBackToTop);
ui.safely("удобства статей Wiki", setupWikiArticle);
})();
