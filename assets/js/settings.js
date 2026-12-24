(() => {
"use strict";
const ensureRemainingUiStyle = () => {
if (document.querySelector("link[data-remaining-ui-style]")) return;
const link = document.createElement("link");
link.rel = "stylesheet";
link.href = "/assets/css/remaining-ui-070.css?v=0.8.4.2&rev=20261202";
link.dataset.remainingUiStyle = "";
document.head.append(link);
};
ensureRemainingUiStyle();
try {
const preferences = window.PliesttPreferences;
const ui = window.PliesttUI;
if (!preferences || !ui || document.getElementById("site-settings")) return;
let state = preferences.current();
const controls = new Map();
const armedButtons = new WeakMap();
const dialog = document.createElement("dialog");
dialog.className = "settings-dialog";
dialog.id = "site-settings";
dialog.setAttribute("aria-labelledby", "site-settings-title");
const panel = document.createElement("div");
panel.className = "settings-panel";
const header = document.createElement("header");
header.className = "settings-header";
const headingGroup = document.createElement("div");
const title = document.createElement("h2");
title.id = "site-settings-title";
title.textContent = "Настройки";
headingGroup.append(title);
const closeIcon = document.createElement("button");
closeIcon.className = "settings-close";
closeIcon.type = "button";
closeIcon.dataset.dialogClose = "";
closeIcon.setAttribute("aria-label", "Закрыть настройки");
closeIcon.textContent = "×";
header.append(headingGroup, closeIcon);
const content = document.createElement("div");
content.className = "settings-content";
const status = document.createElement("p");
status.className = "settings-status";
status.setAttribute("aria-live", "polite");
status.textContent = "Изменения применяются сразу.";
const groups = [
{
id: "interface",
title: "Интерфейс",
description: "Общий вид, анимации и размер текста.",
fields: [
{
key: "motion",
title: "Анимации",
description: "Управляет появлением элементов и плавной прокруткой.",
options: [
["system", "Как в системе"],
["full", "Полные"],
["reduced", "Минимальные"],
],
},
{
key: "effects",
title: "Фоновое оформление",
description: "Свечение и декоративная текстура страниц.",
options: [
["on", "Включено"],
["off", "Отключено"],
],
},
{
key: "text",
title: "Размер текста",
description: "Увеличивает основной текст без масштабирования браузера.",
options: [
["normal", "Стандартный"],
["large", "Увеличенный"],
],
},
],
},
{
id: "reading",
title: "Чтение и навигация",
description: "Инструменты длинных страниц и статей Wiki.",
fields: [
{
key: "reading",
title: "Ширина статей Wiki",
description: "Расширяет область чтения на больших экранах.",
options: [
["normal", "Стандартная"],
["wide", "Широкая"],
],
},
{
key: "progress",
title: "Прогресс чтения",
description: "Тонкая полоса сверху только на длинных страницах.",
options: [
["on", "Показывать"],
["off", "Скрыть"],
],
},
{
key: "backToTop",
title: "Возврат наверх",
description: "Показывает кнопку после значительной прокрутки.",
options: [
["on", "Показывать"],
["off", "Скрыть"],
],
},
{
key: "resume",
title: "Сохранение позиции Wiki",
description: "Запоминает место в статье и показывает плашку «Позиция сохранена». По умолчанию отключено.",
options: [
["on", "Включено"],
["off", "Отключено"],
],
},
{
key: "sectionTools",
title: "Инструменты разделов Wiki",
description: "Активное оглавление и копирование ссылок на заголовки.",
options: [
["on", "Включены"],
["off", "Отключены"],
],
},
],
},
];
const syncControls = () => {
controls.forEach((control, key) => {
control.value = state[key];
});
};
const createField = (definition) => {
const field = document.createElement("label");
field.className = "settings-field";
const copy = document.createElement("span");
copy.className = "settings-field-copy";
const strong = document.createElement("strong");
strong.textContent = definition.title;
const small = document.createElement("small");
small.textContent = definition.description;
copy.append(strong, small);
const select = document.createElement("select");
select.name = definition.key;
select.setAttribute("aria-label", definition.title);
definition.options.forEach(([value, label]) => {
const option = document.createElement("option");
option.value = value;
option.textContent = label;
select.append(option);
});
select.value = state[definition.key];
select.addEventListener("change", () => {
state = preferences.save({ ...state, [definition.key]: select.value });
if (state.motion === "reduced") {
document.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible"));
}
status.textContent = `${definition.title}: ${select.selectedOptions[0]?.textContent || "сохранено"}.`;
});
controls.set(definition.key, select);
field.append(copy, select);
return field;
};
groups.forEach((group) => {
const section = document.createElement("section");
section.className = "settings-section";
section.setAttribute("aria-labelledby", `settings-${group.id}-title`);
const sectionHeader = document.createElement("header");
sectionHeader.className = "settings-section-header";
const sectionTitle = document.createElement("h3");
sectionTitle.id = `settings-${group.id}-title`;
sectionTitle.textContent = group.title;
sectionHeader.append(sectionTitle);
const fields = document.createElement("div");
fields.className = "settings-fields";
group.fields.forEach((definition) => fields.append(createField(definition)));
section.append(sectionHeader, fields);
content.append(section);
});
const dataSection = document.createElement("section");
dataSection.className = "settings-section settings-data-section";
dataSection.setAttribute("aria-labelledby", "settings-data-title");
const dataHeader = document.createElement("header");
dataHeader.className = "settings-section-header";
const dataTitle = document.createElement("h3");
dataTitle.id = "settings-data-title";
dataTitle.textContent = "Локальные данные";
dataHeader.append(dataTitle);
const dataSummary = document.createElement("p");
dataSummary.className = "settings-data-summary";
const dataActions = document.createElement("div");
dataActions.className = "settings-data-actions settings-data-actions-compact";
const readingClear = document.createElement("button");
readingClear.type = "button";
readingClear.className = "button button-ghost";
readingClear.textContent = "Очистить позиции чтения";
const clearAll = document.createElement("button");
clearAll.type = "button";
clearAll.className = "button button-ghost settings-danger";
clearAll.textContent = "Удалить все локальные данные";
dataActions.append(readingClear, clearAll);
const transfer = document.createElement("details");
transfer.className = "settings-transfer";
const transferSummary = document.createElement("summary");
transferSummary.textContent = "Резервная копия настроек";
const transferBody = document.createElement("div");
transferBody.className = "settings-transfer-body";
const transferIntro = document.createElement("p");
transferIntro.textContent =
"Скопируйте JSON для переноса параметров между браузерами. Позиции чтения в копию не входят.";
const transferField = document.createElement("textarea");
transferField.rows = 7;
transferField.maxLength = 16384;
transferField.autocomplete = "off";
transferField.spellcheck = false;
transferField.setAttribute("aria-label", "Резервная копия настроек в формате JSON");
transferField.placeholder = "Создайте резервную копию или вставьте JSON для импорта.";
const transferActions = document.createElement("div");
transferActions.className = "settings-transfer-actions";
const exportButton = document.createElement("button");
exportButton.type = "button";
exportButton.className = "button button-secondary";
exportButton.textContent = "Создать и скопировать";
const importButton = document.createElement("button");
importButton.type = "button";
importButton.className = "button button-ghost";
importButton.textContent = "Применить из JSON";
transferActions.append(exportButton, importButton);
transferBody.append(transferIntro, transferField, transferActions);
transfer.append(transferSummary, transferBody);
dataSection.append(dataHeader, dataSummary, dataActions, transfer);
content.append(dataSection);
const actions = document.createElement("div");
actions.className = "settings-actions";
const reset = document.createElement("button");
reset.className = "button button-ghost settings-reset";
reset.type = "button";
reset.textContent = "Сбросить настройки";
const done = document.createElement("button");
done.className = "button button-primary settings-done";
done.type = "button";
done.textContent = "Готово";
actions.append(reset, done);
const scroll = document.createElement('div');
scroll.className = 'settings-scroll';
scroll.append(content);
panel.append(header, scroll, status, actions);
dialog.append(panel);
const readingApi = () => window.PliesttReading;
const eggsApi = () => window.PliesttEasterEggs;
const refreshDataSummary = () => {
const positions = Number(readingApi()?.count?.() || 0);
dataSummary.textContent = positions
? `Сохранено позиций чтения: ${positions}.`
: "Сохранённых позиций чтения нет.";
readingClear.disabled = positions === 0;
};
const copyText = async (text) => {
if (navigator.clipboard?.writeText && window.isSecureContext) {
await navigator.clipboard.writeText(text);
return true;
}
transferField.focus();
transferField.select();
return document.execCommand("copy");
};
const armAction = (button, prompt, action) => {
const armed = armedButtons.get(button);
if (armed) {
window.clearTimeout(armed.timer);
armedButtons.delete(button);
button.textContent = armed.label;
action();
return;
}
const label = button.textContent;
button.textContent = prompt;
status.textContent = "Подтвердите действие повторным нажатием.";
const timer = window.setTimeout(() => {
armedButtons.delete(button);
button.textContent = label;
}, 4500);
armedButtons.set(button, { label, timer });
};
const resetArmedButtons = () => {
[readingClear, clearAll, reset].forEach((button) => {
const armed = armedButtons.get(button);
if (!armed) return;
window.clearTimeout(armed.timer);
button.textContent = armed.label;
armedButtons.delete(button);
});
};
const openDialog = (trigger = document.activeElement) => {
state = preferences.current();
syncControls();
refreshDataSummary();
resetArmedButtons();
transferField.value = "";
transfer.open = false;
status.textContent = "Изменения применяются сразу.";
document.body.classList.add("settings-open");
const mobileMenuButton = document.querySelector(".menu-button");
const focusTarget =
trigger instanceof Element &&
trigger.closest(".main-nav") &&
window.matchMedia("(max-width: 860px)").matches
? mobileMenuButton
: trigger;
ui.openDialog(dialog, focusTarget);
};
const closeDialog = () => {
resetArmedButtons();
document.body.classList.remove("settings-open");
ui.closeDialog(dialog);
};
done.addEventListener("click", closeDialog);
reset.addEventListener("click", () => {
armAction(reset, "Нажмите ещё раз", () => {
state = preferences.reset();
syncControls();
status.textContent = "Настройки возвращены к стандартным значениям.";
});
});
readingClear.addEventListener("click", () => {
armAction(readingClear, "Нажмите ещё раз", () => {
readingApi()?.clear?.();
refreshDataSummary();
status.textContent = "Позиции чтения удалены.";
});
});
clearAll.addEventListener("click", () => {
armAction(clearAll, "Подтвердить удаление", () => {
state = preferences.reset();
readingApi()?.clear?.();
eggsApi()?.reset?.();
syncControls();
transferField.value = "";
refreshDataSummary();
status.textContent = "Все локальные данные сайта удалены.";
});
});
exportButton.addEventListener("click", async () => {
const value = JSON.stringify(preferences.export(), null, 2);
transferField.value = value;
try {
const copied = await copyText(value);
status.textContent = copied
? "Резервная копия создана и скопирована."
: "Резервная копия создана. Скопируйте её вручную.";
} catch {
status.textContent = "Резервная копия создана. Скопируйте её вручную.";
}
});
importButton.addEventListener("click", () => {
try {
const raw = transferField.value.trim();
if (!raw) throw new TypeError("поле пустое");
if (raw.length > 16384) throw new TypeError("файл настроек слишком большой");
const payload = JSON.parse(raw);
state = preferences.restore(payload);
syncControls();
status.textContent = "Настройки из резервной копии применены.";
} catch (error) {
status.textContent = `Не удалось применить JSON: ${error?.message || "неизвестная ошибка"}.`;
}
});
ui.bindDialog(dialog);
ui.on("dialog:close", ({ dialog: closedDialog }) => {
if (closedDialog === dialog) {
resetArmedButtons();
document.body.classList.remove("settings-open");
}
});
ui.on("reading:cleared", refreshDataSummary);
document.querySelectorAll("[data-site-action='settings.open']").forEach((trigger) => {
trigger.setAttribute("aria-haspopup", "dialog");
trigger.setAttribute("aria-controls", "site-settings");
});
document.body.append(dialog);
window.PliesttSettings = Object.freeze({
open: openDialog,
close: closeDialog,
toggle: (trigger = document.activeElement) => dialog.open ? closeDialog() : openDialog(trigger),
isOpen: () => dialog.open,
});
} catch (error) {
console.warn("[Pliestt] Панель настроек не запущена.", error);
}
})();
