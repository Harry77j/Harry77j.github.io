/** White-canvas BOGO Data Explorer using manuscript threshold: p < 0.05 & |log2FC| >= 0.5. */
(() => {
  const P_SIG = -Math.log10(0.05);
  const FC_THR = 0.5;
  const DOM_COLS = ["#e11d48", "#0f766e", "#7c3aed", "#1d6fb8"];
  const TIER_COLS = { Core: "#c81e51", Multidrug: "#d97706", Categorical: "#0f766e", Peripheral: "#1d6fb8", "Non-respondent": "#cbd5e1" };
  const QUICK = ["BCL2L2", "BCL2L1", "MARCHF1", "FUNDC2", "HEBP2", "SNF8", "TYMS", "PARP1"];
  let summary = null, full = null;
  let activeDrug = "TAS102", activeIdx = -1, colorMode = "lfc";
  let sigMode = "pval", filterDir = "all", query = "", sortCol = "fc", sortAsc = false, page = 0;
  let view = { scale: 1, tx: 0, ty: 0 }, bounds = null, dragging = null;
  let domMap = new Map(), endoSet = new Set(), netHits = [], volcHits = [];

  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "—" : Number(v).toFixed(d));
  const pFromNegLog = (mp) => {
    if (mp === null || mp === undefined) return "—";
    const p = Math.pow(10, -mp);
    return p < 0.001 ? p.toExponential(1) : p.toFixed(3);
  };
  const isSig = (f, p, q) => {
    if (f === null) return false;
    if (sigMode === "all") return true;
    if (sigMode === "fdr") return Math.abs(f) >= FC_THR && q !== null && q >= P_SIG;
    return Math.abs(f) >= FC_THR && p !== null && p >= P_SIG;
  };

  function setupCanvas(c) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = c.getBoundingClientRect();
    if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) {
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  function renderSynergy() {
    const el = $("synergy-card-body");
    if (!el || !summary?.synergy) return;
    el.innerHTML = summary.synergy.map((r) => {
      const norm = r.cell_line.toLowerCase().includes("hpne");
      const col = norm ? "#94a3b8" : "#c81e51";
      return `<div style="margin-bottom:0.7rem;">
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.2rem;">
          <strong>${r.cell_line}</strong>
          <span class="mono" style="color:${col}">Mean ${fmt(r.mean_bliss, 1)} · SubIC50 ${fmt(r.subic50_bliss, 1)} · Max ${fmt(r.max_bliss, 1)}</span>
        </div>
        <div style="height:9px;border-radius:5px;background:#f1f5f9;position:relative;overflow:hidden;">
          <div style="position:absolute;left:0;top:0;bottom:0;width:${Math.min(100, (r.max_bliss / 65) * 100).toFixed(1)}%;background:${col};opacity:0.22;"></div>
          <div style="position:absolute;left:0;top:0;bottom:0;width:${Math.min(100, (r.mean_bliss / 65) * 100).toFixed(1)}%;background:${col};border-radius:5px;"></div>
        </div></div>`;
    }).join("");
  }

  function renderEndo() {
    const el = $("endo-card-body");
    if (!el || !summary?.endo?.genes) return;
    const rows = summary.endo.genes.filter((g) => g.tas102_fc !== null).sort((a, b) => Math.abs(b.tas102_fc) - Math.abs(a.tas102_fc)).slice(0, 10);
    el.innerHTML = rows.map((g) => {
      const v = g.tas102_fc, pct = Math.min(48, (Math.abs(v) / 2.2) * 48), left = v >= 0 ? 50 : 50 - pct;
      return `<div class="mini-bar-row"><a href="#explorer" class="mono" data-pick="${g.symbol}" style="font-weight:600;">${g.symbol}</a>
        <div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${v >= 0 ? "#c81e51" : "#1d6fb8"};"></div></div>
        <span class="mono ${v >= 0 ? "pos" : "neg"}" style="text-align:right;">${v >= 0 ? "+" : ""}${fmt(v, 2)}</span></div>`;
    }).join("");
    el.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); selectGene(a.getAttribute("data-pick")); $("explorer")?.scrollIntoView({ behavior: "smooth" });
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
    const pad = 28, s = Math.min((w - pad * 2) / (bounds.x1 - bounds.x0 || 1), (h - pad * 2) / (bounds.y1 - bounds.y0 || 1));
    const ox = (w - (bounds.x1 - bounds.x0) * s) / 2, oy = (h - (bounds.y1 - bounds.y0) * s) / 2;
    return [(ox + (x - bounds.x0) * s) * view.scale + view.tx, (oy + (bounds.y1 - y) * s) * view.scale + view.ty];
  }

  function drawNetwork() {
    const c = $("network-canvas");
    if (!c || !full || !bounds) return;
    const { ctx, w, h } = setupCanvas(c);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
    const fcs = full.fc[activeDrug], mps = full.mp[activeDrug];
    netHits = [];
    for (let i = 0; i < full.nx.length; i++) {
      const x = full.nx[i], y = full.ny[i];
      if (x === null || y === null) continue;
      const [px, py] = toScreen(x, y, w, h);
      if (px < -6 || px > w + 6 || py < -6 || py > h + 6) continue;
      let col = "rgba(148,163,184,0.28)", rad = 1.6;
      if (colorMode === "lfc") {
        const f = fcs[i], p = mps[i];
        if (f !== null && p !== null && p >= P_SIG && Math.abs(f) >= FC_THR) {
          col = f >= 0 ? "rgba(200,30,81,0.78)" : "rgba(29,111,184,0.78)";
          rad = Math.min(3.9, 2.0 + Math.abs(f) * 0.55);
        }
      } else if (colorMode === "domain") {
        const di = domMap.get(i);
        if (di !== undefined) { col = DOM_COLS[di % 4]; rad = 3.0; }
      } else if (colorMode === "tier") {
        const t = full.type[i];
        col = TIER_COLS[t] || col;
        rad = t === "Core" ? 4.2 : t === "Multidrug" ? 2.4 : 1.6;
      } else if (colorMode === "endo") {
        if (endoSet.has(i)) { col = "#b45309"; rad = 3.9; }
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
      netHits.push({ i, px, py });
    }
    if (colorMode === "domain" || colorMode === "lfc") {
      ctx.font = "600 10px 'JetBrains Mono', monospace"; ctx.textAlign = "center";
      summary.domains.forEach((d, di) => {
        if (d.cx === null || d.cy === null) return;
        const [bx, by] = toScreen(d.cx, d.cy, w, h);
        const px = Math.max(94, Math.min(w - 94, bx + [26, -28, 0, 0][di % 4]));
        const py = Math.max(22, Math.min(h - 14, by + [0, -26, 26, -6][di % 4]));
        const tw = ctx.measureText(d.signal).width + 12;
        ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.fillRect(px - tw / 2, py - 16, tw, 16);
        ctx.strokeStyle = DOM_COLS[di % 4]; ctx.lineWidth = 1; ctx.strokeRect(px - tw / 2, py - 16, tw, 16);
        ctx.fillStyle = DOM_COLS[di % 4]; ctx.fillText(d.signal, px, py - 5);
      });
    }
    if (activeIdx >= 0 && full.nx[activeIdx] !== null) {
      const [px, py] = toScreen(full.nx[activeIdx], full.ny[activeIdx], w, h);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#d97706"; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawVolcano() {
    const c = $("volcano-canvas");
    if (!c || !full) return;
    const { ctx, w, h } = setupCanvas(c);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
    const pad = { l: 44, r: 16, t: 16, b: 34 };
    const fcs = full.fc[activeDrug], mps = full.mp[activeDrug];
    let maxP = 4;
    for (let i = 0; i < mps.length; i++) if (mps[i] !== null && mps[i] > maxP) maxP = Math.min(mps[i], 10);
    const xm = (f) => pad.l + ((Math.max(-4, Math.min(4, f)) + 4) / 8) * (w - pad.l - pad.r);
    const ym = (p) => h - pad.b - (Math.min(maxP, Math.max(0, p)) / maxP) * (h - pad.t - pad.b);

    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
    [xm(-FC_THR), xm(FC_THR)].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(pad.l, ym(P_SIG)); ctx.lineTo(w - pad.r, ym(P_SIG)); ctx.stroke();
    ctx.setLineDash([]);

    volcHits = [];
    for (let i = 0; i < fcs.length; i++) {
      const f = fcs[i], p = mps[i];
      if (f === null || p === null) continue;
      const px = xm(f), py = ym(p), sig = p >= P_SIG && Math.abs(f) >= FC_THR;
      ctx.fillStyle = sig ? (f >= 0 ? "rgba(200,30,81,0.72)" : "rgba(29,111,184,0.72)") : "rgba(148,163,184,0.32)";
      ctx.beginPath(); ctx.arc(px, py, sig ? 2.1 : 1.35, 0, Math.PI * 2); ctx.fill();
      if (sig || i === activeIdx) volcHits.push({ i, px, py });
    }
    if (activeIdx >= 0 && fcs[activeIdx] !== null && mps[activeIdx] !== null) {
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.arc(xm(fcs[activeIdx]), ym(mps[activeIdx]), 7, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = "#334155"; ctx.font = "500 10px 'JetBrains Mono', monospace"; ctx.textAlign = "center";
    ctx.fillText(`log2FC (${activeDrug})`, w / 2, h - 10);
    ctx.save(); ctx.translate(14, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("-log10(p-value)", 0, 0); ctx.restore();
  }

  function renderGene() {
    const el = $("gene-profile-body");
    if (!el || !full || activeIdx < 0) return;
    const sym = full.symbol[activeIdx], oid = full.orf_id[activeIdx], eid = full.entrez[activeIdx];
    const bars = full.drugs.map((dk) => {
      const f = full.fc[dk][activeIdx], p = full.mp[dk][activeIdx];
      const v = f ?? 0, pct = Math.min(48, (Math.abs(v) / 2.8) * 48), left = v >= 0 ? 50 : 50 - pct;
      const sig = p !== null && p >= P_SIG && Math.abs(v) >= FC_THR;
      const col = sig ? (v >= 0 ? "#c81e51" : "#1d6fb8") : "#94a3b8";
      return `<div class="mini-bar-row"><span class="mono" style="${dk === activeDrug ? "color:#0f766e;font-weight:700" : ""}">${dk}</span>
        <div class="mini-track"><div class="mini-mid"></div><div class="mini-fill" style="left:${left.toFixed(1)}%;width:${pct.toFixed(1)}%;background:${col};opacity:${sig ? 0.95 : 0.42};"></div></div>
        <span class="mono ${sig ? (v >= 0 ? "pos" : "neg") : ""}" style="text-align:right;">${f === null ? "—" : (v >= 0 ? "+" : "") + fmt(v, 2)}${sig ? "*" : ""}</span></div>`;
    }).join("");
    let nbr = "";
    if (full.nx[activeIdx] !== null) {
      const gx = full.nx[activeIdx], gy = full.ny[activeIdx], arr = [];
      for (let i = 0; i < full.nx.length; i++) if (i !== activeIdx && full.nx[i] !== null) arr.push([(full.nx[i] - gx) ** 2 + (full.ny[i] - gy) ** 2, i]);
      arr.sort((a, b) => a[0] - b[0]);
      nbr = `<div style="margin-top:0.65rem;padding-top:0.55rem;border-top:1px solid var(--line);font-size:0.76rem;"><span style="color:var(--muted)">Nearest neighbors: </span>` +
        arr.slice(0, 6).map(([, ni]) => `<button class="sim-tab" style="padding:0.12rem 0.42rem;margin:2px;" data-nbr="${full.symbol[ni]}">${full.symbol[ni]}</button>`).join("") + `</div>`;
    }
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:0.55rem;gap:0.4rem;flex-wrap:wrap;">
      <div><strong style="font-size:1.12rem;">${sym}</strong> <span class="mono" style="font-size:0.75rem;color:var(--muted)">ORF #${oid}${full.type[activeIdx] ? " · " + full.type[activeIdx] : ""}</span></div>
      ${eid ? `<a class="pub-link" href="https://www.ncbi.nlm.nih.gov/gene/${eid}" target="_blank">NCBI ↗</a>` : ""}</div>${bars}${nbr}`;
    el.querySelectorAll("[data-nbr]").forEach((b) => b.addEventListener("click", () => selectGene(b.getAttribute("data-nbr"))));
  }

  function filtered() {
    if (!full) return [];
    const fcs = full.fc[activeDrug], mps = full.mp[activeDrug], mqs = full.mq[activeDrug], q = query.trim().toUpperCase(), out = [];
    for (let i = 0; i < full.symbol.length; i++) {
      const f = fcs[i], p = mps[i], qv = mqs[i];
      if (f === null || p === null || !isSig(f, p, qv)) continue;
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
    const rows = filtered(), start = page * 35;
    if (cnt) cnt.textContent = `${rows.length.toLocaleString()} ORFs`;
    body.innerHTML = rows.slice(start, start + 35).map((r) => `<tr class="clickable" data-i="${r.i}">
      <td class="mono" style="font-weight:600">${r.s}</td><td class="mono">${r.o}</td>
      <td class="mono ${r.fc >= 0 ? "pos" : "neg"}">${r.fc >= 0 ? "+" : ""}${fmt(r.fc, 3)}</td>
      <td class="mono">${pFromNegLog(r.mp)}</td><td class="mono">${fmt(r.mq, 2)}</td><td>${r.type}</td></tr>`).join("");
    body.querySelectorAll("[data-i]").forEach((tr) => tr.addEventListener("click", () => {
      activeIdx = parseInt(tr.getAttribute("data-i"), 10); drawNetwork(); drawVolcano(); renderGene();
    }));
    const pg = $("page-info");
    if (pg) pg.textContent = `${rows.length ? start + 1 : 0}–${Math.min(start + 35, rows.length)} / ${rows.length}`;
  }

  function selectGene(sym) {
    if (!full || !sym) return;
    const idx = full.symbol.findIndex((s) => s.toUpperCase() === sym.trim().toUpperCase());
    if (idx < 0) return;
    activeIdx = idx;
    if ($("gene-search")) $("gene-search").value = full.symbol[idx];
    drawNetwork(); drawVolcano(); renderGene();
  }

  function bind() {
    $("drug-select")?.addEventListener("change", (e) => { activeDrug = e.target.value; page = 0; drawNetwork(); drawVolcano(); renderGene(); renderTable(); });
    document.querySelectorAll("[data-color-mode]").forEach((b) => b.addEventListener("click", () => {
      colorMode = b.getAttribute("data-color-mode");
      document.querySelectorAll("[data-color-mode]").forEach((x) => x.classList.toggle("active", x === b));
      drawNetwork();
    }));
    $("sig-mode")?.addEventListener("change", (e) => { sigMode = e.target.value; page = 0; renderTable(); });
    $("filter-dir")?.addEventListener("change", (e) => { filterDir = e.target.value; page = 0; renderTable(); });
    $("table-filter")?.addEventListener("input", (e) => { query = e.target.value; page = 0; renderTable(); });
    $("prev-page")?.addEventListener("click", () => { if (page > 0) { page--; renderTable(); } });
    $("next-page")?.addEventListener("click", () => { if ((page + 1) * 35 < filtered().length) { page++; renderTable(); } });
    $("reset-net")?.addEventListener("click", () => { view = { scale: 1, tx: 0, ty: 0 }; drawNetwork(); });
    $("download-csv")?.addEventListener("click", () => {
      const csv = ["Gene_Symbol,ORF_ID,Drug,log2FC,p_value,negLog10FDR,Type", ...filtered().map((r) => `${r.s},${r.o},${activeDrug},${r.fc},${pFromNegLog(r.mp)},${r.mq},"${r.type}"`)].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `bogo_${activeDrug}_hits.csv`; a.click();
    });
    document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
      const c = th.getAttribute("data-sort"); sortAsc = sortCol === c ? !sortAsc : c === "s"; sortCol = c; renderTable();
    }));
    const inp = $("gene-search"), ac = $("ac-list");
    inp?.addEventListener("input", () => {
      const q = inp.value.trim().toUpperCase();
      if (!full || !q) { ac?.classList.remove("open"); return; }
      const hits = []; for (let i = 0; i < full.symbol.length && hits.length < 8; i++) if (full.symbol[i].toUpperCase().startsWith(q)) hits.push(i);
      ac.innerHTML = hits.map((i) => `<div class="ac-item" data-ac="${full.symbol[i]}"><span>${full.symbol[i]}</span><span class="mono" style="color:var(--muted)">#${full.orf_id[i]}</span></div>`).join("");
      ac.classList.toggle("open", hits.length > 0);
      ac.querySelectorAll("[data-ac]").forEach((it) => it.addEventListener("click", () => { selectGene(it.getAttribute("data-ac")); ac.classList.remove("open"); }));
    });
    const nc = $("network-canvas"), nt = $("net-tooltip");
    nc?.addEventListener("mousemove", (e) => {
      const r = nc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      if (dragging) { view.tx += mx - dragging.x; view.ty += my - dragging.y; dragging = { x: mx, y: my }; drawNetwork(); return; }
      let best = null, bd = 64; for (const h of netHits) { const d = (h.px - mx) ** 2 + (h.py - my) ** 2; if (d < bd) { bd = d; best = h; } }
      if (best && nt) { nt.style.display = "block"; nt.style.left = Math.min(r.width - 175, mx + 12) + "px"; nt.style.top = Math.max(8, my - 12) + "px"; nt.innerHTML = `<strong>${full.symbol[best.i]}</strong> · ${full.type[best.i]}<br><span class="mono">${activeDrug}: ${fmt(full.fc[activeDrug][best.i], 2)} (p=${pFromNegLog(full.mp[activeDrug][best.i])})</span>`; } else if (nt) nt.style.display = "none";
    });
    nc?.addEventListener("mousedown", (e) => { const r = nc.getBoundingClientRect(); dragging = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    window.addEventListener("mouseup", () => { dragging = null; });
    nc?.addEventListener("click", (e) => { const r = nc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 81; for (const h of netHits) { const d = (h.px - mx) ** 2 + (h.py - my) ** 2; if (d < bd) { bd = d; best = h; } } if (best) selectGene(full.symbol[best.i]); });
    nc?.addEventListener("wheel", (e) => { e.preventDefault(); view.scale = Math.max(0.7, Math.min(6, view.scale * (e.deltaY < 0 ? 1.14 : 0.88))); drawNetwork(); }, { passive: false });
    const vc = $("volcano-canvas"), vt = $("volc-tooltip");
    vc?.addEventListener("mousemove", (e) => { const r = vc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 81; for (const h of volcHits) { const d = (h.px - mx) ** 2 + (h.py - my) ** 2; if (d < bd) { bd = d; best = h; } } if (best && vt) { vt.style.display = "block"; vt.style.left = Math.min(r.width - 170, mx + 12) + "px"; vt.style.top = Math.max(8, my - 12) + "px"; vt.innerHTML = `<strong>${full.symbol[best.i]}</strong><br><span class="mono">LFC ${fmt(full.fc[activeDrug][best.i], 2)} · p=${pFromNegLog(full.mp[activeDrug][best.i])}</span>`; } else if (vt) vt.style.display = "none"; });
    vc?.addEventListener("click", (e) => { const r = vc.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 100; for (const h of volcHits) { const d = (h.px - mx) ** 2 + (h.py - my) ** 2; if (d < bd) { bd = d; best = h; } } if (best) selectGene(full.symbol[best.i]); });
    window.addEventListener("resize", () => { drawNetwork(); drawVolcano(); });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const qc = $("quick-genes");
    if (qc) qc.innerHTML = QUICK.map((g) => `<button class="sim-tab" type="button" data-quick="${g}">${g}</button>`).join("");
    qc?.querySelectorAll("[data-quick]").forEach((b) => b.addEventListener("click", () => selectGene(b.getAttribute("data-quick"))));
    bind();
    summary = await fetch("../../data/bogo_summary.json").then((r) => r.json());
    summary.domains.forEach((d, di) => d.indices.forEach((i) => domMap.set(i, di)));
    summary.endo.indices.forEach((i) => endoSet.add(i));
    if ($("drug-select")) $("drug-select").innerHTML = summary.drugs.map((d) => `<option value="${d.key}" ${d.key === activeDrug ? "selected" : ""}>${d.label} (${d.drug_class}) — ${d.n_resist + d.n_sensit} hits</option>`).join("");
    renderSynergy(); renderEndo();
    if ($("atlas-status")) $("atlas-status").textContent = "Loading atlas…";
    full = await fetch("../../data/bogo_atlas_full.json").then((r) => r.json());
    computeBounds();
    if ($("atlas-status")) $("atlas-status").textContent = "Atlas ready · p < 0.05 & |log2FC| ≥ 0.5";
    selectGene("BCL2L2");
    renderTable();
  });
})();
