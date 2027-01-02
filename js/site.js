(() => {
  const LANG_KEY = "harry77j_lang";

  const LANG_ORDER = ["en", "ko", "fr"];
  const NEXT_LABEL = { en: "한국어", ko: "FR", fr: "EN" };

  function applyLang(lang) {
    const l = LANG_ORDER.includes(lang) ? lang : "en";
    document.documentElement.setAttribute("data-lang", l);
    document.documentElement.lang = l;
    localStorage.setItem(LANG_KEY, l);
    document.querySelectorAll("[data-en][data-ko]").forEach((el) => {
      const val = el.getAttribute(`data-${l}`) ?? el.getAttribute("data-en");
      if (val !== null) {
        if (el instanceof SVGElement) el.textContent = val;
        else el.innerHTML = val;
      }
    });
    const btn = document.getElementById("lang-toggle");
    if (btn) btn.textContent = NEXT_LABEL[l];
    const sel = document.getElementById("lang-select");
    if (sel) sel.value = l;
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
      const cur = window.getSiteLang();
      applyLang(LANG_ORDER[(LANG_ORDER.indexOf(cur) + 1) % LANG_ORDER.length]);
    });
    document.getElementById("lang-select")?.addEventListener("change", (e) => {
      applyLang(e.target.value);
    });
  });
})();
