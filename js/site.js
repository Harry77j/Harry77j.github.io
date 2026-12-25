(() => {
  const THEME_KEY = "harry77j_theme";
  const LANG_KEY = "harry77j_lang";

  function applyTheme(theme) {
    const t = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem(THEME_KEY, t);
    const btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = t === "dark" ? "☀" : "☾";
    window.dispatchEvent(new CustomEvent("bogo:themechange", { detail: t }));
  }

  function applyLang(lang) {
    const l = lang === "ko" ? "ko" : "en";
    document.documentElement.setAttribute("data-lang", l);
    document.documentElement.lang = l;
    localStorage.setItem(LANG_KEY, l);
    document.querySelectorAll("[data-en][data-ko]").forEach((el) => {
      const val = el.getAttribute(`data-${l}`);
      if (val !== null) el.innerHTML = val;
    });
    const btn = document.getElementById("lang-toggle");
    if (btn) btn.textContent = l === "en" ? "한국어" : "EN";
    window.dispatchEvent(new CustomEvent("bogo:langchange", { detail: l }));
  }

  function initFilters() {
    const btns = document.querySelectorAll("[data-pub-filter]");
    const items = document.querySelectorAll("[data-pub-cat]");
    if (!btns.length || !items.length) return;
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-pub-filter");
        btns.forEach((b) => b.classList.toggle("active", b === btn));
        items.forEach((item) => {
          const cats = (item.getAttribute("data-pub-cat") || "").split(/\s+/);
          item.classList.toggle("hidden", f !== "all" && !cats.includes(f));
        });
      });
    });
  }

  window.getSiteLang = () => document.documentElement.getAttribute("data-lang") || "en";
  window.getSiteTheme = () => document.documentElement.getAttribute("data-theme") || "dark";

  document.addEventListener("DOMContentLoaded", () => {
    const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
    const savedLang = localStorage.getItem(LANG_KEY) || "en";
    applyTheme(savedTheme);
    applyLang(savedLang);
    initFilters();

    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      applyTheme(window.getSiteTheme() === "dark" ? "light" : "dark");
    });
    document.getElementById("lang-toggle")?.addEventListener("click", () => {
      applyLang(window.getSiteLang() === "en" ? "ko" : "en");
    });
  });
})();
