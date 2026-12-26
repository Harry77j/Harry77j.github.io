/**
 * Unified HuRI-Style BOGO Interaction Explorer (Cytoscape.js Gene-Drug & ORF-ORF Co-Response Graph
 * + integrated Global Similarity Map + 16-Drug Chemotherapy Profile + Hit Table). No Volcano Plot.
 */
(() => {
  const P_SIG = -Math.log10(0.05), FC_THR = 0.5;
  const DOM_COLS = ["#e11d48", "#0f766e", "#7c3aed", "#1d6fb8"];
  const TIER_COLS = { Core: "#c81e51", Multidrug: "#d97706", Categorical: "#0f766e", Peripheral: "#1d6fb8", "Non-respondent": "#94a3b8" };
  const QUICK = ["BCL2", "BCL2L2", "MTCH2", "HEBP2", "SNF8", "DEDD2", "TYMS", "PARP1"];
  let summary = null, full = null, hpa = null, tx = null, depmap = null, cy = null;
  let activeDrug = "TAS102", activeIdx = -1, multiIdxs = [], hubMode = "gene", edgeFilter = "all", viewTab = "graph", colorMode = "lfc", layoutMode = "concentric";
  let showStringPpi = false, stringCache = new Map();
  let sigMode = "pval", filterDir = "all", query = "", sortCol = "fc", sortAsc = false, page = 0;
  let view = { scale: 1, tx: 0, ty: 0 }, bounds = null, dragging = null;
  let domMap = new Map(), endoSet = new Set(), netHits = [];

  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
  const pStr = (mp) => { if (mp == null) return "—"; const p = Math.pow(10, -mp); return p < 0.001 ? p.toExponential(1) : p.toFixed(3); };
  const isHit = (f, p) => f !== null && p !== null && Math.abs(f) >= FC_THR && p >= P_SIG;
  const track = (name, params = {}) => { if (typeof window.gtag === "function") window.gtag("event", name, params); };

  function initCytoscape() {
    if (!window.cytoscape || !$("cy-network")) return;
    cy = window.cytoscape({
      container: $("cy-network"),
      wheelSensitivity: 0.22,
      minZoom: 0.45,
      maxZoom: 2.6,
      style: [
        { selector: "node", style: { label: "data(label)", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 600, color: "#0f172a", "text-valign": "bottom", "text-margin-y": 5, "background-color": "data(color)", width: "data(size)", height: "data(size)", "border-width": "data(bw)", "border-color": "data(bc)", "text-background-color": "#ffffff", "text-background-opacity": 0.85, "text-background-padding": 2, "text-background-shape": "roundrectangle" } },
        { selector: "node[kind='drug']", style: { shape: "round-rectangle", width: "label", height: 22, padding: "8px", "text-valign": "center", "text-margin-y": 0, color: "#ffffff", "text-background-opacity": 0, "font-size": 9.2 } },
        { selector: "node[kind='hub']", style: { "font-size": 12, "font-weight": 700, "z-index": 20 } },
        { selector: "edge", style: { width: "data(w)", "line-color": "data(color)", "curve-style": "bezier", opacity: 0.86 } },
        { selector: "edge[etype='corr']", style: { "line-style": "dashed", label: "data(rlabel)", "font-family": "JetBrains Mono, monospace", "font-size": 8.5, color: "#475569", "text-background-color": "#ffffff", "text-background-opacity": 0.88, "text-background-padding": 1.5, opacity: 0.72 } },
        { selector: "edge[etype='string']", style: { "line-style": "dotted", "line-color": "#7c3aed", width: "data(w)", label: "data(rlabel)", "font-family": "JetBrains Mono, monospace", "font-size": 8, color: "#6d28d9", "text-background-color": "#ffffff", "text-background-opacity": 0.9, "text-background-padding": 1.5, opacity: 0.85 } },
        { selector: "node[kind='string']", style: { "border-style": "dashed", "border-color": "#7c3aed", "border-width": 2, "background-color": "#ede9fe", color: "#5b21b6" } },
      ],
    });
    cy.on("tap", "node", (evt) => {
      const d = evt.target.data();
      if (d.orfIdx !== undefined) { hubMode = "gene"; selectGeneByIdx(d.orfIdx); }
      else if (d.drugKey) { activeDrug = d.drugKey; if ($("drug-select")) $("drug-select").value = activeDrug; hubMode = "drug"; renderGraph(); renderGene(); renderTable(); }
    });
  }

  function buildGeneSubnetwork(idx) {
    const els = [], sym = full.symbol[idx], tier = full.type[idx] || "Peripheral";
    els.push({ data: { id: `g_${idx}`, label: sym, kind: "hub", orfIdx: idx, color: TIER_COLS[tier] || "#0f766e", size: 38, bw: 3, bc: "#0f172a" } });
    const partners = edgeFilter === "drug" ? [] : (full.corr[idx] || []).slice(0, 8);
    const partnerSet = new Map(partners);
    partners.forEach(([pi, r], k) => {
      const pt = full.type[pi] || "Peripheral";
      els.push({ data: { id: `g_${pi}`, label: full.symbol[pi], kind: "orf", orfIdx: pi, color: TIER_COLS[pt] || "#1d6fb8", size: pt === "Core" ? 26 : 21, bw: 1.5, bc: "#ffffff" } });
      els.push({ data: { id: `ec_${idx}_${pi}`, source: `g_${idx}`, target: `g_${pi}`, etype: "corr", rlabel: k < 5 ? `r=${r.toFixed(2)}` : "", w: 1.2 + (r - 0.45) * 3.2, color: "#0f766e" } });
    });
    for (let a = 0; a < partners.length; a++) {
      const [pa] = partners[a], ca = full.corr[pa] || [];
      for (const [pb, r2] of ca) {
        if (pb > pa && partnerSet.has(pb) && r2 >= 0.68) {
          els.push({ data: { id: `ec_${pa}_${pb}`, source: `g_${pa}`, target: `g_${pb}`, etype: "corr", rlabel: "", w: 1.1, color: "#cbd5e1" } });
        }
      }
    }
    if (edgeFilter !== "corr") {
      full.drugs.forEach((dk) => {
        const f = full.fc[dk][idx], p = full.mp[dk][idx];
        if (!isHit(f, p)) return;
        els.push({ data: { id: `d_${dk}`, label: dk, kind: "drug", drugKey: dk, color: f > 0 ? "#c81e51" : "#1d6fb8", size: 28, bw: dk === activeDrug ? 2.5 : 0, bc: "#0f172a" } });
        els.push({ data: { id: `ed_${idx}_${dk}`, source: `g_${idx}`, target: `d_${dk}`, etype: f > 0 ? "res" : "sen", w: Math.min(4.8, 1.4 + Math.abs(f) * 1.3), color: f > 0 ? "#c81e51" : "#1d6fb8" } });
        partners.slice(0, 5).forEach(([pi]) => {
          const pf = full.fc[dk][pi], pp = full.mp[dk][pi];
          if (isHit(pf, pp) && Math.sign(pf) === Math.sign(f)) {
            els.push({ data: { id: `ed_${pi}_${dk}`, source: `g_${pi}`, target: `d_${dk}`, etype: pf > 0 ? "res" : "sen", w: 1.1, color: pf > 0 ? "rgba(200,30,81,0.35)" : "rgba(29,111,184,0.35)" } });
          }
        });
      });
    }
    return els;
  }

  function buildDrugSubnetwork(dk) {
    const els = [{ data: { id: `d_${dk}`, label: dk, kind: "drug", drugKey: dk, color: "#0f172a", size: 34, bw: 2, bc: "#0f766e" } }];
    const th = summary.top_hits[dk] || { resist: [], sensit: [] };
    const picked = [...th.resist.slice(0, 8), ...th.sensit.slice(0, 8)];
    const pSet = new Set(picked.map((x) => x.i));
    picked.forEach((h) => {
      const f = h.fc;
      els.push({ data: { id: `g_${h.i}`, label: h.s, kind: "orf", orfIdx: h.i, color: f > 0 ? "#c81e51" : "#1d6fb8", size: 23, bw: h.i === activeIdx ? 2.5 : 1.2, bc: h.i === activeIdx ? "#0f172a" : "#ffffff" } });
      els.push({ data: { id: `ed_${h.i}_${dk}`, source: `d_${dk}`, target: `g_${h.i}`, etype: f > 0 ? "res" : "sen", w: Math.min(4.5, 1.3 + Math.abs(f) * 1.1), color: f > 0 ? "#c81e51" : "#1d6fb8" } });
    });
    picked.forEach((h) => {
      (full.corr[h.i] || []).forEach(([nb, r]) => {
        if (nb > h.i && pSet.has(nb) && r >= 0.62) els.push({ data: { id: `ec_${h.i}_${nb}`, source: `g_${h.i}`, target: `g_${nb}`, etype: "corr", rlabel: "", w: 1.2, color: "#94a3b8" } });
      });
    });
    return els;
  }

  function buildMultiSubnetwork(idxs) {
    const els = [], idSet = new Set(idxs), nodeAdded = new Set(), drugAdded = new Set();
    idxs.forEach((idx) => {
      const sym = full.symbol[idx], tier = full.type[idx] || "Peripheral";
      els.push({ data: { id: `g_${idx}`, label: sym, kind: "hub", orfIdx: idx, color: TIER_COLS[tier] || "#0f766e", size: 36, bw: 3, bc: "#0f172a" } });
      nodeAdded.add(idx);
    });
    if (edgeFilter !== "drug") {
      idxs.forEach((idx) => {
        (full.corr[idx] || []).forEach(([pi, r]) => {
          if (idSet.has(pi) && pi > idx) {
            els.push({ data: { id: `ec_${idx}_${pi}`, source: `g_${idx}`, target: `g_${pi}`, etype: "corr", rlabel: `r=${r.toFixed(2)}`, w: 1.5 + (r - 0.45) * 3.0, color: "#0f766e" } });
          }
        });
      });
      // Add top 2 shared partners not already queried
      const pScore = new Map();
      idxs.forEach((idx) => (full.corr[idx] || []).slice(0, 6).forEach(([pi, r]) => { if (!idSet.has(pi)) pScore.set(pi, (pScore.get(pi) || 0) + 1); }));
      [...pScore.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([pi]) => {
        const pt = full.type[pi] || "Peripheral";
        els.push({ data: { id: `g_${pi}`, label: full.symbol[pi], kind: "orf", orfIdx: pi, color: TIER_COLS[pt] || "#1d6fb8", size: 22, bw: 1.5, bc: "#ffffff" } });
        nodeAdded.add(pi);
        idxs.forEach((idx) => {
          const hit = (full.corr[idx] || []).find(([x]) => x === pi);
          if (hit) els.push({ data: { id: `ec_${idx}_${pi}`, source: `g_${idx}`, target: `g_${pi}`, etype: "corr", rlabel: "", w: 1.1, color: "#94a3b8" } });
        });
      });
    }
    if (edgeFilter !== "corr") {
      full.drugs.forEach((dk) => {
        const hits = idxs.filter((idx) => isHit(full.fc[dk][idx], full.mp[dk][idx]));
        if (!hits.length) return;
        if (!drugAdded.has(dk)) {
          els.push({ data: { id: `d_${dk}`, label: dk, kind: "drug", drugKey: dk, color: hits.length >= 2 ? "#0f172a" : (full.fc[dk][hits[0]] > 0 ? "#c81e51" : "#1d6fb8"), size: 28, bw: hits.length >= 2 ? 2 : 0, bc: "#0f766e" } });
          drugAdded.add(dk);
        }
        hits.forEach((idx) => {
          const f = full.fc[dk][idx];
          els.push({ data: { id: `ed_${idx}_${dk}`, source: `g_${idx}`, target: `d_${dk}`, etype: f > 0 ? "res" : "sen", w: Math.min(4.6, 1.4 + Math.abs(f) * 1.2), color: f > 0 ? "#c81e51" : "#1d6fb8" } });
        });
      });
    }
    return els;
  }

  function renderGraph() {
    if (!full) return;
    if (viewTab === "map") { drawGlobalMap(); return; }
    if (!cy) initCytoscape();
    if (!cy) return;
    const isMulti = hubMode === "multi" && multiIdxs.length >= 2;
    const els = isMulti ? buildMultiSubnetwork(multiIdxs) : (hubMode === "drug" ? buildDrugSubnetwork(activeDrug) : buildGeneSubnetwork(activeIdx));
    cy.elements().remove();
    cy.add(els);
    const centerId = hubMode === "drug" ? `d_${activeDrug}` : `g_${activeIdx}`;
    const layoutOpts = layoutMode === "cose"
      ? { name: "cose", animate: false, padding: 38, nodeRepulsion: 7500, idealEdgeLength: 92 }
      : layoutMode === "circle"
        ? { name: "circle", animate: false, padding: 40 }
        : { name: "concentric", padding: 44, animate: false, minNodeSpacing: 28, concentric: (n) => (n.id() === centerId || n.data("kind") === "hub" ? 3 : n.data("kind") === "drug" ? 2 : 1), levelWidth: () => 1 };
    cy.layout(layoutOpts).run();
    cy.fit(undefined, 40);
    const sub = $("net-subtitle");
    if (sub) {
      sub.textContent = isMulti
        ? `${multiIdxs.map((i) => full.symbol[i]).join(" + ")} Combined Network (${cy.nodes().length} nodes · ${cy.edges().length} interactions)`
        : hubMode === "drug"
          ? `${activeDrug} Top Driver Subnetwork (${cy.nodes().length} nodes · ${cy.edges().length} interactions)`
          : `${full.symbol[activeIdx]} Interaction Subnetwork (${cy.nodes().length} nodes · ${cy.edges().length} interactions)`;
    }
    if (showStringPpi && hubMode === "gene" && activeIdx >= 0) overlayStringPpi(activeIdx);
  }

  async function overlayStringPpi(idx) {
    if (!cy || !full) return;
    const sym = full.symbol[idx];
    const sub = $("net-subtitle");
    let partners = stringCache.get(sym);
    if (!partners) {
      if (sub) sub.textContent = `Loading STRING PPI for ${sym}…`;
      try {
        const url = `https://string-db.org/api/json/interaction_partners?identifiers=${encodeURIComponent(sym)}&species=9606&required_score=700&limit=8`;
        const res = await fetch(url);
        partners = res.ok ? await res.json() : [];
      } catch { partners = []; }
      stringCache.set(sym, partners);
    }
    if (!showStringPpi || activeIdx !== idx || viewTab !== "graph") return;
    const symUp = sym.toUpperCase();
    let added = 0;
    const symToIdx = new Map();
    for (let i = 0; i < full.symbol.length; i++) {
      const u = full.symbol[i].toUpperCase();
      if (!symToIdx.has(u)) symToIdx.set(u, i);
    }
    partners.forEach((p, k) => {
      const a = (p.preferredName_A || "").toUpperCase();
      const b = (p.preferredName_B || "").toUpperCase();
      const otherSym = a === symUp ? p.preferredName_B : p.preferredName_A;
      if (!otherSym || otherSym.toUpperCase() === symUp) return;
      const bogoIdx = symToIdx.get(otherSym.toUpperCase());
      const nid = bogoIdx !== undefined ? `g_${bogoIdx}` : `str_${otherSym}`;
      if (cy.getElementById(nid).empty()) {
        cy.add({
          data: {
            id: nid,
            label: otherSym,
            kind: "string",
            ...(bogoIdx !== undefined ? { orfIdx: bogoIdx } : {}),
            color: "#ede9fe",
            size: 20,
            bw: 2,
            bc: "#7c3aed",
          },
        });
      }
      const eid = `estr_${idx}_${otherSym}`;
      if (cy.getElementById(eid).empty()) {
        const sc = typeof p.score === "number" ? p.score : 0.7;
        cy.add({ data: { id: eid, source: `g_${idx}`, target: nid, etype: "string", rlabel: k < 4 ? `S=${sc.toFixed(2)}` : "", w: 1.5 + (sc - 0.65) * 3.5, color: "#7c3aed" } });
        added++;
      }
    });
    if (added > 0) {
      cy.layout({
        name: "concentric",
        padding: 44,
        animate: false,
        minNodeSpacing: 28,
        concentric: (n) => (n.id() === `g_${idx}` ? 3 : n.data("kind") === "drug" ? 2 : 1),
        levelWidth: () => 1,
      }).run();
      cy.fit(undefined, 40);
    }
    if (sub) sub.textContent = `${sym} Interaction Subnetwork + ${added} STRING PPI (${cy.nodes().length} nodes · ${cy.edges().length} interactions)`;
  }

  function drawGlobalMap() {
    const sub = $("net-subtitle");
    if (sub) sub.textContent = `Global Similarity Map · ${activeDrug}`;
    const c = $("network-canvas");
    if (!c || !full || !bounds) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), r = c.getBoundingClientRect();
    if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = r.width, h = r.height;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
    const pad = 26, s = Math.min((w - pad * 2) / (bounds.x1 - bounds.x0 || 1), (h - pad * 2) / (bounds.y1 - bounds.y0 || 1));
    const ox = (w - (bounds.x1 - bounds.x0) * s) / 2, oy = (h - (bounds.y1 - bounds.y0) * s) / 2;
    const toSc = (x, y) => [(ox + (x - bounds.x0) * s) * view.scale + view.tx, (oy + (bounds.y1 - y) * s) * view.scale + view.ty];
    const fcs = full.fc[activeDrug], mps = full.mp[activeDrug];
    netHits = [];
    for (let i = 0; i < full.nx.length; i++) {
      const x = full.nx[i], y = full.ny[i];
      if (x === null || y === null) continue;
      const [px, py] = toSc(x, y);
      let col = "rgba(148,163,184,0.26)", rad = 1.6;
      if (colorMode === "lfc" && isHit(fcs[i], mps[i])) { col = fcs[i] > 0 ? "rgba(200,30,81,0.78)" : "rgba(29,111,184,0.78)"; rad = 2.4; }
      else if (colorMode === "domain" && domMap.has(i)) { col = DOM_COLS[domMap.get(i) % 4]; rad = 2.9; }
      else if (colorMode === "tier") { col = TIER_COLS[full.type[i]] || col; rad = full.type[i] === "Core" ? 3.8 : 1.9; }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      netHits.push({ i, px, py });
    }
    if (activeIdx >= 0 && full.nx[activeIdx] !== null) {
      const [px, py] = toSc(full.nx[activeIdx], full.ny[activeIdx]);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function renderGene() {
    const el = $("gene-profile-body");
    if (!el || !full || activeIdx < 0) return;
    const sym = full.symbol[activeIdx], oid = full.orf_id[activeIdx], eid = full.entrez[activeIdx];
    const bars = full.drugs.map((dk) => {
      const f = full.fc[dk][activeIdx], p = full.mp[dk][activeIdx];
      const v = f ?? 0, pct = Math.min(48, (Math.abs(v) / 2.8) * 48), left = v >= 0 ? 50 : 50 - pct, sig = isHit(f, p);
      return `<div class="mini-bar-row"><span class="mono" style="${dk === activeDrug ? "color:#0f766e;font-weight:700" : ""}">${dk}</span>
        <div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${sig ? (v >= 0 ? "#c81e51" : "#1d6fb8") : "#94a3b8"};opacity:${sig ? 0.95 : 0.4};"></div></div>
        <span class="mono ${sig ? (v >= 0 ? "pos" : "neg") : ""}" style="text-align:right;">${f === null ? "—" : (v >= 0 ? "+" : "") + fmt(v, 2)}${sig ? "*" : ""}</span></div>`;
    }).join("");
    const partners = (full.corr[activeIdx] || []).slice(0, 6);
    const nbr = partners.length ? `<div style="margin-top:0.6rem;padding-top:0.55rem;border-top:1px solid var(--line);font-size:0.75rem;"><span style="color:var(--muted)">Co-responsive ORFs: </span>` +
      partners.map(([ni, r]) => `<button class="sim-tab" style="padding:0.12rem 0.42rem;margin:2px;" data-nbr="${ni}">${full.symbol[ni]} <span style="opacity:0.65">${r.toFixed(2)}</span></button>`).join("") + `</div>` : "";
    const lang = window.getSiteLang ? window.getSiteLang() : "en";
    const hp = hpa?.[String(oid)];
    const ensg = hp && typeof hp[7] === "string" ? hp[7] : "";
    const extLinks = `<div style="display:flex;flex-direction:column;gap:0.34rem;margin:0.32rem 0 0.58rem;">
      <div style="display:flex;align-items:flex-start;gap:0.4rem;">
        <span style="font-size:0.66rem;color:var(--muted);min-width:58px;padding-top:3px;">${lang === "ko" ? "비교 데이터" : "Compare"}</span>
        <div style="display:flex;gap:0.3rem;flex-wrap:wrap;">
          <a class="pub-link" href="https://string-db.org/network/homo_sapiens/${encodeURIComponent(sym)}" target="_blank" rel="noopener">STRING PPI ↗</a>
          <a class="pub-link" href="https://interactome-atlas.org/search/${encodeURIComponent(sym)}" target="_blank" rel="noopener">HuRI ↗</a>
          <a class="pub-link" href="https://www.cbioportal.org/results/cancerTypesSummary?case_set_id=all&gene_list=${encodeURIComponent(sym)}&cancer_study_list=tcga_pan_can_atlas_2018" target="_blank" rel="noopener">TCGA ↗</a>
          <a class="pub-link" href="https://www.proteinatlas.org/search/${encodeURIComponent(sym)}" target="_blank" rel="noopener">Human Protein Atlas ↗</a>
          <a class="pub-link" href="https://depmap.org/portal/gene/${encodeURIComponent(sym)}" target="_blank" rel="noopener">DepMap ↗</a>
          <a class="pub-link" href="https://depmap.org/repurposing" target="_blank" rel="noopener">PRISM ↗</a>
        </div>
      </div>
      <div style="display:flex;align-items:flex-start;gap:0.4rem;">
        <span style="font-size:0.66rem;color:var(--muted);min-width:58px;padding-top:3px;">${lang === "ko" ? "유전자 정보" : "Gene Info"}</span>
        <div style="display:flex;gap:0.3rem;flex-wrap:wrap;">
          ${eid ? `<a class="pub-link" href="https://www.ncbi.nlm.nih.gov/gene/${eid}" target="_blank" rel="noopener">NCBI Gene ↗</a>` : ""}
          ${ensg ? `<a class="pub-link" href="https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=${ensg}" target="_blank" rel="noopener">Ensembl ↗</a>` : ""}
          <a class="pub-link" href="https://www.uniprot.org/uniprotkb?query=(gene:${encodeURIComponent(sym)})+AND+(organism_id:9606)+AND+(reviewed:true)" target="_blank" rel="noopener">UniProt ↗</a>
          <a class="pub-link" href="https://alphafold.ebi.ac.uk/search/text/${encodeURIComponent(sym)}" target="_blank" rel="noopener">AlphaFold ↗</a>
          <a class="pub-link" href="https://www.genecards.org/cgi-bin/carddisp.pl?gene=${encodeURIComponent(sym)}" target="_blank" rel="noopener">GeneCards ↗</a>
          <a class="pub-link" href="https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg38&position=${encodeURIComponent(sym)}" target="_blank" rel="noopener">UCSC ↗</a>
        </div>
      </div>
    </div>`;
    const favList = hp && Array.isArray(hp[4]) ? hp[4] : [];
    const unfavList = hp && Array.isArray(hp[5]) ? hp[5] : [];
    const detailRows = hp && Array.isArray(hp[6]) ? hp[6] : [];
    const CANCER_FULL = {
      BLCA: "Bladder", BRCA: "Breast", CESC: "Cervical", COAD: "Colon", GBM: "Glioblastoma",
      HNSC: "Head & Neck", KICH: "Kidney Chromophobe", KIRC: "Renal (KIRC)", KIRP: "Kidney Papillary",
      LIHC: "Liver", LUAD: "Lung Adeno", LUSC: "Lung Squamous", OV: "Ovarian", PAAD: "Pancreatic",
      PRAD: "Prostate", READ: "Rectal", SKCM: "Melanoma", STAD: "Stomach", TGCT: "Testicular",
      THCA: "Thyroid", UCEC: "Endometrial",
    };
    const HPA_SLUG = {
      BLCA: "urothelial+cancer", BRCA: "breast+cancer", CESC: "cervical+cancer", COAD: "colorectal+cancer",
      GBM: "glioma", HNSC: "head+and+neck+cancer", KICH: "renal+cancer", KIRC: "renal+cancer",
      KIRP: "renal+cancer", LIHC: "liver+cancer", LUAD: "lung+cancer", LUSC: "lung+cancer",
      OV: "ovarian+cancer", PAAD: "pancreatic+cancer", PRAD: "prostate+cancer", READ: "colorectal+cancer",
      SKCM: "melanoma", STAD: "stomach+cancer", TGCT: "testis+cancer", THCA: "thyroid+cancer",
      UCEC: "endometrial+cancer",
    };
    const fmtList = (arr) => arr.length ? arr.join(", ") : "";
    const hpaParts = [];
    if (favList.length) hpaParts.push(`<strong style="color:#0f766e;">${lang === "ko" ? "좋은 예후" : "Better"}: ${fmtList(favList)}</strong>`);
    else if (hp && hp[0] > 0) hpaParts.push(`<strong style="color:#0f766e;">${lang === "ko" ? `좋은 예후 ${hp[0]}암종` : `${hp[0]} better`}</strong>`);
    if (unfavList.length) hpaParts.push(`<strong style="color:#c81e51;">${lang === "ko" ? "나쁜 예후" : "Worse"}: ${fmtList(unfavList)}</strong>`);
    else if (hp && hp[1] > 0) hpaParts.push(`<strong style="color:#c81e51;">${lang === "ko" ? `나쁜 예후 ${hp[1]}암종` : `${hp[1]} worse`}</strong>`);
    const detailTable = detailRows.length ? `<details style="margin:0.35rem 0 0.55rem;background:var(--surface-soft);border:1px solid var(--line);border-radius:8px;padding:0.42rem 0.65rem;font-size:0.73rem;">
      <summary style="cursor:pointer;font-weight:600;color:var(--ink-soft);">${lang === "ko" ? `예후 근거 상세 &amp; KM 생존 곡선 (${detailRows.length}암종)` : `View HPA Prognosis &amp; KM Curves (${detailRows.length} cancer types)`}</summary>
      <div style="overflow-x:auto;margin-top:0.42rem;">
        <table style="width:100%;border-collapse:collapse;font-size:0.71rem;">
          <thead><tr style="border-bottom:1px solid var(--line);color:var(--muted);text-align:left;">
            <th style="padding:3px 4px;">${lang === "ko" ? "암종" : "Cancer"}</th>
            <th style="padding:3px 4px;">${lang === "ko" ? "예후" : "Outcome"}</th>
            <th style="padding:3px 4px;">${lang === "ko" ? "검증" : "Status"}</th>
            <th style="padding:3px 4px;text-align:right;">TCGA p</th>
            <th style="padding:3px 4px;text-align:right;">Val. p</th>
            <th style="padding:3px 4px;text-align:right;">KM</th>
          </tr></thead>
          <tbody>
            ${detailRows.map(([code, isFav, isVal, pT, pV]) => {
              const slug = HPA_SLUG[code];
              const kmUrl = ensg && slug ? `https://www.proteinatlas.org/${ensg}-${encodeURIComponent(sym)}/pathology/${slug}` : `https://www.proteinatlas.org/search/${encodeURIComponent(sym)}`;
              return `<tr style="border-bottom:1px solid #eef2f6;">
                <td style="padding:3px 4px;"><strong>${code}</strong> <span style="color:var(--muted)">${CANCER_FULL[code] || ""}</span></td>
                <td style="padding:3px 4px;color:${isFav ? "#0f766e" : "#c81e51"};font-weight:600;">${isFav ? (lang === "ko" ? "좋은 예후" : "Favorable") : (lang === "ko" ? "나쁜 예후" : "Unfavorable")}</td>
                <td style="padding:3px 4px;"><span class="badge" style="padding:0.06rem 0.35rem;font-size:0.65rem;${isVal ? "border-color:#0f766e;color:#0f766e;" : ""}">${isVal ? "Validated" : "Potential"}</span></td>
                <td class="mono" style="padding:3px 4px;text-align:right;">${pT || "—"}</td>
                <td class="mono" style="padding:3px 4px;text-align:right;">${pV || "—"}</td>
                <td style="padding:3px 4px;text-align:right;"><a class="pub-link" style="font-size:0.68rem;" href="${kmUrl}" target="_blank" rel="noopener">KM ↗</a></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </details>` : "";
    const txRow = (() => {
      const rec = tx?.[sym];
      const cellItems = rec && rec[0] ? rec[0] : null; // [hela, hct116, miapaca2, a549, mcf7, k562]
      const cSpec = rec && rec[1] ? rec[1] : "";
      if (!cellItems && !cSpec) return "";
      const labels = [
        ["HeLa", "cervical"],
        ["HCT 116", "CRC"],
        ["MIA PaCa-2", "PDAC"],
        ["A-549", "lung"],
        ["MCF-7", "breast"],
      ];
      const maxVal = cellItems ? Math.max(10, ...cellItems.slice(0, 5).filter((v) => v != null)) : 10;
      const barsHtml = cellItems ? labels.map(([name, tag], i) => {
        const val = cellItems[i];
        const w = val == null ? 0 : Math.min(100, (Math.log10(val + 1) / Math.log10(maxVal + 1)) * 100);
        const hi = i < 3;
        return `<div style="display:grid;grid-template-columns:108px 1fr 48px;align-items:center;gap:6px;font-size:0.71rem;margin:2px 0;">
          <span><strong style="${hi ? "color:var(--ink);" : "color:var(--ink-soft);"}">${name}</strong> <span style="color:var(--muted);font-size:0.64rem;">${tag}</span></span>
          <div style="height:6px;background:#e5e7eb;border-radius:3px;overflow:hidden;"><div style="height:100%;width:${w.toFixed(1)}%;background:${hi ? "#475569" : "#94a3b8"};border-radius:3px;"></div></div>
          <span class="mono" style="text-align:right;color:var(--ink-soft);">${val == null ? "—" : val.toFixed(1)}</span>
        </div>`;
      }).join("") : "";
      return `<details style="margin:0.3rem 0 0.35rem;background:var(--surface-soft);border:1px solid var(--line);border-radius:8px;padding:0.42rem 0.65rem;font-size:0.73rem;">
        <summary style="cursor:pointer;font-weight:600;color:var(--ink-soft);">${lang === "ko" ? "HPA 기본 mRNA (nTPM)" : "HPA Baseline mRNA (nTPM)"}${cSpec ? ` <span style="font-weight:400;font-size:0.68rem;color:var(--muted);white-space:nowrap;">· ${cSpec}</span>` : ""}</summary>
        <div style="margin-top:0.38rem;">${barsHtml}</div>
        <div style="font-size:0.64rem;color:var(--muted);margin-top:0.25rem;">${lang === "ko" ? "출처: Human Protein Atlas 공개 RNA-seq (비처리 세포주, 본 연구 데이터 아님)" : "Source: Human Protein Atlas public RNA-seq (unperturbed cell lines)"}</div>
      </details>`;
    })();
    const depmapRow = (() => {
      const row = depmap?.genes?.[sym];
      const drugs = depmap?.drugs;
      if (!row || !drugs || !drugs.length) return "";
      const rowsHtml = drugs.map((dk, i) => {
        const rv = row[i];
        if (rv === null || rv === undefined) return "";
        const gof = full.fc[dk]?.[activeIdx];
        const gofP = full.mp[dk]?.[activeIdx];
        const gofSig = isHit(gof, gofP);
        const w = Math.min(48, (Math.abs(rv) / 0.45) * 48);
        const left = rv >= 0 ? 50 : 50 - w;
        const col = rv >= 0.12 ? "#c81e51" : rv <= -0.12 ? "#1d6fb8" : "#94a3b8";
        return `<div style="display:grid;grid-template-columns:108px 1fr 48px 54px;align-items:center;gap:5px;font-size:0.70rem;margin:2px 0;">
          <span class="mono" style="color:${dk === activeDrug ? "#0f766e" : "var(--ink-soft)"};font-weight:${dk === activeDrug ? 700 : 500};">${dk}</span>
          <div class="mini-track" style="height:7px;"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%;background:${col};"></div></div>
          <span class="mono" style="text-align:right;color:${Math.abs(rv) >= 0.12 ? col : "var(--muted)"};">${rv >= 0 ? "+" : ""}${rv.toFixed(2)}</span>
          <span class="mono" style="text-align:right;font-size:0.65rem;color:${gofSig ? (gof > 0 ? "#c81e51" : "#1d6fb8") : "var(--muted)"};">${gof == null ? "—" : (gof >= 0 ? "+" : "") + fmt(gof, 2)}${gofSig ? "*" : ""}</span>
        </div>`;
      }).join("");
      if (!rowsHtml) return "";
      return `<details style="margin:0.3rem 0 0.5rem;background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:0.42rem 0.65rem;font-size:0.73rem;">
        <summary style="cursor:pointer;font-weight:600;color:var(--ink-soft);">${lang === "ko" ? `DepMap · mRNA–약물 상관관계 <span style="white-space:nowrap;">(${drugs.length}약물)</span>` : `DepMap · mRNA–Drug Corr. <span style="white-space:nowrap;">(${drugs.length} drugs)</span>`}</summary>
        <div style="display:grid;grid-template-columns:108px 1fr 48px 54px;gap:5px;font-size:0.63rem;color:var(--muted);margin:0.35rem 0 0.15rem;border-bottom:1px solid var(--line);padding-bottom:2px;">
          <span>${lang === "ko" ? "약물" : "Drug"}</span><span>${lang === "ko" ? "Pearson r (−민감 / +내성)" : "Pearson r (−sens / +res)"}</span><span style="text-align:right;">r</span><span style="text-align:right;">GOF FC</span>
        </div>
        ${rowsHtml}
        <div style="font-size:0.63rem;color:var(--muted);margin-top:0.25rem;">${lang === "ko" ? "출처: DepMap 24Q2 mRNA log2(TPM+1) × PRISM Repurposing 24Q2 생존도 log2FC (+값 = 고발현 시 내성 경향)" : "Source: DepMap 24Q2 mRNA log2(TPM+1) × PRISM Repurposing 24Q2 viability log2FC (+ = higher mRNA, more resistant)"}</div>
      </details>`;
    })();
    const hpaRow = `${hpaParts.length || (hp && (hp[2] || hp[3])) ? `<div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;margin-bottom:${detailRows.length ? "0.2rem" : "0.45rem"};font-size:0.72rem;">
      ${hpaParts.length ? `<span class="badge" style="padding:0.16rem 0.5rem;">${lang === "ko" ? "HPA/TCGA mRNA 생존 예후 (고발현)" : "TCGA mRNA Survival (high expr.)"} · ${hpaParts.join(" · ")}</span>` : ""}
      ${hp && hp[2] ? `<span class="badge badge-res" style="padding:0.16rem 0.5rem;">${lang === "ko" ? "TCGA 시스플라틴 내성" : "TCGA Cisplatin Resistance"}</span>` : ""}
      ${hp && hp[3] ? `<span class="badge badge-res" style="padding:0.16rem 0.5rem;">${lang === "ko" ? "TCGA 5-FU 내성" : "TCGA 5-FU Resistance"}</span>` : ""}
    </div>` : ""}${detailTable}${txRow}${depmapRow}`;
    const primaryLabel = `<div class="mono" style="font-size:0.67rem;font-weight:600;color:var(--ink-soft);letter-spacing:0.02em;margin:0.15rem 0 0.28rem;">${lang === "ko" ? "GOF 스크린 · 16종 항암제 반응 (log2FC)" : "GOF Screen · 16-Drug Response (log2FC)"}</div>`;
    el.innerHTML = `<div style="margin-bottom:0.25rem;">
      <div><strong style="font-size:1.12rem;">${sym}</strong> <span class="mono" style="font-size:0.74rem;color:var(--muted)">ORF #${oid} · ${full.type[activeIdx] || "ORF"}</span></div>
    </div>${extLinks}${hpaRow}${primaryLabel}${bars}${nbr}`;
    el.querySelectorAll("[data-nbr]").forEach((b) => b.addEventListener("click", () => { hubMode = "gene"; selectGeneByIdx(parseInt(b.getAttribute("data-nbr"), 10)); }));
  }

  function renderSynergyAndEndo() {
    const sc = $("synergy-card-body"), ec = $("endo-card-body");
    if (sc && summary?.synergy) sc.innerHTML = summary.synergy.map((r) => {
      const col = r.cell_line.toLowerCase().includes("hpne") ? "#94a3b8" : "#c81e51";
      return `<div style="margin-bottom:0.68rem;"><div style="display:flex;justify-content:space-between;font-size:0.79rem;margin-bottom:0.18rem;"><strong>${r.cell_line}</strong><span class="mono" style="color:${col}">Mean ${fmt(r.mean_bliss, 1)} · SubIC50 ${fmt(r.subic50_bliss, 1)} · Max ${fmt(r.max_bliss, 1)}</span></div>
        <div style="height:9px;border-radius:5px;background:#f1f5f9;position:relative;overflow:hidden;"><div style="position:absolute;inset:0 auto 0 0;width:${Math.min(100, (r.max_bliss / 65) * 100).toFixed(1)}%;background:${col};opacity:0.22;"></div><div style="position:absolute;inset:0 auto 0 0;width:${Math.min(100, (r.mean_bliss / 65) * 100).toFixed(1)}%;background:${col};border-radius:5px;"></div></div></div>`;
    }).join("");
    if (ec && summary?.endo?.genes) {
      ec.innerHTML = summary.endo.genes.filter((g) => g.tas102_fc !== null).sort((a, b) => Math.abs(b.tas102_fc) - Math.abs(a.tas102_fc)).slice(0, 10).map((g) => {
        const v = g.tas102_fc, pct = Math.min(48, (Math.abs(v) / 2.2) * 48), left = v >= 0 ? 50 : 50 - pct;
        return `<div class="mini-bar-row"><a href="#explorer" class="mono" data-pick="${g.symbol}" style="font-weight:600;">${g.symbol}</a><div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${v >= 0 ? "#c81e51" : "#1d6fb8"};"></div></div><span class="mono ${v >= 0 ? "pos" : "neg"}" style="text-align:right;">${v >= 0 ? "+" : ""}${fmt(v, 2)}</span></div>`;
      }).join("");
      ec.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); hubMode = "gene"; selectGene(a.getAttribute("data-pick")); $("explorer")?.scrollIntoView({ behavior: "smooth" }); }));
    }
  }

  function filtered() {
    if (!full) return [];
    const fcs = full.fc[activeDrug], mps = full.mp[activeDrug], mqs = full.mq[activeDrug], q = query.trim().toUpperCase(), out = [];
    for (let i = 0; i < full.symbol.length; i++) {
      const f = fcs[i], p = mps[i], qv = mqs[i];
      if (f === null || p === null) continue;
      if (sigMode === "pval" && !(Math.abs(f) >= FC_THR && p >= P_SIG)) continue;
      if (sigMode === "fdr" && !(Math.abs(f) >= FC_THR && qv !== null && qv >= P_SIG)) continue;
      if (filterDir === "res" && f <= 0) continue;
      if (filterDir === "sen" && f >= 0) continue;
      if (q && !full.symbol[i].toUpperCase().includes(q)) continue;
      out.push({ i, s: full.symbol[i], o: full.orf_id[i], fc: f, mp: p, mq: qv ?? 0, type: full.type[i] || "—" });
    }
    out.sort((a, b) => sortCol === "s" ? (sortAsc ? a.s.localeCompare(b.s) : b.s.localeCompare(a.s)) : (sortAsc ? a[sortCol] - b[sortCol] : b[sortCol] - a[sortCol]));
    return out;
  }

  function renderTable() {
    const body = $("hit-table-body"), cnt = $("hit-count");
    if (!body || !full) return;
    const rows = filtered(), start = page * 30;
    if (cnt) cnt.textContent = `${rows.length.toLocaleString()} hits`;
    body.innerHTML = rows.slice(start, start + 30).map((r) => `<tr class="clickable" data-i="${r.i}"><td class="mono" style="font-weight:600">${r.s}</td><td class="mono">${r.o}</td><td class="mono ${r.fc >= 0 ? "pos" : "neg"}">${r.fc >= 0 ? "+" : ""}${fmt(r.fc, 2)}</td><td class="mono">${pStr(r.mp)}</td><td>${r.type}</td></tr>`).join("");
    body.querySelectorAll("[data-i]").forEach((tr) => tr.addEventListener("click", () => {
      const idx = parseInt(tr.getAttribute("data-i"), 10);
      hubMode = "gene";
      selectGeneByIdx(idx);
      track("gene_search", { gene: full.symbol[idx], source: "table" });
    }));
    if ($("page-info")) $("page-info").textContent = `${rows.length ? start + 1 : 0}–${Math.min(start + 30, rows.length)} / ${rows.length}`;
  }

  function selectGeneByIdx(idx) {
    if (!full || idx < 0) return;
    activeIdx = idx;
    if ($("gene-search")) $("gene-search").value = full.symbol[idx];
    renderGraph(); renderGene();
  }
  function selectGene(sym) {
    if (!full || !sym) return;
    const idx = full.symbol.findIndex((s) => s.toUpperCase() === sym.trim().toUpperCase());
    if (idx >= 0) selectGeneByIdx(idx);
  }

  function bind() {
    $("drug-select")?.addEventListener("change", (e) => { activeDrug = e.target.value; page = 0; renderGraph(); renderGene(); renderTable(); track("drug_select", { drug: activeDrug }); });
    $("btn-drug-hub")?.addEventListener("click", () => { hubMode = hubMode === "drug" ? "gene" : "drug"; renderGraph(); });
    $("btn-string-ppi")?.addEventListener("click", (e) => {
      showStringPpi = !showStringPpi;
      e.currentTarget.classList.toggle("active", showStringPpi);
      hubMode = "gene";
      renderGraph();
      track("toggle_string_ppi", { enabled: showStringPpi, gene: full?.symbol?.[activeIdx] || "" });
    });
    $("edge-filter")?.addEventListener("change", (e) => { edgeFilter = e.target.value; hubMode = "gene"; renderGraph(); });
    document.querySelectorAll("[data-view-tab]").forEach((b) => b.addEventListener("click", () => {
      viewTab = b.getAttribute("data-view-tab");
      document.querySelectorAll("[data-view-tab]").forEach((x) => x.classList.toggle("active", x === b));
      $("cy-network").style.display = viewTab === "graph" ? "block" : "none";
      $("network-canvas").style.display = viewTab === "map" ? "block" : "none";
      $("map-color-bar").style.display = viewTab === "map" ? "flex" : "none";
      $("graph-ctrl-bar").style.display = viewTab === "graph" ? "flex" : "none";
      renderGraph();
    }));
    document.querySelectorAll("[data-color-mode]").forEach((b) => b.addEventListener("click", () => { colorMode = b.getAttribute("data-color-mode"); document.querySelectorAll("[data-color-mode]").forEach((x) => x.classList.toggle("active", x === b)); drawGlobalMap(); }));
    $("net-layout")?.addEventListener("change", (e) => { layoutMode = e.target.value; renderGraph(); });
    $("fit-net")?.addEventListener("click", () => { if (viewTab === "graph" && cy) cy.fit(undefined, 30); else { view = { scale: 1, tx: 0, ty: 0 }; drawGlobalMap(); } });
    $("export-cyjs")?.addEventListener("click", () => {
      if (!cy) return;
      const payload = cy.json();
      const base = hubMode === "multi" && multiIdxs.length >= 2 ? multiIdxs.map((i) => full.symbol[i]).join("_") : (hubMode === "drug" ? activeDrug : full.symbol[activeIdx]);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      a.download = `gof_atlas_${base}.cyjs`;
      a.click();
      track("export_cytoscape", { target: base, mode: hubMode });
    });
    $("export-sif")?.addEventListener("click", () => {
      if (!cy) return;
      const lines = ["Source\tInteraction\tTarget\tWeight", ...cy.edges().map((e) => `${cy.getElementById(e.data("source")).data("label")}\t${e.data("etype")}\t${cy.getElementById(e.data("target")).data("label")}\t${e.data("rlabel") || e.data("w").toFixed(2)}`)];
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/tab-separated-values" })); a.download = `bogo_${full.symbol[activeIdx]}_network.tsv`; a.click();
      track("export_tsv", { gene: full.symbol[activeIdx] || "" });
    });
    $("sig-mode")?.addEventListener("change", (e) => { sigMode = e.target.value; page = 0; renderTable(); });
    $("filter-dir")?.addEventListener("change", (e) => { filterDir = e.target.value; page = 0; renderTable(); });
    $("table-filter")?.addEventListener("input", (e) => { query = e.target.value; page = 0; renderTable(); });
    $("prev-page")?.addEventListener("click", () => { if (page > 0) { page--; renderTable(); } });
    $("next-page")?.addEventListener("click", () => { if ((page + 1) * 30 < filtered().length) { page++; renderTable(); } });
    $("download-csv")?.addEventListener("click", () => {
      const rows = filtered();
      const csv = ["Gene_Symbol,ORF_ID,Drug,log2FC,p_value,Type", ...rows.map((r) => `${r.s},${r.o},${activeDrug},${r.fc},${pStr(r.mp)},"${r.type}"`)].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `bogo_${activeDrug}_hits.csv`; a.click();
      track("export_csv", { drug: activeDrug, row_count: rows.length });
    });
    document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => { const c = th.getAttribute("data-sort"); sortAsc = sortCol === c ? !sortAsc : c === "s"; sortCol = c; renderTable(); }));
    const inp = $("gene-search"), ac = $("ac-list");
    inp?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !full) return;
      const tokens = inp.value.split(/[,;\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
      const found = [];
      tokens.forEach((tok) => {
        const idx = full.symbol.findIndex((s) => s.toUpperCase() === tok);
        if (idx >= 0 && !found.includes(idx)) found.push(idx);
      });
      if (found.length >= 2) {
        e.preventDefault();
        ac?.classList.remove("open");
        multiIdxs = found.slice(0, 6);
        activeIdx = multiIdxs[0];
        hubMode = "multi";
        renderGraph();
        renderGene();
        track("gene_search", { gene: multiIdxs.map((i) => full.symbol[i]).join(","), source: "multi_enter", gene_count: multiIdxs.length });
      } else if (found.length === 1) {
        e.preventDefault();
        ac?.classList.remove("open");
        hubMode = "gene";
        selectGeneByIdx(found[0]);
        track("gene_search", { gene: full.symbol[found[0]], source: "enter" });
      }
    });
    inp?.addEventListener("input", () => {
      const raw = inp.value.trim();
      const q = raw.split(/[,;\s]+/).pop().toUpperCase();
      if (!full || !q) { ac?.classList.remove("open"); return; }
      const hits = [];
      for (let i = 0; i < full.symbol.length; i++) if (full.symbol[i].toUpperCase().startsWith(q)) hits.push(i);
      hits.sort((a, b) => {
        const sa = full.symbol[a].toUpperCase(), sb = full.symbol[b].toUpperCase();
        if (sa === q && sb !== q) return -1;
        if (sb === q && sa !== q) return 1;
        if (sa.length !== sb.length) return sa.length - sb.length;
        return sa.localeCompare(sb);
      });
      const shown = hits.slice(0, 10);
      ac.innerHTML = shown.map((i) => `<div class="ac-item" data-ac="${i}"><span>${full.symbol[i]}</span><span class="mono" style="color:var(--muted)">#${full.orf_id[i]}</span></div>`).join("");
      ac.classList.toggle("open", shown.length > 0);
      ac.querySelectorAll("[data-ac]").forEach((it) => it.addEventListener("click", () => {
        const idx = parseInt(it.getAttribute("data-ac"), 10);
        ac.classList.remove("open");
        hubMode = "gene";
        selectGeneByIdx(idx);
        track("gene_search", { gene: full.symbol[idx], source: "autocomplete" });
      }));
    });
    document.addEventListener("click", (e) => { if (ac && !e.target.closest?.(".search-wrap")) ac.classList.remove("open"); });
    const nc = $("network-canvas");
    nc?.addEventListener("click", (e) => { const r = nc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 81; for (const h of netHits) { const d = (h.px - mx) ** 2 + (h.py - my) ** 2; if (d < bd) { bd = d; best = h; } } if (best) { hubMode = "gene"; viewTab = "graph"; document.querySelector("[data-view-tab='graph']")?.click(); selectGeneByIdx(best.i); } });
    nc?.addEventListener("wheel", (e) => { e.preventDefault(); view.scale = Math.max(0.7, Math.min(6, view.scale * (e.deltaY < 0 ? 1.14 : 0.88))); drawGlobalMap(); }, { passive: false });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const qc = $("quick-genes");
    if (qc) qc.innerHTML = QUICK.map((g) => `<button class="sim-tab" type="button" data-quick="${g}">${g}</button>`).join("");
    qc?.querySelectorAll("[data-quick]").forEach((b) => b.addEventListener("click", () => {
      const sym = b.getAttribute("data-quick");
      hubMode = "gene";
      selectGene(sym);
      track("gene_search", { gene: sym, source: "quick" });
    }));
    bind();
    summary = await fetch("../../data/bogo_summary.json").then((r) => r.json());
    summary.domains.forEach((d, di) => d.indices.forEach((i) => domMap.set(i, di)));
    summary.endo.indices.forEach((i) => endoSet.add(i));
    if ($("drug-select")) $("drug-select").innerHTML = summary.drugs.map((d) => `<option value="${d.key}" ${d.key === activeDrug ? "selected" : ""}>${d.label} (${d.drug_class}) — ${d.n_resist + d.n_sensit} hits</option>`).join("");
    renderSynergyAndEndo();
    full = await fetch("../../data/bogo_atlas_full.json").then((r) => r.json());
    hpa = await fetch("../../data/bogo_hpa.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    tx = await fetch("../../data/bogo_tx.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    depmap = await fetch("../../data/bogo_depmap.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < full.nx.length; i++) if (full.nx[i] !== null) { if (full.nx[i] < x0) x0 = full.nx[i]; if (full.nx[i] > x1) x1 = full.nx[i]; if (full.ny[i] < y0) y0 = full.ny[i]; if (full.ny[i] > y1) y1 = full.ny[i]; }
    bounds = { x0, x1, y0, y1 };
    selectGene("BCL2");
    renderTable();
    window.addEventListener("bogo:langchange", () => { if (activeIdx >= 0) renderGene(); });
  });
})();
