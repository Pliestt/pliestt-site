import extras from "./settings-effects.js?v=1.0.0";
(() => {
"use strict";
const make=tag=>document.createElement(tag);
const ensureRemainingUiStyle=() => {
const current=document.querySelector("link[data-remaining-ui-style]");
if(current)return current;
const link=make("link");
link.rel = "stylesheet";
link.href = "/assets/css/remaining-ui-070.css?v=1.0.0&rev=20261202";
link.dataset.remainingUiStyle = "";
document.head.append(link);
return link;
};
const sheet=ensureRemainingUiStyle();
const styled=sheet.sheet?null:new Promise(done=>sheet.onload=sheet.onerror=done);
try {
const preferences=window.PliesttPreferences;
const ui=window.PliesttUI;
if (!preferences || !ui || document.getElementById("site-settings")) return;
let state=preferences.current();
const controls=new Map();
const armedButtons=new WeakMap();
const dialog=make("dialog");
dialog.className = "settings-dialog";
dialog.id = "site-settings";
dialog.setAttribute("aria-labelledby", "site-settings-title");
const panel=make("div");
panel.className = "settings-panel";
const header=make("header");
header.className = "settings-header";
const headingGroup=make("div");
const title=make("h2");
title.id = "site-settings-title";
title.textContent = "Настройки";
headingGroup.append(title);
const closeIcon=make("button");
closeIcon.className = "settings-close";
closeIcon.type = "button";
closeIcon.dataset.dialogClose = "";
closeIcon.setAttribute("aria-label", "Закрыть настройки");
closeIcon.textContent = "×";
header.append(headingGroup, closeIcon);
const content=make("div");
content.className = "settings-content";
const status=make("p");
status.className = "settings-status";
status.setAttribute("aria-live", "polite");
status.textContent = "Изменения применяются сразу.";
const groups=[
{
id: "interface",
title: "Интерфейс",
fields: [
{
key:"focusRings",title:"Выделение при навигации с Tab",description:"Показывать рамку клавиатурного фокуса.",
options:[["on","Включено"],["off","Выключено"]]
},{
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
key: "text",
title: "Размер текста",
description: "Меняет размер текста на всех страницах.",
options: [
["small", "Уменьшенный"],
["normal", "Стандартный"],
["large", "Увеличенный"],
],
},
],
},
{
id: "fonts",
title: "Шрифты",
fields: [
["pageFont", "Страницы сайта", "Все разделы, кроме книг и Wiki."],
["bookFont", "Книги", "Книжные проекты и главы."],
["wikiFont", "Rid Wiki", "Разделы и статьи энциклопедии."],
].map(([key, title, description]) => ({
key, title, description,
options: [
["default", "По умолчанию"],
["sans", "Без засечек"],
["serif", "С засечками"],
["dyslexic", "Для дислексии"],
],
})),
},
{
id: "reading",
title: "Чтение",

fields: [
{
key: "reading",
title: "Ширина текста",
description: "Для глав и статей на больших экранах.",
options: [
["narrow", "Узкая"],
["normal", "Стандартная"],
["wide", "Широкая"],
],
},
{
key:"bookPanel",title:"Панель чтения в книгах",description:"В главах книг.",
options:[["on","Показывать"],["off","Скрыть"]]
},{
key:"wikiPanel",title:"Панель чтения в Rid Wiki",description:"В статьях Wiki.",
options:[["on","Показывать"],["off","Скрыть"]]
},{
key:"reader",title:"Режим чтения",description:"Убирает лишние панели в главах и статьях.",
options:[["off","Обычный"],["on","Чтение"]]
},{
key:"readSize",title:"Размер при чтении",description:"Дополняет общий размер текста.",
options:[["small","Меньше"],["normal","Обычный"],["large","Крупнее"],["xl","Очень крупный"]]
},{
key:"leading",title:"Межстрочный интервал",description:"В книгах и статьях Wiki.",
options:[["compact","Плотный"],["normal","Обычный"],["airy","Свободный"]]
},{
key:"resume",title:"Сохранение позиции Wiki и книг",description:"Запоминать позицию в каждой главе и статье.",
options:[["on","Включено"],["off","Выключено"]]
}]},
{id:"navigation",title:"Навигация",fields:[{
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
...extras
];
const sections=new Map();
function syncControls(target){
 const open=state.sections.split(",");
 for(const [id,item] of sections){
  item.show(open.includes(id)||id===target);
  content.append(item.section);
 }
 if(sections.has(target))content.prepend(sections.get(target).section);
controls.forEach((control, key) => {
control.value = state[key];
});
};
const createField=(definition) => {
const field=make("label");
field.className = "settings-field";
const copy=make("span");
copy.className = "settings-field-copy";
const strong=make("strong");
strong.textContent = definition.title;
const small=make("small");
small.textContent = definition.description;
copy.append(strong, small);
const select=make("select");
if ("HTMLSelectedContentElement" in window) {
const button=make("button");
button.type = "button";
button.append(make("selectedcontent"));
select.append(button);
}
select.name = definition.key;
select.setAttribute("aria-label", definition.title);
definition.options.forEach(([value, label]) => {
const option=make("option");
option.value = value;
option.textContent = label;
select.append(option);
});
select.value = state[definition.key];
select.addEventListener("change", () => {
const apply=()=>{state=preferences.save({...preferences.current(),[definition.key]:select.value})};
if(definition.key==="reader"&&window.PliesttReader)window.PliesttReader.change(apply);
else apply();
if (state.motion === "reduced") {
document.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible"));
}
status.textContent = `${definition.title}: ${select.selectedOptions[0]?.textContent || "сохранено"}.`;
});
controls.set(definition.key, select);
field.append(copy, select);
return field;
};
function add(id,title,fields){
 const section=make("section"),button=make("button"),drawer=make("div");
 section.className="settings-section";
 button.className="settings-section-header";
 button.type="button";
 drawer.id="settings-"+id;
 button.id=drawer.id+"-title";
 button.textContent=title;
 button.setAttribute("aria-controls",drawer.id);
 section.setAttribute("aria-labelledby",button.id);
 drawer.className="settings-drawer";
 drawer.append(fields);
 section.append(button,drawer);
 function show(on){
  button.setAttribute("aria-expanded",on);
  drawer.inert=!on;
 }
 sections.set(id,{section,show});
 button.onclick=()=>{
  const p=preferences.current(),ids=new Set(p.sections.split(",").filter(k=>sections.has(k)));
  const on=drawer.inert;
  show(on);
  if(on)ids.add(id);else ids.delete(id);
  state=preferences.save({...p,sections:[...ids].join(",")});
 };
}
for(const group of groups){
 const fields=make("div");
 fields.className="settings-fields";
 fields.append(...group.fields.map(createField));
 add(group.id,group.title,fields);
}
const dataSection=make("div");
dataSection.className="settings-local";
const dataSummary=make("p");
dataSummary.className = "settings-data-summary";
const dataActions=make("div");
dataActions.className = "settings-data-actions settings-data-actions-compact";
const readingClear=make("button");
readingClear.type = "button";
readingClear.className = "button button-ghost";
readingClear.textContent = "Очистить позиции чтения";
const clearAll=make("button");
clearAll.type = "button";
clearAll.className = "button button-ghost settings-danger";
clearAll.textContent = "Удалить все локальные данные";
const marks=make("button");
marks.hidden=!window.PliesttReading;
marks.className="button button-secondary";
marks.textContent="Мои закладки";
marks.addEventListener("click",()=>readingApi()?.open(marks));
dataActions.append(marks,readingClear,clearAll);
const transfer=make("div");
transfer.className = "settings-transfer";
const transferSummary=make("h3");
transferSummary.textContent = "Резервная копия настроек";
const transferIntro=make("p");
transferIntro.textContent =
"Скопируйте JSON для переноса параметров между браузерами. Позиции и закладки в копию не входят.";
const transferField=make("textarea");
transferField.rows = 7;
transferField.maxLength = 16384;
transferField.autocomplete = "off";
transferField.spellcheck = false;
transferField.setAttribute("aria-label", "Резервная копия настроек в формате JSON");
transferField.placeholder = "Создайте резервную копию или вставьте JSON для импорта.";
const transferActions=make("div");
transferActions.className = "settings-transfer-actions";
const exportButton=make("button");
exportButton.type = "button";
exportButton.className = "button button-secondary";
exportButton.textContent = "Создать и скопировать";
const importButton=make("button");
importButton.type = "button";
importButton.className = "button button-ghost";
importButton.textContent = "Применить из JSON";
transferActions.append(exportButton, importButton);
transfer.append(transferSummary,transferIntro,transferField,transferActions);
dataSection.append(dataSummary,dataActions,transfer);
add("data","Локальные данные",dataSection);
const actions=make("div");
actions.className = "settings-actions";
const reset=make("button");
reset.className = "button button-ghost settings-reset";
reset.type = "button";
reset.textContent = "Сбросить настройки";
const done=make("button");
done.className = "button button-primary settings-done";
done.type = "button";
done.textContent = "Готово";
actions.append(reset, done);
const scroll=make('div');
scroll.className = 'settings-scroll';
scroll.append(content);
panel.append(header, scroll, status, actions);
dialog.append(panel);
const readingApi=() => window.PliesttReading;
const eggsApi=() => window.PliesttEasterEggs;
const refreshDataSummary=() => {
const positions=Number(readingApi()?.count?.() || 0);
dataSummary.textContent = positions
? `Сохранено позиций чтения: ${positions}.`
: "Сохранённых позиций чтения нет.";
readingClear.disabled = positions === 0;
};
const copyText=async (text) => {
if (navigator.clipboard?.writeText && window.isSecureContext) {
await navigator.clipboard.writeText(text);
return true;
}
transferField.focus();
transferField.select();
return document.execCommand("copy");
};
const armAction=(button, prompt, action) => {
const armed=armedButtons.get(button);
if (armed) {
window.clearTimeout(armed.timer);
armedButtons.delete(button);
button.textContent = armed.label;
action();
return;
}
const label=button.textContent;
button.textContent = prompt;
status.textContent = "Подтвердите действие повторным нажатием.";
const timer=window.setTimeout(() => {
armedButtons.delete(button);
button.textContent = label;
}, 4500);
armedButtons.set(button, { label, timer });
};
const resetArmedButtons=() => {
[readingClear, clearAll, reset].forEach((button) => {
const armed=armedButtons.get(button);
if (!armed) return;
window.clearTimeout(armed.timer);
button.textContent = armed.label;
armedButtons.delete(button);
});
};
const openDialog=async (trigger = document.activeElement,section) => {
if(styled)await styled;
preferences.season();
state = preferences.current();
syncControls(section);
refreshDataSummary();
resetArmedButtons();
transferField.value = "";
status.textContent = "Изменения применяются сразу.";
document.body.classList.add("settings-open");
const mobileMenuButton=document.querySelector(".menu-button");
const focusTarget =
trigger instanceof Element &&
trigger.closest(".main-nav") &&
window.matchMedia("(max-width: 860px)").matches
? mobileMenuButton
: trigger;
ui.openDialog(dialog,focusTarget);
scroll.scrollTop=0;
};
const closeDialog=() => {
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
if(readingApi()?.clear()===false){status.textContent="Хранилище недоступно.";return}
refreshDataSummary();
status.textContent = "Позиции чтения удалены.";
});
});
clearAll.addEventListener("click", () => {
armAction(clearAll, "Подтвердить удаление", async () => {
state = preferences.reset();
const cleared=readingApi()?.clear(true);
eggsApi()?.reset?.();
syncControls();
transferField.value = "";
refreshDataSummary();
try{
 if("caches" in window&&await caches.has("pliestt-reader-v1"))await (await window.PliesttActions.load("/assets/js/offline.js")).clear();
 status.textContent=cleared===false?"Удалены не все данные.":"Локальные данные удалены.";
}catch{status.textContent="Не удалось очистить офлайн-библиотеку."}
});
});
exportButton.addEventListener("click", async () => {
const value=JSON.stringify(preferences.export(), null, 2);
transferField.value = value;
try {
const copied=await copyText(value);
status.textContent = copied
? "Резервная копия создана и скопирована."
: "Резервная копия создана. Скопируйте её вручную.";
} catch {
status.textContent = "Резервная копия создана. Скопируйте её вручную.";
}
});
importButton.addEventListener("click", () => {
try {
const raw=transferField.value.trim();
if (!raw) throw new TypeError("поле пустое");
if (raw.length > 16384) throw new TypeError("файл настроек слишком большой");
const payload=JSON.parse(raw);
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
