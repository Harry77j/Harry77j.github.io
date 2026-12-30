/** Animation 2: Chemotherapy Profiles -> Co-Response Similarity Network -> SAFE Modules -> Synergy. */
(() => {
  const W = 860, H = 305, DUR = 18.0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const ph = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const n1 = (x) => x.toFixed(1);

  function seeded(seed) {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const STAGES = [
    { start: 0, end: 4.5,
      en: "1. Chemotherapy Profiling — Single-copy ORFeome cells are challenged across 16 anticancer drugs (4 classes); hits satisfy p < 0.05 and |log2FC| ≥ 0.5 (integrated gDNA ORF abundance).",
      ko: "1. 16종 항암제 반응 프로파일링 — 단일 카피 ORFeome 세포 풀을 4대 기전 16종 항암제로 처리해 통합 ORF gDNA 풍부도 변화(p < 0.05, |log2FC| ≥ 0.5)를 정량화합니다.",
      fr: "1. Profilage chimiothérapeutique — Les cellules ORFeome à copie unique sont testées sur 16 anticancéreux (4 classes) ; seuils p < 0,05 et |log2FC| ≥ 0,5 (abondance ADNg ORF)." },
    { start: 4.5, end: 9.0,
      en: "2. Co-Response Correlation — Pairwise Pearson correlation across 16-drug profiles links co-responsive ORFs into Core (≥ 7 drugs), Multidrug, and specific tiers.",
      ko: "2. 약물 반응 상관관계 연결 — 16종 약물 반응 벡터 간 Pearson 상관관계로 공동 반응 유전자들을 연결하고 Core·Multidrug 계층을 분류합니다.",
      fr: "2. Corrélation de co-réponse — La corrélation de Pearson sur les 16 profils relie les ORF co-réactifs en niveaux Core (≥ 7 drogues), Multidrug et spécifiques." },
    { start: 9.0, end: 13.5,
      en: "3. Functional Neighborhoods (SAFE) — Enriched biological modules emerge: MVB/endosome, BH3-only apoptosis, TGF-β/SMAD, and cell-to-cell adhesion.",
      ko: "3. 기능적 모듈 군집화(SAFE) — 글로벌 네트워크에서 엔도좀/MVB, BH3 세포자멸사, TGF-β/SMAD, 세포 접착 모듈이 뚜렷하게 분리됩니다.",
      fr: "3. Modules fonctionnels (SAFE) — Des modules biologiques émergent : MVB/endosome, apoptose BH3-only, TGF-β/SMAD et adhésion cellulaire." },
    { start: 13.5, end: 18.0,
      en: "4. Rational Combination — BCL2 (+0.56) and Core BCL2L2 / BCL-w (+0.70) confer TAS-102 resistance, nominating TAS-102 + ABT-263 (Bliss 34.6 vs 5.1 normal).",
      ko: "4. 합리적 병용 전략 — BCL2(+0.56)·Core BCL2L2(+0.70) 과발현이 TAS-102 내성을 유도하므로 ABT-263 병용(Bliss 34.6 vs 정상세포 5.1)을 도출했습니다.",
      fr: "4. Combinaison rationnelle — BCL2 (+0,56) et BCL2L2 / BCL-w (+0,70) confèrent une résistance au TAS-102, suggérant TAS-102 + ABT-263 (Bliss 34,6 vs 5,1 sain)." },
  ];

  const rand = seeded(42);
  const MAT = Array.from({ length: 12 }, (_, r) =>
    Array.from({ length: 10 }, (__, c) => clamp((r < 3 && c < 4 ? 0.78 : r >= 9 && c >= 6 ? -0.78 : (rand() - 0.5) * 1.1) + (rand() - 0.5) * 0.4, -1, 1))
  );
  const DOMS = [
    { cx: 382, cy: 100, r: 42, col: "#e11d48", lbl: "BH3 / Apoptosis" },
    { cx: 522, cy: 100, r: 44, col: "#0f766e", lbl: "MVB / Endosome" },
    { cx: 416, cy: 214, r: 42, col: "#7c3aed", lbl: "TGF-β / SMAD" },
    { cx: 562, cy: 222, r: 38, col: "#1d6fb8", lbl: "Cell Adhesion" },
  ];
  const GN = [];
  DOMS.forEach((d, di) => {
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2, rr = (0.18 + rand() * 0.78) * d.r;
      GN.push({ x: d.cx + Math.cos(a) * rr, y: d.cy + Math.sin(a) * rr, di, col: d.col, r: 2.6 + rand() * 1.8 });
    }
  });

  function draw(t) {
    const p1 = ph(t, 0.2, 3.8), p2 = ph(t, 4.5, 8.2), p3 = ph(t, 9.0, 12.8), p4 = ph(t, 13.5, 17.0);
    const st = STAGES.findIndex((s) => t >= s.start && t <= s.end);
    const stage = st === -1 ? 3 : st;
    const s = [`<rect width="${W}" height="${H}" fill="#fbfcfd"/>`];
    s.push(`<text x="24" y="27" fill="${stage === 0 ? "#0f172a" : "#64748b"}" font-size="12.5" font-family="JetBrains Mono,monospace" font-weight="700">01  CHEMOTHERAPY PROFILE</text>`);
    s.push(`<text x="288" y="27" fill="${stage >= 1 && stage <= 2 ? "#0f172a" : "#64748b"}" font-size="12.5" font-family="JetBrains Mono,monospace" font-weight="700">02  CO-RESPONSE NETWORK &amp; SAFE</text>`);
    s.push(`<text x="668" y="27" fill="${stage === 3 ? "#0f172a" : "#64748b"}" font-size="12.5" font-family="JetBrains Mono,monospace" font-weight="700">03  SYNERGY</text>`);
    s.push(`<line x1="270" y1="38" x2="270" y2="286" stroke="#e5e7eb"/><line x1="650" y1="38" x2="650" y2="286" stroke="#e5e7eb"/>`);

    const mx = 28, my = 48, cw = 21.5, ch = 14;
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 10; c++) {
        const rev = clamp((p1 * 12 - c * 0.65) / 1.6), v = MAT[r][c] * rev;
        const fill = rev < 0.05 ? "#f1f5f9" : v >= 0 ? `rgba(200,30,81,${(0.12 + v * 0.85).toFixed(2)})` : `rgba(29,111,184,${(0.12 + -v * 0.85).toFixed(2)})`;
        s.push(`<rect x="${mx + c * cw}" y="${my + r * ch}" width="${cw - 2}" height="${ch - 2}" rx="2.5" fill="${fill}"/>`);
      }
    }
    s.push(`<text x="28" y="242" fill="#475569" font-size="10.4" font-family="JetBrains Mono,monospace" font-weight="600">gDNA ORF fitness (Drug / DMSO)</text>`);
    s.push(`<text x="28" y="261" fill="#c81e51" font-size="11.0" font-family="JetBrains Mono,monospace" font-weight="600">■ Resistance (log2FC ≥ +0.5)</text>`);
    s.push(`<text x="28" y="280" fill="#1d6fb8" font-size="11.0" font-family="JetBrains Mono,monospace" font-weight="600">■ Sensitization (log2FC ≤ −0.5)</text>`);

    const lerpFocus = (a, b, k) => a + (b - a) * k;
    if (p3 > 0.1) {
      DOMS.forEach((d, di) => {
        const hi = p4 > 0.1 && di === 0;
        const fOp = p3 * (di === 0 ? 1.0 : lerpFocus(1.0, 0.14, p4));
        s.push(`<circle cx="${d.cx}" cy="${d.cy}" r="${d.r}" fill="${d.col}" fill-opacity="${(fOp * (hi ? 0.16 : 0.06)).toFixed(2)}" stroke="${d.col}" stroke-opacity="${(fOp * (hi ? 0.92 : 0.35)).toFixed(2)}" stroke-width="${hi ? 2.0 : 1}"/>`);
        s.push(`<text x="${d.cx}" y="${d.cy + d.r + 16}" text-anchor="middle" fill="${hi ? "#0f172a" : "#334155"}" font-size="11.4" font-family="JetBrains Mono,monospace" font-weight="${hi ? 700 : 600}" opacity="${fOp.toFixed(2)}">${d.lbl}</text>`);
      });
    }
    if (p2 > 0.15) {
      for (let i = 0; i < GN.length - 1; i += 2) {
        const a = GN[i], b = GN[i + 1];
        const eOp = p2 * 0.45 * (a.di === 0 ? 1.0 : lerpFocus(1.0, 0.12, p4));
        if (a.di === b.di) s.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${a.di === 0 && p4 > 0.1 ? a.col : "#94a3b8"}" stroke-opacity="${eOp.toFixed(2)}" stroke-width="${a.di === 0 && p4 > 0.1 ? 1.2 : 0.9}"/>`);
      }
    }
    GN.forEach((g) => {
      const x = mx + 120 + (g.x - (mx + 120)) * p2, y = my + 90 + (g.y - (my + 90)) * p2;
      const gOp = (0.3 + 0.65 * p2) * (g.di === 0 ? 1.0 : lerpFocus(1.0, 0.14, p4));
      if (p2 > 0.03) s.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(g.r)}" fill="${g.col}" opacity="${gOp.toFixed(2)}"/>`);
    });

    const bars = [
      { lbl: "HCT 116 WT", val: 34.6, max: 63.0, col: "#c81e51" },
      { lbl: "MIA PaCa-2", val: 19.6, max: 50.5, col: "#c81e51" },
      { lbl: "HCT 116 KO", val: 18.2, max: 48.4, col: "#c81e51" },
      { lbl: "hTERT-HPNE", val: 5.1, max: 12.1, col: "#94a3b8" },
    ];
    s.push(`<text x="668" y="60" fill="#0f172a" font-size="12.6" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${p4.toFixed(2)}">TAS-102 + ABT-263</text>`);
    bars.forEach((b, i) => {
      const by = 86 + i * 44;
      s.push(`<text x="668" y="${by}" fill="#1e293b" font-size="11.8" font-family="Plus Jakarta Sans,sans-serif" font-weight="700" opacity="${p4.toFixed(2)}">${b.lbl}</text>`);
      if (p4 > 0.05) s.push(`<text x="836" y="${by}" text-anchor="end" fill="${b.col}" font-size="11.5" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${p4.toFixed(2)}">${n1(b.val * p4)}</text>`);
      s.push(`<rect x="668" y="${by + 7}" width="168" height="11" rx="5.5" fill="#f1f5f9" opacity="${(0.35 + 0.65 * p4).toFixed(2)}"/>`);
      s.push(`<rect x="668" y="${by + 7}" width="${n1((b.max / 65) * 168 * p4)}" height="11" rx="5.5" fill="${b.col}" opacity="0.22"/>`);
      s.push(`<rect x="668" y="${by + 7}" width="${n1((b.val / 65) * 168 * p4)}" height="11" rx="5.5" fill="${b.col}"/>`);
    });
    s.push(`<text x="668" y="274" fill="#475569" font-size="10.2" font-family="JetBrains Mono,monospace" font-weight="600" opacity="${p4.toFixed(2)}">Mean (solid) · Max Bliss (tint)</text>`);
    s.push(`<rect x="0" y="${H - 3}" width="${n1((t / DUR) * W)}" height="3" fill="#0f766e"/>`);
    return { svg: s.join(""), stage };
  }

  document.addEventListener("DOMContentLoaded", () => {
    const svgEl = document.getElementById("sim-net-svg"), capEl = document.getElementById("sim-net-cap");
    const wrapEl = svgEl?.closest(".sim-stage-wrap");
    const playBtn = document.getElementById("sim-net-play"), scrub = document.getElementById("sim-net-scrub");
    const tabs = document.querySelectorAll("[data-net-stage]");
    if (!svgEl || !capEl) return;
    let t = 0, playing = false, last = performance.now(), lastStage = -1;
    function focusStage(stage) {
      if (!wrapEl || wrapEl.scrollWidth <= wrapEl.clientWidth + 4) return;
      const maxScroll = wrapEl.scrollWidth - wrapEl.clientWidth;
      const target = stage === 0 ? 0 : stage === 3 ? maxScroll : Math.max(0, Math.min(maxScroll, (460 / W) * wrapEl.scrollWidth - wrapEl.clientWidth / 2));
      wrapEl.scrollTo({ left: target, behavior: "smooth" });
    }
    function render(allowScroll = false) {
      const { svg, stage } = draw(t);
      svgEl.innerHTML = svg;
      capEl.textContent = STAGES[stage][window.getSiteLang ? window.getSiteLang() : "en"];
      if (scrub) scrub.value = t.toFixed(2);
      tabs.forEach((b, i) => b.classList.toggle("active", i === stage));
      if (playBtn) playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
      if (allowScroll && stage !== lastStage) focusStage(stage);
      lastStage = stage;
    }
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      if (playing) { t = (t + dt) % DUR; render(true); }
      requestAnimationFrame(tick);
    }
    playBtn?.addEventListener("click", () => { playing = !playing; render(true); });
    scrub?.addEventListener("input", (e) => { t = parseFloat(e.target.value) || 0; playing = false; render(true); });
    tabs.forEach((b) => b.addEventListener("click", () => { t = STAGES[parseInt(b.getAttribute("data-net-stage"), 10)].end - 0.5; playing = false; render(true); }));
    window.addEventListener("bogo:langchange", () => render(false));
    render(false); requestAnimationFrame(tick);
  });
})();
