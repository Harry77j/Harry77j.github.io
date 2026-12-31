/** Animation 2 v2: 16-Drug Profile -> Pairwise Pearson r -> Co-Response Network -> SAFE Modules -> Rational Synergy. */
(() => {
  const W = 920, H = 342, DUR = 25.0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const ph = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const lerp = (a, b, k) => a + (b - a) * k;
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
    { start: 0.0, end: 4.5,
      en: "1. 16-Drug Profiling — Single-copy ORFeome cells are challenged across 16 chemotherapies (4 classes). Each gene row captures a 16-drug fitness vector (p < 0.05, |log2FC| ≥ 0.5).",
      ko: "1. 16종 항암제 프로파일링 — 단일 카피 ORFeome 세포를 4대 기전 16종 항암제로 처리합니다. 각 유전자 행은 16개 약물에 대한 반응 벡터(p < 0.05, |log2FC| ≥ 0.5)를 형성합니다.",
      fr: "1. Profilage sur 16 drogues — Les cellules ORFeome sont testées sur 16 chimiothérapies (4 classes). Chaque ligne forme un vecteur de réponse (p < 0,05, |log2FC| ≥ 0,5).",
      glossEn: "<b>ORF</b>: Open reading frame (gene coding sequence) · <b>log2FC</b>: Log2 fold change vs. DMSO control · <b>Topo</b>: Topoisomerase inhibitor · <b>MT</b>: Microtubule agent",
      glossKo: "<b>ORF</b>: 유전자 발현 서열(Open Reading Frame) · <b>log2FC</b>: DMSO 대조군 대비 로그2 배수 변화 · <b>Topo</b>: 토포이소머라제 억제제 · <b>MT</b>: 미세소관 표적제",
      glossFr: "<b>ORF</b> : Cadre ouvert de lecture · <b>log2FC</b> : Variation logarithmique (base 2) vs contrôle DMSO · <b>Topo</b> : Topoisomérase · <b>MT</b> : Microtubule" },
    { start: 4.5, end: 9.5,
      en: "2. Profile → Network Link — Two gene vectors (e.g., BCL2 & BCL2L2) are extracted and compared across all 16 drugs via Pearson correlation. High similarity (r ≥ 0.45) creates a dashed co-response edge.",
      ko: "2. 프로파일 → 네트워크 연결 — 두 유전자 행(예: BCL2, BCL2L2)의 16종 약물 벡터를 Pearson 상관계수로 비교합니다. 패턴이 유사하면(r ≥ 0.45) 점선 코리스폰스 엣지로 연결됩니다.",
      fr: "2. Profil → Lien réseau — Deux vecteurs (ex. BCL2 & BCL2L2) sont comparés sur 16 drogues par corrélation de Pearson. Une forte similarité (r ≥ 0,45) crée une arête de co-réponse.",
      glossEn: "<b>Pearson r</b>: Linear correlation coefficient (−1 to +1) measuring similarity across 16 drug responses",
      glossKo: "<b>Pearson r</b>: 두 유전자의 16종 약물 반응 패턴 유사도를 나타내는 선형 상관계수(−1 ~ +1)",
      glossFr: "<b>r de Pearson</b> : Coefficient de corrélation linéaire (−1 à +1) mesurant la similarité sur 16 drogues" },
    { start: 9.5, end: 14.5,
      en: "3. Global Co-Response Network — Repeating pairwise correlations across all responsive ORFs forms one unified circular network colored by tier (Core ≥ 7 drugs, Multidrug, Categorical, Peripheral).",
      ko: "3. 글로벌 코리스폰스 네트워크 — 모든 반응 유전자 쌍에 대해 상관관계를 계산하면 Core(≥ 7약물)·Multidrug·Categorical·Peripheral 계층으로 구성된 하나의 원형 글로벌 네트워크가 형성됩니다.",
      fr: "3. Réseau global de co-réponse — Les corrélations par paires construisent un réseau circulaire global coloré par niveau (Core ≥ 7 drogues, Multidrug, Categorical, Peripheral).",
      glossEn: "<b>Core</b>: Hits in ≥ 7 drugs · <b>Multidrug</b>: Multiple drug classes · <b>Categorical</b>: Class-specific · <b>Peripheral</b>: Single-drug hit",
      glossKo: "<b>Core</b>: 7종 이상 약물 반응 허브 · <b>Multidrug</b>: 다중 기전 반응 · <b>Categorical</b>: 특정 기전 특이 · <b>Peripheral</b>: 단일 약물 반응",
      glossFr: "<b>Core</b> : ≥ 7 drogues · <b>Multidrug</b> : Multi-classes · <b>Categorical</b> : Spécifique d'une classe · <b>Peripheral</b> : Drogue unique" },
    { start: 14.5, end: 19.0,
      en: "4. Functional Enrichment (SAFE) — Within the global network, enriched biological neighborhoods emerge: BH3 / Apoptosis, MVB / Endosome, TGF-β / SMAD, and Cell Adhesion.",
      ko: "4. 기능 농축 분석(SAFE) — 하나의 글로벌 네트워크 내부에서 BH3/세포자멸사, MVB/엔도좀, TGF-β/SMAD, 세포 접착 기능 영역이 농축되어 드러납니다.",
      fr: "4. Enrichissement fonctionnel (SAFE) — Au sein du réseau global émergent des quartiers biologiques enrichis : BH3/Apoptose, MVB/Endosome, TGF-β/SMAD et Adhésion cellulaire.",
      glossEn: "<b>GO</b>: Gene Ontology (standardized gene function terms) · <b>SAFE</b>: Spatial Analysis of Functional Enrichment · <b>BH3</b>: Apoptosis regulator family · <b>MVB</b>: Multivesicular body",
      glossKo: "<b>GO</b>: 유전자 온톨로지(Gene Ontology, 기능 분류 체계) · <b>SAFE</b>: 공간 기능 농축 분석 · <b>BH3</b>: 세포자멸사 조절 도메인 · <b>MVB</b>: 다소포체(엔도좀)",
      glossFr: "<b>GO</b> : Gene Ontology (ontologie fonctionnelle) · <b>SAFE</b> : Analyse spatiale d'enrichissement fonctionnel · <b>BH3</b> : Famille apoptotique · <b>MVB</b> : Corps multivésiculaire" },
    { start: 19.0, end: 25.0,
      en: "5. Rational Synergy Nomination — A resistance hub (BCL2 / BCL2L2) is paired with a targeted inhibitor (ABT-263), yielding strong TAS-102 + ABT-263 synergy (Bliss 34.6 vs 5.1 normal).",
      ko: "5. 합리적 병용 시너지 도출 — 내성 허브(BCL2 / BCL2L2)에 표적 억제제(ABT-263)를 매칭해 TAS-102 + ABT-263 병용 시너지(Bliss 34.6 vs 정상 5.1)를 검증했습니다.",
      fr: "5. Nomination rationnelle de synergie — Un hub de résistance (BCL2 / BCL2L2) est associé à un inhibiteur ciblé (ABT-263), validant la synergie TAS-102 + ABT-263 (Bliss 34,6 vs 5,1 sain).",
      glossEn: "<b>Bliss score</b>: Excess cell killing above expected independent drug effect",
      glossKo: "<b>Bliss 점수</b>: 두 약물의 단순 합산 기대치를 초과하는 병용 살상 시너지",
      glossFr: "<b>Score de Bliss</b> : Effet cytotoxique supérieur à l'indépendance attendue" },
  ];

  const STAGE_NOTES = [
    {
      en: { g: "Quantify gain-of-function fitness across 16 chemotherapies.", e: "Rows are human ORFs; columns are 16 drugs grouped by mechanism.", r: "Converts a screen into a quantitative fingerprint per gene." },
      ko: { g: "16종 항암제에 대한 과발현(GOF) 세포 생존 변화를 정량화합니다.", e: "행은 인간 ORF, 열은 4대 기전으로 묶인 16종 항암제입니다.", r: "각 유전자를 고유한 약물 반응 지문(벡터)으로 바꿉니다." },
      fr: { g: "Quantifier la viabilité GOF sur 16 chimiothérapies.", e: "Lignes : ORF humains ; colonnes : 16 drogues par mécanisme.", r: "Transforme le criblage en empreinte chimiothérapeutique." },
    },
    {
      en: { g: "Show directly how the heatmap turns into network edges.", e: "Two 16-drug vectors are compared using Pearson correlation r.", r: "Genes sharing drug profiles likely act in the same pathway." },
      ko: { g: "히트맵이 네트워크 엣지로 변환되는 원리를 직접 보여줍니다.", e: "두 유전자의 16종 약물 벡터 간 Pearson 상관계수(r)를 계산합니다.", r: "반응 패턴이 같은 유전자는 같은 경로/복합체일 가능성이 높습니다." },
      fr: { g: "Montrer comment la matrice devient un réseau.", e: "Deux vecteurs 16 drogues sont comparés via le r de Pearson.", r: "Des profils similaires indiquent souvent une voie commune." },
    },
    {
      en: { g: "Scale pairwise links to a proteome-wide functional map.", e: "Edges connect co-responsive ORFs; colors denote drug-response tiers.", r: "Separates broad Core/Multidrug hubs from drug-specific hits." },
      ko: { g: "쌍별 연결을 단백체 규모의 기능 지도로 확장합니다.", e: "점선 엣지는 코리스폰스 강도를, 노드 색은 반응 계층을 나타냅니다.", r: "다약제 핵심(Core/Multidrug) 허브와 특이 유전자를 분리합니다." },
      fr: { g: "Passer à une carte fonctionnelle à l'échelle du protéome.", e: "Les arêtes lient les ORF co-réactifs ; la couleur indique le niveau.", r: "Distingue les hubs Core/Multidrug des gènes spécifiques." },
    },
    {
      en: { g: "Summarize dense network regions into biological themes.", e: "SAFE identifies statistically enriched GO/pathway neighborhoods.", r: "Reveals mechanisms of resistance/sensitization without guessing." },
      ko: { g: "밀집된 네트워크 영역을 생물학적 기능 모듈로 요약합니다.", e: "SAFE 분석으로 GO/경로가 농축된 기능 구역을 표시합니다.", r: "가설 없이도 내성·감수성 기전을 구조적으로 발견합니다." },
      fr: { g: "Résumer les clusters denses en thèmes biologiques.", e: "SAFE détecte les quartiers enrichis en voies biologiques.", r: "Révèle des mécanismes de résistance sans a priori." },
    },
    {
      en: { g: "Translate a resistance hub into a validated drug combination.", e: "Pair a resistance gene with a targeted inhibitor; evaluate Bliss score.", r: "Demonstrates selective cancer killing over normal cells." },
      ko: { g: "내성 허브를 검증된 병용 항암 전략으로 연결합니다.", e: "내성 유전자 표적 억제제를 매칭해 Bliss 시너지 점수로 평가합니다.", r: "정상 세포 대비 암세포 선택적 살상 효과를 보여줍니다." },
      fr: { g: "Traduire un hub de résistance en combinaison validée.", e: "Associer un inhibiteur ciblé et évaluer le score de Bliss.", r: "Montre une cytotoxicité sélective pour les cellules cancéreuses." },
    },
  ];

  // Deterministic 16-drug × 12-gene matrix (4 classes × 4 drugs)
  const rand = seeded(104);
  const DRUG_GROUPS = [
    { lbl: "Antimetabolite", col: "#c81e51", s: 0, e: 3 },
    { lbl: "Platinum", col: "#d97706", s: 4, e: 7 },
    { lbl: "Topo", col: "#0f766e", s: 8, e: 11 },
    { lbl: "MT", col: "#1d6fb8", s: 12, e: 15 },
  ];
  const VEC_A = [0.85, 0.72, 0.61, 0.92, 0.25, -0.15, 0.34, 0.18, 0.64, 0.55, 0.42, -0.22, -0.58, -0.35, -0.12, -0.45]; // BCL2-like
  const VEC_B = [0.76, 0.65, 0.49, 0.88, 0.30, 0.08, 0.22, -0.05, 0.58, 0.40, 0.31, -0.18, -0.44, -0.51, 0.05, -0.32];  // BCL2L2-like
  const MAT = Array.from({ length: 12 }, (_, r) => {
    if (r === 2) return VEC_A;
    if (r === 3) return VEC_B;
    return Array.from({ length: 16 }, (__, c) => {
      let base = (rand() - 0.5) * 1.2;
      if (r < 2 && c < 4) base = 0.45 + rand() * 0.45;
      if (r >= 8 && c >= 12) base = -0.5 - rand() * 0.42;
      if (r >= 4 && r <= 6 && c >= 8 && c <= 11) base = 0.35 + rand() * 0.5;
      return clamp(base, -1, 1);
    });
  });

  // Compute exact Pearson r between VEC_A and VEC_B
  const pearson = (x, y) => {
    const mx = x.reduce((a, b) => a + b, 0) / x.length;
    const my = y.reduce((a, b) => a + b, 0) / y.length;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < x.length; i++) {
      num += (x[i] - mx) * (y[i] - my);
      dx += (x[i] - mx) ** 2;
      dy += (y[i] - my) ** 2;
    }
    return num / Math.sqrt(dx * dy || 1);
  };
  const R_AB = pearson(VEC_A, VEC_B);

  // Global circular co-response network + 4 embedded Spatial GO Enrichment regions
  const NET_CX = 460, NET_CY = 166, NET_R = 114;
  const TIER_COLS = ["#e11d48", "#f59e0b", "#10b981", "#2563eb"]; // Core, Multidrug, Categorical, Peripheral
  const DOMS = [
    { cx: 414, cy: 122, r: 44, col: "#e11d48", lbl: "BH3 / Apoptosis", ly: 66 },
    { cx: 512, cy: 124, r: 40, col: "#0f766e", lbl: "MVB / Endosome", ly: 72 },
    { cx: 412, cy: 212, r: 41, col: "#7c3aed", lbl: "TGF-β / SMAD", ly: 266 },
    { cx: 514, cy: 210, r: 38, col: "#1d6fb8", lbl: "Cell Adhesion", ly: 262 },
  ];
  const GN = [];
  DOMS.forEach((d, di) => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const rr = (0.24 + rand() * 0.65) * d.r;
      const isHub = di === 0 && (i === 0 || i === 1);
      const tCol = isHub ? TIER_COLS[0] : (rand() < 0.22 ? TIER_COLS[0] : rand() < 0.52 ? TIER_COLS[1] : rand() < 0.78 ? TIER_COLS[2] : TIER_COLS[3]);
      let nx = d.cx + Math.cos(a) * rr;
      let ny = d.cy + Math.sin(a) * rr;
      if (di === 0 && i === 0) { nx = d.cx - 17; ny = d.cy - 10; }
      if (di === 0 && i === 1) { nx = d.cx + 15; ny = d.cy + 13; }
      GN.push({
        x: nx,
        y: ny,
        di,
        tCol,
        domCol: d.col,
        r: isHub ? 5.8 : 2.9 + rand() * 1.5,
        lbl: di === 0 && i === 0 ? "BCL2" : di === 0 && i === 1 ? "BCL2L2" : "",
      });
    }
  });
  // Dense background nodes filling the global circular silhouette (~115 nodes)
  const BG_NODES = Array.from({ length: 115 }, () => {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * (NET_R - 5);
    return {
      x: NET_CX + Math.cos(a) * rr,
      y: NET_CY + Math.sin(a) * rr,
      r: 1.7 + rand() * 1.45,
      tCol: rand() < 0.14 ? TIER_COLS[1] : rand() < 0.44 ? TIER_COLS[2] : rand() < 0.80 ? TIER_COLS[3] : "#94a3b8",
    };
  });

  function drawHeatmap(s, t, p1, p2) {
    const mx = 22, my = 66, cw = 15.6, ch = 15.2;
    // Drug class headers
    DRUG_GROUPS.forEach((g) => {
      const x1 = mx + g.s * cw, x2 = mx + (g.e + 1) * cw - 2;
      s.push(`<line x1="${n1(x1)}" y1="${my - 6}" x2="${n1(x2)}" y2="${my - 6}" stroke="${g.col}" stroke-width="2.4" stroke-linecap="round" opacity="${(0.35 + 0.65 * p1).toFixed(2)}"/>`);
      s.push(`<text x="${n1((x1 + x2) / 2)}" y="${my - 11}" text-anchor="middle" fill="${g.col}" font-size="8.2" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${(0.45 + 0.55 * p1).toFixed(2)}">${g.lbl}</text>`);
    });
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 16; c++) {
        const rev = clamp((p1 * 18 - c * 0.85) / 1.5);
        const v = MAT[r][c] * rev;
        const fill = rev < 0.05 ? "#f1f5f9" : v >= 0
          ? `rgba(200,30,81,${(0.14 + v * 0.82).toFixed(2)})`
          : `rgba(29,111,184,${(0.14 + -v * 0.82).toFixed(2)})`;
        s.push(`<rect x="${n1(mx + c * cw)}" y="${n1(my + r * ch)}" width="${n1(cw - 1.8)}" height="${n1(ch - 2)}" rx="2" fill="${fill}"/>`);
      }
    }
    // Row highlight frame during Stage 2 (Vector -> Pearson r)
    const rowHi = clamp(ph(t, 4.3, 5.1) * (1 - ph(t, 9.2, 10.0)));
    if (rowHi > 0.02) {
      s.push(`<rect x="${mx - 2}" y="${my + 2 * ch - 1.5}" width="${n1(16 * cw + 2)}" height="${n1(ch * 2 + 1)}" rx="3" fill="none" stroke="#0f766e" stroke-width="2" opacity="${rowHi.toFixed(2)}"/>`);
      s.push(`<rect x="${mx}" y="${my + 2 * ch - 15.5}" width="166" height="13" rx="4" fill="#ffffff" fill-opacity="0.94" stroke="#0f766e" stroke-width="0.9" opacity="${rowHi.toFixed(2)}"/>`);
      s.push(`<text x="${mx + 6}" y="${my + 2 * ch - 6}" fill="#0f766e" font-size="8.2" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${rowHi.toFixed(2)}">Selected: BCL2 &amp; BCL2L2</text>`);
      // Connector beam into Stage 2 card
      const bx = mx + 16 * cw + 2, by = my + 3 * ch;
      s.push(`<path d="M ${n1(bx)} ${n1(by)} C ${n1(bx + 18)} ${n1(by)}, 292 126, 308 126" fill="none" stroke="#0f766e" stroke-width="1.8" stroke-dasharray="4 3" opacity="${(rowHi * 0.85).toFixed(2)}"/>`);
    }
    // Color bar legend
    const lx = 22, ly = 266;
    s.push(`<text x="${lx}" y="${ly}" fill="#475569" font-size="9.6" font-family="JetBrains Mono,monospace" font-weight="600">16 drugs × ORFs · log2FC (Drug / DMSO)</text>`);
    s.push(`<rect x="${lx}" y="${ly + 8}" width="248" height="8" rx="4" fill="url(#g-fc)"/>`);
    s.push(`<text x="${lx}" y="${ly + 28}" fill="#1d6fb8" font-size="9.5" font-family="JetBrains Mono,monospace" font-weight="700">Sensitization (−1.5)</text>`);
    s.push(`<text x="${lx + 248}" y="${ly + 28}" text-anchor="end" fill="#c81e51" font-size="9.5" font-family="JetBrains Mono,monospace" font-weight="700">Resistance (+1.5)</text>`);
  }

  function drawVectorBridge(s, t) {
    // Visible from t=4.5 to t=10.1
    const show = clamp(ph(t, 4.4, 5.1) * (1 - ph(t, 9.2, 10.0)));
    if (show <= 0.02) return;
    const grow = ph(t, 4.9, 6.8);
    const link = ph(t, 6.8, 8.6);

    s.push(`<g opacity="${show.toFixed(2)}">`);
    s.push(`<rect x="308" y="48" width="300" height="236" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>`);
    s.push(`<text x="322" y="68" fill="#0f172a" font-size="10.8" font-family="JetBrains Mono,monospace" font-weight="700">Pairwise 16-drug profile comparison</text>`);

    const bx = 324, bw = 268, step = bw / 16;
    const drawBars = (vec, label, cy, colLabel) => {
      s.push(`<text x="${bx}" y="${cy - 30}" fill="${colLabel}" font-size="10.2" font-family="JetBrains Mono,monospace" font-weight="700">${label}</text>`);
      s.push(`<line x1="${bx}" y1="${cy}" x2="${bx + bw}" y2="${cy}" stroke="#cbd5e1" stroke-width="1"/>`);
      vec.forEach((v, i) => {
        const rev = clamp(grow * 1.4 - i * 0.025);
        const h = Math.abs(v) * 24 * rev;
        const y = v >= 0 ? cy - h : cy;
        const fill = v >= 0 ? "#c81e51" : "#1d6fb8";
        s.push(`<rect x="${n1(bx + i * step + 1.5)}" y="${n1(y)}" width="${n1(step - 3.5)}" height="${n1(h)}" rx="1.6" fill="${fill}" opacity="0.88"/>`);
      });
    };
    drawBars(VEC_A, "Gene A · BCL2 (16 drugs)", 114, "#0f172a");
    drawBars(VEC_B, "Gene B · BCL2L2 (16 drugs)", 184, "#0f172a");

    // Matching dashed vertical guide lines across peaks
    if (grow > 0.65) {
      const mOp = clamp((grow - 0.65) / 0.35) * 0.35;
      [0, 3, 8, 12].forEach((i) => {
        const gx = bx + i * step + step / 2 - 0.25;
        s.push(`<line x1="${n1(gx)}" y1="90" x2="${n1(gx)}" y2="208" stroke="#0f766e" stroke-dasharray="2 2" stroke-width="1" opacity="${mOp.toFixed(2)}"/>`);
      });
    }

    // Output edge creation preview
    const rVal = (R_AB * link).toFixed(2);
    s.push(`<line x1="366" y1="242" x2="${n1(366 + 184 * link)}" y2="242" stroke="#0f766e" stroke-width="2.6" stroke-dasharray="6 4"/>`);
    s.push(`<circle cx="366" cy="242" r="14" fill="#e11d48" stroke="#0f172a" stroke-width="1.6"/>`);
    s.push(`<text x="366" y="245" text-anchor="middle" fill="#fff" font-size="7.5" font-family="JetBrains Mono,monospace" font-weight="700">BCL2</text>`);
    s.push(`<circle cx="550" cy="242" r="14" fill="#e11d48" stroke="#0f172a" stroke-width="1.6"/>`);
    s.push(`<text x="550" y="245" text-anchor="middle" fill="#fff" font-size="6.4" font-family="JetBrains Mono,monospace" font-weight="700">BCL2L2</text>`);

    s.push(`<rect x="415" y="229" width="86" height="24" rx="12" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.4" opacity="${(0.3 + 0.7 * link).toFixed(2)}"/>`);
    s.push(`<text x="458" y="245" text-anchor="middle" fill="#0f766e" font-size="11.2" font-family="JetBrains Mono,monospace" font-weight="700">r = +${rVal}</text>`);
    s.push(`<text x="458" y="272" text-anchor="middle" fill="#64748b" font-size="9.0" font-family="JetBrains Mono,monospace" font-weight="600">Pearson r ≥ 0.45 → link · r ≈ 0 → no edge</text>`);
    s.push(`</g>`);
  }

  function drawNetworkAndSafe(s, t) {
    const netOp = ph(t, 9.6, 11.4);
    if (netOp <= 0.02) return;
    const safeOp = ph(t, 14.5, 16.5);
    const synFocus = ph(t, 19.0, 20.6);

    s.push(`<g opacity="${netOp.toFixed(2)}">`);
    // Outer global circular co-response network backdrop
    const bgDim = lerp(1.0, 0.35, synFocus);
    s.push(`<circle cx="${NET_CX}" cy="${NET_CY}" r="${NET_R}" fill="#f8fafc" fill-opacity="0.72" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 3" opacity="${bgDim.toFixed(2)}"/>`);

    // Inter-module & background cross-links (dense unified global network)
    const ALL_N = [...GN, ...BG_NODES];
    for (let i = 0; i < BG_NODES.length; i++) {
      const a = BG_NODES[i];
      let drawn = 0;
      for (let j = i + 1; j < ALL_N.length && drawn < 4; j++) {
        const b = ALL_N[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > 28) continue;
        s.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="#94a3b8" stroke-width="0.55" stroke-opacity="${(0.24 * bgDim).toFixed(2)}"/>`);
        drawn++;
      }
    }
    // Cross-module bridges between neighboring SAFE regions
    for (let i = 0; i < GN.length; i++) {
      const a = GN[i];
      for (let j = i + 1; j < GN.length; j++) {
        const b = GN[j];
        if (a.di === b.di) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > 46) continue;
        s.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="#94a3b8" stroke-width="0.75" stroke-opacity="${(0.32 * bgDim).toFixed(2)}"/>`);
      }
    }

    // Spatial GO Enrichment (SAFE) regions glowing INSIDE the global network
    if (safeOp > 0.02) {
      DOMS.forEach((d, di) => {
        const hi = synFocus > 0.05 && di === 0;
        const op = safeOp * (di === 0 ? 1.0 : lerp(1.0, 0.16, synFocus));
        s.push(`<circle cx="${d.cx}" cy="${d.cy}" r="${n1(d.r * (0.88 + 0.12 * safeOp))}" fill="${d.col}" fill-opacity="${(op * (hi ? 0.18 : 0.09)).toFixed(2)}" stroke="${d.col}" stroke-opacity="${(op * (hi ? 0.92 : 0.48)).toFixed(2)}" stroke-width="${hi ? 2.2 : 1.2}"/>`);
      });
    }

    // Intra-module dashed teal co-response edges (matching Explorer)
    for (let i = 0; i < GN.length; i++) {
      const a = GN[i];
      for (let j = i + 1; j < GN.length; j++) {
        const b = GN[j];
        if (a.di !== b.di) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > 44) continue;
        const hi = a.di === 0 && synFocus > 0.05;
        const op = (a.di === 0 ? 0.65 : lerp(0.50, 0.10, synFocus)) * netOp;
        s.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${hi ? "#e11d48" : "#0f766e"}" stroke-dasharray="${hi ? "none" : "3 2"}" stroke-width="${hi ? 1.5 : 1.0}" stroke-opacity="${op.toFixed(2)}"/>`);
      }
    }

    // Background nodes: tier-colored in Stage 3, turn gray when Spatial GO Enrichment highlights the 4 regions
    const bgGray = ph(t, 14.3, 15.6);
    BG_NODES.forEach((g) => {
      const col = bgGray > 0.5 ? "#94a3b8" : g.tCol;
      const op = lerp(0.68, 0.42, bgGray) * bgDim;
      s.push(`<circle cx="${n1(g.x)}" cy="${n1(g.y)}" r="${n1(g.r)}" fill="${col}" opacity="${op.toFixed(2)}"/>`);
    });

    // Nodes colored by response tier
    GN.forEach((g) => {
      const op = g.di === 0 ? 1.0 : lerp(1.0, 0.16, synFocus);
      const isHub = g.lbl.length > 0;
      s.push(`<circle cx="${n1(g.x)}" cy="${n1(g.y)}" r="${n1(g.r)}" fill="${g.tCol}" stroke="${isHub ? "#0f172a" : "#fff"}" stroke-width="${isHub ? 1.8 : 1.0}" opacity="${op.toFixed(2)}"/>`);
    });
    // Domain labels placed cleanly around the outer perimeter of the global circle
    if (safeOp > 0.05) {
      DOMS.forEach((d, di) => {
        const hi = synFocus > 0.05 && di === 0;
        const op = safeOp * (di === 0 ? 1.0 : lerp(1.0, 0.22, synFocus));
        const lw = d.lbl.length * 5.7 + 12;
        s.push(`<rect x="${n1(d.cx - lw / 2)}" y="${n1(d.ly - 10)}" width="${n1(lw)}" height="14" rx="5" fill="#ffffff" fill-opacity="0.92" stroke="${d.col}" stroke-opacity="${(op * 0.55).toFixed(2)}" stroke-width="0.9" opacity="${op.toFixed(2)}"/>`);
        s.push(`<text x="${d.cx}" y="${d.ly}" text-anchor="middle" fill="${hi ? "#0f172a" : "#334155"}" font-size="9.0" font-family="JetBrains Mono,monospace" font-weight="${hi ? 700 : 600}" opacity="${op.toFixed(2)}">${d.lbl}</text>`);
      });
    }
    // Hub labels drawn on top of all nodes
    if (safeOp > 0.3 || synFocus > 0.1) {
      GN.forEach((g) => {
        if (!g.lbl) return;
        const lw = g.lbl.length * 6.0 + 8;
        const ly = g.lbl === "BCL2" ? g.y - g.r - 14 : g.y + g.r + 3;
        s.push(`<rect x="${n1(g.x - lw / 2)}" y="${n1(ly)}" width="${n1(lw)}" height="12.5" rx="4" fill="#ffffff" fill-opacity="0.96" stroke="#0f172a" stroke-width="0.9" opacity="${Math.max(safeOp, synFocus).toFixed(2)}"/>`);
        s.push(`<text x="${n1(g.x)}" y="${n1(ly + 9.1)}" text-anchor="middle" fill="#0f172a" font-size="8.4" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${Math.max(safeOp, synFocus).toFixed(2)}">${g.lbl}</text>`);
      });
    }

    // Tier legend row
    const lgY = 304;
    const lgItems = [
      { lbl: "Core", col: TIER_COLS[0], x: 318 },
      { lbl: "Multidrug", col: TIER_COLS[1], x: 372 },
      { lbl: "Categorical", col: TIER_COLS[2], x: 452 },
      { lbl: "Peripheral", col: TIER_COLS[3], x: 540 },
    ];
    lgItems.forEach((it) => {
      s.push(`<circle cx="${it.x}" cy="${lgY - 3}" r="4" fill="${it.col}"/>`);
      s.push(`<text x="${it.x + 8}" y="${lgY}" fill="#475569" font-size="9.4" font-family="JetBrains Mono,monospace" font-weight="600">${it.lbl}</text>`);
    });
    s.push(`</g>`);
  }

  function drawSynergy(s, t) {
    const p5 = ph(t, 19.0, 20.8);
    if (p5 <= 0.02) return;
    // Animated nomination arrow from BH3 hub -> Column 3
    s.push(`<path d="M 432 96 C 510 56, 590 60, 636 82" fill="none" stroke="#e11d48" stroke-width="2" stroke-dasharray="5 3" opacity="${(p5 * 0.85).toFixed(2)}"/>`);
    s.push(`<polygon points="632,76 642,84 630,87" fill="#e11d48" opacity="${(p5 * 0.85).toFixed(2)}"/>`);

    s.push(`<g opacity="${p5.toFixed(2)}">`);
    // Clean 2-step nomination flow (no redundant DB/gene/Bliss subtext)
    const steps = [
      { n: "1", title: "Resistance Hub", col: "#c81e51", y: 58 },
      { n: "2", title: "Match Inhibitor", col: "#0f766e", y: 94 },
    ];
    steps.forEach((st) => {
      s.push(`<rect x="646" y="${st.y}" width="252" height="28" rx="7" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1"/>`);
      s.push(`<circle cx="662" cy="${st.y + 14}" r="8.5" fill="${st.col}"/>`);
      s.push(`<text x="662" y="${st.y + 17.5}" text-anchor="middle" fill="#fff" font-size="9" font-family="JetBrains Mono,monospace" font-weight="700">${st.n}</text>`);
      s.push(`<text x="679" y="${st.y + 17.8}" fill="#0f172a" font-size="10.4" font-family="Plus Jakarta Sans,sans-serif" font-weight="700">${st.title}</text>`);
    });

    // Example combo title + Bliss Synergy Bars (cancer vs normal selectivity)
    s.push(`<text x="646" y="146" fill="#0f172a" font-size="11.6" font-family="JetBrains Mono,monospace" font-weight="700">TAS-102 + ABT-263</text>`);
    s.push(`<text x="898" y="146" text-anchor="end" fill="#64748b" font-size="9.0" font-family="JetBrains Mono,monospace" font-weight="600">Bliss score</text>`);
    const bars = [
      { lbl: "HCT 116 WT", val: 34.6, max: 63.0, col: "#c81e51" },
      { lbl: "MIA PaCa-2", val: 19.6, max: 50.5, col: "#c81e51" },
      { lbl: "HCT 116 KO", val: 18.2, max: 48.4, col: "#c81e51" },
      { lbl: "hTERT-HPNE (normal)", val: 5.1, max: 12.1, col: "#94a3b8" },
    ];
    const barProg = ph(t, 20.0, 23.4);
    bars.forEach((b, i) => {
      const by = 172 + i * 32;
      s.push(`<text x="646" y="${by}" fill="#1e293b" font-size="10.2" font-family="Plus Jakarta Sans,sans-serif" font-weight="700">${b.lbl}</text>`);
      s.push(`<text x="898" y="${by}" text-anchor="end" fill="${b.col}" font-size="10.0" font-family="JetBrains Mono,monospace" font-weight="700">${n1(b.val * Math.max(0.01, barProg))}</text>`);
      s.push(`<rect x="646" y="${by + 5}" width="252" height="10" rx="5" fill="#f1f5f9"/>`);
      s.push(`<rect x="646" y="${by + 5}" width="${n1((b.max / 65) * 252 * barProg)}" height="10" rx="5" fill="${b.col}" opacity="0.24"/>`);
      s.push(`<rect x="646" y="${by + 5}" width="${n1((b.val / 65) * 252 * barProg)}" height="10" rx="5" fill="${b.col}"/>`);
    });
    // Inline swatch legend for Mean vs Max Bliss score
    s.push(`<rect x="646" y="301" width="12" height="8" rx="3" fill="#c81e51"/>`);
    s.push(`<text x="663" y="308" fill="#475569" font-size="9.2" font-family="JetBrains Mono,monospace" font-weight="600">Mean Bliss score</text>`);
    s.push(`<rect x="772" y="301" width="12" height="8" rx="3" fill="#c81e51" opacity="0.28"/>`);
    s.push(`<text x="789" y="308" fill="#475569" font-size="9.2" font-family="JetBrains Mono,monospace" font-weight="600">Max Bliss score</text>`);
    s.push(`</g>`);
  }

  function draw(t) {
    const p1 = ph(t, 0.2, 3.8);
    const st = STAGES.findIndex((s) => t >= s.start && t <= s.end);
    const stage = st === -1 ? STAGES.length - 1 : st;
    const col2Title = stage <= 1
      ? "02  VECTOR → CORRELATION"
      : stage === 2
        ? "03  CO-RESPONSE NETWORK"
        : "04  FUNCTIONAL ENRICHMENT";
    const col2Show = ph(t, 4.4, 5.0);
    const col3Show = ph(t, 19.0, 20.2);
    const s = [
      `<defs><linearGradient id="g-fc" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#1d6fb8"/><stop offset="50%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#c81e51"/></linearGradient></defs>`,
      `<rect width="${W}" height="${H}" fill="#fbfcfd"/>`,
      // Column headers (progressive reveal: 01 alone -> +02/03/04 -> +05)
      `<text x="22" y="28" fill="${stage === 0 ? "#0f172a" : "#64748b"}" font-size="11.6" font-family="JetBrains Mono,monospace" font-weight="700">01  16-DRUG PROFILE</text>`,
      col2Show > 0.02 ? `<line x1="292" y1="40" x2="292" y2="322" stroke="#e5e7eb" opacity="${col2Show.toFixed(2)}"/>` : "",
      col2Show > 0.02 ? `<text x="310" y="28" fill="${stage >= 1 && stage <= 3 ? "#0f172a" : "#64748b"}" font-size="11.6" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${col2Show.toFixed(2)}">${col2Title}</text>` : "",
      col3Show > 0.02 ? `<line x1="628" y1="40" x2="628" y2="322" stroke="#e5e7eb" opacity="${col3Show.toFixed(2)}"/>` : "",
      col3Show > 0.02 ? `<text x="646" y="28" fill="${stage === 4 ? "#0f172a" : "#64748b"}" font-size="11.6" font-family="JetBrains Mono,monospace" font-weight="700" opacity="${col3Show.toFixed(2)}">05  SYNERGY NOMINATION</text>` : "",
    ];

    drawHeatmap(s, t, p1, ph(t, 4.5, 9.5));
    drawVectorBridge(s, t);
    drawNetworkAndSafe(s, t);
    drawSynergy(s, t);

    // Bottom progress bar
    s.push(`<rect x="0" y="${H - 3}" width="${n1((t / DUR) * W)}" height="3" fill="#0f766e"/>`);
    return { svg: s.join(""), stage };
  }

  document.addEventListener("DOMContentLoaded", () => {
    const svgEl = document.getElementById("sim-net-svg");
    const capEl = document.getElementById("sim-net-cap");
    const glossEl = document.getElementById("sim-net-gloss");
    const notesBody = document.getElementById("net-hud-notes-body");
    const wrapEl = svgEl?.closest(".sim-stage-wrap");
    const playBtn = document.getElementById("sim-net-play");
    const scrub = document.getElementById("sim-net-scrub");
    const tabs = document.querySelectorAll("[data-net-stage]");
    if (!svgEl || !capEl) return;

    let t = 0, playing = false, last = performance.now(), lastStage = -1;
    function focusStage(stage) {
      if (!wrapEl || wrapEl.scrollWidth <= wrapEl.clientWidth + 4) return;
      const maxScroll = wrapEl.scrollWidth - wrapEl.clientWidth;
      const target = stage === 0 ? 0 : stage === 4 ? maxScroll : Math.max(0, Math.min(maxScroll, (460 / W) * wrapEl.scrollWidth - wrapEl.clientWidth / 2));
      wrapEl.scrollTo({ left: target, behavior: "smooth" });
    }
    function render(allowScroll = false) {
      const { svg, stage } = draw(t);
      const lang = window.getSiteLang ? window.getSiteLang() : "en";
      svgEl.innerHTML = svg;
      capEl.textContent = STAGES[stage][lang] || STAGES[stage].en;
      if (glossEl) {
        glossEl.innerHTML = lang === "ko" ? STAGES[stage].glossKo : lang === "fr" ? STAGES[stage].glossFr : STAGES[stage].glossEn;
      }
      if (notesBody && STAGE_NOTES[stage]) {
        const n = STAGE_NOTES[stage][lang] || STAGE_NOTES[stage].en;
        const lbls = lang === "ko" ? ["목표", "설명", "의의"] : lang === "fr" ? ["Objectif", "Explication", "Pertinence"] : ["Goal", "Explanation", "Relevance"];
        notesBody.innerHTML = `<div><strong>${lbls[0]}:</strong> ${n.g}</div><div><strong>${lbls[1]}:</strong> ${n.e}</div><div><strong>${lbls[2]}:</strong> ${n.r}</div>`;
      }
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
    tabs.forEach((b) => b.addEventListener("click", () => {
      const idx = parseInt(b.getAttribute("data-net-stage"), 10);
      t = idx === 0 ? 1.8 : idx === 1 ? 8.2 : idx === 2 ? 12.6 : idx === 3 ? 17.2 : 22.8;
      playing = false;
      render(true);
    }));
    window.addEventListener("bogo:langchange", () => render(false));
    render(false);
    requestAnimationFrame(tick);
  });
})();
