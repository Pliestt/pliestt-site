(() => {
"use strict";
const mode = document.body.dataset.widget;
const card = document.getElementById('card');
const query = new URLSearchParams(location.search);
const seconds = (name, fallback, min) => {
const value = query.has(name) ? Number(query.get(name)) : fallback;
return Math.min(86400, Math.max(min, Number.isFinite(value) ? value : fallback)) * 1000;
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const motionOff = query.get('motion') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (motionOff) document.documentElement.classList.add('motion-off');
const safeURL = value => {
try { const url = new URL(value, location.origin); return url.origin === location.origin && url.pathname.startsWith('/assets/img/promo/') ? url.href : null; } catch { return null; }
};
async function start() {
const response = await fetch('/assets/data/promo.json', {cache:'no-cache'});
if (!response.ok) throw new Error('Promo catalogue unavailable');
const data = await response.json();
const items = data.filter(item => item.active && item.widgets?.includes(mode) && typeof item.title === 'string' && typeof item.description === 'string' && safeURL(item.qr)).sort((a,b) => a.order - b.order);
// Fetch/decode every QR once; swapping never exposes a title with the previous QR.
await Promise.all(items.map(item => new Promise((resolve,reject) => {
const image = new Image(); image.onload = resolve; image.onerror = reject; image.src = safeURL(item.qr);
})));
if (!items.length) return;
let index = Math.max(0, Math.trunc(Number(query.get('item')) || 0)) % items.length;
const paint = () => {
const item = items[index];
document.getElementById('title').textContent = item.title;
document.getElementById('desc').textContent = (mode === 'screen' ? ' — ' : '') + item.description;
document.getElementById('qr').src = safeURL(item.qr);
document.getElementById('qr').alt = `QR-код: ${item.url}`;
};
const swap = async next => {
card.classList.add('swapping');
await sleep(motionOff ? 0 : 240);
index = next % items.length; paint();
requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('swapping')));
};
if (query.get('static') === '1') { paint(); card.hidden = false; card.classList.remove('hidden'); return; }
if (mode === 'screen') {
paint(); card.hidden = false; card.classList.remove('hidden');
if (items.length < 2) return;
for (;;) { await sleep(seconds('cycle',15,4)); await swap(index+1); }
}
const hold = seconds('hold',10,2);
const interval = seconds('interval',300,30);
await sleep(seconds('delay',300,0));
for (;;) {
const started = performance.now();
paint(); card.hidden = false; card.classList.remove('hidden');
for (let shown=0; shown<items.length; shown++) {
await sleep(hold);
if (shown+1 < items.length) await swap(index+1);
}
card.classList.add('hidden');
// Sequential scheduling ensures even a very long batch cannot overlap itself.
await sleep(Math.max(320, interval-(performance.now()-started)));
}
}
start().catch(error => { card.hidden = true; console.warn('[Pliestt] Promo unavailable', error); });
})();
