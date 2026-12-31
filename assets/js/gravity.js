(() => {
"use strict";
const ui = window.PliesttUI;
if (!ui || window.PliesttGravity) return;
const SESSION_KEY = "pliestt.gravity.active";
const readMarker = () => {
try { return window.sessionStorage.getItem(SESSION_KEY); } catch { return null; }
};
const writeMarker = (value) => {
try {
if (value) window.sessionStorage.setItem(SESSION_KEY, "1");
else window.sessionStorage.removeItem(SESSION_KEY);
} catch {}
};
const selectors = [
".site-header .brand", ".main-nav > a", ".main-nav > button", ".header-cta", ".menu-button",
"main .media-hero-copy", "main .page-hero-copy", "main .pillar-card", "main .music-card",
"main .rid-card", "main .wiki-card", "main .link-card", "main .catalog-card",
"main .telegram-primary", "main .channel-card", "main .platform-card", "main .routing-row",
"main .media-end", "main .rid-final-links a", "main .error-code", "main .button",
"main h1", "main h2", "main h3", "main p", "main .eyebrow", "main .section-kicker",
".site-footer .footer-wordmark", ".site-footer .footer-column > *", ".site-footer .footer-donation",
".site-footer .footer-bottom > span", ".site-footer .footer-action", ".site-footer .site-version",
];
let session = null;
const stripClone = (root) => {
[root, ...root.querySelectorAll("*")].forEach((node) => {
node.removeAttribute?.("id");
node.removeAttribute?.("name");
node.removeAttribute?.("aria-controls");
node.removeAttribute?.("aria-labelledby");
node.removeAttribute?.("data-site-action");
node.removeAttribute?.("data-changelog-open");
});
root.setAttribute("aria-hidden", "true");
root.setAttribute("inert", "");
root.classList.add("gravity-placeholder");
return root;
};
const candidates = () => {
const maxWidth = Math.max(280, innerWidth - 24);
const maxHeight = Math.max(180, innerHeight * .58);
const eligible = [...document.querySelectorAll(selectors.join(","))]
.filter((node, index, array) => array.indexOf(node) === index)
.filter((node) => !node.closest("dialog,.gravity-controls,.gravity-layer"))
.filter((node) => {
const rect = node.getBoundingClientRect();
const style = getComputedStyle(node);
return style.visibility !== "hidden" && style.display !== "none"
&& rect.width > 12 && rect.height > 8
&& rect.width <= maxWidth && rect.height <= maxHeight
&& rect.bottom > -24 && rect.top < innerHeight + 24;
});
const roots = eligible.filter((node) => !eligible.some((other) => other !== node && other.contains(node)));
const limit = document.documentElement.dataset.motion === "reduced" ? 14 : 24;
if (roots.length <= limit) return roots;
const step = roots.length / limit;
return Array.from({ length: limit }, (_, index) => roots[Math.floor(index * step)]);
};
const stop = ({ preserveMarker = false } = {}) => {
if (!session) {
if (!preserveMarker) writeMarker(false);
return;
}
const { objects, frame, keydown, visibility, focus, resize, controls, layer, initialShake } = session;
cancelAnimationFrame(frame.value);
clearTimeout(initialShake.value);
document.removeEventListener("keydown", keydown, true);
document.removeEventListener("visibilitychange", visibility);
window.removeEventListener("focus", focus);
window.removeEventListener("resize", resize);
objects.forEach((object) => {
const { node, placeholder, style, pointerenter, pointerleave, pointerdown, pointerup } = object;
if (pointerenter) node.removeEventListener("pointerenter", pointerenter);
if (pointerleave) node.removeEventListener("pointerleave", pointerleave);
if (pointerdown) node.removeEventListener("pointerdown", pointerdown, true);
if (pointerup) node.removeEventListener("pointerup", pointerup, true);
clearTimeout(object.releaseTimer);
placeholder.before(node);
placeholder.remove();
if (style === null) node.removeAttribute("style");
else node.setAttribute("style", style);
node.classList.remove("gravity-real-object", "gravity-interactive-object");
});
controls.remove();
layer.remove();
document.body.classList.remove("gravity-active");
session = null;
if (!preserveMarker) writeMarker(false);
};
const start = () => {
stop({ preserveMarker: true });
document.querySelectorAll("dialog[open]").forEach((dialog) => ui.closeDialog(dialog, false));
const nodes = candidates();
if (!nodes.length) return false;
const reduced = document.documentElement.dataset.motion === "reduced";
const layer = document.createElement("div");
layer.className = "gravity-layer";
const controls = document.createElement("div");
controls.className = "gravity-controls";
controls.setAttribute("role", "group");
controls.setAttribute("aria-label", "Управление Gravity Mode");
const label = document.createElement("span");
label.textContent = "Gravity Mode";
const shakeButton = document.createElement("button");
shakeButton.type = "button";
shakeButton.className = "button button-secondary";
shakeButton.textContent = "Встряхнуть";
const resetButton = document.createElement("button");
resetButton.type = "button";
resetButton.className = "button button-primary";
resetButton.textContent = "Вернуть сайт";
controls.append(label, shakeButton, resetButton);
document.body.append(layer, controls);
document.body.classList.add("gravity-active");
const objects = nodes.map((node, index) => {
const rect = node.getBoundingClientRect();
const computed = getComputedStyle(node);
const placeholder = stripClone(node.cloneNode(true));
node.before(placeholder);
const interactive = node.matches("a,button,input,select,textarea,[role='button'],[tabindex]")
|| Boolean(node.querySelector("a,button,input,select,textarea,[role='button'],[tabindex]"));
const object = {
node, placeholder, interactive, frozen: false, sleeping: false, dirty: true, releaseTimer: 0,
x: rect.left, y: rect.top, width: rect.width, height: rect.height,
vx: (Math.random() - .5) * 3.2, vy: -1.2 - Math.random() * 2.4,
angle: 0, spin: reduced ? 0 : (Math.random() - .5) * .032,
style: node.getAttribute("style"),
};
layer.append(node);
node.classList.add("gravity-real-object");
if (interactive) node.classList.add("gravity-interactive-object");
Object.assign(node.style, {
position: "fixed", left: "0", top: "0", width: `${rect.width}px`, height: `${rect.height}px`,
maxWidth: "none", maxHeight: "none", margin: "0", boxSizing: "border-box",
display: computed.display === "inline" ? "inline-block" : computed.display,
transformOrigin: "center", transform: `translate3d(${rect.left}px,${rect.top}px,0)`,
transition: "none", willChange: "transform", zIndex: String(interactive ? 30 + index : 10 + index),
pointerEvents: "auto",
});
if (interactive) {
object.vx *= .42;
object.vy *= .5;
object.spin *= .3;
const freeze = () => {
clearTimeout(object.releaseTimer);
object.frozen = true;
object.sleeping = true;
object.vx = 0;
object.vy = 0;
object.spin = 0;
};
const release = () => {
clearTimeout(object.releaseTimer);
object.releaseTimer = window.setTimeout(() => { object.frozen = false; }, 500);
};
object.pointerenter = freeze;
object.pointerleave = release;
object.pointerdown = freeze;
object.pointerup = release;
node.addEventListener("pointerenter", freeze);
node.addEventListener("pointerleave", release);
node.addEventListener("pointerdown", freeze, true);
node.addEventListener("pointerup", release, true);
}
return object;
});
let area = null;
const updateBounds = () => {
const controlRect = controls.getBoundingClientRect();
area = {
left: 8,
right: innerWidth - 8,
top: Math.min(innerHeight * .28, controlRect.bottom + 8),
bottom: innerHeight - 8,
};
};
updateBounds();
const clampObject = (object) => {
const maxX = Math.max(area.left, area.right - object.width);
const maxY = Math.max(area.top, area.bottom - object.height);
const nextX = Math.max(area.left, Math.min(maxX, object.x));
const nextY = Math.max(area.top, Math.min(maxY, object.y));
if (nextX !== object.x || nextY !== object.y) object.dirty = true;
object.x = nextX;
object.y = nextY;
};
const frame = { value: 0, running: false };
const initialShake = { value: 0 };
let last = performance.now();
const schedule = () => {
if (frame.running || document.hidden || !session) return;
frame.running = true;
last = performance.now();
frame.value = requestAnimationFrame(tick);
};
const wake = (object) => {
object.sleeping = false;
object.dirty = true;
};
const shake = (strength = 1) => {
objects.forEach((object) => {
if (object.frozen) return;
wake(object);
object.vx = Math.max(-12, Math.min(12, object.vx + (Math.random() - .5) * 9 * strength));
object.vy = Math.max(-15, Math.min(9, object.vy - (3.5 + Math.random() * 6.5) * strength));
if (!reduced) object.spin = Math.max(-.085, Math.min(.085, object.spin + (Math.random() - .5) * .06));
});
schedule();
};
function tick(now) {
frame.running = false;
if (!session || document.hidden) return;
const delta = Math.min(2, Math.max(.35, (now - last) / 16.667));
last = now;
let moving = false;
objects.forEach((object) => {
if (!object.frozen && !object.sleeping) {
moving = true;
object.vy = Math.min(14, object.vy + (reduced ? .24 : .38) * delta);
object.vx = Math.max(-14, Math.min(14, object.vx));
object.x += object.vx * delta;
object.y += object.vy * delta;
object.angle += object.spin * delta;
const maxX = Math.max(area.left, area.right - object.width);
const maxY = Math.max(area.top, area.bottom - object.height);
if (object.x < area.left) { object.x = area.left; object.vx = Math.abs(object.vx) * .58; }
else if (object.x > maxX) { object.x = maxX; object.vx = -Math.abs(object.vx) * .58; }
if (object.y < area.top) { object.y = area.top; object.vy = Math.abs(object.vy) * .42; }
else if (object.y > maxY) {
object.y = maxY;
object.vy = -Math.abs(object.vy) * .4;
object.vx *= .95;
object.spin *= .91;
if (Math.abs(object.vy) < .4) object.vy = 0;
if (Math.abs(object.vx) < .08 && Math.abs(object.vy) < .08 && Math.abs(object.spin) < .002) {
object.vx = 0;
object.vy = 0;
object.spin = 0;
object.sleeping = true;
}
}
object.dirty = true;
}
if (object.dirty) {
object.node.style.transform = `translate3d(${object.x}px,${object.y}px,0) rotate(${object.angle}rad)`;
object.dirty = false;
}
});
if (moving && objects.some((object) => !object.frozen && !object.sleeping)) schedule();
}
const keydown = (event) => {
const typing = event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable='true']");
if (typing || document.querySelector("dialog[open]")) return;
if (event.code === "Space") {
event.preventDefault();
shake();
} else if (event.key === "Escape") {
event.preventDefault();
stop();
}
};
const visibility = () => {
if (document.hidden) {
cancelAnimationFrame(frame.value);
frame.running = false;
} else {
shake(.55);
}
};
const focus = () => { if (!document.hidden) shake(.55); };
const resize = () => {
updateBounds();
objects.forEach((object) => {
clampObject(object);
wake(object);
});
schedule();
};
shakeButton.addEventListener("click", () => shake());
resetButton.addEventListener("click", () => stop());
document.addEventListener("keydown", keydown, true);
document.addEventListener("visibilitychange", visibility);
window.addEventListener("focus", focus);
window.addEventListener("resize", resize, { passive: true });
writeMarker(true);
session = { objects, frame, keydown, visibility, focus, resize, controls, layer, shake, initialShake };
schedule();
initialShake.value = window.setTimeout(() => shake(.65), 100);
return true;
};
window.PliesttGravity = Object.freeze({
start,
stop,
shake: () => session?.shake?.(),
active: () => Boolean(session),
});
if (readMarker() === "1") window.setTimeout(() => start(), 120);
})();
