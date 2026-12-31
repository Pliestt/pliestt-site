(() => {
"use strict";
const list = document.querySelector(".update-list");
if (list) {
  const rss = document.querySelector(".rss");
  const dialog = document.getElementById("rss-dialog");
  const address = document.getElementById("rss-address");
  const message = document.getElementById("rss-status");
  if (window.PliesttUI && dialog && rss) {
    window.PliesttUI.bindDialog(dialog);
    rss.setAttribute("aria-haspopup", "dialog");
    rss.setAttribute("aria-controls", dialog.id);
    rss.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      address.value = rss.href;
      message.textContent = "";
      window.PliesttUI.openDialog(dialog, rss);
    });
    document.getElementById("rss-copy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address.value);
        message.textContent = "Ссылка скопирована.";
      } catch {
        address.focus();
        address.select();
        message.textContent = "Скопируйте выделенную ссылку вручную.";
      }
    });
  }
  const filters = document.querySelector(".update-filters");
  const more = document.getElementById("more-updates");
  const status = document.getElementById("update-count");
  const rows = [...list.children];
  const batch = 15;
  let limit = batch;
  let category = "all";
  function save(){
    const u=new URL(location.href);
    u.hash="";
    for(const [name,value] of [["category",category!=="all"&&category],["limit",limit>batch&&limit]]){
      if(value)u.searchParams.set(name,value);else u.searchParams.delete(name);
    }
    if(u.href!==location.href)history.pushState(null,"",u);
  }
  function render() {
    let count = 0;
    for (const row of rows) {
      const match = category === "all" || row.dataset.category === category;
      row.hidden = !match || ++count > limit;
    }
    for (const button of filters.children) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    }
    status.textContent = "Показано " + Math.min(limit, count) + " из " + count;
    more.hidden = count <= limit;
  }
  filters.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    category = button.dataset.filter;
    limit = batch;
    save();render();
  });
  more.addEventListener("click", () => {
    const first = rows.find(row => row.hidden && (category === "all" || row.dataset.category === category));
    limit += batch;save();
    render();
    if (first) {
      first.tabIndex = -1;
      first.focus({preventScroll:true});
    }
  });
  function revealAnchor() {
    const row = document.getElementById(location.hash.slice(1));
    if (!rows.includes(row)) {
      const p=new URLSearchParams(location.search),key=p.get("category");
      category=[...filters.children].some(b=>b.dataset.filter===key)?key:"all";
      limit=Math.max(batch,Math.min(rows.length,parseInt(p.get("limit"),10)||0));
      render();
      return;
    }
    category = "all";
    limit = Math.max(batch, rows.indexOf(row) + 1);
    render();
    row.scrollIntoView();
  }
  window.addEventListener("popstate",revealAnchor);
  filters.hidden = false;
  render();
  revealAnchor();
  window.addEventListener("hashchange", revealAnchor);
}

const timed = [...document.querySelectorAll(".agenda [data-until]")];
if (!timed.length) return;
let timer;
function refresh() {
  clearTimeout(timer);
  const now = Date.now();
  let next = Infinity;
  for (const node of timed) {
    const end = Date.parse(node.dataset.until);
    node.hidden = !(now < end);
    if (end > now) next = Math.min(next, end);
  }
  const agenda = document.querySelector(".agenda");
  if (agenda) agenda.hidden = !agenda.querySelector("article:not([hidden])");
  if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(next - now + 1, 2147483647));
}
refresh();
window.addEventListener("pageshow", refresh);
document.addEventListener("visibilitychange", refresh);
})();
