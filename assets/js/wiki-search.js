(() => {
"use strict";
const normalizeText = (value) => (value || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();
const safeWikiUrl = (value) => {
if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\u0000-\u001f\u007f\\]/.test(value) || /%(?:0[0-9a-f]|1[0-9a-f]|7f|2f|5c)/i.test(value)) return null;
try {
const url = new URL(value, window.location.origin);
if (url.origin !== window.location.origin || !url.pathname.startsWith("/rid/wiki/") || url.username || url.password || url.search || (url.hash && !/^#[a-z0-9_-]+$/i.test(url.hash))) return null;
return `${url.pathname}${url.hash}`;
} catch { return null; }
};
const fetchJson = window.PliesttUI?.fetchJson;
if (typeof fetchJson !== "function") return;
const search = document.getElementById("wiki-search");
if (!search) return;
const category = document.getElementById("wiki-search-category");
const results = document.getElementById("wiki-search-results");
const status = document.getElementById("wiki-search-status");
const clear = document.querySelector("[data-wiki-search-clear]");
const typeLabel = { article: "Статья", section: "Раздел статьи", category: "Раздел", term: "Термин" };
const objectLabel = {
"geography-object":"Географический объект", "state":"Государство", "historical-period":"Исторический период",
    "god":"Божество", "character-index":"Указатель персонажей", "society":"Общество",
    "market":"Рынок", "historical-geography":"Историческая география", "material":"Материал",
region: "Регион", country: "Государство", species: "Вид", subspecies: "Подвид",
lineage: "Линия", person: "Персонаж", angel: "Ангел", organization: "Организация",
"magical-structure": "Магическая структура", index: "Хаб / индекс", system: "Системная статья",
concept: "Концепция", reference: "Справочник",
"artificial-life-state": "Форма искусственной жизни", "biology-system": "Биологическая система",
"dragon-family": "Семейство драконов", "dragon-order": "Отряд драконов",
"dragon-reference": "Биология драконов", "magic-system": "Магическая система",
"magical-construct": "Магическая конструкция", process: "Процесс", "soul-state": "Состояние души",
"taxonomic-class": "Класс животных", "taxonomy-index": "Систематика", technique: "Магическая техника",
};
let index = [];
let loading = false;
const parts=[null,null];
const scoreItem = (item, query) => {
const [title,aliases,keywords,description,categoryText,context]=item.normal;
let score = -1;
let reason = "";
let exact = false;
if (title === query) {
score = 100000;
reason = "Точное название";
exact = true;
} else if (aliases.includes(query)) {
score = 92000;
reason = "Точное альтернативное название";
exact = true;
} else if (title.startsWith(query)) {
score = 80000;
reason = "Название начинается с запроса";
} else if (title.includes(query)) {
score = 72000;
reason = "Совпадение в названии";
} else if (aliases.some((value) => value.startsWith(query))) {
score = 64000;
reason = "Совпадение в альтернативном названии";
} else if (aliases.some((value) => value.includes(query))) {
score = 59000;
reason = "Совпадение в альтернативном названии";
} else if (keywords.some((value) => value === query)) {
score = 50000;
reason = "Ключевое понятие";
} else if (keywords.some((value) => value.includes(query))) {
score = 44000;
reason = "Ключевое понятие";
} else if (context.includes(query) || categoryText.includes(query)) {
score = 35000;
reason = "Контекст объекта";
} else if (description.includes(query)) {
score = 25000;
reason = item.type === "section" ? "Найдено в разделе статьи" : "Найдено в описании";
}
if (score < 0) return null;
// Whole objects must beat fragments when the textual match is otherwise equal.
if (item.type === "article") score += 4000;
else if (item.type === "category") score += 2500;
else if (item.type === "term") score += 1200;
else if (item.type === "section") score -= 1500;
if (item.objectType === "index" || item.objectType === "region") score += 450;
score += Math.min(Number(item.contentChars || 0) / 1000, 40);
return { item, score, reason, exact };
};
const render = () => {
const query = normalizeText(search.value);
const selected = category?.value || "all";
if (clear) clear.hidden = !search.value;
results.textContent = "";
if (!query) {
results.hidden = true;
if (status) {
status.textContent=loading?"Индекс Wiki загружается.":"";
}
return;
}
const ranked = index
.filter((item) => selected === "all" || item.category === selected)
.map((item) => scoreItem(item, query))
.filter(Boolean)
.sort((a, b) => b.score - a.score || a.item.normal[0].localeCompare(b.item.normal[0],"ru"));
const filtered = ranked.slice(0, 12);
results.hidden = false;
if (!filtered.length) {
const empty = document.createElement("div");
empty.className = "wiki-search-empty";
empty.textContent = loading?"Идёт поиск…":index.length
? "Ничего не найдено. Попробуйте другое слово или раздел."
: "Индекс поиска временно недоступен. Используйте разделы Wiki.";
results.append(empty);
} else {
filtered.forEach((match, position) => {
const item = match.item;
const link = document.createElement("a");
link.className = `wiki-search-result${match.exact ? " is-exact" : ""}`;
link.href = item.url;
const small = document.createElement("small");
const kind = objectLabel[item.objectType] || typeLabel[item.type] || "Материал";
small.textContent = [match.exact ? "Точное совпадение" : match.reason, kind, item.context || item.categoryLabel || "Wiki"].filter(Boolean).join(" · ");
const strong = document.createElement("strong");
strong.textContent = item.title;
const text = document.createElement("p");
text.textContent = item.description || "";
const arrow = document.createElement("b");
arrow.setAttribute("aria-hidden", "true");
arrow.textContent = "→";
link.append(small, strong, text, arrow);
if (position === 0 && match.exact) link.setAttribute("data-search-primary", "true");
results.append(link);
});
}
if (status) {
const exactCount = ranked.filter((match) => match.exact).length;
status.textContent=loading?"Идёт поиск…":parts.includes(null)?"Индекс загружен не полностью. Повторите поиск.":`${exactCount ? `Точных совпадений: ${exactCount} · ` : ""}Найдено: ${ranked.length}${ranked.length > 12 ? " · показаны первые 12" : ""}`;
}
};
const decodeIndex = (data) => {
if(data?.v!==2||!Array.isArray(data.items))return [];
const categories = Array.isArray(data.categories) ? data.categories : [];
const objectTypes = Array.isArray(data.objectTypes) ? data.objectTypes : [];
const typeMap = { c: "category", a: "article", s: "section", t: "term" };
return data.items.map((row) => {
if (!Array.isArray(row) || row.length < 5) return null;
const categoryRow = categories[row[2]];
if (!Array.isArray(categoryRow) || categoryRow.length < 2) return null;
return {
type: typeMap[row[0]] || "article",
title: row[1] || "",
category: categoryRow[0] || "",
categoryLabel: categoryRow[1] || "",
url: row[3] || "",
description: row[4] || "",
aliases: Array.isArray(row[5]) ? row[5] : [],
keywords: Array.isArray(row[6]) ? row[6] : [],
context: typeof row[7] === "string" ? row[7] : "",
objectType: Number.isInteger(row[8]) ? (objectTypes[row[8]] || null) : null,
contentChars: Number(row[9]) || 0,
};
}).filter(Boolean);
};
async function prepareSearch(){
if(loading||!parts.includes(null))return;
loading=true;
render();
await Promise.all(["index","sections"].map(async(name,i)=>{
 if(parts[i])return;
 try{
  const rows=decodeIndex(await fetchJson("/rid/wiki/search-"+name+".json"));
  const data=rows.map(r=>({...r,url:safeWikiUrl(r.url)})).filter(r=>r.url);
  if(!data.length)return;
  for(const r of data){
   const n=normalizeText;
   r.normal=[n(r.title),r.aliases.map(n),r.keywords.map(n),n(r.description),n(r.categoryLabel),n(r.context)];
  }
  parts[i]=data;
  index=parts.flat().filter(Boolean);
  render();
 }catch{}
}));
loading=false;
render();
}
search.addEventListener("focus", prepareSearch);
search.addEventListener("pointerenter", prepareSearch, { once: true });
search.addEventListener("input",()=>{if(search.value)prepareSearch();render()});
category?.addEventListener("change", () => { prepareSearch(); render(); });
clear?.addEventListener("click", () => {
search.value = "";
render();
search.focus();
});
search.addEventListener("keydown", (event) => {
if (event.key !== "Escape") return;
search.value = "";
render();
search.blur();
});
document.addEventListener("keydown", (event) => {
const tag = document.activeElement?.tagName;
if (
event.key === "/" &&
!event.ctrlKey &&
!event.metaKey &&
!event.altKey &&
tag !== "INPUT" &&
tag !== "TEXTAREA"
) {
event.preventDefault();
prepareSearch();
search.focus();
search.scrollIntoView({block:"center"});
}
});
render();
})();
