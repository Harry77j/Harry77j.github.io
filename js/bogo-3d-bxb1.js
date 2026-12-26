/**
 * Real-time 3D WebGL Molecular & Cellular Animation for Bxb1 Landing Pad × hORFeome Integration.
 * Inspired by Illumina 3D molecular cinema: continuous 3D camera dolly across donor plasmid,
 * translucent HeLa cell/nucleus entry, 3D Chr19 AAVS1 Watson-Crick DNA helix splicing, and BFP->mCherry switch.
 */
import * as THREE from "three";

const DUR = 22.0;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const ph = (t, a, b) => ease(clamp((t - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;

const STAGES = [
  { start: 0, end: 5.5, en: "1. Promoterless hORFeome Donor Plasmid — En masse LR cloning builds a circular double-stranded attB–ORF–IRES–mCherry plasmid (episomal copies stay silent).", ko: "1. 프로모터 없는 hORFeome 도너 플라스미드 — En masse LR 반응으로 원형 이중가닥 attB–ORF–IRES–mCherry 플라스미드 풀을 제작합니다." },
  { start: 5.5, end: 11.0, en: "2. Cell & Nuclear Entry — The donor plasmid and Bxb1 integrase enter a blue mTagBFP2+ HeLa cell carrying a single genomic landing pad at Chr19 AAVS1.", ko: "2. 세포 및 핵 진입 — 도너 플라스미드와 Bxb1 인테그레이즈가 Chr19 AAVS1 단일 landing pad를 가진 파란색(mTagBFP2+) HeLa 세포 핵으로 진입합니다." },
  { start: 11.0, end: 16.8, en: "3. 3D Helix attP × attB Recombination — Bxb1 integrase docks onto AAVS1, rotates, and splices one ORF–IRES–mCherry helix behind hEF1α, displacing mTagBFP2.", ko: "3. 3D 이중나선 attP × attB 재조합 — Bxb1 인테그레이즈가 hEF1α 프로모터 바로 뒤에 단일 카피 ORF–IRES–mCherry 이중나선을 끼워 넣고 mTagBFP2를 밀어냅니다." },
  { start: 16.8, end: 22.0, en: "4. Single-Copy mCherry+ Switch — Transcription across the integrated locus switches cell fluorescence from blue (BFP+) to crimson (mCherry+ / BFP−) for FACS sorting.", ko: "4. 단일 카피 mCherry+ 형광 전환 — 통합된 유전자가 전사되며 세포 전체가 파란색(BFP+)에서 붉은색(mCherry+/BFP−)으로 전환되어 단일 카피 세포만 선별됩니다." },
];

function makeLinearHelix(x0, x1, radius, turns, colA, colB, rungCol) {
  const grp = new THREE.Group();
  const steps = Math.max(24, Math.round((x1 - x0) * 14));
  const ptsA = [], ptsB = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = lerp(x0, x1, u);
    const ang = u * turns * Math.PI * 2;
    ptsA.push(new THREE.Vector3(x, Math.cos(ang) * radius, Math.sin(ang) * radius));
    ptsB.push(new THREE.Vector3(x, Math.cos(ang + Math.PI) * radius, Math.sin(ang + Math.PI) * radius));
  }
  const matA = new THREE.MeshPhysicalMaterial({ color: colA, roughness: 0.25, metalness: 0.08, clearcoat: 0.5 });
  const matB = new THREE.MeshPhysicalMaterial({ color: colB, roughness: 0.28, metalness: 0.08, clearcoat: 0.5 });
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), steps, radius * 0.24, 10, false), matA));
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), steps, radius * 0.24, 10, false), matB));

  const rungMat = new THREE.MeshStandardMaterial({ color: rungCol, roughness: 0.35 });
  const nRungs = Math.max(6, Math.round((x1 - x0) * 3.6));
  for (let k = 1; k < nRungs; k++) {
    const u = k / nRungs;
    const x = lerp(x0, x1, u);
    const ang = u * turns * Math.PI * 2;
    const p1 = new THREE.Vector3(x, Math.cos(ang) * radius * 0.9, Math.sin(ang) * radius * 0.9);
    const p2 = new THREE.Vector3(x, Math.cos(ang + Math.PI) * radius * 0.9, Math.sin(ang + Math.PI) * radius * 0.9);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.09, radius * 0.09, p1.distanceTo(p2), 6), rungMat);
    cyl.position.copy(p1).add(p2).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    grp.add(cyl);
  }
  return grp;
}

function makeCircularPlasmid(R, rHelix) {
  const grp = new THREE.Group();
  const segs = [
    { a0: 0.0, a1: 0.16, col: 0xd97706 },   // attB (gold)
    { a0: 0.16, a1: 0.54, col: 0x0f766e },  // hORFeome (teal)
    { a0: 0.54, a1: 0.68, col: 0x64748b },  // IRES (slate)
    { a0: 0.68, a1: 0.94, col: 0xdc2626 },  // mCherry (crimson)
    { a0: 0.94, a1: 1.0, col: 0x94a3b8 },   // backbone
  ];
  segs.forEach((sg) => {
    const steps = 36, ptsA = [], ptsB = [];
    for (let i = 0; i <= steps; i++) {
      const u = lerp(sg.a0, sg.a1, i / steps);
      const th = u * Math.PI * 2;
      const twist = u * 18 * Math.PI * 2;
      const cx = Math.cos(th) * R, cy = Math.sin(th) * R;
      const nx = Math.cos(th), ny = Math.sin(th);
      ptsA.push(new THREE.Vector3(cx + nx * Math.cos(twist) * rHelix, cy + ny * Math.cos(twist) * rHelix, Math.sin(twist) * rHelix));
      ptsB.push(new THREE.Vector3(cx - nx * Math.cos(twist) * rHelix, cy - ny * Math.cos(twist) * rHelix, -Math.sin(twist) * rHelix));
    }
    const mat = new THREE.MeshPhysicalMaterial({ color: sg.col, roughness: 0.24, clearcoat: 0.6 });
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), steps, 0.055, 8, false), mat));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), steps, 0.055, 8, false), mat));
  });
  return grp;
}

function init3DBxb1() {
  const wrap = document.getElementById("bxb1-3d-stage");
  if (!wrap) return;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3f6fb);
  scene.fog = new THREE.Fog(0xf3f6fb, 18, 42);

  const camera = new THREE.PerspectiveCamera(38, wrap.clientWidth / wrap.clientHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  wrap.prepend(renderer.domElement);

  // Studio 3-point lighting
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(8, 12, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
  rimLight.position.set(-10, -6, -8);
  scene.add(rimLight);

  // Cell & Nucleus (centered at origin)
  const cellMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, transparent: true, opacity: 0.17, roughness: 0.15, clearcoat: 1.0, side: THREE.DoubleSide, depthWrite: false });
  const cellMesh = new THREE.Mesh(new THREE.SphereGeometry(5.6, 48, 36), cellMat);
  scene.add(cellMesh);
  const nucMat = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.13, roughness: 0.25, clearcoat: 0.7, depthWrite: false });
  const nucMesh = new THREE.Mesh(new THREE.SphereGeometry(3.35, 40, 28), nucMat);
  scene.add(nucMesh);
  const cellGlow = new THREE.PointLight(0x2563eb, 2.2, 14);
  scene.add(cellGlow);

  // Sister background cells (visible in Chapter 4 pullback)
  const sisterCells = [[-9.2, 2.2, -5.5, true], [9.4, -1.8, -5.0, true], [-8.4, -3.2, -6.5, false], [8.8, 3.1, -6.2, false]].map(([x, y, z, isInt]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.3, 28, 22), new THREE.MeshPhysicalMaterial({ color: isInt ? 0xdc2626 : 0x94a3b8, transparent: true, opacity: 0.0, roughness: 0.2, clearcoat: 0.8, depthWrite: false }));
    m.position.set(x, y, z);
    m.userData.isInt = isInt;
    scene.add(m);
    return m;
  });

  // Genomic Chr19 AAVS1 Double Helix inside nucleus (y = 0)
  const genomeGroup = new THREE.Group();
  scene.add(genomeGroup);
  genomeGroup.add(makeLinearHelix(-3.2, -1.35, 0.26, 2.2, 0x1e293b, 0x475569, 0x94a3b8)); // hEF1a promoter
  const attPMesh = makeLinearHelix(-1.35, -0.75, 0.26, 0.8, 0xd97706, 0xf59e0b, 0xfde68a); // attP
  genomeGroup.add(attPMesh);
  const bfpHelix = makeLinearHelix(-0.75, 2.45, 0.26, 3.8, 0x2563eb, 0x60a5fa, 0x93c5fd);  // mTagBFP2 (displaced in Ch3)
  genomeGroup.add(bfpHelix);

  // Integrated ORF-IRES-mCherry linear helix (grows/locks behind hEF1a in Ch3)
  const intCassette = new THREE.Group();
  intCassette.add(makeLinearHelix(-0.75, 0.85, 0.27, 2.1, 0x0f766e, 0x14b8a6, 0x99f6e4)); // Human ORF
  intCassette.add(makeLinearHelix(0.85, 1.35, 0.25, 0.7, 0x64748b, 0x94a3b8, 0xcbd5e1));  // IRES
  intCassette.add(makeLinearHelix(1.35, 2.75, 0.27, 1.9, 0xdc2626, 0xf43f5e, 0xfecdd3));  // mCherry
  genomeGroup.add(intCassette);

  // Bxb1 Integrase Tetramer (4 glossy amber protein subunits)
  const integrase = new THREE.Group();
  const intMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, clearcoat: 0.8 });
  [[0.26, 0.26, 0], [-0.26, 0.26, 0], [0.26, -0.26, 0.2], [-0.26, -0.26, -0.2]].forEach(([x, y, z]) => {
    const sub = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), intMat);
    sub.scale.set(1.15, 0.9, 0.95);
    sub.position.set(x, y, z);
    integrase.add(sub);
  });
  scene.add(integrase);

  // Transcription pulse spheres
  const pulses = Array.from({ length: 5 }, () => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    sp.visible = false;
    scene.add(sp);
    return sp;
  });

  // Circular Donor Plasmid Ring
  const plasmid = makeCircularPlasmid(1.35, 0.16);
  scene.add(plasmid);

  // Floating crisp 2D HTML labels anchored to 3D points
  const labelsSpec = [
    { id: "lbl-plasmid", txt: "attB – hORFeome – IRES – mCherry", show: (t) => t < 11.2, pos: () => plasmid.position.clone().add(new THREE.Vector3(0, -1.55 * Math.max(0.45, plasmid.scale.x), 0)) },
    { id: "lbl-ef1a", txt: "Chr19 AAVS1 · hEF1α Promoter", show: (t) => t >= 8.2 && t < 17.6, pos: () => new THREE.Vector3(-2.1, 0.78, 0) },
    { id: "lbl-bxb", txt: "Bxb1 Integrase (attP × attB)", show: (t) => t >= 6.2 && t < 15.6, pos: () => integrase.position.clone().add(new THREE.Vector3(0, -0.82, 0)) },
    { id: "lbl-orf", txt: "Single-Copy Human ORF – mCherry", show: (t) => t >= 12.6 && t < 18.2, pos: () => new THREE.Vector3(1.1, 0.78, 0) },
    { id: "lbl-cell", txt: "mCherry+ / BFP− (1 ORF / cell)", show: (t) => t >= 17.4, pos: () => new THREE.Vector3(0, 4.1, 0) },
  ];
  const labelEls = labelsSpec.map((ls) => {
    const d = document.createElement("div");
    d.className = "label-3d mono";
    d.textContent = ls.txt;
    wrap.appendChild(d);
    return { ...ls, el: d };
  });

  // User drag orbit offset
  let drag = null, yaw = 0, pitch = 0;
  wrap.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, y0: yaw, p0: pitch }; });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    yaw = clamp(drag.y0 + (e.clientX - drag.x) * 0.006, -0.75, 0.75);
    pitch = clamp(drag.p0 + (e.clientY - drag.y) * 0.005, -0.45, 0.45);
  });
  window.addEventListener("pointerup", () => { drag = null; });

  const capEl = document.getElementById("sim-bxb1-cap");
  const playBtn = document.getElementById("sim-bxb1-play");
  const recBtn = document.getElementById("sim-bxb1-record");
  const scrub = document.getElementById("sim-bxb1-scrub");
  const tabs = document.querySelectorAll("[data-bxb-stage]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t = reduced ? 14.8 : 0, playing = !reduced, last = performance.now();
  const cBlue = new THREE.Color(0x2563eb), cRed = new THREE.Color(0xdc2626);

  function updateScene(time) {
    const pEntry = ph(time, 5.2, 10.6);
    const pSplice = ph(time, 11.0, 15.2);
    const pSwitch = ph(time, 16.5, 20.4);

    // Plasmid trajectory: outside cell (-6.8, 2.2, 3.2) -> AAVS1 (-0.9, 0.55, 0.2) -> fades into spliced linear cassette
    plasmid.position.set(lerp(-6.8, -0.6, pEntry), lerp(2.0, 0.45, pEntry), lerp(3.2, 0.2, pEntry));
    const pScale = lerp(1.0, 0.58, pEntry) * (1 - pSplice * 0.96);
    plasmid.scale.setScalar(Math.max(0.001, pScale));
    plasmid.visible = pSplice < 0.96;
    plasmid.rotation.z = time * 0.55;
    plasmid.rotation.x = lerp(0.35, 0.9, pEntry);

    // Integrase docks at attP (-1.0, 0, 0) & rotates 180 deg during splice
    integrase.visible = time >= 5.0 && time <= 16.6;
    integrase.position.set(lerp(-5.4, -1.0, pEntry), lerp(1.2, 0.0, pEntry), lerp(2.4, 0.0, pEntry));
    integrase.rotation.x = pSplice * Math.PI;
    integrase.rotation.y = time * 0.7;
    integrase.scale.setScalar(time > 15.4 ? Math.max(0.01, 1 - (time - 15.4) / 1.2) : 1);

    // Genomic helix rotation + BFP displacement + ORF-IRES-mCherry insertion
    genomeGroup.rotation.x = time * 0.45;
    bfpHelix.position.set(pSplice * 3.7, -pSplice * 0.55, 0);
    intCassette.visible = pSplice > 0.08;
    intCassette.scale.set(Math.max(0.01, pSplice), Math.max(0.01, pSplice), Math.max(0.01, pSplice));
    intCassette.position.y = (1 - pSplice) * 0.85;

    // Transcription light pulses post-splicing
    pulses.forEach((sp, i) => {
      const active = time >= 14.2;
      sp.visible = active;
      if (active) {
        const u = ((time * 0.65 + i * 0.2) % 1);
        sp.position.set(lerp(-2.2, 2.7, u), Math.sin(u * 12) * 0.16, Math.cos(u * 12) * 0.16);
      }
    });

    // Cell fluorescence switch: Blue BFP+ -> Crimson mCherry+
    const curCol = cBlue.clone().lerp(cRed, pSwitch);
    cellMat.color.copy(curCol);
    nucMat.color.copy(curCol);
    cellGlow.color.copy(curCol);
    sisterCells.forEach((sc) => { sc.material.opacity = pSwitch * (sc.userData.isInt ? 0.22 : 0.11); });

    // Smooth continuous 3D camera dolly across the 4 chapters
    let camPos, lookAt;
    if (time < 5.5) {
      const k = ph(time, 0, 5.5);
      camPos = new THREE.Vector3(lerp(-6.8, -5.8, k), lerp(2.1, 2.4, k), lerp(7.4, 8.2, k));
      lookAt = plasmid.position.clone();
    } else if (time < 11.0) {
      const k = ph(time, 5.5, 11.0);
      camPos = new THREE.Vector3(lerp(-5.8, -0.4, k), lerp(2.4, 1.1, k), lerp(12.2, 6.2, k));
      lookAt = new THREE.Vector3(lerp(-3.2, -0.3, k), lerp(1.0, 0.0, k), 0);
    } else if (time < 16.8) {
      const k = ph(time, 11.0, 16.8);
      camPos = new THREE.Vector3(lerp(-0.4, 0.35, k), lerp(0.85, 0.55, k), lerp(5.4, 4.9, k));
      lookAt = new THREE.Vector3(lerp(-0.5, 0.4, k), 0, 0);
    } else {
      const k = ph(time, 16.8, 21.2);
      camPos = new THREE.Vector3(lerp(0.35, 0.0, k), lerp(0.55, 1.6, k), lerp(4.9, 17.5, k));
      lookAt = new THREE.Vector3(0, 0, 0);
    }
    const offset = camPos.clone().sub(lookAt);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    offset.applyAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
    camera.position.copy(lookAt).add(offset);
    camera.lookAt(lookAt);

    // Update projected 2D labels
    const w = wrap.clientWidth, h = wrap.clientHeight;
    labelEls.forEach((lb) => {
      const on = lb.show(time);
      lb.el.style.opacity = on ? "1" : "0";
      if (!on) return;
      const v = lb.pos().project(camera);
      const lx = clamp((v.x * 0.5 + 0.5) * w, 115, w - 115);
      const ly = clamp((-v.y * 0.5 + 0.5) * h, 26, h - 30);
      lb.el.style.left = `${lx.toFixed(1)}px`;
      lb.el.style.top = `${ly.toFixed(1)}px`;
    });

    const stIdx = STAGES.findIndex((s) => time >= s.start && time <= s.end);
    const st = stIdx === -1 ? 3 : stIdx;
    const lang = window.getSiteLang ? window.getSiteLang() : "en";
    if (capEl) capEl.textContent = STAGES[st][lang];
    if (scrub) scrub.value = time.toFixed(2);
    tabs.forEach((b, i) => b.classList.toggle("active", i === st));
    if (playBtn) playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
  }

  playBtn?.addEventListener("click", () => { playing = !playing; updateScene(t); });
  recBtn?.addEventListener("click", () => {
    if (!renderer.domElement.captureStream || typeof MediaRecorder === "undefined") {
      alert("Video recording is not supported in this browser. Open Fullscreen Slide View to screen-record.");
      return;
    }
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    const stream = renderer.domElement.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4500000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      a.download = "bogo_bxb1_3d_animation.webm";
      a.click();
      if (recBtn) { recBtn.disabled = false; recBtn.textContent = "⬇ Save Video (.webm)"; }
    };
    t = 0; playing = true; last = performance.now();
    if (recBtn) { recBtn.disabled = true; recBtn.textContent = "● Recording (22s)…"; }
    recorder.start();
    setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, DUR * 1000);
  });
  scrub?.addEventListener("input", (e) => { t = parseFloat(e.target.value) || 0; playing = false; updateScene(t); });
  tabs.forEach((b) => b.addEventListener("click", () => {
    const i = parseInt(b.getAttribute("data-bxb-stage"), 10);
    t = [2.6, 8.4, 14.4, 19.6][i] ?? 2.6;
    playing = false; updateScene(t);
  }));
  window.addEventListener("bogo:langchange", () => updateScene(t));
  new ResizeObserver(() => {
    if (!wrap.clientWidth) return;
    camera.aspect = wrap.clientWidth / wrap.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  }).observe(wrap);

  function animate(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (playing) t = (t + dt) % DUR;
    updateScene(t);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  updateScene(t);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

document.addEventListener("DOMContentLoaded", init3DBxb1);
