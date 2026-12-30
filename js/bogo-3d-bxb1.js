import * as THREE from "three";

const DURATION = 48.0;
const SIM_BOUNDS = [0, 8, 17, 26, 36, 46, 53, 60];
const PLAY_BOUNDS = [0, 4.0, 13.1, 19.7, 26.7, 34.2, 41.2, 48.0];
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
  { s: 46, e: 53, title: "6/7 · Expression Switch", state: "mCherry+", cls: "mch",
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

const STAGE_NOTES = [
  {
    en: { g: "Start from an unmodified diploid human cell line.", e: "Intact Chr19 AAVS1 safe-harbor locus prior to editing.", r: "Provides a transcriptionally active, predictable landing site." },
    ko: { g: "편집 전 정상 이배체 인간 세포주에서 출발합니다.", e: "Chr19 AAVS1 안전 통합 유전자좌가 온전한 상태입니다.", r: "발현이 안정적이고 부작용이 적은 예측 가능한 통합 위치입니다." },
    fr: { g: "Partir d'une lignée humaine non modifiée.", e: "Locus sûr Chr19 AAVS1 intact avant édition.", r: "Offre un site actif et prévisible sans effet hors cible." },
  },
  {
    en: { g: "Install a single Bxb1 attP landing pad at AAVS1.", e: "CRISPR/TALEN creates a DSB; HDR inserts EF1α–attP–mTagBFP2.", r: "Turns the cell BFP+ and guarantees one attP docking site per cell." },
    ko: { g: "AAVS1에 단일 Bxb1 attP Landing Pad를 설치합니다.", e: "CRISPR/TALEN으로 DSB 절단 후 HDR로 EF1α–attP–mTagBFP2를 삽입합니다.", r: "세포가 BFP+로 변하며 세포당 하나의 attP 도킹 부위를 확보합니다." },
    fr: { g: "Installer un site attP unique dans AAVS1.", e: "CRISPR/TALEN crée une cassure DSB ; HDR insère EF1α–attP–mTagBFP2.", r: "La cellule devient BFP+ avec un seul site d'amarrage attP." },
  },
  {
    en: { g: "Supply the Bxb1 serine integrase enzyme.", e: "Bxb1 expression vector enters and produces active Bxb1 tetramer.", r: "Enables high-efficiency, directional attB × attP recombination." },
    ko: { g: "Bxb1 세린 재조합효소를 세포 내에 공급합니다.", e: "Bxb1 발현 벡터가 진입해 활성 Bxb1 사량체를 생성합니다.", r: "고효율·단방향 attB × attP 부위 특이적 재조합을 가능하게 합니다." },
    fr: { g: "Fournir l'intégrase à sérine Bxb1.", e: "Le vecteur Bxb1 produit le tétramère actif Bxb1.", r: "Permet une recombinaison attB × attP directionnelle et efficace." },
  },
  {
    en: { g: "Deliver one promoterless ORF plasmid per cell.", e: "hORFeome donor carries attB–ORF–IRES–mCherry–polyA without a promoter.", r: "Unintegrated plasmids remain silent—no background expression." },
    ko: { g: "세포당 프로모터 없는 ORF 플라스미드를 전달합니다.", e: "hORFeome 도너는 프로모터 없이 attB–ORF–IRES–mCherry–polyA를 가집니다.", r: "통합되지 않은 플라스미드는 발현되지 않아 배경 신호를 차단합니다." },
    fr: { g: "Livrer un plasmide ORF sans promoteur.", e: "Le donneur porte attB–ORF–IRES–mCherry–polyA sans promoteur.", r: "Les plasmides non intégrés restent silencieux." },
  },
  {
    en: { g: "Achieve single-copy, site-specific ORF integration.", e: "Bxb1 recombines attB × attP into attR/attL, placing the ORF under EF1α.", r: "Eliminates copy-number bias across proteome-wide human ORFs." },
    ko: { g: "단일 카피·위치 특이적 ORF 통합을 달성합니다.", e: "Bxb1이 attB × attP를 attR/attL로 재조합해 EF1α 아래에 ORF를 배치합니다.", r: "단백체 규모의 인간 ORF 간 복제수 편향을 제거합니다." },
    fr: { g: "Obtenir une intégration unique site-spécifique.", e: "Bxb1 recombine attB × attP en attR/attL sous le promoteur EF1α.", r: "Élimine le biais de nombre de copies sur des ORF humains à l'échelle du protéome." },
  },
  {
    en: { g: "Visually separate correctly integrated clones.", e: "polyA halts transcription before mTagBFP2; cell switches BFP+ → mCherry+.", r: "Enables clean FACS sorting of true single-copy ORF-expressing cells." },
    ko: { g: "정확히 통합된 세포 클론을 형광으로 선별합니다.", e: "polyA가 mTagBFP2 앞 전사를 차단해 세포가 BFP+ → mCherry+로 전환됩니다.", r: "단일 카피 ORF 발현 세포를 FACS로 정밀 분리할 수 있습니다." },
    fr: { g: "Identifier les clones correctement intégrés.", e: "polyA arrête la transcription avant BFP : la cellule passe à mCherry+.", r: "Permet un tri FACS propre des cellules à copie unique." },
  },
  {
    en: { g: "Map chemotherapy resistance and sensitization.", e: "Pooled ORF cells are challenged with 16 drugs vs. DMSO control.", r: "Directly quantifies which overexpressed genes confer survival or vulnerability." },
    ko: { g: "항암제 내성·감수성 유전자를 정량 매핑합니다.", e: "16종 항암제 처리군과 DMSO 대조군의 세포 생존율을 비교합니다.", r: "어떤 과발현 유전자가 생존(내성) 또는 사멸(감수성)을 유도하는지 규명합니다." },
    fr: { g: "Cartographier résistance et sensibilisation.", e: "Les cellules ORF sont exposées à 16 médicaments vs DMSO.", r: "Quantifie quels gènes confèrent survie ou vulnérabilité." },
  },
];

const box = document.getElementById("bxb1-3d-stage");
const labelLayer = document.getElementById("bxb1-labels");
const stageTitleEl = document.getElementById("bxb1-stage-title");
const stateChipEl = document.getElementById("bxb1-state-chip");
const hudNotesBodyEl = document.getElementById("bxb1-hud-notes-body");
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

// Minimalist 3D molecular scissors (two pivoting blades + handle rings)
function makeScissors3D(bladeHex = 0x334155, handleHex = 0xe11d48) {
  const g = new THREE.Group();
  const bMat = new THREE.MeshPhysicalMaterial({ color: bladeHex, metalness: 0.65, roughness: 0.25, clearcoat: 0.4, transparent: true, opacity: 1 });
  const hMat = new THREE.MeshPhysicalMaterial({ color: handleHex, roughness: 0.3, clearcoat: 0.5, transparent: true, opacity: 1 });
  const blade1 = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.045), bMat); b1.position.set(0.28, 0.02, 0);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20), hMat); r1.position.set(-0.18, 0.08, 0);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), bMat); s1.position.set(-0.07, 0.04, 0);
  blade1.add(b1, r1, s1);
  const blade2 = new THREE.Group();
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.045), bMat); b2.position.set(0.28, -0.02, 0.02);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20), hMat); r2.position.set(-0.18, -0.08, 0.02);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), bMat); s2.position.set(-0.07, -0.04, 0.02);
  blade2.add(b2, r2, s2);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 12), hMat);
  pivot.rotation.x = Math.PI / 2;
  g.add(blade1, blade2, pivot);
  g.userData = { blade1, blade2, setOpen: (a) => { blade1.rotation.z = a; blade2.rotation.z = -a; } };
  return g;
}

// Reusable Ω-unfold cassette: arranges colored gene blocks along a true Ω-arch that flattens into horizontal DNA
function makeOmegaCassette(blocks, xL, xR, radius = 0.82) {
  const g = new THREE.Group();
  const items = blocks.map(({ w, col, xFlat, h }) => {
    const m = makeCapsuleBlock(w, col, 0, h);
    const u = Math.max(0, Math.min(1, (xFlat - xL) / (xR - xL)));
    g.add(m);
    return { m, xFlat, u };
  });
  // Thin continuous backbone tube connecting the two Ω feet (rebuilt lazily only via scale? We use a thin curve-aligned spline of dots/cylinders OR simply update a single TubeGeometry? Keep it ultra-light with 11 backbone segments!)
  const spineSegs = [];
  const segMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const segGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 8);
  segGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const sm = new THREE.Mesh(segGeo, segMat);
    g.add(sm);
    spineSegs.push(sm);
  }
  const evalPt = (u, k) => {
    const xf = lerp(xL, xR, u);
    // Ω arch: left foot (-xL) curves up into circular loop centered at (0, radius*0.92), back down to (+xR)
    const ang = lerp(Math.PI * 1.24, -Math.PI * 0.24, u);
    const xLoop = Math.cos(ang) * radius * 1.05;
    const yLoop = Math.max(0, Math.sin(ang) * radius + radius * 0.88);
    // Pin exact feet at u=0 and u=1 straight down to (xL,0) and (xR,0)
    const footBlend = Math.sin(u * Math.PI);
    const xo = lerp(xf, xLoop, footBlend);
    const yo = yLoop * Math.pow(footBlend, 0.45);
    return { x: lerp(xo, xf, k), y: lerp(yo, 0, k) };
  };
  g.userData.setUnfold = (k) => {
    const eps = 0.03;
    for (const it of items) {
      const p = evalPt(it.u, k);
      const p1 = evalPt(Math.max(0, it.u - eps), k);
      const p2 = evalPt(Math.min(1, it.u + eps), k);
      it.m.position.set(p.x, p.y, 0);
      it.m.rotation.z = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    }
    const n = spineSegs.length;
    for (let i = 0; i < n; i++) {
      const a = evalPt(i / n, k);
      const b = evalPt((i + 1) / n, k);
      const sm = spineSegs[i];
      sm.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, -0.02);
      const dx = b.x - a.x, dy = b.y - a.y;
      sm.scale.set(Math.hypot(dx, dy) * 1.08, 1, 1);
      sm.rotation.z = Math.atan2(dy, dx);
    }
  };
  g.userData.setUnfold(0);
  return g;
}

// Flanking spine segments shown ONLY during the DSB break so the cut gap is completely EMPTY white space!
const spineMatBreak = new THREE.MeshPhysicalMaterial({ color: 0x64748b, roughness: 0.35, clearcoat: 0.25 });
const spineLGeo = new THREE.CylinderGeometry(0.11, 0.11, 4.2, 16); spineLGeo.rotateZ(Math.PI / 2);
const spineL = new THREE.Mesh(spineLGeo, spineMatBreak); spineL.visible = false;
const spineR = new THREE.Mesh(spineLGeo, spineMatBreak); spineR.visible = false;
world.add(spineL, spineR);

// Stage 2: DSB scissors (enters BELOW AAVS1 pointing UP — never hidden behind CRISPR/TALEN!)
const dsbScissors = makeScissors3D(0x334155, 0xe11d48);
dsbScissors.scale.setScalar(1.26);
dsbScissors.visible = false;
world.add(dsbScissors);
const dsbEndGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16);
dsbEndGeo.rotateZ(Math.PI / 2);
const dsbEndMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0 });
const dsbEndL = new THREE.Mesh(dsbEndGeo, dsbEndMat);
const dsbEndR = new THREE.Mesh(dsbEndGeo, dsbEndMat);
world.add(dsbEndL, dsbEndR);

// Stage 2: Faint released LP plasmid backbone arc that peels away after HDR excision
const lpBackbone = new THREE.Mesh(
  new THREE.TorusGeometry(0.82, 0.055, 10, 48, Math.PI * 0.72),
  new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0 })
);
world.add(lpBackbone);

// Stage 2: True Ω-loop LP donor cassette that unfolds straight into the AAVS1 gap!
const lpLinCassette = makeOmegaCassette([
  { w: 0.98, col: 0x0d9488, xFlat: -1.62, h: 0.25 }, // EF1a
  { w: 0.36, col: 0xf59e0b, xFlat: -1.02, h: 0.22 }, // attP
  { w: 0.98, col: 0x3b82f6, xFlat: -0.08, h: 0.25 }, // mTagBFP2
], -2.30, 0.88, 0.85);
lpLinCassette.visible = false;
world.add(lpLinCassette);

// Stage 4-5: True Ω-loop hORFeome cassette that unfolds straight into the attP gap!
const linCassette = makeOmegaCassette([
  { w: 0.44, col: 0xf59e0b, xFlat: -1.04, h: 0.23 }, // attB
  { w: 1.32, col: 0x0f766e, xFlat: -0.08, h: 0.26 }, // ORF
  { w: 0.52, col: 0x64748b, xFlat: 0.88, h: 0.22 },  // IRES
  { w: 0.98, col: 0xe11d48, xFlat: 1.68, h: 0.26 },  // mCherry
  { w: 0.38, col: 0x334155, xFlat: 2.40, h: 0.25 },  // polyA
], -1.42, 2.86, 0.98);
linCassette.visible = false;
world.add(linCassette);

// Stage 4-5: Recombination scissors + released plasmid backbone arc
const bxbScissors = makeScissors3D(0x334155, 0xf59e0b);
bxbScissors.scale.setScalar(1.12);
bxbScissors.visible = false;
world.add(bxbScissors);
const plasmidArc = new THREE.Mesh(
  new THREE.TorusGeometry(0.92, 0.055, 10, 56, Math.PI * 0.65),
  new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0 })
);
world.add(plasmidArc);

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
  { t: "Chr19 · AAVS1", c: "slate", p: new THREE.Vector3(0, -0.82, 0), show: (t) => t < 8.4 || (t >= 11.4 && t < 11.7) },
  { t: "DSB cut", c: "red", p: new THREE.Vector3(0, -0.68, 0.3), show: (t) => t >= 11.7 && t < 13.0 },
  { t: "HDR arms", c: "slate", p: new THREE.Vector3(-2.42, -0.82, 0.2), show: (t) => t >= 13.0 && t < 14.6 },
  { t: "LP donor vector", c: "blue", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 8.2 && t < 13.4, dyn: () => lpVec.position.clone().add(new THREE.Vector3(0, 1.18, 0)) },
  { t: "CRISPR/TALEN", c: "blue", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 11.2 && t < 14.8, dyn: () => casGroup.position.clone().add(new THREE.Vector3(0, 0.96, 0)), anchor: () => casGroup.position.clone() },
  { t: "EF1α", c: "teal", p: new THREE.Vector3(-2.18, 1.05, 0), show: (t) => t >= 14.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 53.0)) },
  { t: "attP (1 site)", c: "amber", p: new THREE.Vector3(-1.12, -0.82, 0), show: (t) => t >= 14.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 38.5)) },
  { t: "mTagBFP2 (BFP+)", c: "blue", p: new THREE.Vector3(0.32, -0.82, 0), show: (t) => t >= 14.6 && (t < 17.4 || (t >= 22.4 && t < 26.2) || (t >= 33.4 && t < 38.5)) },
  { t: "Bxb1 vector", c: "amber", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 17.2 && t < 23.8, dyn: () => bxbVec.position.clone().add(new THREE.Vector3(0, 1.12, 0)) },
  { t: "Bxb1 integrase", c: "amber", p: new THREE.Vector3(-0.98, 1.48, 0), show: (t) => t >= 22.8 && (t < 26.2 || (t >= 33.4 && t < 36.2) || (t >= 40.3 && t < 44.0)) },
  { t: "hORFeome plasmid (attB)", c: "red", p: new THREE.Vector3(0, 0, 0), show: (t) => t >= 26.2 && t < 36.2, dyn: () => plasmid.position.clone().add(new THREE.Vector3(0, 1.24, 0)) },
  { t: "attB × attP · Bxb1", c: "amber", p: new THREE.Vector3(-0.98, 1.48, 0.2), show: (t) => t >= 36.2 && t < 40.3 },
  { t: "attR", c: "amber", row: 1, p: new THREE.Vector3(-1.04, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "ORF", c: "teal", row: 2, p: new THREE.Vector3(-0.08, -1.36, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "IRES", c: "slate", row: 1, p: new THREE.Vector3(0.88, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "mCherry", c: "red", row: 2, p: new THREE.Vector3(1.68, -1.36, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "polyA", c: "slate", row: 1, p: new THREE.Vector3(2.40, -0.78, 0), show: (t) => t >= 40.5 && t < 53.0 },
  { t: "Transcription stop", c: "red", p: new THREE.Vector3(2.58, 1.24, 0), show: (t) => t >= 45.2 && t < 53.0 },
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
  if (hudNotesBodyEl && STAGE_NOTES[idx]) {
    const n = STAGE_NOTES[idx][lang] || STAGE_NOTES[idx].en;
    const lblG = lang === "ko" ? "목표" : lang === "fr" ? "Objectif" : "Goal";
    const lblE = lang === "ko" ? "설명" : lang === "fr" ? "Explication" : "Explanation";
    const lblR = lang === "ko" ? "의의" : lang === "fr" ? "Pertinence" : "Relevance";
    hudNotesBodyEl.innerHTML = `<div><strong>${lblG}:</strong> ${n.g}</div><div><strong>${lblE}:</strong> ${n.e}</div><div><strong>${lblR}:</strong> ${n.r}</div>`;
  }
  if (timePillEl) timePillEl.textContent = `${playT.toFixed(1).padStart(4, "0")} / ${DURATION.toFixed(1)}s`;
  scrubber.value = playT.toFixed(2);
  progFillEl.style.width = `${(playT / DURATION) * 100}%`;
  tabs.forEach((c, i) => c.classList.toggle("active", i === idx));

  const inScreen = t >= 53.0;
  world.visible = !inScreen;
  screenGroup.visible = inScreen;

  // Cell color switch — holds ~0.5s beat after LP seals (t=14.6) before turning BFP+ blue!
  const pBfp = ease(seg(t, 15.1, 16.9));
  const pRed = ease(seg(t, 45.8, 49.8));
  const cellCol = COL_WT.clone().lerp(COL_BFP, pBfp).lerp(COL_MCH, pRed);
  cellMat.uniforms.uColor.value.copy(cellCol);
  nucMat.uniforms.uColor.value.copy(cellCol);
  cellMat.uniforms.uOpacity.value = lerp(0.32, 0.44, Math.max(pBfp, pRed));
  nucMat.uniforms.uOpacity.value = lerp(0.36, 0.48, Math.max(pBfp, pRed));
  dnaSpine.material.color.copy(COL_WT.clone().lerp(new THREE.Color(0x64748b), pBfp));
  progFillEl.style.backgroundColor = pRed > 0.4 ? "#e11d48" : (pBfp > 0.3 ? "#3b82f6" : "#64748b");

  // Stage 2 caption check: adjust camera slightly during 2a close-up so both LP donor & CRISPR/TALEN are framed cleanly!
  // LP donor: outside LEFT (-7.2, 1.9, 2.8) -> calm, steady arrival, hands off cleanly to Ω-loop
  const lvEnter = ease(seg(t, 10.6, 13.4));
  lpVec.visible = t >= 8.0 && t < 13.4;
  lpVec.position.set(lerp(-7.2, -0.92, lvEnter), lerp(1.9, 0.92, lvEnter), lerp(2.8, 0.25, lvEnter));
  lpVec.rotation.set(lerp(0.28, 0.0, lvEnter), lerp(0.45, 0.0, lvEnter), t * 0.40);
  lpVec.scale.setScalar(1.0);

  // Ω-loop LP cassette unfolds smoothly straight down into the AAVS1 gap (k: 0 = Ω arch -> 1 = flat DNA)
  const lplUnfold = ease(seg(t, 13.4, 14.6));
  lpLinCassette.visible = t >= 13.3 && t < 14.6;
  lpLinCassette.userData.setUnfold(lplUnfold);

  // Stray grey plasmid backbone arcs hidden for clean visual focus
  lpBackbone.visible = false;

  // Bxb1 vector: lower-LEFT front (-5.6, -1.1, 3.6) -> ascends into nucleus
  const bvEnter = ease(seg(t, 21.0, 23.6));
  bxbVec.visible = t >= 17.0 && t < 25.0;
  bxbVec.position.set(lerp(-5.6, -1.8, bvEnter), lerp(-1.1, 0.85, bvEnter), lerp(3.6, 0.35, bvEnter));
  bxbVec.rotation.set(lerp(-0.22, 0.15, bvEnter), lerp(0.35, 0.1, bvEnter), t * 0.62);
  bxbVec.scale.setScalar(t > 23.4 ? Math.max(0.01, lerp(1.0, 0.05, seg(t, 23.4, 25.0))) : 1.0);

  // hORFeome plasmid: outside RIGHT -> sweeps left, then cleanly hands off to the Ω-loop cassette (no squashed spinning ring!)
  const hpEnter = ease(seg(t, 32.0, 35.8));
  plasmid.visible = t >= 26.0 && t < 36.0;
  plasmid.position.set(lerp(7.0, 0.25, hpEnter), lerp(1.6, 0.85, hpEnter), lerp(2.6, 0.28, hpEnter));
  plasmid.rotation.set(lerp(0.22, 0.06, hpEnter), lerp(-0.42, 0.0, hpEnter), t * 0.34);
  plasmid.scale.setScalar(1.0);

  plasmidArc.visible = false;

  // Ω-loop hORFeome cassette unfolds smoothly straight down into the attP gap inside Bxb1 (k: 0 = Ω arch -> 1 = flat DNA)
  const lcUnfold = ease(seg(t, 36.2, 39.4));
  linCassette.visible = t >= 36.0 && t < 39.5;
  linCassette.userData.setUnfold(lcUnfold);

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
    // 2b. Centered framing on AAVS1 cut, LP donor & bottom-up scissors (no bottom-right drift!)
    const k = ease(seg(t, 11.2, 14.6));
    camPos = new THREE.Vector3(lerp(-3.0, -0.55, k), lerp(1.35, 0.42, k), lerp(8.6, 6.6, k));
    lookAt = new THREE.Vector3(lerp(-3.0, -0.65, k), lerp(0.85, 0.0, k), lerp(1.4, 0, k));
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

  // Stage 2: CRISPR/TALEN creates explicit DSB cut -> calm Ω-loop HDR insertion!
  const split = ease(seg(t, 12.6, 14.0));
  const wtGone = t >= 14.6;
  wtLeft.visible = !wtGone;
  wtRight.visible = !wtGone;
  wtLeft.position.x = lerp(-0.82, -2.95, split);
  wtRight.position.x = lerp(0.82, 1.53, split);
  const wtScale = Math.max(0.01, 1.0 - ease(seg(t, 13.8, 14.6)));
  wtLeft.scale.set(wtScale, wtScale, wtScale);
  wtRight.scale.set(wtScale, wtScale, wtScale);

  // DSB scissors enter from BELOW AAVS1 pointing UP — crystal clear, never hidden behind CRISPR/TALEN!
  const scK = seg(t, 12.2, 13.8);
  dsbScissors.visible = scK > 0.01 && scK < 0.99;
  if (dsbScissors.visible) {
    const snip = scK < 0.35 ? lerp(0.45, 0.04, scK / 0.35) : (scK < 0.65 ? lerp(0.04, 0.40, (scK - 0.35) / 0.3) : 0.24);
    dsbScissors.userData.setOpen(snip);
    dsbScissors.position.set(-0.08, lerp(-0.98, -0.22, Math.min(1, scK / 0.28)) - (scK > 0.68 ? (scK - 0.68) * 2.4 : 0), 0.44);
    dsbScissors.rotation.set(0, 0, Math.PI * 0.5);
  }
  // Red blunt DSB cut-end caps + TRUE empty gap in DNA spine during BOTH Stage 2 DSB break AND Stage 5 Bxb1 integration!
  const inBreak = t >= 12.5 && t < 14.6;
  const inIntGap = t >= 35.2 && t < 39.5;
  dnaSpine.visible = !inBreak && !inIntGap;
  spineL.visible = inBreak || inIntGap;
  spineR.visible = inBreak || inIntGap;
  const endOp = (t >= 12.5 && t < 14.8) ? Math.min(1, seg(t, 12.5, 12.9)) * (1 - seg(t, 14.1, 14.8)) : 0;
  dsbEndL.visible = endOp > 0.02;
  dsbEndR.visible = endOp > 0.02;
  dsbEndMat.opacity = endOp;
  if (inIntGap) {
    const intShift = ease(seg(t, 35.0, 36.2));
    spineL.position.set(-1.42 - 2.1, 0, 0);
    spineR.position.set(lerp(-0.55, 2.86, intShift) + 2.1, 0, 0);
  } else {
    const cutXL = lerp(-0.12, -2.30, split);
    const cutXR = lerp(0.12, 0.88, split);
    dsbEndL.position.set(cutXL, 0, 0);
    dsbEndR.position.set(cutXR, 0, 0);
    spineL.position.set(cutXL - 2.1, 0, 0);
    spineR.position.set(cutXR + 2.1, 0, 0);
  }

  // Clean HDR arms integrated seamlessly via the Ω-arch feet (no stray grey cubes!)
  const hdrIn = ease(seg(t, 13.4, 14.6));

  // CRISPR/TALEN enters ONLY in 2b (t=11.2 -> 12.8) calmly straight from TOP — zero peeking in 2a!
  casGroup.visible = t >= 11.2 && t < 14.8;
  const casIn = ease(seg(t, 11.2, 12.8));
  const casOut = ease(seg(t, 13.4, 14.8));
  casGroup.position.set(
    -0.15 + casOut * 0.75,
    lerp(3.2, 0.28, casIn) + casOut * 2.4,
    lerp(0.6, 0.25, casIn)
  );
  // Subtle snip wobble right at DSB cut
  cas1.rotation.z = t >= 12.2 && t < 13.4 ? Math.sin((t - 12.2) * 14) * 0.14 : 0;
  cas2.rotation.z = -cas1.rotation.z;

  // mTagBFP2 shifts RIGHT EARLY (t=35.0 -> 36.2) so it's ALREADY out of the way when the Ω-loop appears!
  const shiftR = ease(seg(t, 35.0, 36.2));
  ef1aGroup.visible = t >= 14.6;
  ef1aGroup.position.set(0, 0, 0);
  ef1aGroup.scale.setScalar(1.0);

  const attPFade = 1.0 - ease(seg(t, 38.8, 40.4));
  attP.visible = t >= 14.6 && t < 40.5;
  attP.position.set(-1.02, 0, 0);
  attP.scale.set(
    0.95 * Math.max(0.01, attPFade),
    1.15 * Math.max(0.01, attPFade),
    0.72 * Math.max(0.01, attPFade)
  );

  bfpBlock.visible = t >= 14.6;
  bfpBlock.position.set(-0.08 + lerp(0, 3.76, shiftR), 0, 0);
  bfpMat.opacity = lerp(1.0, 0.26, pRed);

  bxbProt.visible = t >= 22.8 && t < 44.6;
  const bpIn = ease(seg(t, 22.8, 25.0)), bpOut = ease(seg(t, 42.2, 44.6));
  bxbProt.position.set(lerp(-1.75, -1.02, bpIn), lerp(0.75, 0, bpIn) + bpOut * 1.6, 0.15);
  bxbProt.scale.setScalar(Math.max(0.01, lerp(0.15, 1, bpIn) * (1 - bpOut)));
  // Active Bxb1 tetramer rotates slowly during attB × attP recombination catalysis!
  bxbProt.rotation.z = (t >= 35.8 && t < 41.2) ? (t - 35.8) * 1.85 : 0;

  // No scissors for Bxb1 serine integrase — conservative attB × attP recombination!
  bxbScissors.visible = false;

  // Stage 5: Linearized cassette snaps seamlessly into intGroup (attR - ORF - IRES - mCherry - polyA - attL)
  const intIn = ease(seg(t, 39.4, 41.8));
  intGroup.visible = t >= 39.4;
  intGroup.position.set(0, 0, 0);
  intGroup.scale.set(1, lerp(0.88, 1.0, intIn), 1);

  // Stage 6: Transcription pulses (hidden during Stage 4 plasmid zoom so it's spotless!)
  stopBar.visible = t >= 45.2;
  pulses.forEach((p, i) => {
    const showBlue = t >= 15.1 && t < 25.8;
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
