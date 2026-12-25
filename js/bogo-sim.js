/**
 * Deterministic time-driven SVG SimulationFigure for BOGO (inspired by AN Lab's nocap.ts).
 * Stages: 0-5.2s Bxb1 Single-Copy Integration | 5.2-11.0s 16-Drug Fitness Matrix |
 *         11.0-16.8s 11,597-ORF Similarity Network | 16.8-22.0s TAS-102 + ABT-263 Synergy.
 */
(() => {
  const W = 860, H = 370, DUR = 22.0;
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
    { start: 0, end: 5.2, en: "1. Single-Copy Bxb1 Integration — One precise human ORF per cell across 14,506 genes avoids noisy viral copy-number variance.", ko: "1. 단일 카피 Bxb1 통합 — 14,506개 인간 ORF를 세포당 정확히 1개씩 삽입해 바이러스 다중 카피 노이즈를 제거합니다." },
    { start: 5.2, end: 11.0, en: "2. 16-Drug Selection Matrix — Barcode enrichment (coral, resistance) vs. depletion (teal, sensitization) builds a 14,506 × 16 atlas.", ko: "2. 16종 항암제 반응 매트릭스 — 바코드 증감(코랄=내성, 틸=민감화)을 측정해 14,506 × 16 정량 지도를 구축합니다." },
    { start: 11.0, end: 16.8, en: "3. 11,597-ORF Similarity Network — Correlated multi-drug profiles self-organize into functional neighborhoods (apoptosis, endosome, adhesion).", ko: "3. 11,597개 ORF 유사도 네트워크 — 유사한 약물 반응 프로파일을 가진 유전자들이 세포자멸사·엔도좀 등 기능 모듈로 군집화됩니다." },
    { start: 16.8, end: 22.0, en: "4. Rational Combination — Targeting BCL2L1/BCL2L2 resistance with ABT-263 achieves tumor-selective synergy with TAS-102 (Bliss 34.6 vs 5.1).", ko: "4. 합리적 병용 전략 — BCL2L1/BCL2L2 내성 축을 ABT-263으로 차단해 TAS-102와 종양 선택적 시너지(Bliss 34.6 vs 5.1)를 입증합니다." },
  ];

  const rand = seeded(2026);
  const ORFS = Array.from({ length: 18 }, (_, r) =>
    Array.from({ length: 16 }, (__, c) => {
      const bias = r < 4 && c < 4 ? 0.8 : r >= 13 && c >= 10 ? -0.75 : (rand() - 0.5) * 1.1;
      return clamp(bias + (rand() - 0.5) * 0.55, -1, 1);
    })
  );
  const CLUSTERS = [
    { cx: 585, cy: 130, r: 44, color: "#fb7185", label: "BH3 / Apoptosis" },
    { cx: 695, cy: 155, r: 50, color: "#f59e0b", label: "Endolysosomal" },
    { cx: 635, cy: 234, r: 44, color: "#818cf8", label: "TGF-β / SMAD" },
    { cx: 746, cy: 224, r: 38, color: "#2dd4bf", label: "Cell Adhesion" },
  ];
  const NET_NODES = [];
  CLUSTERS.forEach((cl, ci) => {
    for (let i = 0; i < 16; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = (0.18 + rand() * 0.82) * cl.r;
      NET_NODES.push({ x: cl.cx + Math.cos(ang) * dist, y: cl.cy + Math.sin(ang) * dist, ci, color: cl.color, sz: 2.3 + rand() * 1.9 });
    }
  });
  const CELLS = Array.from({ length: 12 }, (_, i) => ({
    x: 56 + (i % 4) * 38,
    y: 120 + Math.floor(i / 4) * 42,
    c: ["#2dd4bf", "#818cf8", "#fb7185", "#f59e0b"][i % 4],
  }));

  function lfcColor(v) {
    if (v >= 0) {
      const a = 0.16 + v * 0.82;
      return `rgba(251,113,133,${a.toFixed(2)})`;
    }
    const a = 0.16 + -v * 0.82;
    return `rgba(45,212,191,${a.toFixed(2)})`;
  }

  function renderFrame(t) {
    const p1 = ph(t, 0.2, 4.6);
    const p2 = ph(t, 5.2, 10.2);
    const p3 = ph(t, 11.0, 16.0);
    const p4 = ph(t, 16.8, 21.0);
    const activeStage = STAGES.findIndex((s) => t >= s.start && t <= s.end);
    const st = activeStage === -1 ? 3 : activeStage;

    const parts = [];
    parts.push(`<rect width="${W}" height="${H}" fill="#0c1220"/>`);
    parts.push(`<defs>
      <radialGradient id="sg1" cx="20%" cy="40%" r="55%"><stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.14"/><stop offset="100%" stop-color="#0c1220" stop-opacity="0"/></radialGradient>
      <radialGradient id="sg2" cx="76%" cy="55%" r="50%"><stop offset="0%" stop-color="#818cf8" stop-opacity="0.16"/><stop offset="100%" stop-color="#0c1220" stop-opacity="0"/></radialGradient>
    </defs>`);
    parts.push(`<rect width="${W}" height="${H}" fill="url(#sg1)"/>`);
    parts.push(`<rect width="${W}" height="${H}" fill="url(#sg2)"/>`);

    // Subtle column headers
    const hdr = (x, num, txt, on) =>
      `<text x="${x}" y="38" fill="${on ? "#eef2f6" : "#64748b"}" font-size="11" font-family="JetBrains Mono,monospace" font-weight="600">${num} ${txt}</text>`;
    parts.push(hdr(40, "01", "Bxb1 SINGLE-COPY", st >= 0));
    parts.push(hdr(248, "02", "16-DRUG MATRIX", st >= 1));
    parts.push(hdr(520, "03", "SIMILARITY ATLAS", st >= 2));
    parts.push(`<line x1="226" y1="54" x2="226" y2="332" stroke="rgba(255,255,255,0.06)"/>`);
    parts.push(`<line x1="496" y1="54" x2="496" y2="332" stroke="rgba(255,255,255,0.06)"/>`);

    // Stage 1: Bxb1 landing-pad cells
    parts.push(`<rect x="38" y="88" width="168" height="172" rx="14" fill="rgba(255,255,255,0.03)" stroke="${st === 0 ? "#2dd4bf" : "rgba(255,255,255,0.09)"}" stroke-width="${st === 0 ? 1.5 : 1}"/>`);
    CELLS.forEach((cell, i) => {
      const cp = clamp((p1 * 12 - i * 0.65) / 2.2);
      const glow = cp > 0.2 ? 0.92 : 0.22;
      parts.push(`<circle cx="${cell.x}" cy="${cell.y}" r="14" fill="#131c2e" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>`);
      parts.push(`<circle cx="${cell.x}" cy="${cell.y}" r="${n1(4 + cp * 2.6)}" fill="${cell.c}" opacity="${glow.toFixed(2)}"/>`);
      if (cp > 0.05 && cp < 0.99) {
        parts.push(`<circle cx="${cell.x}" cy="${cell.y}" r="${n1(7 + (1 - cp) * 14)}" fill="none" stroke="${cell.c}" stroke-width="1.2" opacity="${(1 - cp).toFixed(2)}"/>`);
      }
    });
    parts.push(`<text x="122" y="284" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-family="Plus Jakarta Sans,sans-serif">14,506 human ORFs · 1 ORF / cell</text>`);
    parts.push(`<text x="122" y="302" text-anchor="middle" fill="#2dd4bf" font-size="10" font-family="JetBrains Mono,monospace">attP × attB → exact locus</text>`);

    // Connector 1 -> 2
    parts.push(`<path d="M208,174 L244,174" stroke="#2dd4bf" stroke-width="1.6" stroke-dasharray="4 3" opacity="${(0.25 + 0.75 * p2).toFixed(2)}"/>`);

    // Stage 2: 14,506 x 16 LFC heatmap
    const mx = 250, my = 88, cw = 13.5, ch = 10.6;
    parts.push(`<rect x="${mx - 6}" y="${my - 6}" width="${16 * cw + 12}" height="${18 * ch + 12}" rx="10" fill="rgba(255,255,255,0.025)" stroke="${st === 1 ? "#fb7185" : "rgba(255,255,255,0.08)"}"/>`);
    for (let r = 0; r < 18; r++) {
      for (let c = 0; c < 16; c++) {
        const reveal = clamp((p2 * 16 - c * 0.72) / 1.5);
        const col = reveal > 0.05 ? lfcColor(ORFS[r][c] * reveal) : "rgba(255,255,255,0.04)";
        parts.push(`<rect x="${n1(mx + c * cw + 1)}" y="${n1(my + r * ch + 1)}" width="${n1(cw - 2)}" height="${n1(ch - 2)}" rx="2" fill="${col}"/>`);
      }
    }
    parts.push(`<text x="${mx}" y="302" fill="#2dd4bf" font-size="9" font-family="JetBrains Mono,monospace">■ Sensitization (LFC &lt; 0)</text>`);
    parts.push(`<text x="${mx}" y="317" fill="#fb7185" font-size="9" font-family="JetBrains Mono,monospace">■ Resistance (LFC &gt; 0)</text>`);
    parts.push(`<text x="${mx + 108}" y="335" text-anchor="middle" fill="#64748b" font-size="9.5" font-family="JetBrains Mono,monospace">16 anticancer drugs × 4 classes</text>`);

    // Connector 2 -> 3
    parts.push(`<path d="M474,174 L516,174" stroke="#818cf8" stroke-width="1.6" stroke-dasharray="4 3" opacity="${(0.25 + 0.75 * p3).toFixed(2)}"/>`);

    // Stage 3: Similarity Network
    CLUSTERS.forEach((cl, ci) => {
      const isSpot = p4 > 0.1 && ci === 0;
      parts.push(`<circle cx="${cl.cx}" cy="${cl.cy}" r="${cl.r}" fill="${cl.color}" fill-opacity="${(p3 * (isSpot ? 0.16 : 0.07)).toFixed(2)}" stroke="${cl.color}" stroke-opacity="${(p3 * (isSpot ? 0.85 : 0.32)).toFixed(2)}" stroke-width="${isSpot ? 1.8 : 1}"/>`);
      parts.push(`<text x="${cl.cx}" y="${cl.cy + cl.r + 14}" text-anchor="middle" fill="${isSpot ? "#eef2f6" : "#94a3b8"}" font-size="9.5" font-family="JetBrains Mono,monospace" opacity="${p3.toFixed(2)}">${cl.label}</text>`);
    });
    if (p3 > 0.2) {
      for (let i = 0; i < NET_NODES.length; i += 2) {
        const a = NET_NODES[i], b = NET_NODES[i + 1];
        if (a && b && a.ci === b.ci) {
          parts.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${a.color}" stroke-opacity="${(p3 * 0.26).toFixed(2)}" stroke-width="0.9"/>`);
        }
      }
    }
    NET_NODES.forEach((nd) => {
      const sx = mx + 100, sy = my + 90;
      const x = sx + (nd.x - sx) * p3;
      const y = sy + (nd.y - sy) * p3;
      if (p3 > 0.03) {
        parts.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(nd.sz)}" fill="${nd.color}" opacity="${(0.25 + p3 * 0.72).toFixed(2)}"/>`);
      }
    });

    // Stage 4: Combination synergy callout card
    if (p4 > 0.05) {
      const op = p4.toFixed(2);
      const pulse = 1 + Math.sin(t * 5) * 0.18;
      parts.push(`<circle cx="585" cy="130" r="${n1(14 * pulse)}" fill="none" stroke="#f59e0b" stroke-width="2" opacity="${op}"/>`);
      parts.push(`<g opacity="${op}">
        <rect x="520" y="304" width="306" height="50" rx="11" fill="#131c2e" stroke="#f59e0b" stroke-opacity="0.7" stroke-width="1.2"/>
        <text x="536" y="324" fill="#f59e0b" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600">TAS-102 + ABT-263 (BCL2L1/2)</text>
        <text x="536" y="342" fill="#e2e8f0" font-size="10.1" font-family="Plus Jakarta Sans,sans-serif">HCT 116 WT Bliss: 34.6 mean / 63.0 max  ·  Normal: 5.1</text>
      </g>`);
    }

    // Progress bar at bottom
    parts.push(`<rect x="0" y="${H - 3}" width="${n1((t / DUR) * W)}" height="3" fill="#2dd4bf"/>`);
    return { svg: parts.join(""), stage: st };
  }

  document.addEventListener("DOMContentLoaded", () => {
    const svgEl = document.getElementById("bogo-sim-svg");
    const capEl = document.getElementById("bogo-sim-caption");
    const playBtn = document.getElementById("bogo-sim-play");
    const scrub = document.getElementById("bogo-sim-scrub");
    const tabs = document.querySelectorAll("[data-sim-stage]");
    if (!svgEl || !capEl) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = reduced ? 21.2 : 0;
    let playing = !reduced;
    let last = performance.now();

    function draw() {
      const { svg, stage } = renderFrame(t);
      svgEl.innerHTML = svg;
      const lang = window.getSiteLang ? window.getSiteLang() : "en";
      capEl.textContent = STAGES[stage][lang];
      if (scrub) scrub.value = String(t.toFixed(2));
      tabs.forEach((b, i) => b.classList.toggle("active", i === stage));
      if (playBtn) playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (playing) {
        t = (t + dt) % DUR;
        draw();
      }
      requestAnimationFrame(tick);
    }

    playBtn?.addEventListener("click", () => { playing = !playing; draw(); });
    scrub?.addEventListener("input", (e) => { t = parseFloat(e.target.value) || 0; playing = false; draw(); });
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-sim-stage"), 10);
        t = STAGES[idx].end - 0.6;
        playing = false;
        draw();
      });
    });
    window.addEventListener("bogo:langchange", draw);
    draw();
    requestAnimationFrame(tick);
  });
})();
