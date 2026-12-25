/** Interactive BOGO Atlas Explorer: 11,597-node network, 14,506-ORF volcano, 16-drug profile, S17/S19 cards, hit table. */
(() => {
  const Q_SIG = -Math.log10(0.05);
  const DOMAIN_COLORS = ["#2dd4bf", "#f59e0b", "#818cf8", "#fb7185"];
  const QUICK_GENES = ["BCL2L1", "BCL2L2", "BCL2", "TYMS", "DHFR", "RAB5A", "ATP6V0C", "GBA1"];
  let summary = null, full = null;
  let activeDrug = "TFT", activeGeneIdx = -1, colorMode = "lfc";
  let filterDir = "all", filterSig = true, tableQuery = "", sortCol = "fc", sortAsc = false, page = 0;
  let view = { scale: 1, tx: 0, ty: 0 }, bounds = null, dragging = null;
  let domainIdxMap = new Map(), endoIdxSet = new Set(), netHits = [], volcHits = [];

  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
  const themeColors = () => {
    const dark = (window.getSiteTheme?.() || "dark") === "dark";
    return dark
      ? { bg: "#101725", dim: "rgba(148,163,184,0.24)", text: "#e2e8f0", grid: "rgba(255,255,255,0.08)", coral: "#fb7185", teal: "#2dd4bf", amber: "#f59e0b", indigo: "#818cf8" }
      : { bg: "#fbfaf7", dim: "rgba(100,116,139,0.22)", text: "#111827", grid: "rgba(15,23,42,0.09)", coral: "#e11d48", teal: "#0d9488", amber: "#d97706", indigo: "#4f46e5" };
  };

  function setupHiDPI(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function renderSynergy() {
    const el = $("synergy-card-body");
    if (!el || !summary?.synergy) return;
    el.innerHTML = summary.synergy.map((r) => {
      const isNorm = r.cell_line.toLowerCase().includes("hpne");
      const mW = Math.min(100, (r.mean_bliss / 65) * 100);
      const xW = Math.min(100, (r.max_bliss / 65) * 100);
      const col = isNorm ? "var(--muted)" : "var(--coral)";
      return `<div style="margin-bottom:0.75rem;">
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.2rem;">
          <strong>${r.cell_line}</strong>
          <span class="mono" style="color:${col}">Mean ${fmt(r.mean_bliss, 1)} · SubIC50 ${fmt(r.subic50_bliss, 1)} · Max ${fmt(r.max_bliss, 1)}</span>
        </div>
        <div style="height:10px;border-radius:6px;background:var(--surface-2);position:relative;overflow:hidden;">
          <div style="position:absolute;left:0;top:0;bottom:0;width:${xW.toFixed(1)}%;background:${col};opacity:0.26;"></div>
          <div style="position:absolute;left:0;top:0;bottom:0;width:${mW.toFixed(1)}%;background:${col};border-radius:6px;"></div>
        </div></div>`;
    }).join("");
  }

  function renderEndo() {
    const el = $("endo-card-body");
    if (!el || !summary?.endo?.genes) return;
    const rows = summary.endo.genes.filter((g) => g.tas102_fc !== null)
      .sort((a, b) => Math.abs(b.tas102_fc) - Math.abs(a.tas102_fc)).slice(0, 10);
    el.innerHTML = rows.map((g) => {
      const v = g.tas102_fc;
      const pct = Math.min(48, (Math.abs(v) / 2.2) * 48);
      const left = v >= 0 ? 50 : 50 - pct;
      const col = v >= 0 ? "var(--coral)" : "var(--teal)";
      return `<div class="mini-bar-row">
        <a href="#explorer" class="mono" data-pick-gene="${g.symbol}" style="font-weight:600;">${g.symbol}</a>
        <div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${col};"></div></div>
        <span class="mono ${v >= 0 ? "pos" : "neg"}" style="text-align:right;">${v >= 0 ? "+" : ""}${fmt(v, 2)}</span>
      </div>`;
    }).join("");
    el.querySelectorAll("[data-pick-gene]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); selectGeneBySymbol(a.getAttribute("data-pick-gene")); $("explorer")?.scrollIntoView({ behavior: "smooth" });
    }));
  }

  function computeBounds() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < full.nx.length; i++) {
      const x = full.nx[i], y = full.ny[i];
      if (x === null || y === null) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    bounds = { x0, x1, y0, y1 };
  }

  function toScreen(x, y, w, h) {
    const pad = 28;
    const sx = (w - pad * 2) / (bounds.x1 - bounds.x0 || 1);
    const sy = (h - pad * 2) / (bounds.y1 - bounds.y0 || 1);
    const s = Math.min(sx, sy);
    const ox = (w - (bounds.x1 - bounds.x0) * s) / 2;
    const oy = (h - (bounds.y1 - bounds.y0) * s) / 2;
    return [(ox + (x - bounds.x0) * s) * view.scale + view.tx, (oy + (bounds.y1 - y) * s) * view.scale + view.ty];
  }

  function drawNetwork() {
    const canvas = $("network-canvas");
    if (!canvas || !full || !bounds) return;
    const { ctx, w, h } = setupHiDPI(canvas);
    const tc = themeColors();
    ctx.fillStyle = tc.bg;
    ctx.fillRect(0, 0, w, h);
    const fcs = full.fc[activeDrug], mqs = full.mq[activeDrug];
    netHits = [];

    for (let i = 0; i < full.nx.length; i++) {
      const x = full.nx[i], y = full.ny[i];
      if (x === null || y === null) continue;
      const [px, py] = toScreen(x, y, w, h);
      if (px < -6 || px > w + 6 || py < -6 || py > h + 6) continue;
      let col = tc.dim, rad = 1.75;
      if (colorMode === "lfc") {
        const f = fcs[i], q = mqs[i];
        if (f !== null && q !== null && q >= Q_SIG) {
          col = f >= 0 ? tc.coral : tc.teal;
          rad = Math.min(4.4, 2.2 + Math.abs(f) * 0.65);
        }
      } else if (colorMode === "domain") {
        const di = domainIdxMap.get(i);
        if (di !== undefined) { col = DOMAIN_COLORS[di % 4]; rad = 3.2; }
      } else if (colorMode === "endo") {
        if (endoIdxSet.has(i)) { col = tc.amber; rad = 4.0; }
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      netHits.push({ i, px, py });
    }

    if (colorMode === "domain" || colorMode === "lfc") {
      ctx.font = "600 10.5px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      summary.domains.forEach((d, di) => {
        if (d.cx === null || d.cy === null) return;
        const [bx, by] = toScreen(d.cx, d.cy, w, h);
        const dy = [0, -24, 26, 0][di % 4];
        const dx = [22, -26, 0, 0][di % 4];
        const px = Math.max(92, Math.min(w - 92, bx + dx));
        const py = Math.max(24, Math.min(h - 14, by + dy));
        const tw = ctx.measureText(d.signal).width + 12;
        ctx.fillStyle = tc.bg + "e6";
        ctx.fillRect(px - tw / 2, py - 18, tw, 17);
        ctx.strokeStyle = DOMAIN_COLORS[di % 4];
        ctx.lineWidth = 1;
        ctx.strokeRect(px - tw / 2, py - 18, tw, 17);
        ctx.fillStyle = DOMAIN_COLORS[di % 4];
        ctx.fillText(d.signal, px, py - 6);
      });
    }

    if (activeGeneIdx >= 0 && full.nx[activeGeneIdx] !== null) {
      const [px, py] = toScreen(full.nx[activeGeneIdx], full.ny[activeGeneIdx], w, h);
      ctx.strokeStyle = tc.amber; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = tc.amber;
      ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawVolcano() {
    const canvas = $("volcano-canvas");
    if (!canvas || !full) return;
    const { ctx, w, h } = setupHiDPI(canvas);
    const tc = themeColors();
    ctx.fillStyle = tc.bg; ctx.fillRect(0, 0, w, h);
    const pad = { l: 44, r: 18, t: 18, b: 34 };
    const fcs = full.fc[activeDrug], mqs = full.mq[activeDrug];
    let maxQ = 4;
    for (let i = 0; i < mqs.length; i++) if (mqs[i] !== null && mqs[i] > maxQ) maxQ = Math.min(mqs[i], 20);
    const xMap = (f) => pad.l + ((Math.max(-4.5, Math.min(4.5, f)) + 4.5) / 9) * (w - pad.l - pad.r);
    const yMap = (q) => h - pad.b - (Math.min(maxQ, Math.max(0, q)) / maxQ) * (h - pad.t - pad.b);

    // Threshold guides
    ctx.strokeStyle = tc.grid; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    const ySig = yMap(Q_SIG);
    ctx.beginPath(); ctx.moveTo(pad.l, ySig); ctx.lineTo(w - pad.r, ySig); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xMap(0), pad.t); ctx.lineTo(xMap(0), h - pad.b); ctx.stroke();
    ctx.setLineDash([]);

    volcHits = [];
    for (let i = 0; i < fcs.length; i++) {
      const f = fcs[i], q = mqs[i];
      if (f === null || q === null) continue;
      const px = xMap(f), py = yMap(q);
      const sig = q >= Q_SIG;
      ctx.fillStyle = sig ? (f >= 0 ? tc.coral : tc.teal) : tc.dim;
      ctx.beginPath(); ctx.arc(px, py, sig ? 2.4 : 1.45, 0, Math.PI * 2); ctx.fill();
      if (sig || i === activeGeneIdx) volcHits.push({ i, px, py });
    }
    if (activeGeneIdx >= 0 && fcs[activeGeneIdx] !== null && mqs[activeGeneIdx] !== null) {
      const px = xMap(fcs[activeGeneIdx]), py = yMap(mqs[activeGeneIdx]);
      ctx.strokeStyle = tc.amber; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = tc.text; ctx.font = "500 10.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "center"; ctx.fillText(`log2FC (${activeDrug})`, w / 2, h - 10);
    ctx.save(); ctx.translate(14, h / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText("-log10(FDR)", 0, 0); ctx.restore();
  }

  function renderGeneProfile() {
    const el = $("gene-profile-body");
    if (!el || !full || activeGeneIdx < 0) return;
    const sym = full.symbol[activeGeneIdx], oid = full.orf_id[activeGeneIdx], eid = full.entrez[activeGeneIdx];
    const bars = full.drugs.map((dk) => {
      const f = full.fc[dk][activeGeneIdx], q = full.mq[dk][activeGeneIdx];
      const v = f ?? 0, pct = Math.min(48, (Math.abs(v) / 3.0) * 48);
      const left = v >= 0 ? 50 : 50 - pct;
      const sig = q !== null && q >= Q_SIG;
      const col = sig ? (v >= 0 ? "var(--coral)" : "var(--teal)") : "var(--muted)";
      return `<div class="mini-bar-row"><span class="mono" style="${dk === activeDrug ? "color:var(--amber);font-weight:700" : ""}">${dk}</span>
        <div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${col};opacity:${sig ? 0.95 : 0.4};"></div></div>
        <span class="mono ${sig ? (v >= 0 ? "pos" : "neg") : ""}" style="text-align:right;">${f === null ? "—" : (v >= 0 ? "+" : "") + fmt(v, 2)}${sig ? "*" : ""}</span></div>`;
    }).join("");
    let nbrHtml = "";
    if (full.nx[activeGeneIdx] !== null) {
      const gx = full.nx[activeGeneIdx], gy = full.ny[activeGeneIdx];
      const nbrs = [];
      for (let i = 0; i < full.nx.length; i++) {
        if (i === activeGeneIdx || full.nx[i] === null) continue;
        const d2 = (full.nx[i] - gx) ** 2 + (full.ny[i] - gy) ** 2;
        nbrs.push([d2, i]);
      }
      nbrs.sort((a, b) => a[0] - b[0]);
      nbrHtml = `<div style="margin-top:0.75rem;padding-top:0.65rem;border-top:1px solid var(--line);font-size:0.77rem;">
        <span style="color:var(--muted)">Nearest network neighbors: </span>` +
        nbrs.slice(0, 7).map(([, ni]) => `<button class="sim-tab" style="padding:0.15rem 0.45rem;margin:2px;" data-nbr="${full.symbol[ni]}">${full.symbol[ni]}</button>`).join("") + `</div>`;
    }
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:0.6rem;flex-wrap:wrap;gap:0.4rem;">
      <div><strong style="font-size:1.15rem;">${sym}</strong> <span class="mono" style="font-size:0.76rem;color:var(--muted)">ORF #${oid}${full.type[activeGeneIdx] ? " · " + full.type[activeGeneIdx] : ""}</span></div>
      ${eid ? `<a class="pub-link" href="https://www.ncbi.nlm.nih.gov/gene/${eid}" target="_blank">NCBI ${eid} ↗</a>` : ""}</div>${bars}${nbrHtml}`;
    el.querySelectorAll("[data-nbr]").forEach((b) => b.addEventListener("click", () => selectGeneBySymbol(b.getAttribute("data-nbr"))));
  }

  function getFilteredRows() {
    if (!full) return [];
    const fcs = full.fc[activeDrug], mqs = full.mq[activeDrug], q = tableQuery.trim().toUpperCase();
    const out = [];
    for (let i = 0; i < full.symbol.length; i++) {
      const f = fcs[i], mq = mqs[i];
      if (f === null || mq === null) continue;
      if (filterSig && mq < Q_SIG) continue;
      if (filterDir === "res" && f <= 0) continue;
      if (filterDir === "sen" && f >= 0) continue;
      if (q && !full.symbol[i].toUpperCase().includes(q)) continue;
      out.push({ i, s: full.symbol[i], o: full.orf_id[i], fc: f, mq, type: full.type[i] || "—" });
    }
    out.sort((a, b) => sortCol === "s" ? (sortAsc ? a.s.localeCompare(b.s) : b.s.localeCompare(a.s)) : (sortAsc ? a[sortCol] - b[sortCol] : b[sortCol] - a[sortCol]));
    return out;
  }

  function renderTable() {
    const body = $("hit-table-body"), cnt = $("hit-count");
    if (!body || !full) return;
    const rows = getFilteredRows();
    const start = page * 40;
    const slice = rows.slice(start, start + 40);
    if (cnt) cnt.textContent = `${rows.length.toLocaleString()} ORFs`;
    body.innerHTML = slice.map((r) => `<tr class="clickable" data-row-idx="${r.i}">
      <td class="mono" style="font-weight:600">${r.s}</td><td class="mono">${r.o}</td>
      <td class="mono ${r.fc >= 0 ? "pos" : "neg"}">${r.fc >= 0 ? "+" : ""}${fmt(r.fc, 3)}</td>
      <td class="mono">${fmt(r.mq, 2)}</td><td>${r.type}</td></tr>`).join("");
    body.querySelectorAll("[data-row-idx]").forEach((tr) => tr.addEventListener("click", () => {
      activeGeneIdx = parseInt(tr.getAttribute("data-row-idx"), 10);
      drawNetwork(); drawVolcano(); renderGeneProfile();
    }));
    const pg = $("page-info");
    if (pg) pg.textContent = `${rows.length ? start + 1 : 0}–${Math.min(start + 40, rows.length)} / ${rows.length}`;
  }

  function selectGeneBySymbol(sym) {
    if (!full || !sym) return;
    const u = sym.trim().toUpperCase();
    const idx = full.symbol.findIndex((s) => s.toUpperCase() === u);
    if (idx < 0) return;
    activeGeneIdx = idx;
    if ($("gene-search")) $("gene-search").value = full.symbol[idx];
    drawNetwork(); drawVolcano(); renderGeneProfile();
  }

  function bindEvents() {
    $("drug-select")?.addEventListener("change", (e) => { activeDrug = e.target.value; page = 0; drawNetwork(); drawVolcano(); renderGeneProfile(); renderTable(); });
    document.querySelectorAll("[data-color-mode]").forEach((b) => b.addEventListener("click", () => {
      colorMode = b.getAttribute("data-color-mode");
      document.querySelectorAll("[data-color-mode]").forEach((x) => x.classList.toggle("active", x === b));
      drawNetwork();
    }));
    $("filter-dir")?.addEventListener("change", (e) => { filterDir = e.target.value; page = 0; renderTable(); });
    $("filter-sig")?.addEventListener("change", (e) => { filterSig = e.target.checked; page = 0; renderTable(); });
    $("table-filter")?.addEventListener("input", (e) => { tableQuery = e.target.value; page = 0; renderTable(); });
    $("prev-page")?.addEventListener("click", () => { if (page > 0) { page--; renderTable(); } });
    $("next-page")?.addEventListener("click", () => { if ((page + 1) * 40 < getFilteredRows().length) { page++; renderTable(); } });
    $("reset-net")?.addEventListener("click", () => { view = { scale: 1, tx: 0, ty: 0 }; drawNetwork(); });
    $("download-csv")?.addEventListener("click", () => {
      const rows = getFilteredRows();
      const csv = ["Gene_Symbol,ORF_ID,Drug,log2FC,negLog10FDR,Type", ...rows.map((r) => `${r.s},${r.o},${activeDrug},${r.fc},${r.mq},"${r.type}"`)].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = `bogo_${activeDrug}_filtered.csv`; a.click();
    });
    document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
      const c = th.getAttribute("data-sort");
      sortAsc = sortCol === c ? !sortAsc : c === "s"; sortCol = c; renderTable();
    }));
    const inp = $("gene-search"), ac = $("ac-list");
    inp?.addEventListener("input", () => {
      const q = inp.value.trim().toUpperCase();
      if (!full || q.length < 1) { ac?.classList.remove("open"); return; }
      const hits = [];
      for (let i = 0; i < full.symbol.length && hits.length < 8; i++) if (full.symbol[i].toUpperCase().startsWith(q)) hits.push(i);
      ac.innerHTML = hits.map((i) => `<div class="ac-item" data-ac="${full.symbol[i]}"><span>${full.symbol[i]}</span><span class="mono" style="color:var(--muted)">#${full.orf_id[i]}</span></div>`).join("");
      ac.classList.toggle("open", hits.length > 0);
      ac.querySelectorAll("[data-ac]").forEach((it) => it.addEventListener("click", () => { selectGeneBySymbol(it.getAttribute("data-ac")); ac.classList.remove("open"); }));
    });
    const nc = $("network-canvas"), nt = $("net-tooltip");
    nc?.addEventListener("mousemove", (e) => {
      const r = nc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      if (dragging) { view.tx += mx - dragging.x; view.ty += my - dragging.y; dragging = { x: mx, y: my }; drawNetwork(); return; }
      let best = null, bd = 64;
      for (let k = 0; k < netHits.length; k++) { const d = (netHits[k].px - mx) ** 2 + (netHits[k].py - my) ** 2; if (d < bd) { bd = d; best = netHits[k]; } }
      if (best && nt) {
        const f = full.fc[activeDrug][best.i], q = full.mq[activeDrug][best.i];
        nt.style.display = "block"; nt.style.left = Math.min(r.width - 170, mx + 12) + "px"; nt.style.top = Math.max(8, my - 12) + "px";
        nt.innerHTML = `<strong>${full.symbol[best.i]}</strong> <span class="mono">#${full.orf_id[best.i]}</span><br><span class="mono">${activeDrug}: ${fmt(f, 2)} (–log10q ${fmt(q, 1)})</span>`;
      } else if (nt) nt.style.display = "none";
    });
    nc?.addEventListener("mousedown", (e) => { const r = nc.getBoundingClientRect(); dragging = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    window.addEventListener("mouseup", () => { dragging = null; });
    nc?.addEventListener("click", (e) => {
      const r = nc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 81;
      for (let k = 0; k < netHits.length; k++) { const d = (netHits[k].px - mx) ** 2 + (netHits[k].py - my) ** 2; if (d < bd) { bd = d; best = netHits[k]; } }
      if (best) selectGeneBySymbol(full.symbol[best.i]);
    });
    nc?.addEventListener("wheel", (e) => { e.preventDefault(); view.scale = Math.max(0.7, Math.min(6, view.scale * (e.deltaY < 0 ? 1.14 : 0.88))); drawNetwork(); }, { passive: false });
    const vc = $("volcano-canvas"), vt = $("volc-tooltip");
    vc?.addEventListener("mousemove", (e) => {
      const r = vc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 81;
      for (let k = 0; k < volcHits.length; k++) { const d = (volcHits[k].px - mx) ** 2 + (volcHits[k].py - my) ** 2; if (d < bd) { bd = d; best = volcHits[k]; } }
      if (best && vt) {
        vt.style.display = "block"; vt.style.left = Math.min(r.width - 170, mx + 12) + "px"; vt.style.top = Math.max(8, my - 12) + "px";
        vt.innerHTML = `<strong>${full.symbol[best.i]}</strong><br><span class="mono">LFC ${fmt(full.fc[activeDrug][best.i], 2)} · -log10q ${fmt(full.mq[activeDrug][best.i], 1)}</span>`;
      } else if (vt) vt.style.display = "none";
    });
    vc?.addEventListener("click", (e) => {
      const r = vc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 100;
      for (let k = 0; k < volcHits.length; k++) { const d = (volcHits[k].px - mx) ** 2 + (volcHits[k].py - my) ** 2; if (d < bd) { bd = d; best = volcHits[k]; } }
      if (best) selectGeneBySymbol(full.symbol[best.i]);
    });
    window.addEventListener("resize", () => { drawNetwork(); drawVolcano(); });
    window.addEventListener("bogo:themechange", () => { drawNetwork(); drawVolcano(); });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const qc = $("quick-genes");
    if (qc) qc.innerHTML = QUICK_GENES.map((g) => `<button class="sim-tab" type="button" data-quick="${g}">${g}</button>`).join("");
    qc?.querySelectorAll("[data-quick]").forEach((b) => b.addEventListener("click", () => selectGeneBySymbol(b.getAttribute("data-quick"))));
    bindEvents();
    summary = await fetch("../../data/bogo_summary.json").then((r) => r.json());
    summary.domains.forEach((d, di) => d.indices.forEach((i) => domainIdxMap.set(i, di)));
    summary.endo.indices.forEach((i) => endoIdxSet.add(i));
    const sel = $("drug-select");
    if (sel) sel.innerHTML = summary.drugs.map((d) => `<option value="${d.key}" ${d.key === activeDrug ? "selected" : ""}>${d.label} (${d.drug_class}) — ${d.n_resist + d.n_sensit} hits</option>`).join("");
    renderSynergy(); renderEndo();
    const st = $("atlas-status");
    if (st) st.textContent = "Loading 14,506 ORFs…";
    full = await fetch("../../data/bogo_atlas_full.json").then((r) => r.json());
    computeBounds();
    if (st) st.textContent = `${full.symbol.length.toLocaleString()} ORFs · ${summary.stats.n_network.toLocaleString()} network nodes loaded`;
    selectGeneBySymbol("BCL2L1");
    renderTable();
  });
})();
