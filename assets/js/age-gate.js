"use strict";
(() => {
  const ALLOWED_ADULT_HOSTS = new Set(["author.today", "ranobelib.me"]);
  const safeAdultUrl = (value) => {
    if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f\u007f\\]/.test(value)) return null;
    try {
      const url = new URL(value, window.location.origin);
      if (
        url.protocol !== "https:" ||
        !ALLOWED_ADULT_HOSTS.has(url.hostname.toLowerCase()) ||
        url.username ||
        url.password
      ) return null;
      return url.href;
    } catch {
      return null;
    }
  };

  const triggers = document.querySelectorAll("[data-age-gate-open]");
  for (const trigger of triggers) {
    const target = trigger.getAttribute("aria-controls");
    const dialog = target ? document.getElementById(target) : null;
    if (!(dialog instanceof HTMLDialogElement) || !dialog.hasAttribute("data-age-gate")) continue;

    const restricted = [...dialog.querySelectorAll('a[data-age-restricted="18"]')];
    const validLinks = restricted.filter((link) => {
      const safe = safeAdultUrl(link.getAttribute("href"));
      if (!safe) {
        link.removeAttribute("href");
        link.setAttribute("aria-disabled", "true");
        return false;
      }
      link.href = safe;
      link.addEventListener("click", (event) => {
        if (!dialog.open) {
          event.preventDefault();
          return;
        }
        dialog.close();
      });
      return true;
    });

    if (!validLinks.length) {
      trigger.setAttribute("aria-disabled", "true");
      trigger.disabled = true;
      continue;
    }

    trigger.addEventListener("click", () => dialog.showModal());
    const close = dialog.querySelector("[data-age-gate-close]");
    if (close) close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
})();
