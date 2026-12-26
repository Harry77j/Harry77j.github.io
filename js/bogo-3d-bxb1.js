/**
 * Real-time 3D WebGL Molecular & Cellular Animation for Bxb1 Landing Pad × hORFeome Integration.
 * 5 chapters:
 *   01. Parental BFP+ Bxb1 Landing Pad (Chr19 AAVS1: hEF1α – attP – mTagBFP2)
 *   02. Promoterless hORFeome Donor Plasmid (attB – ORF – IRES – mCherry – polyA)
 *   03. Cell & Nuclear Entry (plasmid + Bxb1 integrase dock at attP)
 *   04. 3D Helix attP × attB Recombination (cassette integrates upstream of BFP)
 *   05. polyA Termination → mCherry+ Switch (transcription stops at polyA before BFP)
 */
import * as THREE from "three";

const DUR = 25.0;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const ph = (t, a, b) => ease(clamp((t - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;

const STAGES = [
  { start: 0, end: 5.0, en: "1. WT → BFP+ Bxb1 Landing Pad — Starting from WT HeLa, a single-copy EF1α–attP–mTagBFP2 landing pad is knocked into Chr19 AAVS1, turning the cell blue (BFP+).", ko: "1. WT → BFP+ Bxb1 Landing Pad 구축 — WT HeLa의 Chr19 AAVS1 위치에 단일 카피 EF1α–attP–mTagBFP2 landing pad를 도입해 세포가 파란색(BFP+)을 띱니다." },
  { start: 5.0, end: 10.0, en: "2. Promoterless hORFeome Donor Plasmid — En masse LR cloning builds a circular attB–ORF–IRES–mCherry–polyA plasmid (silent without a promoter).", ko: "2. 프로모터 없는 hORFeome 도너 플라스미드 — En masse LR 반응으로 원형 attB–ORF–IRES–mCherry–polyA 플라스미드 풀을 제작합니다." },
  { start: 10.0, end: 15.0, en: "3. Cell & Nuclear Entry — The donor plasmid and Bxb1 integrase enter the blue BFP+ HeLa cell and dock precisely onto attP at Chr19 AAVS1.", ko: "3. 세포 및 핵 진입 — 도너 플라스미드와 Bxb1 인테그레이즈가 파란색(BFP+) HeLa 세포 핵으로 들어가 Chr19 AAVS1의 attP에 결합합니다." },
  { start: 15.0, end: 20.0, en: "4. 3D Helix attP × attB Recombination — Bxb1 splices one ORF–IRES–mCherry–polyA cassette behind EF1α (IRES co-expresses ORF and mCherry from one mRNA).", ko: "4. 3D 이중나선 attP × attB 재조합 — Bxb1이 EF1α 뒤에 단일 카피 ORF–IRES–mCherry–polyA를 삽입하며, IRES가 하나의 mRNA에서 ORF와 mCherry를 동시 발현시킵니다." },
  { start: 20.0, end: 25.0, en: "5. polyA Stop → mCherry+ Switch — Transcription stops at the polyA terminator before reaching BFP, leaving downstream BFP untranscribed and switching cells to mCherry+.", ko: "5. polyA 전사 종결 → mCherry+ 전환 — 전사가 polyA에서 BFP 전에 멈춰 하류 파란색 DNA(BFP)는 전사되지 않고 세포가 mCherry+/BFP−로 전환됩니다." },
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
  grp.userData.mats = [matA, matB, rungMat];
  return grp;
}

function makeCircularPlasmid(R, rHelix) {
  const grp = new THREE.Group();
  const segs = [
    { a0: 0.0, a1: 0.14, col: 0xd97706 },   // attB (gold)
    { a0: 0.14, a1: 0.50, col: 0x0f766e },  // hORFeome (teal)
    { a0: 0.50, a1: 0.62, col: 0x64748b },  // IRES (slate)
    { a0: 0.62, a1: 0.86, col: 0xdc2626 },  // mCherry (crimson)
    { a0: 0.86, a1: 0.95, col: 0x0f172a },  // polyA terminator
    { a0: 0.95, a1: 1.0, col: 0x94a3b8 },   // backbone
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
  scene.fog = new THREE.Fog(0xf3f6fb, 20, 48);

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
  const nucMesh = new THREE.Mesh(new THREE.SphereGeometry(3.45, 40, 28), nucMat);
  scene.add(nucMesh);
  const cellGlow = new THREE.PointLight(0x2563eb, 2.2, 14);
  scene.add(cellGlow);

  // Sister background cells (visible in Chapter 5 pullback)
  const sisterCells = [[-9.2, 2.2, -5.5, true], [9.4, -1.8, -5.0, true], [-8.4, -3.2, -6.5, false], [8.8, 3.1, -6.2, false]].map(([x, y, z, isInt]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.3, 28, 22), new THREE.MeshPhysicalMaterial({ color: isInt ? 0xdc2626 : 0x94a3b8, transparent: true, opacity: 0.0, roughness: 0.2, clearcoat: 0.8, depthWrite: false }));
    m.position.set(x, y, z);
    m.userData.isInt = isInt;
    scene.add(m);
    return m;
  });

  // Genomic Chr19 AAVS1 Double Helix inside nucleus (kept level & steady — no wobble)
  const genomeGroup = new THREE.Group();
  scene.add(genomeGroup);
  genomeGroup.add(makeLinearHelix(-3.2, -1.35, 0.25, 2.1, 0x1e293b, 0x475569, 0x94a3b8)); // hEF1a promoter
  const attPMesh = makeLinearHelix(-1.35, -0.75, 0.25, 0.8, 0xd97706, 0xf59e0b, 0xfde68a); // attP
  genomeGroup.add(attPMesh);
  const bfpHelix = makeLinearHelix(-0.75, 2.25, 0.25, 3.4, 0x2563eb, 0x60a5fa, 0x93c5fd);  // mTagBFP2 (stays downstream & stationary after insertion)
  genomeGroup.add(bfpHelix);

  // Integrated ORF-IRES-mCherry-polyA linear helix (splices cleanly between attP and BFP)
  const intCassette = new THREE.Group();
  intCassette.add(makeLinearHelix(-0.75, 0.68, 0.26, 1.85, 0x0f766e, 0x14b8a6, 0x99f6e4)); // Human ORF
  intCassette.add(makeLinearHelix(0.68, 1.22, 0.26, 0.75, 0x7c3aed, 0xa78bfa, 0xddd6fe));  // IRES (distinct violet)
  const iresCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.06, 12, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x7c3aed, roughness: 0.22, clearcoat: 0.85, emissive: 0x7c3aed, emissiveIntensity: 0.22 })
  );
  iresCollar.position.set(0.95, 0, 0);
  iresCollar.rotation.y = Math.PI / 2;
  intCassette.add(iresCollar);
  intCassette.add(makeLinearHelix(1.22, 2.40, 0.26, 1.55, 0xdc2626, 0xf43f5e, 0xfecdd3));  // mCherry
  // Distinct polyA transcriptional stop/terminator disc right before downstream BFP
  const polyARing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.085, 16, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.22, clearcoat: 0.8, emissive: 0x1e293b, emissiveIntensity: 0.35 })
  );
  polyARing.position.set(2.58, 0, 0);
  polyARing.rotation.y = Math.PI / 2;
  intCassette.add(polyARing);
  const polyABar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.14, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.2, clearcoat: 0.9, transparent: true, opacity: 0.85 })
  );
  polyABar.position.set(2.58, 0, 0);
  polyABar.rotation.z = Math.PI / 2;
  intCassette.add(polyABar);
  genomeGroup.add(intCassette);

  // Bxb1 Integrase Tetramer (4 glossy amber protein subunits)
  const integrase = new THREE.Group();
  const intMat = new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.22, clearcoat: 0.8 });
  [[0.26, 0.26, 0], [-0.26, 0.26, 0], [0.26, -0.26, 0.2], [-0.26, -0.26, -0.2]].forEach(([x, y, z]) => {
    const sub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), intMat);
    sub.scale.set(1.15, 0.9, 0.95);
    sub.position.set(x, y, z);
    integrase.add(sub);
  });
  scene.add(integrase);

  // Transcription pulse spheres (blue during Ch1 before integration; red during Ch5 stopping at polyA!)
  const pulses = Array.from({ length: 5 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), mat);
    sp.visible = false;
    scene.add(sp);
    return sp;
  });

  // Circular Donor Plasmid Ring
  const plasmid = makeCircularPlasmid(1.32, 0.15);
  scene.add(plasmid);

  // Floating crisp 2D HTML labels anchored to 3D points (staggered rows to prevent any overlap)
  const labelsSpec = [
    { id: "lbl-wt", txt: "WT HeLa → AAVS1 Knock-in", show: (t) => t < 2.2, pos: () => new THREE.Vector3(0, 3.8, 0) },
    { id: "lbl-lp", txt: "BFP+ Landing Pad · EF1α–attP–mTagBFP2", show: (t) => t >= 1.8 && t < 5.0, pos: () => new THREE.Vector3(-0.3, 0.95, 0) },
    { id: "lbl-plasmid", txt: "attB – hORFeome – IRES – mCherry – polyA", show: (t) => t >= 5.0 && t < 15.2, pos: () => plasmid.position.clone().add(new THREE.Vector3(0, -1.55 * Math.max(0.45, plasmid.scale.x), 0)) },
    { id: "lbl-bxb", txt: "Bxb1 (attP×attB)", show: (t) => t >= 10.6 && t < 19.4, pos: () => integrase.position.clone().add(new THREE.Vector3(-0.35, -0.98, 0)) },
    { id: "lbl-orf", txt: "EF1α – Human ORF", show: (t) => t >= 16.5 && t < 23.0, pos: () => new THREE.Vector3(-0.25, 0.98, 0) },
    { id: "lbl-ires", txt: "IRES", show: (t) => t >= 16.6, pos: () => new THREE.Vector3(0.95, -1.42, 0) },
    { id: "lbl-mch", txt: "mCherry", show: (t) => t >= 16.8 && t < 23.2, pos: () => new THREE.Vector3(1.85, 0.98, 0) },
    { id: "lbl-polya", txt: "polyA STOP", show: (t) => t >= 17.6, pos: () => new THREE.Vector3(2.85, -0.98, 0) },
    { id: "lbl-bfp-off", txt: "BFP (untranscribed)", show: (t) => t >= 18.8, pos: () => new THREE.Vector3(4.55, 0.98, 0) },
    { id: "lbl-cell", txt: "mCherry+ / BFP− (1 ORF / cell)", show: (t) => t >= 20.6, pos: () => new THREE.Vector3(0, 4.1, 0) },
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
  const scrub = document.getElementById("sim-bxb1-scrub");
  const tabs = document.querySelectorAll("[data-bxb-stage]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t = reduced ? 22.0 : 0, playing = !reduced, last = performance.now();
  const cWT = new THREE.Color(0x94a3b8), cBlue = new THREE.Color(0x2563eb), cRed = new THREE.Color(0xdc2626);

  function updateScene(time) {
    const pLP = ph(time, 0.8, 3.2);
    const pEntry = ph(time, 10.0, 14.8);
    const pSplice = ph(time, 15.0, 19.2);
    const pSwitch = ph(time, 20.0, 23.8);

    // Plasmid: hidden in Ch1 (focus on parental BFP+ cell), featured in Ch2, enters cell in Ch3, splices in Ch4
    plasmid.visible = time >= 4.6 && pSplice < 0.96;
    plasmid.position.set(lerp(-6.8, -0.5, pEntry), lerp(1.9, 0.42, pEntry), lerp(3.2, 0.15, pEntry));
    const pScale = lerp(1.0, 0.56, pEntry) * (1 - pSplice * 0.96);
    plasmid.scale.setScalar(Math.max(0.001, pScale));
    plasmid.rotation.z = time * 0.5;
    plasmid.rotation.x = lerp(0.35, 0.85, pEntry);

    // Integrase docks at attP (-1.0, 0, 0) & rotates 180° during recombination
    integrase.visible = time >= 9.6 && time <= 20.0;
    integrase.position.set(lerp(-5.4, -1.0, pEntry), lerp(1.2, 0.0, pEntry), lerp(2.4, 0.0, pEntry));
    integrase.rotation.x = pSplice * Math.PI;
    integrase.rotation.y = time * 0.65;
    integrase.scale.setScalar(time > 18.8 ? Math.max(0.01, 1 - (time - 18.8) / 1.2) : 1);

    // Genomic DNA stays level and stationary (no wobbling!).
    // When cassette splices in, mTagBFP2 shifts cleanly RIGHT along the X axis behind the polyA stop cap.
    genomeGroup.rotation.x = 0;
    bfpHelix.position.set(pSplice * 3.6, 0, 0);
    // Dim downstream BFP DNA after polyA terminator blocks transcription
    const bfpOpacity = lerp(1.0, 0.34, pSwitch);
    bfpHelix.userData.mats.forEach((m) => {
      m.transparent = bfpOpacity < 0.99;
      m.opacity = bfpOpacity;
    });

    intCassette.visible = pSplice > 0.06;
    intCassette.scale.set(Math.max(0.01, pSplice), 1, 1);
    intCassette.position.y = (1 - pSplice) * 0.65;

    // Transcription pulses:
    // - Ch1 after LP knock-in (2.2 <= t < 14.8): blue pulses run from EF1α (-2.4) into mTagBFP2 (+2.0)
    // - Ch5 (t >= 19.0): red pulses run from EF1α (-2.4) across ORF & IRES to mCherry (+2.42) and STOP at polyA (+2.58)!
    pulses.forEach((sp, i) => {
      const preMode = time >= 2.2 && time < 14.8;
      const postMode = time >= 19.0;
      sp.visible = preMode || postMode;
      if (preMode) {
        sp.material.color.setHex(0x2563eb);
        const u = ((time * 0.55 + i * 0.2) % 1);
        sp.position.set(lerp(-2.4, 2.0, u), 0.36, 0.08);
      } else if (postMode) {
        sp.material.color.setHex(0xf43f5e);
        const u = ((time * 0.62 + i * 0.2) % 1);
        // Stops cleanly at polyA terminator (x = 2.42), never entering downstream BFP (x > 2.85)!
        sp.position.set(lerp(-2.4, 2.42, u), 0.36, 0.08);
      }
    });

    // Cell fluorescence switch: Grey WT -> Blue BFP+ (LP knock-in) -> Crimson mCherry+ (Bxb1 integration)
    const baseCol = cWT.clone().lerp(cBlue, pLP);
    const curCol = baseCol.lerp(cRed, pSwitch);
    cellMat.color.copy(curCol);
    nucMat.color.copy(curCol);
    cellGlow.color.copy(curCol);
    sisterCells.forEach((sc) => { sc.material.opacity = pSwitch * (sc.userData.isInt ? 0.22 : 0.11); });

    // Smooth continuous 3D camera dolly across the 5 chapters
    let camPos, lookAt;
    if (time < 5.0) {
      const k = ph(time, 0, 5.0);
      camPos = new THREE.Vector3(lerp(-0.4, 0.2, k), lerp(0.95, 0.65, k), lerp(11.8, 7.6, k));
      lookAt = new THREE.Vector3(lerp(0, -0.2, k), 0, 0);
    } else if (time < 10.0) {
      const k = ph(time, 5.0, 10.0);
      camPos = new THREE.Vector3(lerp(-3.2, -6.4, k), lerp(1.6, 2.1, k), lerp(9.2, 7.8, k));
      lookAt = plasmid.position.clone();
    } else if (time < 15.0) {
      const k = ph(time, 10.0, 15.0);
      camPos = new THREE.Vector3(lerp(-6.0, -0.3, k), lerp(2.2, 1.0, k), lerp(12.2, 6.8, k));
      lookAt = new THREE.Vector3(lerp(-3.0, -0.1, k), lerp(0.8, 0.0, k), 0);
    } else if (time < 20.0) {
      const k = ph(time, 15.0, 20.0);
      camPos = new THREE.Vector3(lerp(-0.3, 1.35, k), lerp(0.9, 0.55, k), lerp(6.8, 6.6, k));
      lookAt = new THREE.Vector3(lerp(-0.1, 1.1, k), 0, 0);
    } else {
      const k = ph(time, 20.0, 24.4);
      camPos = new THREE.Vector3(lerp(1.35, 0.6, k), lerp(0.55, 1.4, k), lerp(6.6, 16.5, k));
      lookAt = new THREE.Vector3(lerp(1.1, 0.4, k), 0, 0);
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
      const lx = clamp((v.x * 0.5 + 0.5) * w, 120, w - 120);
      const ly = clamp((-v.y * 0.5 + 0.5) * h, 26, h - 30);
      lb.el.style.left = `${lx.toFixed(1)}px`;
      lb.el.style.top = `${ly.toFixed(1)}px`;
    });

    const stIdx = STAGES.findIndex((s) => time >= s.start && time <= s.end);
    const st = stIdx === -1 ? 4 : stIdx;
    const lang = window.getSiteLang ? window.getSiteLang() : "en";
    if (capEl) capEl.textContent = STAGES[st][lang];
    if (scrub) scrub.value = time.toFixed(2);
    tabs.forEach((b, i) => b.classList.toggle("active", i === st));
    if (playBtn) playBtn.textContent = playing ? "❚❚ Pause" : "▶ Play";
  }

  playBtn?.addEventListener("click", () => { playing = !playing; updateScene(t); });
  scrub?.addEventListener("input", (e) => { t = parseFloat(e.target.value) || 0; playing = false; updateScene(t); });
  tabs.forEach((b) => b.addEventListener("click", () => {
    const i = parseInt(b.getAttribute("data-bxb-stage"), 10);
    t = [2.4, 7.5, 12.6, 17.6, 22.8][i] ?? 2.4;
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
