(() => {
"use strict";
const safely = (name, initializer) => {
try {
initializer();
} catch (error) {
console.warn(`[Pliestt] ${name} не запущен.`, error);
}
};
const normalizeText = (value) =>
(value || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();
const safeWikiUrl = (value) => {
if (
typeof value !== "string" ||
!value.startsWith("/") ||
value.startsWith("//") ||
/[\u0000-\u001f\u007f\\]/.test(value) ||
/%(?:0[0-9a-f]|1[0-9a-f]|7f|2f|5c)/i.test(value)
) {
return null;
}
try {
const url = new URL(value, window.location.origin);
if (
url.origin !== window.location.origin ||
!url.pathname.startsWith("/rid/wiki/") ||
url.username ||
url.password ||
url.search ||
(url.hash && !/^#[a-z0-9_-]+$/i.test(url.hash))
) {
return null;
}
return `${url.pathname}${url.hash}`;
} catch {
return null;
}
};
const fetchJson = window.PliesttUI?.fetchJson;
safely("главное меню", () => {
const button = document.querySelector(".menu-button");
const nav = document.getElementById("main-nav");
if (!button || !nav) return;
const label = button.querySelector(".sr-only");
const isOpen = () => button.getAttribute("aria-expanded") === "true";
const closeMenu = (restoreFocus = false) => {
button.setAttribute("aria-expanded", "false");
document.body.classList.remove("menu-open");
if (label) label.textContent = "Открыть меню";
if (restoreFocus) button.focus({ preventScroll: true });
};
const openMenu = () => {
button.setAttribute("aria-expanded", "true");
document.body.classList.add("menu-open");
if (label) label.textContent = "Закрыть меню";
};
button.addEventListener("click", () => (isOpen() ? closeMenu() : openMenu()));
nav.addEventListener("click", (event) => {
if (event.target instanceof Element && event.target.closest("a,button")) closeMenu();
});
document.addEventListener("click", (event) => {
if (!isOpen() || !(event.target instanceof Node)) return;
if (!nav.contains(event.target) && !button.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event) => {
if (event.key === "Escape" && isOpen()) {
event.preventDefault();
closeMenu(true);
}
});
window.addEventListener("resize", () => {
if (window.innerWidth > 860) closeMenu();
});
window.addEventListener("pageshow", () => closeMenu());
});
safely("анимации появления", () => {
const reveals = [...document.querySelectorAll(".reveal")];
if (!reveals.length) return;
const motionPreference = document.documentElement.dataset.motion || "system";
const reducedMotion =
motionPreference === "reduced" ||
(motionPreference === "system" &&
window.matchMedia("(prefers-reduced-motion: reduce)").matches);
if (reducedMotion || !("IntersectionObserver" in window)) {
reveals.forEach((item) => item.classList.add("is-visible"));
return;
}
document.documentElement.classList.add("reveal-ready");
const observer = new IntersectionObserver(
(entries) => {
entries.forEach((entry) => {
if (!entry.isIntersecting) return;
entry.target.classList.add("is-visible");
observer.unobserve(entry.target);
});
},
{ rootMargin: "0px 0px -8%", threshold: 0.08 },
);
reveals.forEach((item) => observer.observe(item));
});
safely("поиск официальных ссылок", () => {
const search = document.getElementById("links-search");
if (!search) return;
const cards = [...document.querySelectorAll("[data-link-card]")];
const sections = [...document.querySelectorAll("[data-link-section]")];
const empty = document.querySelector("[data-links-empty]");
const status = document.getElementById("links-search-status");
const clear = document.querySelector(".links-search-clear");
const apply = () => {
const query = normalizeText(search.value);
let visible = 0;
cards.forEach((card) => {
const match =
!query || normalizeText(card.dataset.search || card.textContent).includes(query);
card.hidden = !match;
if (match) visible += 1;
});
sections.forEach((section) => {
section.hidden = !section.querySelector("[data-link-card]:not([hidden])");
});
if (empty) empty.hidden = visible !== 0;
if (status) {
status.textContent = query
? `Найдено ссылок: ${visible}`
: "Поиск работает по названию, адресу и назначению.";
}
if (clear) clear.hidden = !query;
};
search.addEventListener("input", apply);
search.addEventListener("keydown", (event) => {
if (event.key !== "Escape") return;
search.value = "";
apply();
search.blur();
});
clear?.addEventListener("click", () => {
search.value = "";
apply();
search.focus();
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
search.focus();
}
});
apply();
});
safely("поиск терминов", () => {
const search = document.getElementById("wiki-glossary-search");
if (!search) return;
const items = [...document.querySelectorAll("[data-glossary-item]")];
const count = document.getElementById("wiki-glossary-count");
const apply = () => {
const query = normalizeText(search.value);
let visible = 0;
items.forEach((item) => {
const match =
!query || normalizeText(item.dataset.search || item.textContent).includes(query);
item.hidden = !match;
if (match) visible += 1;
});
if (count) count.textContent = `Показано терминов: ${visible}`;
};
search.addEventListener("input", apply);
apply();
});
safely("контактный email", () => {
document.querySelectorAll("[data-contact-email]").forEach((link) => {
const user = link.dataset.contactUser;
const domain = link.dataset.contactDomain;
const label = link.querySelector("[data-contact-email-label]");
if (!user || !domain || !label) return;
const address = `${user}@${domain}`;
label.textContent = address;
link.href = `mailto:${address}`;
});
});
safely("мобильная навигация Wiki", () => {
document.querySelectorAll(".wiki-nav-mobile details").forEach((details) => {
const summary = details.querySelector("summary");
const panel = details.querySelector(".wiki-nav-mobile-grid");
if (!summary || !panel) return;
let animation = null;
let expanded = details.open;
const cancel = () => {
if (!animation) return;
animation.onfinish = null;
animation.cancel();
animation = null;
};
const finish = () => {
details.open = expanded;
details.classList.remove("is-closing");
cancel();
};
const setOpen = (next, animate = true) => {
const style = details.open ? getComputedStyle(panel) : null;
const from = style ? { opacity: style.opacity, transform: style.transform } : { opacity: 0, transform: "translateY(-6px)" };
expanded = next;
cancel();
const preference = document.documentElement.dataset.motion || "system";
const reduced = preference === "reduced" || (preference === "system" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
if (!animate || reduced || typeof panel.animate !== "function") { finish(); return; }
details.open = true;
details.classList.toggle("is-closing", !next);
animation = panel.animate([from, { opacity: next ? 1 : 0, transform: next ? "translateY(0)" : "translateY(-6px)" }], { duration: 180, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
animation.onfinish = finish;
};
summary.addEventListener("click", (event) => { event.preventDefault(); setOpen(!expanded); });
document.addEventListener("click", (event) => {
if (expanded && !details.contains(event.target)) setOpen(false);
});
details.addEventListener("keydown", (event) => {
if (event.key !== "Escape" || !details.open) return;
event.preventDefault(); setOpen(false); summary.focus();
});
details.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false, false)));
});
});
})();
