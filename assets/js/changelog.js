(() => {
"use strict";
const ensureRemainingUiStyle = () => {
if (document.querySelector("link[data-remaining-ui-style]")) return;
const link = document.createElement("link");
link.rel = "stylesheet";
link.href = "/assets/css/remaining-ui-070.css?v=1.0.0&rev=20261202";
link.dataset.remainingUiStyle = "";
document.head.append(link);
};
ensureRemainingUiStyle();
const ui = window.PliesttUI;
if (!ui) return;
let dialog = null;
let content = null;
let loaded = false;
let loading = false;
const element = (tag, className, text) => {
const node = document.createElement(tag);
if (className) node.className = className;
if (typeof text === "string") node.textContent = text;
return node;
};
const createDialog = () => {
if (dialog) return dialog;
dialog = document.createElement("dialog");
dialog.className = "site-dialog changelog-dialog";
dialog.id = "site-changelog";
dialog.setAttribute("aria-labelledby", "site-changelog-title");
const panel = element("div", "site-dialog-panel changelog-panel");
const header = element("header", "site-dialog-header changelog-header");
const headingGroup = element("div", "site-dialog-heading");
const title = element("h2", "", "Changelog");
title.id = "site-changelog-title";
const intro = element(
"p",
"site-dialog-intro",
"Основные изменения сайта по версиям.",
);
headingGroup.append(title, intro);
const close = element("button", "site-dialog-close", "×");
close.type = "button";
close.dataset.dialogClose = "";
close.setAttribute("aria-label", "Закрыть историю версий");
header.append(headingGroup, close);
content = element("div", "changelog-content");
content.setAttribute("aria-live", "polite");
const loadingText = element("p", "changelog-state", "История версий загружается…");
content.append(loadingText);
panel.append(header, content);
dialog.append(panel);
ui.bindDialog(dialog);
document.body.append(dialog);
return dialog;
};
const kindLabel = {
current: "Текущая",
stable: "Стабильная",
rc: "RC",
dev: "DEV",
};
const validEntry = (entry) =>
entry &&
typeof entry.version === "string" &&
typeof entry.title === "string" &&
typeof entry.summary === "string";
const render = (data) => {
if (!content) return;
content.textContent = "";
const groups = Array.isArray(data?.groups) ? data.groups : [];
if (!groups.length) throw new Error("В истории нет версий");
const overview = element("div", "changelog-overview");
const current = element("strong", "changelog-current", `Текущая сборка: ${data.current || "не указана"}`);
overview.append(current);
if (typeof data.updated === "string") {
const updated = element("span", "changelog-updated");
const time = document.createElement("time");
time.dateTime = data.updated;
time.textContent = `Обновлено ${data.updated}`;
updated.append(time);
overview.append(updated);
}
content.append(overview);
groups.forEach((group, index) => {
const entries = Array.isArray(group.entries) ? group.entries.filter(validEntry) : [];
if (!entries.length) return;
const section = element("details", "changelog-group");
section.open = index === 0;
const heading = element("summary", "changelog-group-heading");
const series = element("span", "changelog-series", group.series || "Версии");
const name = element("h3", "", group.title || "Обновления");
heading.append(series, name);
const list = element("ol", "changelog-list");
entries.forEach((entry) => {
const item = element("li", "changelog-entry");
if (entry.version === data.current || entry.kind === "current") {
item.classList.add("is-current");
}
const top = element("div", "changelog-entry-top");
const version = element("code", "changelog-version", entry.version);
const badge = element(
"span",
`changelog-kind changelog-kind-${entry.kind || "dev"}`,
kindLabel[entry.kind || "dev"] || "Версия",
);
top.append(version, badge);
const entryTitle = element("strong", "changelog-entry-title", entry.title);
const summary = element("p", "changelog-entry-summary", entry.summary);
item.append(top, entryTitle, summary);
if (typeof entry.date === "string") {
const date = element("time", "changelog-entry-date", entry.date);
date.dateTime = entry.date;
item.append(date);
}
list.append(item);
});
section.append(heading, list);
content.append(section);
});
};
const renderError = () => {
if (!content) return;
content.textContent = "";
const box = element("div", "changelog-state changelog-state-error");
const title = element("strong", "", "Не удалось загрузить историю версий.");
const text = element(
"p",
"",
"Текущая версия указана в футере. Проверьте соединение и откройте окно ещё раз.",
);
const retry = element("button", "button button-secondary", "Повторить");
retry.type = "button";
retry.addEventListener("click", load);
box.append(title, text, retry);
content.append(box);
};
async function load() {
if (loaded || loading) return;
loading = true;
if (content) {
content.textContent = "";
content.append(element("p", "changelog-state", "История версий загружается…"));
}
try {
const data = await ui.fetchJson("/assets/data/changelog.json");
render(data);
loaded = true;
} catch (error) {
console.warn("[Pliestt] Changelog недоступен.", error);
renderError();
} finally {
loading = false;
}
}
const open = (trigger) => {
ui.openDialog(createDialog(), trigger);
load();
};
document.querySelectorAll("[data-changelog-open]").forEach((trigger) => {
trigger.setAttribute("aria-haspopup", "dialog");
trigger.setAttribute("aria-controls", "site-changelog");
});
window.PliesttChangelog = Object.freeze({ open });
})();
