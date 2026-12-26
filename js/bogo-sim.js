/**
 * Two white-canvas deterministic SVG animations for BOGO (AN Lab style):
 *  1) #sim-bxb1    — Single-copy hORFeome integration via Bxb1 attP landing pad (Fig. S1A)
 *  2) #sim-network — 16-drug challenge -> Pearson similarity network -> SAFE -> TAS-102 + ABT-263 (Fig. 3)
 */
(() => {
  const W = 860, H = 310, DUR = 18.0;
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

  function mountSimulation({ svgId, capId, playId, scrubId, tabAttr, stages, draw }) {
    const svgEl = document.getElementById(svgId);
    const capEl = document.getElementById(capId);
    const playBtn = document.getElementById(playId);
    const scrub = document.getElementById(scrubId);
    const tabs = document.querySelectorAll(`[${tabAttr}]`);
    if (!svgEl || !capEl) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = reduced ? DUR - 0.6 : 0;
    let playing = !reduced;
    let last = performance.now();

    function render() {
      const { svg, stage } = draw(t);
      svgEl.innerHTML = svg;
      const lang = window.getSiteLang ? window.getSiteLang() : "en";
      capEl.textContent = stages[stage][lang];
      if (scrub) scrub.value = String(t.toFixed(2));
      tabs.forEach((b, i) => b.classList.toggle("active", i === stage));
      if (playBtn) playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
    }
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (playing) { t = (t + dt) % DUR; render(); }
      requestAnimationFrame(tick);
    }
    playBtn?.addEventListener("click", () => { playing = !playing; render(); });
    scrub?.addEventListener("input", (e) => { t = parseFloat(e.target.value) || 0; playing = false; render(); });
    tabs.forEach((b) => b.addEventListener("click", () => {
      t = stages[parseInt(b.getAttribute(tabAttr), 10)].end - 0.5;
      playing = false; render();
    }));
    window.addEventListener("bogo:langchange", render);
    render();
    requestAnimationFrame(tick);
  }

  /* ── Animation 1: Bxb1 Landing Pad × hORFeome Single-Copy Integration ── */
  const BXB_STAGES = [
    { start: 0, end: 4.5, en: "1. En Masse LR Cloning — Human ORFeome entry clones (attL1–ORF–attL2) transfer into a promoterless donor plasmid (attB–ORF–IRES–mCherry–PolyA).", ko: "1. En Masse LR 클로닝 — 인간 ORFeome 엔트리 클론(attL1–ORF–attL2)을 프로모터가 없는 도너 플라스미드(attB–ORF–IRES–mCherry–PolyA)로 옮깁니다." },
    { start: 4.5, end: 9.0, en: "2. AAVS1 Landing-Pad Cell — A HeLa cell carries one genomic attP landing pad driven by hEF1α at Chr19 AAVS1, expressing blue mTagBFP2 (BFP+).", ko: "2. AAVS1 Landing-Pad 세포 — Chr19 AAVS1 위치에 hEF1α–attP–mTagBFP2 카세트가 단일 카피로 들어간 HeLa 세포는 파란색(BFP+)을 띱니다." },
    { start: 9.0, end: 13.5, en: "3. Bxb1 attP × attB Recombination — Bxb1 integrase site-specifically inserts a single ORF–IRES–mCherry cassette behind hEF1α, displacing promoterless mTagBFP2.", ko: "3. Bxb1 attP × attB 재조합 — Bxb1 인테그레이즈가 ORF–IRES–mCherry 카세트를 hEF1α 바로 뒤에 정확히 1카피 삽입하고 mTagBFP2를 밀어냅니다." },
    { start: 13.5, end: 18.0, en: "4. Single-Copy FACS Switch — Integrated cells switch from BFP+ (blue) to mCherry+ / BFP− (red) and are purified by FACS for pooled screening.", ko: "4. 단일 카피 FACS 선별 — 통합에 성공한 세포는 BFP+(파랑)에서 mCherry+/BFP−(빨강)로 전환되며 FACS로 정제되어 스크리닝에 쓰입니다." },
  ];

  function drawBxb1(t) {
    const p1 = ph(t, 0.2, 3.8);
    const p2 = ph(t, 4.5, 8.2);
    const p3 = ph(t, 9.0, 12.8);
    const p4 = ph(t, 13.5, 17.0);
    const st = BXB_STAGES.findIndex((s) => t >= s.start && t <= s.end);
    const stage = st === -1 ? 3 : st;

    const s = [];
    s.push(`<rect width="${W}" height="${H}" fill="#fbfcfd"/>`);
    // Column headers
    const hdr = (x, label, on) => `<text x="${x}" y="26" fill="${on ? "#0f172a" : "#94a3b8"}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600">${label}</text>`;
    s.push(hdr(28, "01  PROMOTERLESS DONOR", stage === 0));
    s.push(hdr(320, "02  CHR19 AAVS1 LOCUS", stage === 1 || stage === 2));
    s.push(hdr(650, "03  FACS SWITCH", stage === 3));
    s.push(`<line x1="296" y1="36" x2="296" y2="278" stroke="#e5e7eb"/>`);
    s.push(`<line x1="628" y1="36" x2="628" y2="278" stroke="#e5e7eb"/>`);

    // Column 1: hORFeome Entry -> Donor plasmid
    const bx = 34, by = 68;
    s.push(`<g opacity="${(0.35 + 0.65 * p1).toFixed(2)}">
      <line x1="${bx}" y1="${by}" x2="${bx + 228}" y2="${by}" stroke="#94a3b8" stroke-width="2"/>
      <rect x="${bx + 8}" y="${by - 11}" width="44" height="22" rx="4" fill="#e0f2fe" stroke="#0284c7"/><text x="${bx + 30}" y="${by + 3.5}" text-anchor="middle" fill="#0369a1" font-size="9" font-family="JetBrains Mono,monospace" font-weight="600">attL1</text>
      <rect x="${bx + 62}" y="${by - 13}" width="104" height="26" rx="5" fill="#0f766e"/><text x="${bx + 114}" y="${by + 3.5}" text-anchor="middle" fill="#ffffff" font-size="10" font-family="JetBrains Mono,monospace" font-weight="600">hORFeome</text>
      <rect x="${bx + 176}" y="${by - 11}" width="44" height="22" rx="4" fill="#e0f2fe" stroke="#0284c7"/><text x="${bx + 198}" y="${by + 3.5}" text-anchor="middle" fill="#0369a1" font-size="9" font-family="JetBrains Mono,monospace" font-weight="600">attL2</text>
    </g>`);
    s.push(`<text x="148" y="114" text-anchor="middle" fill="#64748b" font-size="9.5" font-family="JetBrains Mono,monospace">↓ en masse LR Gateway</text>`);

    // Circular / linearized donor plasmid moving slightly down/right during p3
    const pxOff = p3 * 16;
    const pyOff = p3 * 4;
    s.push(`<g transform="translate(${n1(pxOff)},${n1(pyOff)})" opacity="${(0.28 + 0.72 * p1).toFixed(2)}">
      <rect x="28" y="136" width="240" height="72" rx="12" fill="#ffffff" stroke="${stage === 0 ? "#0f766e" : "#cbd5e1"}" stroke-width="1.3"/>
      <line x1="40" y1="172" x2="256" y2="172" stroke="#64748b" stroke-width="2"/>
      <rect x="44" y="160" width="38" height="24" rx="4" fill="#fef3c7" stroke="#d97706"/><text x="63" y="175.5" text-anchor="middle" fill="#92400e" font-size="8.5" font-family="JetBrains Mono,monospace" font-weight="600">attB</text>
      <rect x="88" y="159" width="54" height="26" rx="4" fill="#0f766e"/><text x="115" y="175.5" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono,monospace" font-weight="600">ORF</text>
      <rect x="148" y="160" width="38" height="24" rx="4" fill="#f1f5f9" stroke="#94a3b8"/><text x="167" y="175.5" text-anchor="middle" fill="#334155" font-size="8.2" font-family="JetBrains Mono,monospace">IRES</text>
      <rect x="192" y="159" width="58" height="26" rx="4" fill="#dc2626"/><text x="221" y="175.5" text-anchor="middle" fill="#fff" font-size="8.6" font-family="JetBrains Mono,monospace" font-weight="600">mCherry</text>
      <text x="148" y="200" text-anchor="middle" fill="#64748b" font-size="8.6" font-family="Plus Jakarta Sans,sans-serif">No promoter → episomal copies stay silent</text>
    </g>`);

    // Bxb1 integrase badge
    if (p2 > 0.1) {
      const bY = 236 - p3 * 42;
      s.push(`<g opacity="${clamp(p2 * 1.4).toFixed(2)}">
        <rect x="330" y="${n1(bY)}" width="132" height="28" rx="14" fill="#fffbeb" stroke="#d97706" stroke-width="1.2"/>
        <text x="396" y="${n1(bY + 17.5)}" text-anchor="middle" fill="#92400e" font-size="9.5" font-family="JetBrains Mono,monospace" font-weight="600">+ Bxb1 Integrase</text>
      </g>`);
    }

    // Column 2: Before & After integration at Chr19 AAVS1
    // Before cassette (fades down as p3 advances)
    const lx = 318, ly = 84;
    s.push(`<text x="${lx}" y="62" fill="#475569" font-size="9.2" font-family="JetBrains Mono,monospace" font-weight="600">Before (BFP+ landing pad)</text>`);
    s.push(`<g opacity="${(0.25 + 0.75 * p2 * (1 - 0.55 * p3)).toFixed(2)}">
      <line x1="${lx}" y1="${ly}" x2="${lx + 286}" y2="${ly}" stroke="#64748b" stroke-width="2.2"/>
      <polygon points="${lx + 28},${ly - 12} ${lx + 92},${ly - 12} ${lx + 104},${ly} ${lx + 92},${ly + 12} ${lx + 28},${ly + 12}" fill="#0f172a"/>
      <text x="${lx + 62}" y="${ly + 3.5}" text-anchor="middle" fill="#fff" font-size="8.8" font-family="JetBrains Mono,monospace">hEF1α</text>
      <rect x="${lx + 114}" y="${ly - 11}" width="40" height="22" rx="4" fill="#dbeafe" stroke="#2563eb"/>
      <text x="${lx + 134}" y="${ly + 3.5}" text-anchor="middle" fill="#1d4ed8" font-size="8.8" font-family="JetBrains Mono,monospace" font-weight="600">attP</text>
      <rect x="${lx + 164}" y="${ly - 13}" width="84" height="26" rx="5" fill="#2563eb"/>
      <text x="${lx + 206}" y="${ly + 3.5}" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono,monospace" font-weight="600">mTagBFP2</text>
    </g>`);

    // Recombination arrows
    if (p3 > 0.05) {
      s.push(`<g opacity="${p3.toFixed(2)}">
        <path d="M462,102 L462,140" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4 3"/>
        <text x="470" y="124" fill="#92400e" font-size="8.7" font-family="JetBrains Mono,monospace" font-weight="600">attP × attB → attL / attR</text>
      </g>`);
    }

    // After cassette (appears during p3)
    const ay = 166;
    s.push(`<text x="${lx}" y="144" fill="#0f172a" font-size="9.2" font-family="JetBrains Mono,monospace" font-weight="600" opacity="${(0.2 + 0.8 * p3).toFixed(2)}">After (single-copy ORF integrated)</text>`);
    s.push(`<g opacity="${(0.14 + 0.86 * p3).toFixed(2)}">
      <line x1="${lx}" y1="${ay}" x2="${lx + 286}" y2="${ay}" stroke="#0f172a" stroke-width="2.2"/>
      <polygon points="${lx + 8},${ay - 12} ${lx + 60},${ay - 12} ${lx + 70},${ay} ${lx + 60},${ay + 12} ${lx + 8},${ay + 12}" fill="#0f172a"/>
      <text x="${lx + 35}" y="${ay + 3.5}" text-anchor="middle" fill="#fff" font-size="8.4" font-family="JetBrains Mono,monospace">hEF1α</text>
      <rect x="${lx + 76}" y="${ay - 10}" width="32" height="20" rx="3" fill="#e2e8f0" stroke="#64748b"/><text x="${lx + 92}" y="${ay + 3}" text-anchor="middle" fill="#334155" font-size="7.6" font-family="JetBrains Mono,monospace">attL</text>
      <rect x="${lx + 114}" y="${ay - 13}" width="46" height="26" rx="4" fill="#0f766e"/><text x="${lx + 137}" y="${ay + 3.5}" text-anchor="middle" fill="#fff" font-size="8.8" font-family="JetBrains Mono,monospace" font-weight="600">ORF</text>
      <rect x="${lx + 165}" y="${ay - 11}" width="32" height="22" rx="3" fill="#f1f5f9" stroke="#94a3b8"/><text x="${lx + 181}" y="${ay + 3}" text-anchor="middle" fill="#334155" font-size="7.4" font-family="JetBrains Mono,monospace">IRES</text>
      <rect x="${lx + 202}" y="${ay - 13}" width="54" height="26" rx="4" fill="#dc2626"/><text x="${lx + 229}" y="${ay + 3.5}" text-anchor="middle" fill="#fff" font-size="8.2" font-family="JetBrains Mono,monospace" font-weight="600">mCherry</text>
      <rect x="${lx + 260}" y="${ay - 10}" width="26" height="20" rx="3" fill="#e2e8f0" stroke="#64748b"/><text x="${lx + 273}" y="${ay + 3}" text-anchor="middle" fill="#334155" font-size="7" font-family="JetBrains Mono,monospace">attR</text>
    </g>`);

    // Column 3: Cell Fluorescence Switch + FACS gate mini-plot
    const cx = 740, cy = 110;
    const isRed = p4 > 0.35;
    s.push(`<circle cx="${cx}" cy="${cy}" r="42" fill="${isRed ? "#fef2f2" : "#eff6ff"}" stroke="${isRed ? "#dc2626" : "#2563eb"}" stroke-width="2.4"/>`);
    s.push(`<circle cx="${cx}" cy="${cy}" r="18" fill="${isRed ? "#dc2626" : "#2563eb"}" opacity="0.88"/>`);
    s.push(`<text x="${cx}" y="${cy + 3.5}" text-anchor="middle" fill="#fff" font-size="8" font-family="JetBrains Mono,monospace" font-weight="700">${isRed ? "1 ORF" : "attP"}</text>`);
    s.push(`<text x="${cx}" y="${cy + 62}" text-anchor="middle" fill="${isRed ? "#b91c1c" : "#1d4ed8"}" font-size="9.8" font-family="JetBrains Mono,monospace" font-weight="700">${isRed ? "mCherry+ / BFP−" : "mTagBFP2+"}</text>`);
    s.push(`<text x="${cx}" y="${cy + 78}" text-anchor="middle" fill="#64748b" font-size="8.8" font-family="Plus Jakarta Sans,sans-serif">${isRed ? "Purified by FACS → 1 ORF/cell" : "Awaiting recombination"}</text>`);

    // FACS mini quadrant box
    s.push(`<rect x="676" y="206" width="128" height="62" rx="6" fill="#fff" stroke="#cbd5e1"/>`);
    s.push(`<line x1="740" y1="206" x2="740" y2="268" stroke="#e2e8f0" stroke-dasharray="3 2"/>`);
    s.push(`<line x1="676" y1="237" x2="804" y2="237" stroke="#e2e8f0" stroke-dasharray="3 2"/>`);
    s.push(`<circle cx="708" cy="222" r="${n1(10 - 4 * p4)}" fill="#2563eb" opacity="0.28"/>`);
    s.push(`<circle cx="772" cy="252" r="${n1(3 + 8 * p4)}" fill="#dc2626" opacity="${(0.15 + 0.72 * p4).toFixed(2)}"/>`);
    s.push(`<text x="708" y="225" text-anchor="middle" fill="#1e40af" font-size="7.5" font-family="JetBrains Mono,monospace">BFP+</text>`);
    s.push(`<text x="772" y="255" text-anchor="middle" fill="#991b1b" font-size="7.5" font-family="JetBrains Mono,monospace" opacity="${(0.25 + 0.75 * p4).toFixed(2)}">mCherry+</text>`);

    s.push(`<rect x="0" y="${H - 3}" width="${n1((t / DUR) * W)}" height="3" fill="#0f766e"/>`);
    return { svg: s.join(""), stage };
  }

  /* ── Animation 2: 16-Drug Profiles → Global Similarity Network → Combination ── */
  const NET_STAGES = [
    { start: 0, end: 4.5, en: "1. 16-Drug Response Matrix — Single-copy ORFeome cells are challenged across 16 chemotherapeutics (4 classes); hits require p < 0.05 and |log2FC| ≥ 0.5.", ko: "1. 16종 항암제 반응 매트릭스 — 단일 카피 ORFeome 라이브러리를 4대 기전 16종 항암제로 스크리닝해 유의 히트(p < 0.05, |log2FC| ≥ 0.5)를 정량화합니다." },
    { start: 4.5, end: 9.0, en: "2. Pairwise Co-Response Correlation — ORFs with correlated 16-drug profiles form edges, grouping Core (≥ 7 drugs), Multidrug, and drug-specific regulators.", ko: "2. 반응 프로파일 상관관계 연결 — 16종 약물 log2FC 벡터가 유사한 ORF들을 연결해 Core(≥ 7개 약물)·Multidrug·특이적 조절군을 구분합니다." },
    { start: 9.0, end: 13.5, en: "3. Functional Neighborhoods (SAFE) — The global network resolves enriched modules: MVB/endosome, BH3-only apoptosis, TGF-β/SMAD, and cell-to-cell adhesion.", ko: "3. 기능적 근접 모듈(SAFE) — 글로벌 네트워크에서 엔도좀/MVB, BH3 세포자멸사, TGF-β/SMAD, 세포 접착 모듈이 뚜렷하게 군집화됩니다." },
    { start: 13.5, end: 18.0, en: "4. Rational Combination — Core BCL-2 regulators (BCL2L2, BCL2L1) confer TAS-102 resistance, nominating TAS-102 + ABT-263 (Bliss 34.6 vs 5.1 normal).", ko: "4. 합리적 병용 전략 — Core BCL-2 조절군(BCL2L2, BCL2L1)의 TAS-102 내성 축을 ABT-263으로 차단해 종양 선택적 시너지(Bliss 34.6 vs 5.1)를 검증합니다." },
  ];

  const rand = seeded(42);
  const MAT = Array.from({ length: 12 }, (_, r) =>
    Array.from({ length: 10 }, (__, c) => clamp((r < 3 && c < 4 ? 0.78 : r >= 9 && c >= 6 ? -0.78 : (rand() - 0.5) * 1.1) + (rand() - 0.5) * 0.4, -1, 1))
  );
  const DOMS = [
    { cx: 430, cy: 108, r: 44, col: "#e11d48", lbl: "BH3 / Apoptosis" },
    { cx: 560, cy: 124, r: 48, col: "#0f766e", lbl: "MVB / Endosome" },
    { cx: 472, cy: 214, r: 44, col: "#7c3aed", lbl: "TGF-β / SMAD" },
    { cx: 604, cy: 222, r: 40, col: "#1d6fb8", lbl: "Cell Adhesion" },
  ];
  const GN = [];
  DOMS.forEach((d, di) => {
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2, rr = (0.18 + rand() * 0.78) * d.r;
      GN.push({ x: d.cx + Math.cos(a) * rr, y: d.cy + Math.sin(a) * rr, di, col: d.col, r: 2.6 + rand() * 1.8 });
    }
  });

  function drawNetworkSim(t) {
    const p1 = ph(t, 0.2, 3.8);
    const p2 = ph(t, 4.5, 8.2);
    const p3 = ph(t, 9.0, 12.8);
    const p4 = ph(t, 13.5, 17.0);
    const st = NET_STAGES.findIndex((s) => t >= s.start && t <= s.end);
    const stage = st === -1 ? 3 : st;

    const s = [];
    s.push(`<rect width="${W}" height="${H}" fill="#fbfcfd"/>`);
    s.push(`<text x="28" y="26" fill="${stage === 0 ? "#0f172a" : "#64748b"}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600">01  16-DRUG MATRIX</text>`);
    s.push(`<text x="296" y="26" fill="${stage >= 1 && stage <= 2 ? "#0f172a" : "#64748b"}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600">02  SIMILARITY NETWORK &amp; SAFE</text>`);
    s.push(`<text x="688" y="26" fill="${stage === 3 ? "#0f172a" : "#64748b"}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600">03  SYNERGY</text>`);
    s.push(`<line x1="274" y1="36" x2="274" y2="278" stroke="#e5e7eb"/>`);
    s.push(`<line x1="668" y1="36" x2="668" y2="278" stroke="#e5e7eb"/>`);

    // Matrix
    const mx = 34, my = 56, cw = 21, ch = 15;
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 10; c++) {
        const rev = clamp((p1 * 12 - c * 0.65) / 1.6);
        const v = MAT[r][c] * rev;
        const fill = rev < 0.05 ? "#f1f5f9" : v >= 0 ? `rgba(200,30,81,${(0.12 + v * 0.85).toFixed(2)})` : `rgba(29,111,184,${(0.12 + -v * 0.85).toFixed(2)})`;
        s.push(`<rect x="${mx + c * cw}" y="${my + r * ch}" width="${cw - 2}" height="${ch - 2}" rx="2.5" fill="${fill}"/>`);
      }
    }
    s.push(`<text x="34" y="254" fill="#c81e51" font-size="8.8" font-family="JetBrains Mono,monospace">■ Resistance (log2FC ≥ +0.5)</text>`);
    s.push(`<text x="34" y="269" fill="#1d6fb8" font-size="8.8" font-family="JetBrains Mono,monospace">■ Sensitization (log2FC ≤ −0.5)</text>`);

    // Edges & SAFE halos
    if (p3 > 0.1) {
      DOMS.forEach((d, di) => {
        const hi = p4 > 0.1 && di === 0;
        s.push(`<circle cx="${d.cx}" cy="${d.cy}" r="${d.r}" fill="${d.col}" fill-opacity="${(p3 * (hi ? 0.14 : 0.06)).toFixed(2)}" stroke="${d.col}" stroke-opacity="${(p3 * (hi ? 0.85 : 0.35)).toFixed(2)}" stroke-width="${hi ? 1.8 : 1}"/>`);
        s.push(`<text x="${d.cx}" y="${d.cy + d.r + 13}" text-anchor="middle" fill="${hi ? "#0f172a" : "#475569"}" font-size="8.6" font-family="JetBrains Mono,monospace" font-weight="600" opacity="${p3.toFixed(2)}">${d.lbl}</text>`);
      });
    }
    if (p2 > 0.15) {
      for (let i = 0; i < GN.length - 1; i += 2) {
        const a = GN[i], b = GN[i + 1];
        if (a.di === b.di) s.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="#94a3b8" stroke-opacity="${(p2 * 0.45).toFixed(2)}" stroke-width="0.9"/>`);
      }
    }
    GN.forEach((g) => {
      const x = mx + 120 + (g.x - (mx + 120)) * p2;
      const y = my + 90 + (g.y - (my + 90)) * p2;
      if (p2 > 0.03) s.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(g.r)}" fill="${g.col}" opacity="${(0.3 + 0.65 * p2).toFixed(2)}"/>`);
    });

    // Synergy bar panel on right
    const bars = [
      { lbl: "HCT 116 WT", val: 34.6, max: 63.0, col: "#c81e51" },
      { lbl: "MIA PaCa-2", val: 19.6, max: 50.5, col: "#c81e51" },
      { lbl: "HCT 116 KO", val: 18.2, max: 48.4, col: "#c81e51" },
      { lbl: "hTERT-HPNE", val: 5.1, max: 12.1, col: "#94a3b8" },
    ];
    s.push(`<text x="688" y="64" fill="#0f172a" font-size="9.2" font-family="JetBrains Mono,monospace" font-weight="600" opacity="${(0.2 + 0.8 * p4).toFixed(2)}">TAS-102 + ABT-263</text>`);
    bars.forEach((b, i) => {
      const by = 86 + i * 44;
      const wMean = (b.val / 65) * 144 * p4;
      const wMax = (b.max / 65) * 144 * p4;
      s.push(`<text x="688" y="${by}" fill="#334155" font-size="8.8" font-family="Plus Jakarta Sans,sans-serif" font-weight="600">${b.lbl}</text>`);
      s.push(`<text x="832" y="${by}" text-anchor="end" fill="${b.col}" font-size="8.5" font-family="JetBrains Mono,monospace">${b.val}</text>`);
      s.push(`<rect x="688" y="${by + 6}" width="144" height="10" rx="5" fill="#f1f5f9"/>`);
      s.push(`<rect x="688" y="${by + 6}" width="${n1(wMax)}" height="10" rx="5" fill="${b.col}" opacity="0.22"/>`);
      s.push(`<rect x="688" y="${by + 6}" width="${n1(wMean)}" height="10" rx="5" fill="${b.col}"/>`);
    });
    s.push(`<text x="688" y="268" fill="#64748b" font-size="8.2" font-family="JetBrains Mono,monospace">Mean (solid) · Max Bliss (tint)</text>`);
    s.push(`<rect x="0" y="${H - 3}" width="${n1((t / DUR) * W)}" height="3" fill="#0f766e"/>`);
    return { svg: s.join(""), stage };
  }

  document.addEventListener("DOMContentLoaded", () => {
    mountSimulation({ svgId: "sim-bxb1-svg", capId: "sim-bxb1-cap", playId: "sim-bxb1-play", scrubId: "sim-bxb1-scrub", tabAttr: "data-bxb-stage", stages: BXB_STAGES, draw: drawBxb1 });
    mountSimulation({ svgId: "sim-net-svg", capId: "sim-net-cap", playId: "sim-net-play", scrubId: "sim-net-scrub", tabAttr: "data-net-stage", stages: NET_STAGES, draw: drawNetworkSim });
  });
})();
