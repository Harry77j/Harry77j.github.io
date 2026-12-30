import * as THREE from "three";

const DURATION = 46.4;
const SIM_BOUNDS = [0, 8, 17, 26, 36, 46, 53, 60];
const PLAY_BOUNDS = [0, 4.0, 11.5, 18.1, 25.1, 32.6, 39.6, 46.4];
const toSimTime = (pt) => {
  if (pt <= 0) return 0;
  if (pt >= DURATION) return 60.0;
  for (let i = 0; i < PLAY_BOUNDS.length - 1; i++) {
    if (pt <= PLAY_BOUNDS[i + 1]) {
      const u = (pt - PLAY_BOUNDS[i]) / (PLAY_BOUNDS[i + 1] - PLAY_BOUNDS[i]);
      return SIM_BOUNDS[i] + u * (SIM_BOUNDS[i + 1] - SIM_BOUNDS[i]);
    }
  }
  return 60.0;
};
const STAGES = [
  { s: 0, e: 8, title: "1/7 · WT Cell", state: "WT", cls: "",
    en: "1. WT cell (grey) with a continuous Chr19 AAVS1 DNA strand inside the nucleus.",
    ko: "1. 핵 안에 연속된 Chr19 AAVS1 DNA 가닥을 가진 야생형(WT) 회색 세포입니다.",
    fr: "1. Cellule WT (grise) présentant un brin d'ADN Chr19 AAVS1 continu dans le noyau.",
    glossEn: "<b>WT</b>: Wild-type · <b>AAVS1</b>: Chr19 safe-harbor locus",
    glossKo: "<b>WT</b>: 야생형 · <b>AAVS1</b>: Chr19 안전 통합 유전자좌",
    glossFr: "<b>WT</b> : Sauvage · <b>AAVS1</b> : Locus sûr du chromosome 19" },
  { s: 8, e: 17, title: "2/7 · Landing Pad (BFP+)", state: "BFP+", cls: "bfp",
    en: "2. Bxb1 landing pad donor (EF1α – single attP – mTagBFP2) is inserted into AAVS1 via HDR. The cell turns blue (BFP+).",
    ko: "2. Bxb1 landing pad donor(EF1α – 단일 attP – mTagBFP2)가 HDR을 통해 AAVS1에 삽입되며 세포가 파란색(BFP+)을 띱니다.",
    fr: "2. Le donneur Bxb1 landing pad (EF1α – attP unique – mTagBFP2) est inséré dans AAVS1 via HDR. La cellule devient bleue (BFP+).",
    glossEn: "<b>HDR</b>: Homology-directed repair · <b>EF1α</b>: Constitutive promoter · <b>attP</b>: Phage attachment site · <b>mTagBFP2</b>: Blue fluorescent reporter",
    glossKo: "<b>HDR</b>: 상동 재조합 수선 · <b>EF1α</b>: 항시 발현 프로모터 · <b>attP</b>: 파지 결합 부위 · <b>mTagBFP2</b>: 청색 형광 리포터",
    glossFr: "<b>HDR</b> : Réparation par recombinaison homologue · <b>EF1α</b> : Promoteur constitutif · <b>attP</b> : Site de recombinaison phage · <b>mTagBFP2</b> : Reporteur bleu" },
  { s: 17, e: 26, title: "3/7 · Bxb1 Vector", state: "BFP+", cls: "bfp",
    en: "3. Step 1: The Bxb1 vector enters and expresses Bxb1 integrase.",
    ko: "3. 1단계: Bxb1 벡터가 세포 안으로 진입해 Bxb1 integrase를 발현합니다.",
    fr: "3. Étape 1 : Le vecteur Bxb1 pénètre dans la cellule et exprime l'intégrase Bxb1.",
    glossEn: "<b>Bxb1</b>: Site-specific serine integrase (recombines attB × attP)",
    glossKo: "<b>Bxb1</b>: 위치 특이적 세린 재조합 효소 (attB × attP 재조합)",
    glossFr: "<b>Bxb1</b> : Intégrase à sérine site-spécifique (recombine attB × attP)" },
  { s: 26, e: 36, title: "4/7 · hORFeome Plasmid", state: "BFP+", cls: "bfp",
    en: "4. Step 2: Promoterless hORFeome plasmid (attB – ORF – IRES – mCherry – polyA) enters.",
    ko: "4. 2단계: 프로모터 없는 hORFeome plasmid(attB – ORF – IRES – mCherry – polyA)가 진입합니다.",
    fr: "4. Étape 2 : Le plasmide hORFeome sans promoteur (attB – ORF – IRES – mCherry – polyA) entre.",
    glossEn: "<b>hORFeome</b>: Human open reading frame library · <b>attB</b>: Bacterial attachment site · <b>IRES</b>: Internal ribosome entry site · <b>mCherry</b>: Red fluorescent reporter",
    glossKo: "<b>hORFeome</b>: 인간 유전자 과발현 라이브러리 · <b>attB</b>: 세균 결합 부위 · <b>IRES</b>: 내부 리보솜 진입 부위 · <b>mCherry</b>: 적색 형광 리포터",
    glossFr: "<b>hORFeome</b> : Banque d'ORF humains · <b>attB</b> : Site bactérien · <b>IRES</b> : Site d'entrée interne du ribosome · <b>mCherry</b> : Reporteur rouge" },
  { s: 36, e: 46, title: "5/7 · Integration", state: "Integrating", cls: "bfp",
    en: "5. A single attP site accepts only one ORF cassette (flanked by attR / attL) between EF1α and mTagBFP2.",
    ko: "5. 단일 attP 부위가 EF1α와 mTagBFP2 사이에 하나의 ORF 카세트(양끝 attR / attL)만 받아들입니다.",
    fr: "5. Un unique site attP n'accepte qu'une seule cassette ORF (encadrée par attR / attL) entre EF1α et mTagBFP2.",
    glossEn: "<b>attR / attL</b>: Hybrid recombination sites flanking the single integrated ORF",
    glossKo: "<b>attR / attL</b>: 단일 통합 ORF 양끝의 재조합 부위",
    glossFr: "<b>attR / attL</b> : Sites hybrides de recombinaison bordant l'ORF unique intégré" },
  { s: 46, e: 53, title: "6/7 · polyA Stop → mCherry+", state: "mCherry+", cls: "mch",
    en: "6. Transcription stops at polyA before BFP. BFP turns off and the cell turns red (mCherry+).",
    ko: "6. 전사가 BFP 앞의 polyA에서 종결되어 BFP가 꺼지고 세포가 빨간색(mCherry+)으로 전환됩니다.",
    fr: "6. La transcription s'arrête au signal polyA avant BFP : BFP s'éteint et la cellule devient rouge (mCherry+).",
    glossEn: "<b>polyA</b>: Polyadenylation signal (terminates transcription before mTagBFP2)",
    glossKo: "<b>polyA</b>: 폴리아데닐화 전사 종결 신호 (mTagBFP2 전사 차단)",
    glossFr: "<b>polyA</b> : Signal de polyadénylation (arrête la transcription avant mTagBFP2)" },
  { s: 53, e: 60, title: "7/7 · Drug Response", state: "Screen", cls: "mch",
    en: "7. Chemotherapy response: sensitized ORF cells die, while resistant ORF cells survive.",
    ko: "7. 항암제 반응: 감수성(Sensitive) ORF 세포는 사멸하고, 내성(Resistant) ORF 세포는 생존합니다.",
    fr: "7. Réponse à la chimiothérapie : les cellules ORF sensibilisées meurent, tandis que les cellules résistantes survivent.",
    glossEn: "<b>Sensitive / Resistant</b>: Relative viability shift under chemotherapy vs. DMSO control",
    glossKo: "<b>Sensitive / Resistant</b>: DMSO 대조군 대비 항암제 처리 시 생존율 변화",
    glossFr: "<b>Sensitive / Resistant</b> : Variation de viabilité relative sous chimiothérapie vs contrôle DMSO" },
];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

const box = document.getElementById("bxb1-3d-stage");
const labelLayer = document.getElementById("bxb1-labels");
const stageTitleEl = document.getElementById("bxb1-stage-title");
const stateChipEl = document.getElementById("bxb1-state-chip");
const timePillEl = null;
const captionEl = document.getElementById("sim-bxb1-cap");
const glossaryEl = document.getElementById("sim-bxb1-gloss");
const progFillEl = document.getElementById("bxb1-prog-fill");
const btnPlay = document.getElementById("sim-bxb1-play");
const btnRestart = null;
const scrubber = document.getElementById("sim-bxb1-scrub");
const chaptersEl = null;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(box.clientWidth || 1120, box.clientHeight || 630);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
box.insertBefore(renderer.domElement, labelLayer);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const camera = new THREE.PerspectiveCamera(34, (box.clientWidth || 1120) / (box.clientHeight || 630), 0.1, 100);
camera.position.set(0, 2.8, 17.5);

scene.add(new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 1.25);
key.position.set(7, 11, 10);
scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 0.7);
rim.position.set(-9, 4, -6);
scene.add(rim);

const COL_WT = new THREE.Color(0x94a3b8);
const COL_BFP = new THREE.Color(0x3b82f6);
const COL_MCH = new THREE.Color(0xe11d48);
const COL_DEAD = new THREE.Color(0x64748b);

function makeMembraneMat(baseHex, maxOpacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(baseHex) },
      uOpacity: { value: maxOpacity },
      uPower: { value: 2.1 },
    },
    vertexShader: `
      varying vec3 vN, vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity, uPower;
      varying vec3 vN, vV;
      void main() {
        float f = pow(1.0 - max(dot(vN, vV), 0.0), uPower);
        float a = uOpacity * (0.18 + 1.15 * f);
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 0.80));
      }
    `,
  });
}

function makeCapsuleBlock(w, col, x = 0, h = 0.25) {
  const m = new THREE.Mesh(
    new THREE.CapsuleGeometry(h, Math.max(0.06, w - h * 2), 10, 18),
    new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.55 })
  );
  m.rotation.z = Math.PI / 2;
  m.position.x = x;
  return m;
}

// Build a clean two-tone drug capsule (pharmaceutical pill)
function makeDrugCapsule(colA, colB) {
  const g = new THREE.Group();
  const r = 0.14, len = 0.22;
  const matA = new THREE.MeshPhysicalMaterial({ color: colA, roughness: 0.2, clearcoat: 0.8 });
  const matB = new THREE.MeshPhysicalMaterial({ color: colB, roughness: 0.22, clearcoat: 0.8 });
  const bodyA = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), matA);
  bodyA.position.y = len * 0.5;
  const capA = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), matA);
  capA.position.y = len;
  const bodyB = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), matB);
  bodyB.position.y = -len * 0.5;
  const capB = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matB);
  capB.position.y = -len;
  const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, 0.012, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  seam.rotation.x = Math.PI / 2;
  g.add(bodyA, capA, bodyB, capB, seam);
  return g;
}

// === MAIN SINGLE CELL (Stages 1–6) ===
const world = new THREE.Group();
scene.add(world);

const cellMat = makeMembraneMat(0x94a3b8, 0.34);
const cellMesh = new THREE.Mesh(new THREE.SphereGeometry(6.8, 48, 36), cellMat);
cellMesh.scale.set(1.38, 0.88, 0.92);
world.add(cellMesh);

const nucMat = makeMembraneMat(0x94a3b8, 0.42);
const nucMesh = new THREE.Mesh(new THREE.SphereGeometry(4.35, 48, 36), nucMat);
nucMesh.scale.set(1.40, 0.82, 0.88);
world.add(nucMesh);

// Continuous DNA Spine strictly INSIDE nucleus (len 9.6 => ±4.8 vs nuc ±6.09)
const dnaSpine = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.11, 9.6, 18),
  new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.32, clearcoat: 0.4 })
);
dnaSpine.rotation.z = Math.PI / 2;
world.add(dnaSpine);

function makeHelixAccent(x0, x1) {
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28, x = lerp(x0, x1, u), a = u * Math.PI * 2.5;
    pts.push(new THREE.Vector3(x, Math.sin(a) * 0.20, Math.cos(a) * 0.20));
  }
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.042, 8, false),
    new THREE.MeshPhysicalMaterial({ color: 0x64748b, roughness: 0.32, clearcoat: 0.4 })
  );
}
world.add(makeHelixAccent(-4.65, -2.85), makeHelixAccent(3.10, 4.65));

const wtLeft = makeCapsuleBlock(1.45, 0xcbd5e1, -0.82, 0.22);
const wtRight = makeCapsuleBlock(1.45, 0xcbd5e1, 0.82, 0.22);
world.add(wtLeft, wtRight);

function makeDoubleHelixPlasmid(R, rHelix, segs, turns = 16) {
  const grp = new THREE.Group();
  const rungMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  segs.forEach((sg) => {
    const span = sg.a1 - sg.a0;
    const steps = Math.max(18, Math.round(span * 140));
    const ptsA = [], ptsB = [];
    for (let i = 0; i <= steps; i++) {
      const u = lerp(sg.a0, sg.a1, i / steps);
      const th = u * Math.PI * 2;
      const twist = u * turns * Math.PI * 2;
      const cx = Math.cos(th) * R, cy = Math.sin(th) * R;
      const nx = Math.cos(th), ny = Math.sin(th);
      ptsA.push(new THREE.Vector3(cx + nx * Math.cos(twist) * rHelix, cy + ny * Math.cos(twist) * rHelix, Math.sin(twist) * rHelix));
      ptsB.push(new THREE.Vector3(cx - nx * Math.cos(twist) * rHelix, cy - ny * Math.cos(twist) * rHelix, -Math.sin(twist) * rHelix));
    }
    const mat = new THREE.MeshPhysicalMaterial({ color: sg.col, roughness: 0.22, metalness: 0.06, clearcoat: 0.68 });
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), steps, 0.044, 8, false), mat));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), steps, 0.044, 8, false), mat));
    const nRungs = Math.max(3, Math.round(span * 36));
    for (let k = 1; k < nRungs; k++) {
      const u = lerp(sg.a0, sg.a1, k / nRungs);
      const th = u * Math.PI * 2;
      const twist = u * turns * Math.PI * 2;
      const cx = Math.cos(th) * R, cy = Math.sin(th) * R;
      const nx = Math.cos(th), ny = Math.sin(th);
      const p1 = new THREE.Vector3(cx + nx * Math.cos(twist) * rHelix * 0.9, cy + ny * Math.cos(twist) * rHelix * 0.9, Math.sin(twist) * rHelix * 0.9);
      const p2 = new THREE.Vector3(cx - nx * Math.cos(twist) * rHelix * 0.9, cy - ny * Math.cos(twist) * rHelix * 0.9, -Math.sin(twist) * rHelix * 0.9);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, p1.distanceTo(p2), 6), rungMat);
      cyl.position.copy(p1).add(p2).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
      grp.add(cyl);
    }
  });
  return grp;
}

// Landing Pad: EF1a - attP - mTagBFP2
const ef1aGroup = new THREE.Group();
const ef1aMat = new THREE.MeshPhysicalMaterial({ color: 0x0d9488, roughness: 0.24, clearcoat: 0.55 });
const ef1aBody = makeCapsuleBlock(1.42, 0x0d9488, -2.05, 0.26);
const ef1aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.40, 12), ef1aMat);
ef1aStem.position.set(-2.05, 0.40, 0);
const ef1aElbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), ef1aMat);
ef1aElbow.position.set(-2.05, 0.60, 0);
const ef1aArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 12), ef1aMat);
ef1aArm.rotation.z = Math.PI / 2;
ef1aArm.position.set(-1.91, 0.60, 0);
const ef1aArrow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.30, 16), ef1aMat);
ef1aArrow.rotation.z = -Math.PI / 2;
ef1aArrow.position.set(-1.63, 0.60, 0);
ef1aGroup.add(ef1aBody, ef1aStem, ef1aElbow, ef1aArm, ef1aArrow);
world.add(ef1aGroup);

const attP = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.32, 0),
  new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.22, clearcoat: 0.65 })
);
attP.scale.set(0.95, 1.15, 0.72);
attP.position.set(-1.02, 0, 0);
world.add(attP);

const bfpMat = new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.22, clearcoat: 0.65, transparent: true, opacity: 1.0 });
const bfpBlock = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.72, 10, 18), bfpMat);
bfpBlock.rotation.z = Math.PI / 2;
bfpBlock.position.set(-0.08, 0, 0);
world.add(bfpBlock);

// Minimal Cas9
const casGroup = new THREE.Group();
const casMat = new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, roughness: 0.28, clearcoat: 0.55, transparent: true, opacity: 0.9 });
const cas1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), casMat); cas1.scale.set(1.2, 0.85, 0.8); cas1.position.set(-0.18, 0.22, 0);
const cas2 = new THREE.Mesh(new THREE.SphereGeometry(0.40, 24, 18), casMat); cas2.scale.set(1.1, 0.82, 0.8); cas2.position.set(0.22, -0.16, 0.08);
casGroup.add(cas1, cas2);
world.add(casGroup);

// Stage 2: Landing Pad donor vector (3D double-helix plasmid: EF1a - attP - mTagBFP2)
const lpVec = makeDoubleHelixPlasmid(0.82, 0.10, [
  { a0: 0.00, a1: 0.25, col: 0x0d9488 }, // EF1a
  { a0: 0.25, a1: 0.36, col: 0xf59e0b }, // attP
  { a0: 0.36, a1: 0.64, col: 0x3b82f6 }, // mTagBFP2
  { a0: 0.64, a1: 1.00, col: 0x94a3b8 }, // backbone
], 16);
world.add(lpVec);

// Step 1: Bxb1 Vector (3D double-helix plasmid: EF1a - Bxb1) -> Bxb1 Integrase
const bxbVec = makeDoubleHelixPlasmid(0.78, 0.10, [
  { a0: 0.00, a1: 0.22, col: 0x0d9488 }, // EF1a
  { a0: 0.22, a1: 0.62, col: 0xd97706 }, // Bxb1 integrase coding sequence
  { a0: 0.62, a1: 1.00, col: 0x94a3b8 }, // backbone
], 15);
world.add(bxbVec);

const bxbProt = new THREE.Group();
[[-0.26, 0.28, 0.20], [0.26, 0.28, -0.20], [-0.26, -0.28, -0.20], [0.26, -0.28, 0.20]].forEach(([x, y, z], i) => {
  const sp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 16),
    new THREE.MeshPhysicalMaterial({ color: i % 2 === 0 ? 0xf59e0b : 0xd97706, roughness: 0.22, clearcoat: 0.7 })
  );
  sp.position.set(x, y, z);
  bxbProt.add(sp);
});
world.add(bxbProt);

// Step 2: Promoterless hORFeome Plasmid — COMPLETE CLOSED 360° double-helix ring!
const plasmid = makeDoubleHelixPlasmid(0.92, 0.11, [
  { a0: 0.00, a1: 0.11, col: 0xf59e0b }, // attB
  { a0: 0.11, a1: 0.40, col: 0x0f766e }, // ORF
  { a0: 0.40, a1: 0.51, col: 0x64748b }, // IRES
  { a0: 0.51, a1: 0.74, col: 0xe11d48 }, // mCherry
  { a0: 0.74, a1: 0.84, col: 0x334155 }, // polyA
  { a0: 0.84, a1: 1.00, col: 0x94a3b8 }, // backbone
], 18);
world.add(plasmid);

// Integrated cassette flush on spine (with attR upstream & attL downstream!)
const intGroup = new THREE.Group();
intGroup.add(makeCapsuleBlock(0.46, 0xf59e0b, -1.04, 0.23)); // attR
intGroup.add(makeCapsuleBlock(1.32, 0x0f766e, -0.08, 0.26)); // ORF
intGroup.add(makeCapsuleBlock(0.52, 0x64748b, 0.88, 0.22));  // IRES
intGroup.add(makeCapsuleBlock(0.98, 0xe11d48, 1.68, 0.26));  // mCherry
intGroup.add(makeCapsuleBlock(0.38, 0x334155, 2.40, 0.25));  // polyA
intGroup.add(makeCapsuleBlock(0.40, 0xf59e0b, 2.86, 0.22));  // attL
world.add(intGroup);

// Transcription pulses
const pulses = [];
for (let i = 0; i < 6; i++) {
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
  world.add(pm);
  pulses.push(pm);
}

const stopBar = new THREE.Mesh(
  new THREE.CylinderGeometry(0.03, 0.03, 1.35, 10),
  new THREE.MeshBasicMaterial({ color: 0xbe123c, transparent: true, opacity: 0.9 })
);
stopBar.position.set(2.58, 0.35, 0);
world.add(stopBar);

// === STAGE 7: SIDE-BY-SIDE SENSITIVE vs RESISTANT CELLS + DRUG CAPSULES ===
const screenGroup = new THREE.Group();
screenGroup.visible = false;
scene.add(screenGroup);

// Left: Sensitized cell (pronounced apoptotic shrinkage + fragmented nucleus + blebbing!)
const sensMat = makeMembraneMat(0xe11d48, 0.42);
const sensCell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.02, 2), sensMat);
sensCell.position.set(-3.4, 0.0, 0);
const sensNucMat = makeMembraneMat(0xe11d48, 0.50);
const sensNuc = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 16), sensNucMat);
sensCell.add(sensNuc);
screenGroup.add(sensCell);

// Fragmented karyorrhexis chunks inside dead nucleus
const nucFrags = [];
[[-0.35, 0.22, 0.15], [0.32, -0.18, 0.2], [0.05, 0.34, -0.18], [-0.18, -0.32, -0.12]].forEach(([x, y, z]) => {
  const fm = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.45, transparent: true, opacity: 0 })
  );
  fm.userData = { ox: x, oy: y, oz: z };
  screenGroup.add(fm);
  nucFrags.push(fm);
});

const blebs = [];
for (let i = 0; i < 11; i++) {
  const bm = new THREE.Mesh(
    new THREE.SphereGeometry(0.18 + (i % 4) * 0.09, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: i % 3 === 0 ? 0x64748b : 0x94a3b8, roughness: 0.42, transparent: true, opacity: 0.0 })
  );
  const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.18;
  const dist = i % 2 === 0 ? 1.35 : 1.75;
  bm.userData = { dir: new THREE.Vector3(Math.cos(a) * dist, Math.sin(a) * dist * 0.88, (i % 3 - 1) * 0.38) };
  screenGroup.add(bm);
  blebs.push(bm);
}

// Right: Resistant cell (vibrant mCherry+, thrives & deflects capsules)
const resMat = makeMembraneMat(0xe11d48, 0.48);
const resCell = new THREE.Mesh(new THREE.SphereGeometry(2.05, 36, 28), resMat);
resCell.position.set(3.4, 0.0, 0);
const resNucMat = makeMembraneMat(0xe11d48, 0.58);
const resNuc = new THREE.Mesh(new THREE.SphereGeometry(1.08, 28, 22), resNucMat);
resCell.add(resNuc);
screenGroup.add(resCell);

// Drug library parked quietly in top-left corner (other drugs) + 1 active drug acting on both cells!
const otherDrugColors = [[0x2563eb, 0xf8fafc], [0xd97706, 0xf8fafc], [0xe11d48, 0xf8fafc], [0x64748b, 0xf8fafc]];
otherDrugColors.forEach(([c1, c2], idx) => {
  const mini = makeDrugCapsule(c1, c2);
  mini.scale.setScalar(0.58);
  mini.position.set(-5.65 + (idx % 2) * 0.68, 2.55 - Math.floor(idx / 2) * 0.58, 0);
  mini.rotation.set(0.25, 0.15, Math.PI * 0.35);
  screenGroup.add(mini);
});

const capsules = [];
for (let i = 0; i < 2; i++) {
  const side = i === 0 ? -1 : 1; // Single active drug (teal/white) acting on left & right cell
  const cap = makeDrugCapsule(0x0f766e, 0xf8fafc);
  cap.scale.setScalar(1.25);
  cap.userData = { side };
  screenGroup.add(cap);
  capsules.push(cap);
}

  // Minimal, non-overlapping pill labels
const labelSpecs = [
  { t: "Chr19 · AAVS1", c: "slate", p: new THREE.Vector3(0, -0.82, 0), show: (t) => t < 8.4 || (t >= 11.4 && t < 13.0) },
  { t: "LP donor vector", c: "blue", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 8.2 && t < 13.4, dyn: () => lpVec.position.clone().add(new THREE.Vector3(0, 1.18, 0)) },
  { t: "CRISPR/TALEN", c: "blue", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 8.2 && t < 15.0, dyn: () => casGroup.position.clone().add(new THREE.Vector3(0, 0.96, 0)), anchor: () => casGroup.position.clone() },
  { t: "EF1α", c: "teal", p: new THREE.Vector3(-2.18, 1.05, 0), show: (t) => t >= 13.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 53.0)) },
  { t: "attP (1 site)", c: "amber", p: new THREE.Vector3(-1.12, -0.82, 0), show: (t) => t >= 13.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 38.5)) },
  { t: "mTagBFP2 (BFP+)", c: "blue", p: new THREE.Vector3(0.32, -0.82, 0), show: (t) => t >= 13.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 38.5)) },
  { t: "Bxb1 vector", c: "amber", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 17.2 && t < 23.8, dyn: () => bxbVec.position.clone().add(new THREE.Vector3(0, 1.12, 0)) },
  { t: "Bxb1 integrase", c: "amber", p: new THREE.Vector3(-0.98, 1.48, 0), show: (t) => t >= 22.8 && (t < 26.2 || (t >= 33.4 && t < 44.0)) },
  { t: "hORFeome plasmid (attB)", c: "red", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 26.2 && t < 38.5, dyn: () => plasmid.position.clone().add(new THREE.Vector3(0, 1.24, 0)) },
  { t: "attR", c: "amber", row: 1, p: new THREE.Vector3(-1.04, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "ORF", c: "teal", row: 2, p: new THREE.Vector3(-0.08, -1.36, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "IRES", c: "slate", row: 1, p: new THREE.Vector3(0.88, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "mCherry", c: "red", row: 2, p: new THREE.Vector3(1.68, -1.36, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "polyA", c: "slate", row: 1, p: new THREE.Vector3(2.40, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "polyA Stop", c: "red", p: new THREE.Vector3(2.58, 1.24, 0), show: (t) => t >= 45.2 && t < 53.0 },
  { t: "attL", c: "amber", row: 2, p: new THREE.Vector3(2.96, -1.36, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "BFP−", c: "slate", row: 1, p: new THREE.Vector3(3.72, -0.78, 0), show: (t) => t >= 46.2 && t < 53.0 },
  // Stage 7 world-space labels (no "Other drugs" text pill!)
  { t: "Sensitive · Cell death", c: "slate", p: new THREE.Vector3(-3.1, 2.35, 0), show: (t) => t >= 53.4, raw: true },
  { t: "Resistant · Survives", c: "red", p: new THREE.Vector3(3.1, 2.35, 0), show: (t) => t >= 53.4, raw: true },
  { t: "Active drug (1 of 16)", c: "teal", p: new THREE.Vector3(0, -2.05, 0), show: (t) => t >= 53.6, raw: true },
];
const labelEls = labelSpecs.map((sp) => {
  const el = document.createElement("div");
  el.className = `bxb-lbl ${sp.c}`;
  el.textContent = sp.t;
  labelLayer.appendChild(el);
  return { sp, el };
});

const tabs = [...document.querySelectorAll(".sim-tab[data-bxb-stage]")];
tabs.forEach((b) => {
  b.addEventListener("click", () => {
    const i = parseInt(b.getAttribute("data-bxb-stage"), 10);
    time = (PLAY_BOUNDS[i] ?? 0) + 0.05;
    updateScene(time);
  });
});
window.addEventListener("bogo:langchange", () => updateScene(time));
new ResizeObserver(() => {
  if (!box.clientWidth) return;
  camera.aspect = box.clientWidth / (box.clientHeight || 480);
  camera.updateProjectionMatrix();
  renderer.setSize(box.clientWidth, box.clientHeight || 480);
}).observe(box);

let time = 0, playing = false, lastTs = 0, rotY = 0, rotX = 0, zoom = 1, drag = false, lx = 0, ly = 0;
renderer.domElement.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener("pointerup", () => { drag = false; });
window.addEventListener("pointermove", (e) => { if (!drag) return; rotY += (e.clientX - lx) * 0.008; rotX = Math.max(-0.5, Math.min(0.5, rotX + (e.clientY - ly) * 0.006)); lx = e.clientX; ly = e.clientY; });
renderer.domElement.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.7, Math.min(1.5, zoom + e.deltaY * 0.001)); }, { passive: false });
btnPlay.addEventListener("click", () => { playing = !playing; btnPlay.textContent = playing ? "❚❚ Pause" : "▶ Play"; btnPlay.classList.toggle("active", playing); });
btnRestart?.addEventListener("click", () => { time = 0; playing = false; btnPlay.textContent = "▶ Play"; btnPlay.classList.remove("active"); updateScene(0); });
scrubber.addEventListener("input", () => { time = parseFloat(scrubber.value); updateScene(time); });

function updateScene(playT) {
  const t = toSimTime(playT);
  const idx = Math.max(0, STAGES.findIndex((s) => t >= s.s && t <= s.e));
  const st = STAGES[idx];
  stageTitleEl.textContent = st.title;
  const effState = (idx === 1 && t < 14.0) ? "WT" : st.state;
  const effCls = (idx === 1 && t < 14.0) ? "" : st.cls;
  stateChipEl.textContent = effState;
  stateChipEl.className = `bxb-status-chip ${effCls}`;
  const lang = window.getSiteLang ? window.getSiteLang() : "en";
  if (captionEl) captionEl.textContent = lang === "ko" ? st.ko : lang === "fr" ? st.fr : st.en;
  if (glossaryEl) glossaryEl.innerHTML = lang === "ko" ? st.glossKo : lang === "fr" ? st.glossFr : st.glossEn;
  if (timePillEl) timePillEl.textContent = `${playT.toFixed(1).padStart(4, "0")} / ${DURATION.toFixed(1)}s`;
  scrubber.value = playT.toFixed(2);
  progFillEl.style.width = `${(playT / DURATION) * 100}%`;
  tabs.forEach((c, i) => c.classList.toggle("active", i === idx));

  const inScreen = t >= 53.0;
  world.visible = !inScreen;
  screenGroup.visible = inScreen;

  // Cell color switch — stays WT grey until LP donor actually integrates into AAVS1!
  const pBfp = ease(seg(t, 13.8, 16.4));
  const pRed = ease(seg(t, 45.8, 49.8));
  const cellCol = COL_WT.clone().lerp(COL_BFP, pBfp).lerp(COL_MCH, pRed);
  cellMat.uniforms.uColor.value.copy(cellCol);
  nucMat.uniforms.uColor.value.copy(cellCol);
  cellMat.uniforms.uOpacity.value = lerp(0.32, 0.44, Math.max(pBfp, pRed));
  nucMat.uniforms.uOpacity.value = lerp(0.36, 0.48, Math.max(pBfp, pRed));
  dnaSpine.material.color.copy(COL_WT.clone().lerp(new THREE.Color(0x64748b), pBfp));
  progFillEl.style.backgroundColor = pRed > 0.4 ? "#e11d48" : (pBfp > 0.3 ? "#3b82f6" : "#64748b");

  // Stage 2 caption check: adjust camera slightly during 2a close-up so both LP donor & CRISPR/TALEN are framed cleanly!
  // LP donor: outside LEFT (-7.2, 1.9, 2.8) -> sweeps diagonally across membrane into AAVS1
  const lvEnter = ease(seg(t, 11.2, 14.0));
  lpVec.visible = t >= 8.0 && t < 14.8;
  lpVec.position.set(lerp(-7.2, -1.65, lvEnter), lerp(1.9, 0.25, lvEnter), lerp(2.8, 0.35, lvEnter));
  lpVec.rotation.set(lerp(0.28, 0.12, lvEnter), lerp(0.45, 0.0, lvEnter), t * 0.42);
  lpVec.scale.setScalar(t > 13.6 ? Math.max(0.01, lerp(1.0, 0.05, seg(t, 13.6, 14.8))) : 1.0);

  // Bxb1 vector: lower-LEFT front (-5.6, -1.1, 3.6) -> ascends into nucleus
  const bvEnter = ease(seg(t, 21.0, 23.6));
  bxbVec.visible = t >= 17.0 && t < 25.0;
  bxbVec.position.set(lerp(-5.6, -1.8, bvEnter), lerp(-1.1, 0.85, bvEnter), lerp(3.6, 0.35, bvEnter));
  bxbVec.rotation.set(lerp(-0.22, 0.15, bvEnter), lerp(0.35, 0.1, bvEnter), t * 0.62);
  bxbVec.scale.setScalar(t > 23.4 ? Math.max(0.01, lerp(1.0, 0.05, seg(t, 23.4, 25.0))) : 1.0);

  // hORFeome plasmid: outside RIGHT (+7.0, 1.6, 2.6) -> sweeps left across membrane toward attP
  const hpEnter = ease(seg(t, 32.0, 36.2));
  const hpMerge = ease(seg(t, 36.2, 39.8));
  plasmid.visible = t >= 26.0 && t < 40.2;
  plasmid.position.set(lerp(7.0, 0.9, hpEnter) - hpMerge * 1.15, lerp(1.6, 0.45, hpEnter) - hpMerge * 0.45, lerp(2.6, 0.35, hpEnter));
  plasmid.rotation.set(lerp(0.22, 0.12, hpEnter), lerp(-0.42, 0.15, hpEnter) + 0.12 * Math.sin(t * 0.5), t * 0.34);
  plasmid.scale.setScalar(Math.max(0.01, 1.0 - hpMerge * 0.88));

  // === Dynamic 3D spatial camera journey (Left-Outside -> Diagonal In -> Low-Left -> Right-Outside -> Horizontal Macro -> Pullback) ===
  let camPos, lookAt;
  if (t < 8) {
    // 1. Wide orbit around WT cell
    const k = ease(seg(t, 0, 8));
    camPos = new THREE.Vector3(lerp(3.2, -1.2, k), lerp(2.4, 1.1, k), lerp(18.0, 11.2, k));
    lookAt = new THREE.Vector3(0, 0, 0);
  } else if (t < 11.2) {
    // 2a. Fly LEFT OUTSIDE the cell for LP donor close-up (CRISPR/TALEN descends from top in view)
    const k = ease(seg(t, 8, 11.2));
    lookAt = lpVec.position.clone().lerp(new THREE.Vector3(-2.6, 2.2, 1.8), 0.28);
    camPos = lookAt.clone().add(new THREE.Vector3(lerp(-0.4, 0.25, k), lerp(0.85, 0.65, k), lerp(7.8, 7.2, k)));
  } else if (t < 17) {
    // 2b. Ride diagonally into AAVS1 as LP donor (left) & CRISPR/TALEN (top) converge
    const k = ease(seg(t, 11.2, 15.0));
    camPos = new THREE.Vector3(lerp(-5.6, -0.35, k), lerp(2.85, 0.72, k), lerp(9.6, 6.8, k));
    lookAt = new THREE.Vector3(lerp(-4.8, -0.55, k), lerp(2.15, 0.0, k), lerp(2.2, 0, k));
  } else if (t < 21.0) {
    // 3a. Sweep down to lower-LEFT outside for Bxb1 vector close-up
    const k = ease(seg(t, 17, 21.0));
    lookAt = bxbVec.position.clone();
    camPos = lookAt.clone().add(new THREE.Vector3(lerp(-0.5, 0.25, k), lerp(-0.35, 0.2, k), lerp(5.2, 4.5, k)));
  } else if (t < 26) {
    // 3b. Ascend with Bxb1 vector & follow Bxb1 integrase docking at attP
    const k = ease(seg(t, 21.0, 26));
    camPos = new THREE.Vector3(lerp(-5.35, -0.9, k), lerp(-0.9, 1.0, k), lerp(8.1, 6.5, k));
    lookAt = new THREE.Vector3(lerp(-5.6, -1.0, k), lerp(-1.1, 0.1, k), lerp(3.6, 0, k));
  } else if (t < 32.0) {
    // 4a. Dramatic cross-cell flyout RIGHT OUTSIDE for hORFeome plasmid close-up!
    const k = ease(seg(t, 26, 32.0));
    lookAt = plasmid.position.clone();
    camPos = lookAt.clone().add(new THREE.Vector3(lerp(0.8, -0.25, k), lerp(0.55, 0.28, k), lerp(6.0, 5.1, k)));
  } else if (t < 36.2) {
    // 4b. Ride hORFeome plasmid RIGHT-TO-LEFT across membrane toward attP
    const k = ease(seg(t, 32.0, 36.2));
    camPos = new THREE.Vector3(lerp(6.75, 0.5, k), lerp(1.88, 0.95, k), lerp(7.7, 6.6, k));
    lookAt = new THREE.Vector3(lerp(7.0, 0.1, k), lerp(1.6, 0.0, k), lerp(2.6, 0, k));
  } else if (t < 46) {
    // 5. Horizontal LEFT-TO-RIGHT macro tracking shot across integrated cassette
    const k = ease(seg(t, 36.2, 46));
    camPos = new THREE.Vector3(lerp(-1.2, 2.2, k), lerp(0.85, 0.55, k), lerp(6.4, 6.5, k));
    lookAt = new THREE.Vector3(lerp(-0.9, 1.6, k), 0, 0);
  } else if (t < 53) {
    // 6. Wide diagonal radial pullback revealing full switched red mCherry+ cell
    const k = ease(seg(t, 46, 53));
    camPos = new THREE.Vector3(lerp(2.2, -1.1, k), lerp(0.55, 1.85, k), lerp(6.5, 16.8, k));
    lookAt = new THREE.Vector3(lerp(1.6, 0.0, k), 0, 0);
  } else {
    // 7. Gentle top-down wipe settling on Sensitive vs Resistant cells
    const k = ease(seg(t, 53, 60));
    camPos = new THREE.Vector3(0, lerp(3.4, 0.45, k), lerp(15.6, 13.6, k));
    lookAt = new THREE.Vector3(0, 0.1, 0);
  }
  const offset = camPos.clone().sub(lookAt);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  offset.applyAxisAngle(new THREE.Vector3(1, 0, 0), rotX);
  camera.position.copy(lookAt).add(offset.multiplyScalar(zoom));
  camera.lookAt(lookAt);
  world.rotation.set(0, 0, 0);

  // Stage 2: CRISPR/TALEN splits WT AAVS1 -> LP cassette glides HORIZONTALLY (y=0!) into the gap (NO sky drop!)
  const split = ease(seg(t, 11.8, 13.4));
  const wtGone = t >= 14.2;
  wtLeft.visible = !wtGone;
  wtRight.visible = !wtGone;
  wtLeft.position.x = lerp(-0.82, -2.95, split);
  wtRight.position.x = lerp(0.82, 2.25, split);
  const wtScale = Math.max(0.01, 1.0 - ease(seg(t, 13.2, 14.2)));
  wtLeft.scale.set(wtScale, wtScale, wtScale);
  wtRight.scale.set(wtScale, wtScale, wtScale);

  // CRISPR/TALEN enters from TOP above the cell and descends at a steady pace from t=8.0 -> 13.6 (no waiting!)
  casGroup.visible = t >= 8.0 && t < 15.6;
  const casIn = ease(seg(t, 8.0, 13.6));
  const casOut = ease(seg(t, 14.2, 15.6));
  casGroup.position.set(
    -0.15 + casOut * 0.6,
    lerp(4.6, 0.28, casIn) + casOut * 2.1,
    lerp(1.4, 0.25, casIn)
  );

  const hdrIn = ease(seg(t, 12.8, 15.0));
  const shiftR = ease(seg(t, 38.8, 42.2));
  ef1aGroup.visible = t >= 12.8;
  ef1aGroup.position.set(lerp(-1.85, 0, hdrIn), 0, 0);
  ef1aGroup.scale.setScalar(lerp(0.25, 1.0, hdrIn));

  const attPFade = 1.0 - ease(seg(t, 38.8, 40.4));
  attP.visible = t >= 12.8 && t < 40.5;
  attP.position.set(lerp(-2.5, -1.02, hdrIn), 0, 0);
  attP.scale.set(
    0.95 * lerp(0.25, 1.0, hdrIn) * Math.max(0.01, attPFade),
    1.15 * lerp(0.25, 1.0, hdrIn) * Math.max(0.01, attPFade),
    0.72 * lerp(0.25, 1.0, hdrIn) * Math.max(0.01, attPFade)
  );

  bfpBlock.visible = t >= 12.8;
  bfpBlock.position.set(lerp(-1.95, -0.08, hdrIn) + lerp(0, 3.76, shiftR), 0, 0);
  bfpMat.opacity = hdrIn * lerp(1.0, 0.26, pRed);

  bxbProt.visible = t >= 22.8 && t < 44.6;
  const bpIn = ease(seg(t, 22.8, 25.0)), bpOut = ease(seg(t, 42.2, 44.6));
  bxbProt.position.set(lerp(-1.75, -1.02, bpIn), lerp(0.75, 0, bpIn) + bpOut * 1.6, 0.15);
  bxbProt.scale.setScalar(Math.max(0.01, lerp(0.15, 1, bpIn) * (1 - bpOut)));

  // Stage 5: Integrated cassette smoothly glides into the attP gap as mTagBFP2 shifts right
  const intIn = ease(seg(t, 38.8, 42.2));
  intGroup.visible = t >= 38.8;
  intGroup.position.set(lerp(-0.55, 0, intIn), 0, lerp(0.35, 0, intIn));
  intGroup.scale.set(Math.max(0.01, intIn), Math.max(0.01, lerp(0.55, 1, intIn)), Math.max(0.01, lerp(0.55, 1, intIn)));

  // Stage 6: Transcription pulses (hidden during Stage 4 plasmid zoom so it's spotless!)
  stopBar.visible = t >= 45.2;
  pulses.forEach((p, i) => {
    const showBlue = t >= 13.5 && t < 25.8;
    const showRed = t >= 45.5 && t < 53.0;
    p.visible = showBlue || showRed;
    if (!p.visible) return;
    const u = (t * 0.65 + i / pulses.length) % 1;
    if (showBlue) {
      p.material.color.setHex(0x3b82f6);
      p.position.set(lerp(-1.9, 0.3, u), 0.56 + Math.sin(u * Math.PI) * 0.12, 0.15);
    } else {
      p.material.color.setHex(0xe11d48);
      p.position.set(lerp(-1.9, 2.75, u), 0.58 + Math.sin(u * Math.PI) * 0.16, 0.15);
    }
  });

  // Stage 7: Drug capsules + Sensitive (death) vs Resistant (survives)
  if (inScreen) {
    const pKill = ease(seg(t, 54.6, 59.2));
    // Left cell shrinks & breaks apart into apoptotic membrane blebs + fragmented nucleus chunks
    const sScale = lerp(1.0, 0.50, pKill);
    sensCell.scale.set(sScale * 1.08, sScale * 0.84, sScale * 0.92);
    sensCell.rotation.set(0.25 * pKill, 0.4 * pKill, -0.2 * pKill);
    const sc = COL_MCH.clone().lerp(COL_DEAD, pKill);
    sensMat.uniforms.uColor.value.copy(sc);
    sensNucMat.uniforms.uColor.value.copy(sc);
    sensMat.uniforms.uOpacity.value = lerp(0.45, 0.18, pKill);
    sensNucMat.uniforms.uOpacity.value = lerp(0.50, 0.08, pKill);
    nucFrags.forEach((fm) => {
      fm.position.set(-3.4 + fm.userData.ox * lerp(0.6, 2.2, pKill), fm.userData.oy * lerp(0.6, 2.1, pKill), fm.userData.oz);
      fm.rotation.set(pKill * 1.2, pKill * 0.9, 0.3);
      fm.material.opacity = lerp(0.0, 0.82, seg(t, 55.2, 58.2));
    });
    blebs.forEach((bm) => {
      const d = bm.userData.dir;
      bm.position.set(-3.4 + d.x * lerp(0.55, 1.05, pKill), d.y * lerp(0.55, 1.05, pKill), d.z * lerp(0.4, 1.1, pKill));
      bm.material.opacity = lerp(0.0, 0.88, seg(t, 55.0, 58.4));
      bm.scale.setScalar(lerp(0.45, 1.0, pKill));
    });

    // Right cell thrives & pulses vibrant mCherry+ red
    const rPulse = 1.0 + Math.sin((t - 53.0) * 3.0) * 0.025;
    resCell.scale.setScalar(lerp(1.0, 1.12, pKill) * rPulse);
    resMat.uniforms.uColor.value.copy(COL_MCH);
    resNucMat.uniforms.uColor.value.copy(COL_MCH);

    // Animate ONE active drug capsule acting on left (enters & kills) & right (deflected)
    capsules.forEach((cap) => {
      const { side } = cap.userData;
      const u = clamp01(seg(t, 53.2, 57.2));
      if (side < 0) {
        cap.position.set(lerp(-0.5, -2.55, ease(u)), lerp(-1.85, 0.05, ease(u)), 0.35);
      } else {
        cap.position.set(lerp(0.5, 1.25, ease(u)), lerp(-1.85, 0.15 + Math.sin(u * Math.PI) * 0.35, ease(u)), 0.35);
      }
      cap.rotation.set(t * 1.1, t * 0.6, side * 0.45);
    });
  }

  renderer.render(scene, camera);

  // Labels (with gentle per-row anti-overlap spacing during Stage 6 pullback)
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  world.updateMatrixWorld();
  const rows = { 1: [], 2: [] };
  labelEls.forEach(({ sp, el }) => {
    if (!sp.show(t)) { el.style.opacity = "0"; return; }
    const pt = sp.dyn ? sp.dyn() : sp.p.clone();
    const v = sp.raw ? pt.project(camera) : pt.applyMatrix4(world.matrixWorld).project(camera);
    const rawX = (v.x * 0.5 + 0.5) * w;
    const rawY = (-v.y * 0.5 + 0.5) * h;
    // Hide dynamic label if its 3D anchor object is still outside the camera viewport!
    let anchorVisible = v.z <= 1;
    if (sp.anchor) {
      const av = sp.anchor().applyMatrix4(world.matrixWorld).project(camera);
      const ax = (av.x * 0.5 + 0.5) * w;
      const ay = (-av.y * 0.5 + 0.5) * h;
      anchorVisible = av.z <= 1 && ax > 20 && ax < w - 20 && ay > 40 && ay < h - 20;
    }
    el.style.opacity = anchorVisible ? "1" : "0";
    const x = Math.max(96, Math.min(w - 96, rawX));
    const y = Math.max(66, Math.min(h - 38, rawY));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (sp.row && v.z <= 1) rows[sp.row].push({ el, x, y, w: el.offsetWidth || 68 });
  });
  let row1Y = null;
  [1, 2].forEach((rKey) => {
    const items = rows[rKey];
    if (!items.length) return;
    items.sort((a, b) => a.x - b.x);
    const gap = 10;
    let targetY = items[0].y;
    if (rKey === 1) row1Y = targetY;
    if (rKey === 2 && row1Y !== null && targetY < row1Y + 40) targetY = row1Y + 40;
    const origCenter = items.reduce((s, it) => s + it.x, 0) / items.length;
    for (let i = 1; i < items.length; i++) {
      const minX = items[i - 1].x + (items[i - 1].w + items[i].w) / 2 + gap;
      if (items[i].x < minX) items[i].x = minX;
    }
    const newCenter = items.reduce((s, it) => s + it.x, 0) / items.length;
    const shift = origCenter - newCenter;
    items.forEach((it) => {
      it.el.style.left = `${Math.max(46, Math.min(w - 46, it.x + shift))}px`;
      it.el.style.top = `${targetY}px`;
    });
  });
}

function tick(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (playing) {
    time += dt;
    if (time >= DURATION) { time = DURATION; playing = false; btnPlay.textContent = "▶ Play"; btnPlay.classList.remove("active"); }
  }
  updateScene(time);
  requestAnimationFrame(tick);
}
window.__setAnimTime = (t) => { playing = false; time = Math.max(0, Math.min(DURATION, t)); updateScene(time); };
updateScene(0);
requestAnimationFrame(tick);
