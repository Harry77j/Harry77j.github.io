(() => {
  const LANG_KEY = "harry77j_lang";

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

  function initReleaseVersions() {
    document.querySelectorAll("[data-gh-release]").forEach(async (el) => {
      const repo = el.getAttribute("data-gh-release");
      if (!repo) return;
      const cacheKey = `gh_rel_${repo}`;
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) { el.textContent = cached; return; }
        const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.tag_name) {
          el.textContent = data.tag_name;
          sessionStorage.setItem(cacheKey, data.tag_name);
        }
      } catch {}
    });
  }

  window.getSiteLang = () => document.documentElement.getAttribute("data-lang") || "en";

  document.addEventListener("DOMContentLoaded", () => {
    applyLang(localStorage.getItem(LANG_KEY) || "en");
    initFilters();
    initReleaseVersions();
    document.getElementById("lang-toggle")?.addEventListener("click", () => {
      applyLang(window.getSiteLang() === "en" ? "ko" : "en");
    });
  });
})();
