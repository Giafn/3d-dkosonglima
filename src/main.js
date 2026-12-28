import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createSuzukiSPresso } from "./suzuki-spresso.js";
import { buildLivingRoom } from "./living-room.js";
import { createWalk } from "./walk.js";

// ============================================================================
// EXACT ARCHITECTURAL MODEL: 5.00m x 12.00m Scandinavian House (NO STAIRS)
// Coordinate System: 1 unit = 1.00 meter
//   X: 0.00 (Left boundary)  -> 5.00 (Right boundary)   [Center = 2.50]
//   Z: 0.00 (Rear boundary)  -> 12.00 (Front street)    [Center = 6.00]
//   Y: 0.00 (Carport/Street level) -> up
//
// Exact Plan Verification:
//   Width Back : 2.70 (left) + 2.30 (right) = 5.00m
//   Width Front: 2.35 (garden) + 2.65 (carport) = 5.00m
//   Depth Left : 1.60 (back garden) + 1.00 (kitchen) + 3.80 (living/dining)
//                + 2.15 (flat terrace/walkway, NO stairs) + 3.45 (front garden) = 12.00m
//   Depth Right: 2.60 (back bedroom) + 2.10 (bathroom + hall) + 2.70 (front bedroom)
//                + 4.60 (carport) = 12.00m
// ============================================================================

const container = document.getElementById("viewport");
function getSize() {
  const rect = container.getBoundingClientRect();
  const w = Math.max(120, Math.round(rect.width || container.clientWidth || window.innerWidth || document.documentElement.clientWidth || 390));
  const h = Math.max(120, Math.round(rect.height || container.clientHeight || window.innerHeight || document.documentElement.clientHeight || 680));
  return { w, h };
}

let contextLost = false;
let rafId = null;
let recoverTimer = null;

function showOverlayMsg(msg, withReloadBtn = false) {
  let el = document.getElementById("webgl-overlay");
  if (!el) {
    el = document.createElement("div");
    el.id = "webgl-overlay";
    container.appendChild(el);
  }
  el.textContent = msg;
  if (withReloadBtn) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Muat ulang 3D";
    btn.addEventListener("click", () => window.location.reload());
    el.appendChild(btn);
  }
  el.hidden = false;
}
function hideOverlayMsg() {
  const el = document.getElementById("webgl-overlay");
  if (el) el.hidden = true;
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "default",
    preserveDrawingBuffer: false,
  });
} catch (err1) {
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
  } catch (err2) {
    showOverlayMsg("WebGL tidak tersedia di perangkat ini. " + String(err2), true);
    throw err2;
  }
}

const initSize = getSize();
// Batasi jumlah piksel, bukan DPR: area 3D di HP kini lebih kecil, jadi bisa lebih tajam dengan beban GPU yang sama.
function getRenderDpr(w, h) {
  const dpr = window.devicePixelRatio || 1;
  if (Math.min(window.innerWidth, window.innerHeight) >= 768) return Math.min(dpr, 1.5);
  return Math.min(dpr, 2, Math.max(1.25, Math.sqrt(520000 / (w * h))));
}
renderer.setPixelRatio(getRenderDpr(initSize.w, initSize.h));
renderer.setSize(initSize.w, initSize.h, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.style.display = "block";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
container.appendChild(renderer.domElement);

let wasHidden = false;
let wasContextLost = false;

function restoreAllTextures() {
  if (typeof scene === "undefined" || !scene) return;
  const seen = new Set();
  const touchMat = (m) => {
    if (!m || seen.has(m)) return;
    seen.add(m);
    ["map", "alphaMap", "bumpMap", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"].forEach((k) => {
      const t = m[k];
      if (t && t.isTexture) t.needsUpdate = true;
    });
    m.needsUpdate = true;
  };
  scene.traverse((obj) => {
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(touchMat);
      else touchMat(obj.material);
    }
  });
  renderer.shadowMap.needsUpdate = true;
}

// Seamless Android/iOS browser tab-switch recovery (NEVER destroys <canvas>, NEVER leaves black textures!)
renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  contextLost = true;
  wasContextLost = true;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (!document.hidden) {
    showOverlayMsg("Memulihkan tampilan 3D...", true);
  }
});

renderer.domElement.addEventListener("webglcontextrestored", () => {
  contextLost = false;
  clearTimeout(recoverTimer);
  // On Android Chromium/Brave, evicted GPU contexts can also purge 2D CanvasTexture backing stores ->
  // instant clean reload from cache (~200ms) guarantees crisp carport & batu split textures every time!
  if (wasContextLost && window.location.protocol.startsWith("http")) {
    window.location.reload();
    return;
  }
  wasContextLost = false;
  hideOverlayMsg();
  restoreAllTextures();
  if (typeof syncSize === "function") syncSize();
  if (typeof startLoop === "function") startLoop();
});

function handleResumeFromBackground() {
  if (document.hidden) {
    wasHidden = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    return;
  }
  clearTimeout(recoverTimer);
  const gl = renderer.getContext?.();
  const isLost = contextLost || (gl && gl.isContextLost && gl.isContextLost());
  if (isLost || (wasContextLost && window.location.protocol.startsWith("http"))) {
    showOverlayMsg("Memulihkan tampilan 3D...", true);
    recoverTimer = setTimeout(() => {
      if (window.location.protocol.startsWith("http")) {
        window.location.reload();
      } else {
        contextLost = false;
        wasContextLost = false;
        hideOverlayMsg();
        restoreAllTextures();
        if (typeof syncSize === "function") syncSize();
        if (typeof startLoop === "function") startLoop();
      }
    }, 220);
    return;
  }
  hideOverlayMsg();
  if (wasHidden) {
    wasHidden = false;
    restoreAllTextures();
  }
  if (typeof syncSize === "function") syncSize();
  if (typeof startLoop === "function") startLoop();
}
document.addEventListener("visibilitychange", handleResumeFromBackground);
window.addEventListener("pageshow", (ev) => {
  if (ev.persisted) window.location.reload();
  else handleResumeFromBackground();
});
window.addEventListener("focus", handleResumeFromBackground);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbeafe);
scene.fog = new THREE.Fog(0xdbeafe, 24, 65);

const camera = new THREE.PerspectiveCamera(40, initSize.w / initSize.h, 0.1, 120);
camera.position.set(2.5, 2.35, 19.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 2.5;
controls.maxDistance = 36;
controls.target.set(2.5, 1.85, 6.4);
controls.update();

// --- Lighting (Daylight & Golden Afternoon presets) ---
const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc7bba8, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.15);
sunLight.position.set(9.5, 15.5, 13.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.bias = -0.0005;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 45;
sunLight.shadow.camera.left = -10;
sunLight.shadow.camera.right = 10;
sunLight.shadow.camera.top = 12;
sunLight.shadow.camera.bottom = -10;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.55);
fillLight.position.set(-8, 7, -6);
scene.add(fillLight);

// --- Procedural Architectural Textures (CPU-RAM DataTexture backed -> 100% immune to Android/Brave black-texture purge!) ---
function canvasToSafeTexture(c) {
  try {
    const ctx = c.getContext("2d");
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const tex = new THREE.DataTexture(new Uint8Array(img.data), c.width, c.height, THREE.RGBAFormat);
    tex.flipY = true;
    const isPOT = (v) => v > 0 && (v & (v - 1)) === 0;
    const pot = isPOT(c.width) && isPOT(c.height);
    tex.generateMipmaps = pot;
    tex.minFilter = pot ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  } catch (_) {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}

function makeTileTexture(bg = "#f3f4f6", line = "#d1d5db", repeatX = 6, repeatY = 6) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteTexture(repeatX = 2, repeatY = 3) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#878b91";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle mottled troweled concrete variations (same pattern, slightly darker grey tone!)
  for (let i = 0; i < 180; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512, r = 14 + (i % 5) * 10;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.065)" : "rgba(32,36,42,0.09)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Scored carport expansion joint grid lines
  ctx.strokeStyle = "rgba(42,46,52,0.52)";
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 508, 508);
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.moveTo(0, 256); ctx.lineTo(512, 256);
  ctx.stroke();
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrassTexture(rx = 2, ry = 3) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5a8f3b";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const x = (i * 59) % 256, y = (i * 107) % 256;
    ctx.fillStyle = i % 3 === 0 ? "#6da648" : (i % 3 === 1 ? "#4b7b2f" : "#7cb853");
    ctx.fillRect(x, y, 3, 5);
  }
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodDoorTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#cfa97c";
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(120,78,36,0.08)" : "rgba(255,240,210,0.08)";
    ctx.fillRect(i * 6.5, 0, 4, 512);
  }
  // Horizontal modern minimalist grooves (matching Photo 2 & Photo 3!)
  ctx.strokeStyle = "rgba(95,62,28,0.45)";
  ctx.lineWidth = 4;
  [110, 210, 310, 410].forEach((y) => {
    ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(246, y); ctx.stroke();
  });
  ctx.strokeStyle = "rgba(95,62,28,0.35)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 504);
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Materials (Faithful to Photo 2 & Real Photo 3!) ---
const matFacadeWhite = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.78 });
const matInnerWall   = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.85 });
const matTrimGrey    = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.65 });
const matGroove      = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 });
const matAccentBeige = new THREE.MeshStandardMaterial({ color: 0xb9a279, roughness: 0.74 }); // exact warm taupe-beige canopy & window column!
const matCurbWhite   = new THREE.MeshStandardMaterial({ color: 0xdedbd4, roughness: 0.82 });
const matAlumFrame   = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.35, metalness: 0.65 });
const matGlass       = new THREE.MeshStandardMaterial({
  color: 0x8fb8d4, transparent: true, opacity: 0.44, roughness: 0.12, metalness: 0.2,
});
const matWoodDoor    = new THREE.MeshStandardMaterial({ map: makeWoodDoorTexture(), roughness: 0.62 });
const matRoofMetal   = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.52, metalness: 0.25 });
const matTileLiving  = new THREE.MeshStandardMaterial({ map: makeTileTexture("#f5f5f4", "#d6d3d1", 6, 10), roughness: 0.32 });
const matTilePorch   = new THREE.MeshStandardMaterial({ map: makeTileTexture("#e7e5e4", "#a8a29e", 4, 2), roughness: 0.45 });
const matTileBath    = new THREE.MeshStandardMaterial({ map: makeTileTexture("#d6d3d1", "#a8a29e", 3, 4), roughness: 0.55 });
const matCarport     = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(1.5, 2.5), roughness: 0.88 });
const matRoad        = new THREE.MeshStandardMaterial({ color: 0xd6d1c7, roughness: 0.92 });
const matGrassFront  = new THREE.MeshStandardMaterial({ map: makeGrassTexture(2, 3), roughness: 0.95 });
const matGrassBack   = new THREE.MeshStandardMaterial({ map: makeGrassTexture(2, 1.5), roughness: 0.95 });
const matSoil        = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.96 });

function makeSplitStoneTexture(rx = 3, ry = 5) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  // Dark gravel shadow bed underneath crushed split stones
  ctx.fillStyle = "#525860";
  ctx.fillRect(0, 0, 256, 256);
  const shades = ["#cbd1d8", "#b4bcc4", "#9aa3ad", "#858f99", "#dfe3e8", "#707882", "#c3c7cc"];
  // Deterministic angular crushed stone polygons (batu split!)
  let seed = 4217;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 620; i++) {
    const cx = rnd() * 256;
    const cy = rnd() * 256;
    const r = 4.5 + rnd() * 6.5;
    const sides = 5 + Math.floor(rnd() * 3);
    const a0 = rnd() * Math.PI * 2;
    ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = a0 + (s / sides) * Math.PI * 2;
      const rr = r * (0.65 + rnd() * 0.45);
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(30,35,42,0.38)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const matSplitStone   = new THREE.MeshStandardMaterial({ map: makeSplitStoneTexture(3.2, 5.2), roughness: 0.94 });
const matCafeConcrete = new THREE.MeshStandardMaterial({ color: 0xb7bcc2, roughness: 0.78 });

// --- Master House Group (centered at X=2.5, Z=6.0) ---
const houseGroup = new THREE.Group();
scene.add(houseGroup);

const roofGroup = new THREE.Group();
const canopyGroup = new THREE.Group();
const gateGroup = new THREE.Group();
const outdoorTableGroup = new THREE.Group();
const carGroup = new THREE.Group();
const furnitureGroup = new THREE.Group();
const dimensionGroup = new THREE.Group();
houseGroup.add(roofGroup, canopyGroup, gateGroup, outdoorTableGroup, carGroup, furnitureGroup, dimensionGroup);

// --- Surrounding Ground & Front Residential Paving (Street outside Z > 12.00) ---
const outerGround = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.95 })
);
outerGround.rotation.x = -Math.PI / 2;
outerGround.position.set(2.5, -0.02, 6.0);
outerGround.receiveShadow = true;
scene.add(outerGround);

const frontStreet = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 4.2), matRoad);
frontStreet.position.set(2.5, -0.02, 14.1);
frontStreet.receiveShadow = true;
scene.add(frontStreet);

// Helper: Box positioned by exact min/max architectural coordinates!
function addBoxBounds(x1, x2, y1, y2, z1, z2, mat, parent = houseGroup, cast = true) {
  const w = x2 - x1, h = y2 - y1, d = z2 - z1;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// ============================================================================
// 1. FLOOR SLABS & SITE PLAN (FLAT — NO ELEVATED FRONT STAIRS!)
//    Matches Real Photo 3: Carport & apron at Y = 0.00, Interior/Porch slab at Y = 0.12m (single flat threshold!)
// ============================================================================
const FL = 0.12; // Interior finished floor elevation (+12 cm above carport — NO stairs!)

// Seamless concrete slab across the entire front carport (2.95m) & flat walkway apron (no stretched seam!)
const matCarportFull = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(2.5, 2.5), roughness: 0.88 });
addBoxBounds(0.00, 5.00, 0.00, 0.03, 7.40, 12.00, matCarportFull, houseGroup, false);

// Front Cafe Garden (Batu Split): RESTORED +30cm -> X 0.00 -> 2.35 (2.35m), Z 8.55 -> 12.00 (3.45m)
const curbH = 0.09, curbT = 0.08;
addBoxBounds(0.12, 2.35, 0.03, curbH, 8.55, 8.55 + curbT, matCurbWhite); // low gravel retainer curb (back)
addBoxBounds(2.35 - curbT, 2.35, 0.03, curbH, 8.55, 11.88, matCurbWhite); // low gravel retainer curb (carport edge)
// Batu split crushed stone fill inside front garden
addBoxBounds(0.12, 2.35 - curbT, 0.03, curbH - 0.012, 8.55 + curbT, 11.88, matSplitStone, houseGroup, false);
// Clean cast-concrete stepping stones leading from terrace apron into cafe nook
addBoxBounds(1.26, 1.82, 0.075, 0.105, 8.76, 9.06, matCafeConcrete, houseGroup, false);
addBoxBounds(1.36, 1.92, 0.075, 0.105, 9.20, 9.50, matCafeConcrete, houseGroup, false);

// 1.00m Minimalist Perimeter Walls (Opsi 1: Tali Air DEPAN saja + Pilar Taupe + Lampu Up-Down + Nomor Rumah D-05)
const wallH = 1.00, wallT = 0.12;
const matPlinth = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 });
const matLampGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

function makeHouseNumberTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 168;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 256, 168);
  ctx.strokeStyle = "#b9a279";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 148);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("NO. RUMAH", 128, 42);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 66px sans-serif";
  ctx.fillText("D-05", 128, 104);
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLampWashTexture(direction = 1) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 256);
  const grad = direction > 0
    ? ctx.createLinearGradient(64, 256, 64, 0)
    : ctx.createLinearGradient(64, 0, 64, 256);
  grad.addColorStop(0.0, "rgba(255, 224, 130, 0.72)");
  grad.addColorStop(0.45, "rgba(255, 210, 110, 0.28)");
  grad.addColorStop(1.0, "rgba(255, 210, 110, 0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (direction > 0) {
    ctx.moveTo(46, 256); ctx.lineTo(82, 256); ctx.lineTo(124, 0); ctx.lineTo(4, 0);
  } else {
    ctx.moveTo(46, 0); ctx.lineTo(82, 0); ctx.lineTo(124, 256); ctx.lineTo(4, 256);
  }
  ctx.closePath();
  ctx.fill();
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

//   1) Left wall (X 0.00 -> 0.12, Z 7.40 -> 12.00, Y 0.00 -> 1.00m) — clean plaster (no side tali air)
addBoxBounds(0.00, wallT, 0.00, wallH, 7.40, 12.00, matFacadeWhite);
addBoxBounds(-0.01, wallT + 0.01, wallH, wallH + 0.04, 7.40, 12.01, matTrimGrey);
addBoxBounds(-0.005, 0.002, 0.00, 0.10, 7.40, 12.00, matPlinth, houseGroup, false);

//   2) Front-of-garden wall (RESTORED +30cm -> X 0.00 -> 2.35, Z 11.88 -> 12.00, Y 0.00 -> 1.00m)
//      a) Left clean white plaster section (X 0.00 -> 1.85) with TRUE RECESSED INWARD tali air grooves (1.8cm deep!)
const grooveDepth = 0.018;
const grooveFloorZ = 12.00 - grooveDepth; // 11.982 (carved INTO the wall, NOT protruding outward!)
//         Structural back masonry core up to groove bottom
addBoxBounds(0.00, 1.85, 0.00, wallH, 12.00 - wallT, grooveFloorZ, matFacadeWhite);
//         Shaded recessed groove channel floor strictly inside the carved slots
[0.62, 1.24].forEach((gx) => {
  addBoxBounds(gx - 0.012, gx + 0.012, 0.10, wallH, grooveFloorZ - 0.001, grooveFloorZ + 0.002, matGroove, houseGroup, false);
});
addBoxBounds(0.00, 1.85, 0.944, 0.962, grooveFloorZ - 0.001, grooveFloorZ + 0.002, matGroove, houseGroup, false);
addBoxBounds(1.834, 1.850, 0.10, wallH, grooveFloorZ - 0.001, grooveFloorZ + 0.002, matGroove, houseGroup, false);
//         3 flush outer white plaster panels (Z 11.982 -> 12.000) creating real 2.2cm vertical & 1.8cm horizontal carved grooves!
[[0.000, 0.609], [0.631, 1.229], [1.251, 1.834]].forEach(([px1, px2]) => {
  addBoxBounds(px1, px2, 0.10, 0.944, grooveFloorZ, 12.00, matFacadeWhite);  // main panel below top reveal
  addBoxBounds(px1, px2, 0.962, wallH, grooveFloorZ, 12.00, matFacadeWhite); // top strip above horizontal reveal
});
//         Top coping cap & flush 10cm anti-splash grey plinth
addBoxBounds(-0.01, 1.86, wallH, wallH + 0.04, 12.00 - wallT - 0.01, 12.012, matTrimGrey);
addBoxBounds(0.00, 1.85, 0.00, 0.10, grooveFloorZ, 12.001, matPlinth, houseGroup, false);

//      b) Minimalist matte-black house number plaque ("NO. RUMAH D-05") centered in 3rd white panel (X 1.251 -> 1.834)
addBoxBounds(1.38, 1.71, 0.62, 0.84, 12.001, 12.018, matAlumFrame);
const plaqueFace = new THREE.Mesh(
  new THREE.PlaneGeometry(0.32, 0.21),
  new THREE.MeshStandardMaterial({ map: makeHouseNumberTexture(), roughness: 0.35 })
);
plaqueFace.position.set(1.545, 0.73, 12.0195);
houseGroup.add(plaqueFace);

//      c) Warm taupe-beige corner accent pillar (X 1.85 -> 2.35, matching house canopy & window column!)
//         Subtle +2cm forward relief (Z 11.88 -> 12.02) + matching grey plinth & coping cap
addBoxBounds(1.85, 2.35, 0.00, wallH, 12.00 - wallT, 12.02, matAccentBeige);
addBoxBounds(1.84, 2.36, wallH, wallH + 0.045, 12.00 - wallT - 0.01, 12.035, matTrimGrey);
addBoxBounds(1.85, 2.355, 0.00, 0.10, 12.015, 12.024, matPlinth, houseGroup, false);

//      d) Minimalist matte-black up-down wall sconce builder (reused on front pillar + inner garden walls!)
const matWashUp = new THREE.MeshBasicMaterial({
  map: makeLampWashTexture(1), transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide,
});
const matWashDn = new THREE.MeshBasicMaterial({
  map: makeLampWashTexture(-1), transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide,
});

function addWallSconce(wx, wy, wz, facing = "+z") {
  const g = new THREE.Group();
  g.position.set(wx, wy, wz);
  if (facing === "-z") g.rotation.y = Math.PI;
  else if (facing === "+x") g.rotation.y = Math.PI / 2;
  else if (facing === "-x") g.rotation.y = -Math.PI / 2;

  // Sleek matte-black rectangular body (4.5cm slim profile mounted flush at local Z = 0 -> +0.045)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.16, 0.045), matAlumFrame);
  body.position.set(0, 0, 0.0225);
  body.castShadow = true;
  g.add(body);
  // Warm glowing top & bottom lenses
  const lensGeo = new THREE.BoxGeometry(0.046, 0.008, 0.032);
  const topLens = new THREE.Mesh(lensGeo, matLampGlow);
  topLens.position.set(0, 0.081, 0.0225);
  const botLens = new THREE.Mesh(lensGeo, matLampGlow);
  botLens.position.set(0, -0.081, 0.0225);
  g.add(topLens, botLens);
  // Soft warm up-down conical light-wash planes right in front of wall face
  const wUp = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.34), matWashUp);
  wUp.position.set(0, 0.25, 0.004);
  const wDn = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.36), matWashDn);
  wDn.position.set(0, -0.26, 0.004);
  g.add(wUp, wDn);
  houseGroup.add(g);
}

// Front street-facing taupe pillar sconce (centered on X 1.85 -> 2.35)
addWallSconce(2.10, 0.56, 12.02, "+z");
// Inner garden perimeter wall sconces (2 on left wall framing the concrete cafe table + 1 on inner front wall)
addWallSconce(0.12, 0.62, 9.36, "+x");
addWallSconce(0.12, 0.62, 11.18, "+x");
addWallSconce(1.20, 0.62, 11.88, "-z");

// Single mobile-GPU-safe warm light illuminating cafe table, batu split garden & front pillar
const gardenLampLight = new THREE.PointLight(0xffcb78, 0.15, 7.2, 1.35);
gardenLampLight.position.set(1.15, 1.85, 10.65);
scene.add(gardenLampLight);

//   3) Right carport boundary wall (X 4.88 -> 5.00, Z 7.40 -> 12.00, Y 0.00 -> 1.00m)
//      Clean white plaster (no side tali air) + coping cap + anti-splash plinth + matching taupe front end-cap
addBoxBounds(5.00 - wallT, 5.00, 0.00, wallH, 7.40, 11.78, matFacadeWhite);
addBoxBounds(5.00 - wallT, 5.00, 0.00, wallH, 11.78, 12.02, matAccentBeige); // matching taupe front tip (0cm carport loss!)
addBoxBounds(5.00 - wallT - 0.01, 5.01, wallH, wallH + 0.04, 7.40, 12.03, matTrimGrey);
addBoxBounds(5.00 - wallT - 0.006, 5.00 - wallT + 0.002, 0.00, 0.10, 7.40, 12.00, matPlinth, houseGroup, false);
addBoxBounds(5.00 - wallT, 5.00, 0.00, 0.10, 12.015, 12.026, matPlinth, houseGroup, false);

//   4) SINGLE FRONT-RAIL SLIDING GATE (1.66m) + OUTWARD-SWINGING DOOR (0.86m)
//      - Fits exact 2.53m clear carport opening (X 2.35 -> 4.88) after restoring 30cm garden width!
//      - 1 single steel floor rail in FRONT of the front wall (Z = 12.10, X 0.55 -> 4.05 = 3.50m) -> NO double rail, garden 100% untouched!
//      - Left sliding leaf (1.66m) glides left across the FRONT of the 2.35m garden wall (X 2.34 -> 0.64)
//      - Right swing door (0.86m) hinges on the right carport wall (X = 4.86) and opens OUTWARD toward front street (+Z)!
const matRailSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });
const matGateWood  = new THREE.MeshStandardMaterial({ color: 0xc99c6b, roughness: 0.64 }); // light-oak woodplank matching front door & chairs!
const GATE_H       = 1.20;
const SLIDE_W      = 1.66; // X 2.34 -> 4.00 closed; glides to X 0.64 -> 2.30 in front of 2.35m garden wall!
const SWING_W      = 0.86; // X 4.00 -> 4.86 closed; swings outward (+Z) 94 deg on right hinge X = 4.86!
const FRONT_RAIL_Z = 12.10;

// Single steel floor rail at the front edge (X 0.55 -> 4.05 = 3.50m, Z = 12.10) — no double track!
addBoxBounds(0.54, 4.05, -0.002, 0.016, FRONT_RAIL_Z - 0.028, FRONT_RAIL_Z + 0.028, matCafeConcrete, gateGroup, false);
addBoxBounds(0.55, 4.05, 0.014, 0.032, FRONT_RAIL_Z - 0.011, FRONT_RAIL_Z + 0.011, matRailSteel, gateGroup, false);

// Subtle upper sliding guide bracket mounted at the right edge of the taupe pillar (X = 2.30..2.35)
addBoxBounds(2.30, 2.35, 1.00, 1.26, 12.00, 12.04, matAlumFrame, gateGroup);
addBoxBounds(2.30, 2.35, 1.22, 1.26, 12.00, FRONT_RAIL_Z + 0.025, matAlumFrame, gateGroup);

// Right hinge post mounted flush on front face of right carport wall (X = 4.86..4.92) + 2 barrel hinges
addBoxBounds(4.86, 4.92, 0.00, 1.25, 12.02, FRONT_RAIL_Z + 0.022, matAlumFrame, gateGroup);
[0.24, 1.04].forEach((hy) => {
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 10), matRailSteel);
  hinge.position.set(4.86, hy, FRONT_RAIL_Z + 0.012);
  gateGroup.add(hinge);
});

function buildGatePanel(width, height, opts = {}) {
  const { withWheels = false, handleSide = "none", anchorRight = false } = opts;
  const g = new THREE.Group();
  const frameT = 0.042; // 4x4cm matte-black hollow steel frame
  const baseY = 0.045;
  const xOff = anchorRight ? -width : 0; // allows right-hinged door to pivot cleanly around local X = 0!

  const addPart = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(xOff + x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };

  if (withWheels) {
    [0.20, width - 0.20].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.020, 12), matRailSteel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(xOff + wx, 0.042, 0);
      g.add(wheel);
    });
  }

  // Outer perimeter hollow black steel frame (4x4cm)
  addPart(width, frameT, frameT, width / 2, baseY + frameT / 2, 0, matAlumFrame);           // bottom rail
  addPart(width, frameT, frameT, width / 2, baseY + height - frameT / 2, 0, matAlumFrame);  // top rail
  addPart(frameT, height, frameT, frameT / 2, baseY + height / 2, 0, matAlumFrame);         // left stile
  addPart(frameT, height, frameT, width - frameT / 2, baseY + height / 2, 0, matAlumFrame); // right stile
  // Slim rear vertical stiffener for wide sliding leaf
  if (width > 1.2) {
    addPart(0.026, height - frameT * 2, 0.022, width / 2, baseY + height / 2, -0.008, matAlumFrame);
  }

  // 7 horizontal warm light-oak woodplank slats aligned cleanly across both sliding & swing leaves!
  const slatCount = 7;
  const innerH = height - frameT * 2;
  const slatH = 0.122;
  const gap = (innerH - slatCount * slatH) / (slatCount + 1);
  for (let i = 0; i < slatCount; i++) {
    const sy = baseY + frameT + gap * (i + 1) + slatH * (i + 0.5);
    addPart(width - frameT * 2 - 0.006, slatH, 0.018, width / 2, sy, 0.004, matGateWood);
  }

  // Sleek matte-black vertical pull handle
  if (handleSide !== "none") {
    const hx = handleSide === "right" ? width - 0.11 : 0.11;
    const hy = baseY + 0.72;
    [0.036, -0.036].forEach((hz) => {
      addPart(0.020, 0.30, 0.016, hx, hy, hz, matAlumFrame);
      addPart(0.016, 0.016, 0.024, hx, hy + 0.12, hz * 0.65, matAlumFrame);
      addPart(0.016, 0.016, 0.024, hx, hy - 0.12, hz * 0.65, matAlumFrame);
    });
  }
  return g;
}

// 1) Left Single-Rail Sliding Gate Leaf (1.66m, glides across front of 2.35m garden wall)
const slideLeaf = buildGatePanel(SLIDE_W, GATE_H, { withWheels: true, handleSide: "right", anchorRight: false });
slideLeaf.position.set(2.34, 0, FRONT_RAIL_Z);
gateGroup.add(slideLeaf);

// 2) Right Outward-Swinging Door (0.86m, hinged at right jamb X = 4.86, opens forward toward street +Z!)
const swingDoorPivot = buildGatePanel(SWING_W, GATE_H, { withWheels: false, handleSide: "left", anchorRight: true });
swingDoorPivot.position.set(4.86, 0, FRONT_RAIL_Z);
gateGroup.add(swingDoorPivot);

let slideOpenT = 0, slideTargetT = 0;
let swingOpenT = 0, swingTargetT = 0;

function applyGateState(sT, wT) {
  slideOpenT = Math.max(0, Math.min(1, sT));
  swingOpenT = Math.max(0, Math.min(1, wT));
  const es = slideOpenT * slideOpenT * (3 - 2 * slideOpenT);
  const ew = swingOpenT * swingOpenT * (3 - 2 * swingOpenT);
  // Sliding leaf glides left in FRONT of 2.35m garden wall: X 2.34 -> 0.64
  slideLeaf.position.x = 2.34 + (0.64 - 2.34) * es;
  // Swing door rotates +94 deg around right hinge -> swings cleanly OUTWARD toward front street (+Z)!
  swingDoorPivot.rotation.y = (Math.PI * 0.52) * ew;
}
applyGateState(0, 0);

//   5) CARPORT + CAFE CANOPY: SINGLE-LAYER WHITE ALDERON RS (1 LAPIS, TANPA PLAFON/GYPSUM!)
//      Exposed matte-black hollow steel frame + corrugated white uPVC Alderon RS directly on purlins
//      Covers X 0.04 -> 4.96 (4.92m), Z 7.42 -> 12.00 (4.58m), sloping gently from Y 3.05m (rear) -> 2.66m (front)
function makeAlderonRSTexture(repeatX = 18) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  // Subtle crisp single-layer white corrugated uPVC ridge/valley shading (both top & bottom faces!)
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0.00, "#e2e8f0");
  g.addColorStop(0.18, "#ffffff");
  g.addColorStop(0.36, "#ffffff");
  g.addColorStop(0.50, "#cbd5e1");
  g.addColorStop(0.68, "#f8fafc");
  g.addColorStop(0.86, "#ffffff");
  g.addColorStop(1.00, "#e2e8f0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const matAlderonRS = new THREE.MeshStandardMaterial({
  map: makeAlderonRSTexture(24),
  color: 0xffffff,
  roughness: 0.34,
  metalness: 0.04,
  transparent: true,
  opacity: 0.93, // crisp semi-translucent single-layer uPVC look!
  side: THREE.DoubleSide,
});
const matAlderonRib = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.36,
  metalness: 0.03,
});

// 4 clean matte-black hollow steel columns resting neatly on the left & right 1.00m perimeter walls
// (Zero column blocking the garden/carport divider!)
addBoxBounds(0.02, 0.10, 1.04, 2.67, 11.88, 11.96, matAlumFrame, canopyGroup); // Front-left column (8x8cm)
addBoxBounds(4.90, 4.98, 1.04, 2.67, 11.88, 11.96, matAlumFrame, canopyGroup); // Front-right column (8x8cm)
addBoxBounds(0.02, 0.09, 1.04, 3.04,  7.42,  7.49, matAlumFrame, canopyGroup); // Rear-left column flush with facade
addBoxBounds(4.91, 4.98, 1.04, 3.04,  7.42,  7.49, matAlumFrame, canopyGroup); // Rear-right column flush with facade

// Sloped Exposed-Frame Canopy Roof Group (rear Z=7.42 Y=3.05 -> front Z=12.00 Y=2.66)
const canZ1 = 7.42, canZ2 = 12.00;
const canY1 = 3.05, canY2 = 2.66;
const canDepth = Math.hypot(canZ2 - canZ1, canY1 - canY2); // ~4.60m sloped length
const canWidth = 4.92; // X 0.04 -> 4.96
const canSlope = Math.atan2(canY1 - canY2, canZ2 - canZ1); // positive rotX slopes front (+Z) downward!

const canopyRoof = new THREE.Group();
canopyRoof.position.set(2.50, (canY1 + canY2) / 2, (canZ1 + canZ2) / 2);
canopyRoof.rotation.x = canSlope;
canopyGroup.add(canopyRoof);

const addCanPart = (w, h, d, x, y, z, mat, cast = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  canopyRoof.add(m);
  return m;
};

// 1) Exposed Perimeter Hollow Beams (5x9cm matte-black steel)
const beamH = 0.085, beamW = 0.05;
addCanPart(beamW, beamH, canDepth, -canWidth / 2 + beamW / 2, 0, 0, matAlumFrame); // Left edge beam
addCanPart(beamW, beamH, canDepth,  canWidth / 2 - beamW / 2, 0, 0, matAlumFrame); // Right edge beam
addCanPart(canWidth, beamH, beamW, 0, 0, -canDepth / 2 + beamW / 2, matAlumFrame); // Rear wall ledger beam
addCanPart(canWidth, beamH, beamW, 0, 0,  canDepth / 2 - beamW / 2, matAlumFrame); // Front beam

// 2) 3 Exposed Longitudinal Hollow Rafters (4x8cm matte-black steel — clearly visible from below!)
[-1.22, 0.00, 1.22].forEach((rx) => {
  addCanPart(0.04, 0.075, canDepth - beamW * 2, rx, 0.005, 0, matAlumFrame);
});

// 3) 6 Exposed Transverse Purlins / Reng (4x4cm matte-black steel sitting on top of rafters — NO gypsum!)
const purlinCount = 6;
for (let i = 0; i < purlinCount; i++) {
  const pz = -canDepth / 2 + 0.38 + (i * (canDepth - 0.76)) / (purlinCount - 1);
  addCanPart(canWidth - 0.04, 0.036, 0.036, 0, beamH / 2 + 0.018, pz, matAlumFrame);
}

// 4) Single-Layer Corrugated White Alderon RS uPVC Sheet directly atop the exposed purlins
const sheetY = beamH / 2 + 0.042;
const alderonBase = new THREE.Mesh(new THREE.BoxGeometry(canWidth + 0.04, 0.009, canDepth + 0.06), matAlderonRS);
alderonBase.position.set(0, sheetY, 0.01);
alderonBase.castShadow = true;
alderonBase.receiveShadow = true;
canopyRoof.add(alderonBase);

// Crisp 3D corrugated trapezoidal Alderon RS ribs running down the slope (visible from top & front!)
const ribCount = 28;
for (let i = 0; i < ribCount; i++) {
  const rx = -canWidth / 2 + 0.06 + (i * (canWidth - 0.12)) / (ribCount - 1);
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, canDepth + 0.06), matAlderonRib);
  rib.position.set(rx, sheetY + 0.014, 0.01);
  canopyRoof.add(rib);
}

// 5) Slim matte-black front rain gutter (talang air depan)
addCanPart(canWidth + 0.06, 0.068, 0.055, 0, beamH / 2 - 0.01, canDepth / 2 + 0.04, matAlumFrame);

// 6) CANOPY LIGHTING (2 Cafe Hanging Pendants above concrete table + 4 Surface-Mounted Hollow Rafter Spotlights above carport!)
function makeCanopyBeamTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "rgba(255, 226, 155, 0.92)");
  g.addColorStop(0.35, "rgba(255, 212, 130, 0.35)");
  g.addColorStop(0.75, "rgba(255, 198, 110, 0.08)");
  g.addColorStop(1.0, "rgba(255, 198, 110, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const matCanopyBulb = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
const matCanopyCone = new THREE.MeshBasicMaterial({
  map: makeCanopyBeamTexture(), transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide,
});

//   a) 4 Matte-Black Cylindrical Spotlights mounted directly on underside of exposed carport rafters
[
  [0.00, -0.85],
  [0.00,  0.95],
  [1.22, -0.85],
  [1.22,  0.95],
].forEach(([lx, lz]) => {
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.082, 14), matAlumFrame);
  can.position.set(lx, -0.068, lz);
  can.castShadow = true;
  canopyRoof.add(can);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.008, 14), matCanopyBulb);
  lens.position.set(lx, -0.110, lz);
  canopyRoof.add(lens);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.30, 18, 1, true), matCanopyCone);
  beam.position.set(lx, -0.76, lz);
  canopyRoof.add(beam);
});

//   b) 2 Plumb-Hanging Minimalist Cafe Pendant Lamps suspended straight down over the concrete cafe table!
const canopyYAtZ = (z) => canY1 - (canY1 - canY2) * ((z - canZ1) / (canZ2 - canZ1));
[
  [0.78,  9.96],
  [0.78, 10.64],
].forEach(([px, pz]) => {
  const roofY = canopyYAtZ(pz);
  const shadeY = 2.38; // matching level horizontal drop (~68cm clearance above 1.70m person!)
  const cordLen = Math.max(0.15, roofY - shadeY);
  // Ceiling rose + vertical black cord
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, cordLen, 8), matAlumFrame);
  cord.position.set(px, shadeY + cordLen / 2, pz);
  canopyGroup.add(cord);
  // Sleek conical matte-black cafe pendant shade
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.14, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide }));
  shade.position.set(px, shadeY, pz);
  shade.castShadow = true;
  canopyGroup.add(shade);
  // Warm glowing filament bulb tucked inside shade
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), matCanopyBulb);
  bulb.position.set(px, shadeY - 0.03, pz);
  canopyGroup.add(bulb);
  // Soft warm cafe downward light pool
  const pool = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.05, 18, 1, true), matCanopyCone);
  pool.position.set(px, shadeY - 0.56, pz);
  canopyGroup.add(pool);
});

//   c) Real Warm Scene Light for Carport Canopy & Front Facade (inside canopyGroup so toggling Kanopi toggles it too!)
const canopyCarportLight = new THREE.PointLight(0xffdca0, 0.0, 9.5, 1.25);
canopyCarportLight.position.set(2.60, 2.35, 12.25);
canopyGroup.add(canopyCarportLight);

// Recessed Covered Front Terrace (Teras Depan — FLAT! X 0.00 -> 2.70, Z 6.40 -> 7.40 = 1.00m under canopy)
addBoxBounds(0.00, 2.70, 0.00, FL, 6.40, 7.40, matTilePorch, houseGroup, false);

// Main Interior Floor Slab (FULL ENCLOSED — back garden converted to tiled indoor kitchen floor!):
//   Left wing (Back Kitchen + Living + Dining): X 0.00 -> 2.70, Z 0.00 -> 6.40
addBoxBounds(0.00, 2.70, 0.00, FL, 0.00, 6.40, matTileLiving, houseGroup, false);
//   Right wing (Back Bedroom + Hall + Front Bedroom): X 2.70 -> 5.00, Z 0.00 -> 7.40
addBoxBounds(2.70, 5.00, 0.00, FL, 0.00, 7.40, matTileLiving, houseGroup, false);
//   Bathroom slightly recessed wet floor: X 3.60 -> 5.00, Z 2.60 -> 4.70
addBoxBounds(3.60, 4.92, 0.00, FL + 0.003, 2.60, 4.70, matTileBath, houseGroup, false);

// ============================================================================
// 2. WALLS, PARTITIONS, DOORS & WINDOWS (Wall thickness T = 0.13m, Height H = 3.00m)
// ============================================================================
const T = 0.13;
const WH = 3.00; // Interior ceiling height (y = 0.12 -> 3.12m)
const Y_TOP = FL + WH;

// Helper to build a framed glass window + aluminum mullions
function addAlumWindow(x1, x2, y1, y2, zCenter, alongZ = false, splitRatio = 0.45, withTransom = true, transomRatio = 0.68, leftCasement = false) {
  const frameD = 0.09, bar = 0.04;
  if (!alongZ) {
    const w = x2 - x1, h = y2 - y1, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    addBoxBounds(x1, x2, y1, y1 + bar, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
    addBoxBounds(x1, x2, y2 - bar, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
    addBoxBounds(x1, x1 + bar, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
    addBoxBounds(x2 - bar, x2, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
    if (splitRatio > 0 && splitRatio < 1) {
      const mx = x1 + w * splitRatio;
      addBoxBounds(mx - bar / 2, mx + bar / 2, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
      if (withTransom) {
        // Horizontal transom bar matching real photo!
        const my = y1 + h * transomRatio;
        addBoxBounds(x1, x2, my - bar / 2, my + bar / 2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
        if (leftCasement) {
          // Inner casement opening sash frame on left lower pane (exact detail from real built photo!)
          const sb = 0.032;
          const sx1 = x1 + bar + 0.015, sx2 = mx - bar / 2 - 0.015;
          const sy1 = y1 + bar + 0.015, sy2 = my - bar / 2 - 0.015;
          addBoxBounds(sx1, sx2, sy1, sy1 + sb, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
          addBoxBounds(sx1, sx2, sy2 - sb, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
          addBoxBounds(sx1, sx1 + sb, sy1, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
          addBoxBounds(sx2 - sb, sx2, sy1, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
        }
      }
    }
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - bar * 2, h - bar * 2, 0.015), matGlass);
    glass.position.set(cx, cy, zCenter);
    houseGroup.add(glass);
  } else {
    const d = x2 - x1; // here x1,x2 represent z1,z2
    const h = y2 - y1, cz = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y1 + bar, x1, x2, matAlumFrame);
    addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y2 - bar, y2, x1, x2, matAlumFrame);
    addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y2, x1, x1 + bar, matAlumFrame);
    addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y2, x2 - bar, x2, matAlumFrame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.015, h - bar * 2, d - bar * 2), matGlass);
    glass.position.set(zCenter, cy, cz);
    houseGroup.add(glass);
  }
}

// Helper for interior wooden door (slightly ajar for clear architectural floorplan readability!)
function addInteriorDoor(hingeX, hingeZ, width, openAngleY, isBathroom = false) {
  const frameMat = isBathroom ? matAlumFrame : matAlumFrame;
  const leafMat = isBathroom
    ? new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 })
    : matWoodDoor;
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, FL, hingeZ);
  pivot.rotation.y = openAngleY;
  pivot.userData.noBlock = true;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, 2.08, 0.045), leafMat);
  leaf.position.set(width / 2, 1.04, 0);
  leaf.castShadow = true;
  pivot.add(leaf);
  // Door handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.08), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 }));
  handle.position.set(width - 0.12, 1.02, 0);
  pivot.add(handle);
  houseGroup.add(pivot);
}

// --- A. PERIMETER WALLS (FULL ENCLOSED REAR!) ---
// 1. Rear Property Boundary Wall (Z = 0.00 -> 0.13) — FULL HEIGHT ACROSS ENTIRE 5.00m WIDTH!
//    Back Kitchen Wall (X 0.00 -> 2.70) with centered 1.00m x 1.00m aluminum window (X 0.88 -> 1.88, Y 1.25 -> 2.25)
const kwX1 = 0.88, kwX2 = 1.88, kwY1 = 1.25, kwY2 = 2.25; // exact 1.00m x 1.00m centered at X = 1.38m!
addBoxBounds(0.00, kwX1, 0.00, Y_TOP, 0.00, T, matFacadeWhite);
addBoxBounds(kwX2, 2.70, 0.00, Y_TOP, 0.00, T, matFacadeWhite);
addBoxBounds(kwX1, kwX2, 0.00, kwY1, 0.00, T, matFacadeWhite);
addBoxBounds(kwX1, kwX2, kwY2, Y_TOP, 0.00, T, matFacadeWhite);
addAlumWindow(kwX1, kwX2, kwY1, kwY2, T / 2, false, 0.50, false); // crisp 1x1m 2-pane kitchen back window!
//    Back Bedroom Wall (X 2.70 -> 5.00, full height)
addBoxBounds(2.70, 5.00, 0.00, Y_TOP, 0.00, T, matFacadeWhite);

// 2. Left Boundary Wall (X = 0.00 -> 0.13, FULL HEIGHT Z 0.00 -> 7.40!)
addBoxBounds(0.00, T, 0.00, Y_TOP, 0.00, 7.40, matFacadeWhite);

// 3. Right Boundary Wall (X = 4.87 -> 5.00, Z 0.00 -> 7.40)
addBoxBounds(5.00 - T, 5.00, 0.00, Y_TOP, 0.00, 7.40, matFacadeWhite);

// --- B. INTERIOR PARTITION WALLS (EXACT FLOOR PLAN LAYOUT) ---
// 1. Spine Wall at X = 2.635 -> 2.765 (centered at X = 2.70)
//    a) Back Bedroom Left Wall (Z 0.13 -> 2.60) with window to back garden (Z 0.25 -> 1.15, Y 1.15 -> 2.35)
addBoxBounds(2.635, 2.765, FL, Y_TOP, 0.13, 0.30, matInnerWall);
addBoxBounds(2.635, 2.765, FL, 1.15, 0.30, 1.15, matInnerWall);
addBoxBounds(2.635, 2.765, 2.35, Y_TOP, 0.30, 1.15, matInnerWall);
addAlumWindow(0.30, 1.15, 1.15, 2.35, 2.70, true, 0);
addBoxBounds(2.635, 2.765, FL, Y_TOP, 1.15, 2.60, matInnerWall);

//    b) Front Bedroom Left Wall / TV Wall (Z 4.70 -> 7.40) — leaves open hallway at Z 2.60 -> 4.70!
addBoxBounds(2.635, 2.765, FL, Y_TOP, 4.70, 7.40, matFacadeWhite);

// 2. Kitchen / Living Divider Wall at Z = 2.535 -> 2.665 (X 0.13 -> 2.70)
//    Left wall behind dining/kitchen counter (X 0.13 -> 1.78) with pass-through/window above counter
addBoxBounds(0.13, 1.78, FL, 1.20, 2.535, 2.665, matInnerWall);
addBoxBounds(0.13, 0.95, 1.20, Y_TOP, 2.535, 2.665, matInnerWall);
addBoxBounds(0.95, 1.78, 2.30, Y_TOP, 2.535, 2.665, matInnerWall);
addAlumWindow(0.95, 1.78, 1.20, 2.30, 2.60, false, 0);
//    Back door opening to kitchen/back garden (X 1.78 -> 2.635, door height 2.15m)
addBoxBounds(1.78, 2.635, FL + 2.15, Y_TOP, 2.535, 2.665, matInnerWall);
addInteriorDoor(2.58, 2.60, 0.80, Math.PI * 0.72, false);

// 3. Back Bedroom Bottom Wall at Z = 2.535 -> 2.665 (X 2.765 -> 4.87)
//    Door opening at X 2.82 -> 3.62, solid wall X 3.62 -> 4.87
addBoxBounds(2.765, 3.62, FL + 2.12, Y_TOP, 2.535, 2.665, matInnerWall);
addBoxBounds(3.62, 4.87, FL, Y_TOP, 2.535, 2.665, matInnerWall);
addInteriorDoor(2.84, 2.58, 0.76, -Math.PI * 0.25, false);

// 4. Bathroom Enclosure (X 3.60 -> 4.87, Z 2.665 -> 4.70)
//    Left bathroom wall at X = 3.55 -> 3.67 with door opening at Z 3.25 -> 3.98
addBoxBounds(3.55, 3.67, FL, Y_TOP, 2.665, 3.25, matInnerWall);
addBoxBounds(3.55, 3.67, FL + 2.08, Y_TOP, 3.25, 3.98, matInnerWall);
addBoxBounds(3.55, 3.67, FL, Y_TOP, 3.98, 4.70, matInnerWall);
addInteriorDoor(3.62, 3.96, 0.70, Math.PI * 0.72, true);

// 5. Front Bedroom Top Wall at Z = 4.635 -> 4.765 (X 2.765 -> 4.87)
//    Door opening at X 2.82 -> 3.62, solid wall X 3.62 -> 4.87
addBoxBounds(2.765, 3.62, FL + 2.12, Y_TOP, 4.635, 4.765, matInnerWall);
addBoxBounds(3.62, 4.87, FL, Y_TOP, 4.635, 4.765, matInnerWall);
addInteriorDoor(2.84, 4.72, 0.76, Math.PI * 0.25, false);

// --- C. ICONIC FRONT FACADE (EXACT MATCH TO PHOTO 2 & PHOTO 3 — NO STAIRS!) ---
// 1. Recessed Front Entrance Wall at Z = 6.335 -> 6.465 (X 0.13 -> 2.635)
//    Left wall jamb (0.13 -> 0.85), Door + Side-Window Ensemble (0.85 -> 2.15), Right jamb (2.15 -> 2.635)
addBoxBounds(0.13, 0.85, FL, Y_TOP, 6.335, 6.465, matFacadeWhite);
addBoxBounds(2.15, 2.635, FL, Y_TOP, 6.335, 6.465, matFacadeWhite);
addBoxBounds(0.85, 2.15, FL + 2.52, Y_TOP, 6.335, 6.465, matFacadeWhite);

// Front Door + Side Glass Sidelight + Top Transom (EXACT Photo 2 & Photo 3 design!)
//   Outer aluminum frame around entire unit (X 0.85 -> 2.15, Y FL -> FL+2.52)
const dTop = FL + 2.52;
const dTransomY = FL + 2.14;
addBoxBounds(0.85, 2.15, dTop - 0.05, dTop, 6.35, 6.45, matAlumFrame);
addBoxBounds(0.85, 0.90, FL, dTop, 6.35, 6.45, matAlumFrame);
addBoxBounds(2.10, 2.15, FL, dTop, 6.35, 6.45, matAlumFrame);
addBoxBounds(1.25, 1.30, FL, dTransomY, 6.35, 6.45, matAlumFrame); // vertical divider between sidelight & door
addBoxBounds(0.85, 2.15, dTransomY - 0.04, dTransomY, 6.35, 6.45, matAlumFrame); // transom bar
//   Side glass horizontal bar (matches Photo 2 & 3!)
addBoxBounds(0.85, 1.30, FL + 0.72, FL + 0.76, 6.35, 6.45, matAlumFrame);
//   Sidelight glass + Transom glass
addBoxBounds(0.90, 1.25, FL + 0.04, dTransomY - 0.04, 6.39, 6.41, matGlass, houseGroup, false);
addBoxBounds(0.90, 2.10, dTransomY, dTop - 0.05, 6.39, 6.41, matGlass, houseGroup, false);
//   Warm Light-Oak Front Door Leaf (X 1.30 -> 2.10, Y FL -> dTransomY - 0.04)
//   Engsel di kanan (X 2.10), membuka ke dalam saat mode Ruang tamu.
const frontDoor = new THREE.Group();
frontDoor.position.set(2.10, 0, 6.40);
frontDoor.userData.noBlock = true;
houseGroup.add(frontDoor);
const matDoorHandle = new THREE.MeshStandardMaterial({ color: 0xb4b6b8, metalness: 0.6, roughness: 0.3 });
addBoxBounds(-0.80, 0, FL + 0.01, dTransomY - 0.04, -0.025, 0.025, matWoodDoor, frontDoor);
addBoxBounds(-0.75, -0.64, FL + 1.02, FL + 1.05, 0.02, 0.07, matDoorHandle, frontDoor);
addBoxBounds(-0.75, -0.64, FL + 1.02, FL + 1.05, -0.07, -0.02, matDoorHandle, frontDoor);

// 2. Front Bedroom Protruding Wall at Z = 7.27 -> 7.40 (X 2.635 -> 5.00)
//    Exact ratio from real built photo:
//    - Warm Beige-Taupe Accent Column: X 2.64 -> 3.74 (right edge aligns flush with canopy end 3.74!)
//    - Tall Aluminum Window: X 2.78 -> 3.72 (0.94m wide, 14cm beige pier on left, flush right edge),
//      Y 1.05 -> 2.86 (1.81m tall touching flush under canopy soffit; 1.05m beige wall below -> exact 37:64 ratio!)
//    - Upper horizontal transom at 81% (34cm tall bovenlicht) + left opening casement inner sash frame!
const winX1 = 2.78, winX2 = 3.72, winY1 = 1.05, winY2 = 2.86;
//    Warm beige column below window (X 2.64 -> 3.74, Y 0.00 -> winY1)
addBoxBounds(2.64, 3.74, 0.00, winY1, 7.27, 7.405, matAccentBeige);
//    Left beige pier beside window (X 2.64 -> winX1, Y winY1 -> 2.95) & slim right trim
addBoxBounds(2.64, winX1, winY1, 2.95, 7.27, 7.405, matAccentBeige);
addBoxBounds(winX2, 3.74, winY1, 2.95, 7.27, 7.405, matAccentBeige);
addBoxBounds(2.64, 3.74, winY2, Y_TOP, 7.27, 7.40, matFacadeWhite);
//    Front bedroom tall aluminum window matching real photo!
addAlumWindow(winX1, winX2, winY1, winY2, 7.34, false, 0.52, true, 0.81, true);
//    Right white/grey facade wall (X 3.74 -> 5.00, Y 0.00 -> Y_TOP) with TRUE INWARD-RECESSED vertical tali air at X = 4.35!
addBoxBounds(3.74, 5.00, 0.00, Y_TOP, 7.27, 7.392, matFacadeWhite);
addBoxBounds(4.336, 4.364, 0.00, Y_TOP, 7.391, 7.394, matGroove, houseGroup, false);
addBoxBounds(3.74, 4.336, 0.00, 2.962, 7.392, 7.410, matFacadeWhite);
addBoxBounds(4.364, 5.00, 0.00, 2.962, 7.392, 7.410, matFacadeWhite);

// 3. Horizontal Warm Beige Canopy / Topi-Topi Awning over Recessed Porch & Window (placed in roofGroup so Top Plan shows full terrace!)
addBoxBounds(0.08, 3.74, 2.86, 2.97, 6.38, 7.56, matAccentBeige, roofGroup);
//    3 Recessed Architectural LED Downlights on Terrace Canopy Soffit (Lampu Atap Teras!)
const matDownlightBulb = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
function makeDownlightConeTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "rgba(255, 224, 150, 0.90)");
  g.addColorStop(0.35, "rgba(255, 212, 130, 0.36)");
  g.addColorStop(0.75, "rgba(255, 200, 115, 0.10)");
  g.addColorStop(1.0, "rgba(255, 200, 115, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const matPorchCone = new THREE.MeshBasicMaterial({
  map: makeDownlightConeTexture(), transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide,
});
[
  [0.72, 6.92], // left porch soffit
  [1.82, 6.92], // centered above front oak door
  [3.20, 7.46], // canopy overhang above front bedroom window
].forEach(([lx, lz]) => {
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.014, 16), matAlumFrame);
  bezel.position.set(lx, 2.855, lz);
  roofGroup.add(bezel);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.016, 16), matDownlightBulb);
  bulb.position.set(lx, 2.852, lz);
  roofGroup.add(bulb);
  // Smooth warm downward light beam visible in Sore & Malam mode
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.15, 20, 1, true), matPorchCone);
  cone.position.set(lx, 2.27, lz);
  roofGroup.add(cone);
});
const porchPointLight = new THREE.PointLight(0xffd796, 0.10, 8.0, 1.35);
porchPointLight.position.set(2.05, 2.62, 7.20);
scene.add(porchPointLight);

// ============================================================================
// 3. SCANDINAVIAN FRONT TRIANGLE PARAPET + STRAIGHT MONO-SLOPE ROOF TO BACK
//    The asymmetric triangle is ONLY the front facade wall (gunungan fasad);
//    behind it, the roof slopes straight gently downward toward the back covering FULL house!
// ============================================================================
const PEAK_X = 3.20; // Slightly right-of-center asymmetric Scandinavian gable peak (exact Photo 2!)
const EAVE_Y = Y_TOP; // 3.12m
const PEAK_Y = 5.65;  // Tall modern Scandinavian front parapet peak

// Upper Gable Front Facade Wall ONLY (Z = 7.26 -> 7.41) seated FLUSH at y = 2.95 right on top of the canopy!
function makeGableWallGeometry(zDepth, baseY = 2.95) {
  const shape = new THREE.Shape();
  shape.moveTo(0.00, baseY);
  shape.lineTo(5.00, baseY);
  shape.lineTo(5.00, EAVE_Y + 1.48); // right eave height (4.60m)
  shape.lineTo(PEAK_X, PEAK_Y);
  shape.lineTo(0.00, EAVE_Y + 1.15); // left eave height (4.27m)
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: zDepth, bevelEnabled: false });
}

// Front Triangle Parapet Wall Structural Core (inset 1.8cm to Z = 7.26 -> 7.392 so tali air grooves are genuinely CARVED INWARD!)
const frontGable = new THREE.Mesh(makeGableWallGeometry(0.132, 2.95), matFacadeWhite);
frontGable.position.z = 7.26;
frontGable.castShadow = true;
frontGable.receiveShadow = true;
roofGroup.add(frontGable);

// Helper returning gable top roof Y at any X (0..5.00)
function gableTopYAtX(x) {
  const yLeft = EAVE_Y + 1.15;
  const yRight = EAVE_Y + 1.48;
  return x <= PEAK_X
    ? yLeft + ((PEAK_Y - yLeft) * x) / PEAK_X
    : PEAK_Y + ((yRight - PEAK_Y) * (x - PEAK_X)) / (5.00 - PEAK_X);
}

// Shaded recessed channel backing strictly inside the carved grooves (Z = 7.391 -> 7.394)
[
  { x: 1.40, yBot: 2.962, yTop: gableTopYAtX(1.40) - 0.02 },
  { x: 3.20, yBot: 2.962, yTop: PEAK_Y - 0.02 },
  { x: 4.35, yBot: 2.962, yTop: gableTopYAtX(4.35) - 0.02 },
].forEach(({ x, yBot, yTop }) => {
  addBoxBounds(x - 0.015, x + 0.015, yBot, yTop, 7.391, 7.394, matGroove, roofGroup, false);
});
addBoxBounds(0.12, 4.88, 2.960, 2.982, 7.391, 7.394, matGroove, roofGroup, false);

// 4 Flush Outer White Plaster Gable Slices (Z = 7.392 -> 7.410) creating TRUE 1.8cm INWARD-CARVED tali air grooves!
[[0.00, 1.386], [1.414, 3.186], [3.214, 4.336], [4.364, 5.00]].forEach(([sx1, sx2]) => {
  const sh = new THREE.Shape();
  const yBase = 2.982;
  sh.moveTo(sx1, yBase);
  sh.lineTo(sx2, yBase);
  sh.lineTo(sx2, gableTopYAtX(sx2));
  sh.lineTo(sx1, gableTopYAtX(sx1));
  sh.closePath();
  const slice = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }), matFacadeWhite);
  slice.position.z = 7.392;
  slice.castShadow = true;
  slice.receiveShadow = true;
  roofGroup.add(slice);
});

// Left & Right Framing Pilaster Strips on Front Facade
addBoxBounds(0.00, 0.14, 0.00, EAVE_Y + 1.20, 7.36, 7.48, matTrimGrey, roofGroup);
addBoxBounds(4.86, 5.00, 0.00, EAVE_Y + 1.53, 7.36, 7.48, matTrimGrey, roofGroup);

// Crisp Light-Grey Scandinavian Gable Border Trim ONLY on the front triangular facade wall!
function addFrontGableTrim(xA, yA, xB, yB) {
  const dx = xB - xA, dy = yB - yA;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(len + 0.18, 0.18, 0.24), matTrimGrey);
  trim.position.set((xA + xB) / 2, (yA + yB) / 2 + 0.07, 7.38);
  trim.rotation.z = angle;
  trim.castShadow = true;
  roofGroup.add(trim);
}
addFrontGableTrim(0.00, EAVE_Y + 1.15, PEAK_X, PEAK_Y);
addFrontGableTrim(PEAK_X, PEAK_Y, 5.00, EAVE_Y + 1.48);

// Main Interior Ceiling Slab covering FULL enclosed house (X 0.08 -> 4.92, Z 0.13 -> 7.30)
addBoxBounds(0.08, 4.92, EAVE_Y - 0.06, EAVE_Y, 0.13, 7.30, matInnerWall, roofGroup, false);

// STRAIGHT MONO-SLOPE ROOF SLOPING GENTLY DOWNWARD TO THE BACK (Z 7.28 -> -0.16)
const ROOF_Z_FRONT = 7.28;
const ROOF_Z_BACK  = -0.16;
const ROOF_Y_FRONT = 4.18; // cleanly tucked behind front triangle parapet (left eave 4.27m, peak 5.65m)
const ROOF_Y_BACK  = 3.46; // gentle ~72cm drop straight toward back wall (~9.7% slope!)
const roofRunZ = ROOF_Z_FRONT - ROOF_Z_BACK;
const roofRiseY = ROOF_Y_FRONT - ROOF_Y_BACK;
const roofSlopeLen = Math.hypot(roofRunZ, roofRiseY);
const roofTiltX = -Math.atan2(roofRiseY, roofRunZ); // negative rotX makes -Z (back) slope DOWNWARD!

const mainMonoRoof = new THREE.Group();
mainMonoRoof.position.set(2.50, (ROOF_Y_FRONT + ROOF_Y_BACK) / 2, (ROOF_Z_FRONT + ROOF_Z_BACK) / 2);
mainMonoRoof.rotation.x = roofTiltX;
roofGroup.add(mainMonoRoof);

// Main dark slate metal/genteng deck spanning full 5.00m width
const mainRoofDeck = new THREE.Mesh(new THREE.BoxGeometry(4.94, 0.10, roofSlopeLen), matRoofMetal);
mainRoofDeck.castShadow = true;
mainRoofDeck.receiveShadow = true;
mainMonoRoof.add(mainRoofDeck);

// Crisp corrugated roof sheet seams/ribs running straight front-to-back along the slope!
const matRoofRib = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56, metalness: 0.28 });
for (let i = 0; i < 16; i++) {
  const rx = -2.36 + (i * 4.72) / 15;
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, roofSlopeLen + 0.02), matRoofRib);
  rib.position.set(rx, 0.06, 0);
  mainMonoRoof.add(rib);
}

// Rear Upper Wall closing the back full height flush under the mono-slope roof (Z 0.00 -> T)
addBoxBounds(0.00, 5.00, EAVE_Y, ROOF_Y_BACK + 0.06, 0.00, T, matFacadeWhite, roofGroup);

// Sloped Left & Right Side Parapet Walls matching the mono-slope roof cleanly (no gaps!)
function makeSideParapetWall(xPos, topFrontY, topBackY) {
  const s = new THREE.Shape();
  // Shape in XY where shapeX = Z (0.00 -> 7.28), shapeY = Y (EAVE_Y -> sloped top)
  s.moveTo(0.00, EAVE_Y);
  s.lineTo(7.28, EAVE_Y);
  s.lineTo(7.28, topFrontY);
  s.lineTo(0.00, topBackY);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
  // Rotate so shape's +X maps to world +Z and extrusion depth T maps to world +X
  geo.rotateY(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, matFacadeWhite);
  mesh.position.set(xPos + T, 0, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  roofGroup.add(mesh);
}
makeSideParapetWall(0.00, EAVE_Y + 1.15, ROOF_Y_BACK + 0.14);
makeSideParapetWall(5.00 - T, EAVE_Y + 1.48, ROOF_Y_BACK + 0.14);

// ============================================================================
// 4. INTERIOR FURNITURE & PLANTS (Matching EVERY item in Image 1 Floor Plan!)
// ============================================================================
const matWoodWarm = new THREE.MeshStandardMaterial({ color: 0xb88958, roughness: 0.65 });
const matWoodDark = new THREE.MeshStandardMaterial({ color: 0x7c5736, roughness: 0.7 });
const matBedDark  = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88 });
const matBedSheet = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 });
const matPillow   = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
const matCeramic  = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
const matSteel    = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });

// 4.1 Living Room (X 0.13 -> 2.63, Z 2.66 -> 6.33)
//   Tata letak sesuai denah: sofa kiri, TV kanan, meja makan belakang. Detail di living-room.js
const livingFinish = new THREE.Group();
houseGroup.add(livingFinish);
const livingRoom = buildLivingRoom({
  FL, ceilingY: EAVE_Y - 0.06, safeTexture: canvasToSafeTexture,
  furniture: furnitureGroup, finish: livingFinish, ceiling: roofGroup,
});

// 4.2 Semi-Outdoor Back Kitchen (X 0.13 -> 1.75, Z 1.98 -> 2.53)
addBoxBounds(0.14, 1.72, FL, FL + 0.85, 1.96, 2.52, matCeramic, furnitureGroup); // concrete/tiled counter
//   2-burner stove on left (X 0.25 -> 0.65)
addBoxBounds(0.24, 0.68, FL + 0.85, FL + 0.89, 2.04, 2.44, matAlumFrame, furnitureGroup);
//   Stainless sink basin on right (X 1.05 -> 1.55)
addBoxBounds(1.04, 1.56, FL + 0.85, FL + 0.88, 2.04, 2.44, matSteel, furnitureGroup);

// 4.3 Back Bedroom (X 2.77 -> 4.86, Z 0.14 -> 2.53)
//   Single bed along top wall (Z 0.18 -> 1.08, X 2.90 -> 4.80)
addBoxBounds(2.90, 4.82, FL, FL + 0.28, 0.18, 1.08, matWoodWarm, furnitureGroup);
addBoxBounds(2.94, 4.78, FL + 0.28, FL + 0.48, 0.20, 1.06, matBedDark, furnitureGroup);
addBoxBounds(4.25, 4.78, FL + 0.28, FL + 0.49, 0.20, 1.06, matBedSheet, furnitureGroup);
addBoxBounds(4.46, 4.74, FL + 0.49, FL + 0.60, 0.34, 0.92, matPillow, furnitureGroup);
//   Study desk against right wall (X 4.32 -> 4.84, Z 1.24 -> 1.80)
addBoxBounds(4.32, 4.84, FL + 0.72, FL + 0.76, 1.24, 1.80, matWoodWarm, furnitureGroup);
addBoxBounds(4.34, 4.38, FL, FL + 0.72, 1.26, 1.78, matWoodDark, furnitureGroup);
//   Wardrobe against bottom wall (X 3.65 -> 4.84, Z 2.00 -> 2.50)
addBoxBounds(3.65, 4.84, FL, FL + 2.05, 2.02, 2.52, matWoodWarm, furnitureGroup);

// 4.4 Bathroom (X 3.68 -> 4.86, Z 2.68 -> 4.62)
//   Sink/wastafel at back-right
addBoxBounds(4.28, 4.84, FL + 0.78, FL + 0.86, 2.72, 3.22, matCeramic, furnitureGroup);
//   Sitting toilet at front-right (Z 4.02 -> 4.54)
addBoxBounds(4.56, 4.84, FL, FL + 0.78, 4.08, 4.48, matCeramic, furnitureGroup); // tank
const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.40, 16), matCeramic);
bowl.position.set(4.40, FL + 0.20, 4.28);
furnitureGroup.add(bowl);

// 4.5 Front Master Bedroom (X 2.77 -> 4.86, Z 4.77 -> 7.26)
//   Double bed at front-right (X 2.95 -> 4.82, Z 5.82 -> 7.22)
addBoxBounds(2.92, 4.82, FL, FL + 0.28, 5.82, 7.22, matWoodWarm, furnitureGroup);
addBoxBounds(2.96, 4.78, FL + 0.28, FL + 0.50, 5.85, 7.19, matBedDark, furnitureGroup);
addBoxBounds(4.25, 4.78, FL + 0.28, FL + 0.51, 5.85, 7.19, matBedSheet, furnitureGroup);
addBoxBounds(4.46, 4.74, FL + 0.51, FL + 0.62, 5.98, 6.46, matPillow, furnitureGroup);
addBoxBounds(4.46, 4.74, FL + 0.51, FL + 0.62, 6.56, 7.04, matPillow, furnitureGroup);
//   Wardrobe against top wall (X 3.65 -> 4.84, Z 4.78 -> 5.28)
addBoxBounds(3.65, 4.84, FL, FL + 2.05, 4.78, 5.28, matWoodWarm, furnitureGroup);

// 4.6 Garden Decorative Shrubs & Outdoor Cafe Patio Set (Batu Split + Meja Beton + Kursi Cafe!)
function addGardenPlant(x, z, scale = 1.0, baseY = 0.08, withPot = false) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  let stemOffset = 0;
  if (withPot) {
    const potH = 0.32 * scale;
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.14 * scale, potH, 16),
      matCafeConcrete
    );
    pot.position.y = potH / 2;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);
    const soilDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 0.02, 14), matSoil);
    soilDisk.position.y = potH - 0.01;
    g.add(soilDisk);
    stemOffset = potH - 0.04;
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.045 * scale, 0.42 * scale, 8), matWoodDark);
  trunk.position.y = stemOffset + 0.21 * scale;
  g.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b29, roughness: 0.78 });
  [[0, 0.52, 0, 0.28], [-0.18, 0.44, 0.12, 0.20], [0.18, 0.45, -0.1, 0.21], [0.05, 0.46, 0.18, 0.19]].forEach(([px, py, pz, r]) => {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMat);
    s.position.set(px * scale, stemOffset + py * scale, pz * scale);
    s.castShadow = true;
    g.add(s);
  });
  outdoorTableGroup.add(g);
}
// Front cafe garden corner concrete planters (100% free of gate rails!)
addGardenPlant(0.44, 11.46, 0.82, 0.078, true);
addGardenPlant(0.44, 8.98, 0.64, 0.078, true);

// Outdoor Cafe Built-In Rectangular Concrete Table (Meja Beton Kotak Nempel Tembok Kiri!) + 2 Outdoor Cafe Chairs
function addOutdoorCafeSet(baseY = 0.078) {
  const matConcreteDark = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.84 });
  const matTerra        = new THREE.MeshStandardMaterial({ color: 0xc26d4a, roughness: 0.82 });

  // 1) Monolithic Built-In Rectangular Concrete Table flush against left wall (X 0.12 -> 0.78, Z 9.62 -> 10.94, H 0.72m)
  const tblX1 = 0.12, tblX2 = 0.78;   // 66cm wide from left wall
  const tblZ1 = 9.62, tblZ2 = 10.94;  // 1.32m long
  const tblTopY = baseY + 0.72;       // 72cm above batu split
  const slabT = 0.075;                // clean 7.5cm thick cast-concrete slab

  // Main rectangular cast-concrete tabletop flush against X = 0.12
  addBoxBounds(tblX1, tblX2, tblTopY - slabT, tblTopY, tblZ1, tblZ2, matCafeConcrete, outdoorTableGroup);
  // Subtle recessed underside shadow beam along the wall
  addBoxBounds(tblX1, tblX1 + 0.12, tblTopY - slabT - 0.08, tblTopY - slabT, tblZ1 + 0.06, tblZ2 - 0.06, matConcreteDark, outdoorTableGroup);
  // Two monolithic cast-concrete end-panel legs flush against left wall (clean industrial cafe U-shape!)
  addBoxBounds(tblX1, tblX2 - 0.03, baseY, tblTopY - slabT, tblZ1 + 0.03, tblZ1 + 0.11, matConcreteDark, outdoorTableGroup);
  addBoxBounds(tblX1, tblX2 - 0.03, baseY, tblTopY - slabT, tblZ2 - 0.11, tblZ2 - 0.03, matConcreteDark, outdoorTableGroup);

  // Subtle cafe props on the rectangular concrete tabletop: 2 coffee cups + mini terracotta succulent pot
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.075, 12), matCeramic);
  cup1.position.set(0.56, tblTopY + 0.038, 9.98); cup1.castShadow = true; outdoorTableGroup.add(cup1);
  const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.075, 12), matCeramic);
  cup2.position.set(0.54, tblTopY + 0.038, 10.62); cup2.castShadow = true; outdoorTableGroup.add(cup2);
  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.075, 12), matTerra);
  miniPot.position.set(0.38, tblTopY + 0.038, 10.28); miniPot.castShadow = true; outdoorTableGroup.add(miniPot);
  const miniSucc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.050, 0), new THREE.MeshStandardMaterial({ color: 0x3f8f47, roughness: 0.78 }));
  miniSucc.position.set(0.38, tblTopY + 0.098, 10.28); outdoorTableGroup.add(miniSucc);

  // 2) Minimalist Outdoor Cafe Chair builder (matte-black iron frame + warm wood slats + armrests)
  function addCafeChair(x, z, rotY) {
    const ch = new THREE.Group();
    ch.position.set(x, baseY, z);
    ch.rotation.y = rotY;
    const addB = (w, h, d, px, py, pz, mat, rx = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(px, py, pz);
      m.rotation.x = rx;
      m.castShadow = true;
      m.receiveShadow = true;
      ch.add(m);
    };
    const legT = 0.024, seatY = 0.44;
    // 4 slim matte-black metal legs
    [[-0.21, -0.20], [0.21, -0.20], [-0.21, 0.20], [0.21, 0.20]].forEach(([lx, lz]) => {
      addB(legT, seatY, legT, lx, seatY / 2, lz, matAlumFrame);
    });
    // Under-seat perimeter frame & side stretchers
    addB(0.44, 0.024, 0.024, 0, seatY - 0.012,  0.20, matAlumFrame);
    addB(0.44, 0.024, 0.024, 0, seatY - 0.012, -0.20, matAlumFrame);
    addB(0.024, 0.024, 0.42, -0.21, seatY - 0.012, 0, matAlumFrame);
    addB(0.024, 0.024, 0.42,  0.21, seatY - 0.012, 0, matAlumFrame);
    addB(0.020, 0.020, 0.40, -0.21, 0.16, 0, matAlumFrame);
    addB(0.020, 0.020, 0.40,  0.21, 0.16, 0, matAlumFrame);
    // 4 warm outdoor wood seat slats
    [-0.145, -0.05, 0.045, 0.14].forEach((sz) => {
      addB(0.40, 0.022, 0.072, 0, seatY + 0.012, sz, matWoodWarm);
    });
    // Backrest uprights (slightly reclined backward at -Z)
    addB(legT, 0.38, legT, -0.21, seatY + 0.18, -0.225, matAlumFrame, -0.14);
    addB(legT, 0.38, legT,  0.21, seatY + 0.18, -0.225, matAlumFrame, -0.14);
    // 3 warm outdoor wood backrest slats
    [0.61, 0.70, 0.79].forEach((by, idx) => {
      addB(0.41, 0.058, 0.020, 0, by, -0.215 - idx * 0.014, matWoodWarm, -0.14);
    });
    // Sleek black armrests
    [-0.21, 0.21].forEach((ax) => {
      addB(0.022, 0.18, 0.022, ax, seatY + 0.09, 0.17, matAlumFrame);
      addB(0.032, 0.022, 0.40, ax, seatY + 0.185, -0.02, matAlumFrame);
    });
    outdoorTableGroup.add(ch);
  }

  // 2 outdoor cafe chairs placed neatly along the open side of the wall-mounted rectangular concrete table
  addCafeChair(1.16,  9.98, -Math.PI / 2 + 0.12);
  addCafeChair(1.16, 10.62, -Math.PI / 2 - 0.10);
}
addOutdoorCafeSet(0.078);

// 4.7 Architectural Scale Human Figure (Exact 1.70m tall standing on carport near 1.00m wall!)
function addScalePerson(x, z, rotY = -0.22) {
  const p = new THREE.Group();
  p.position.set(x, 0.03, z); // stands directly on carport slab top (Y = 0.03)
  p.rotation.y = rotY;

  const matSkin  = new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.72 });
  const matHair  = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.85 });
  const matShirt = new THREE.MeshStandardMaterial({ color: 0x334e68, roughness: 0.82 }); // clean slate-navy casual shirt
  const matPants = new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.88 }); // dark charcoal chinos
  const matShoe  = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.60 }); // white sneakers

  const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };

  // Shoes (Y: 0.00 -> 0.08)
  addPart(new THREE.BoxGeometry(0.10, 0.08, 0.24), matShoe, -0.105, 0.04, 0.03);
  addPart(new THREE.BoxGeometry(0.10, 0.08, 0.24), matShoe,  0.105, 0.04, -0.01);

  // Legs (Y: 0.08 -> 0.86)
  addPart(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12), matPants, -0.10, 0.47, 0.01, 0.03, 0, 0);
  addPart(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12), matPants,  0.10, 0.47, -0.02, -0.03, 0, 0);

  // Pelvis / Waist (Y: 0.82 -> 0.94)
  addPart(new THREE.BoxGeometry(0.32, 0.14, 0.19), matPants, 0, 0.88, 0);

  // Torso / Casual Shirt (Y: 0.92 -> 1.41)
  addPart(new THREE.BoxGeometry(0.37, 0.49, 0.21), matShirt, 0, 1.165, 0);
  // Rounded shoulders
  addPart(new THREE.SphereGeometry(0.082, 12, 10), matShirt, -0.20, 1.35, 0);
  addPart(new THREE.SphereGeometry(0.082, 12, 10), matShirt,  0.20, 1.35, 0);

  // Upper arms (short sleeves) + forearms + hands (relaxed pose)
  addPart(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 10), matShirt, -0.23, 1.24, 0.00, 0, 0, 0.08);
  addPart(new THREE.CylinderGeometry(0.044, 0.036, 0.34, 10), matSkin,  -0.25, 0.97, 0.02, -0.06, 0, 0.04);
  addPart(new THREE.SphereGeometry(0.040, 10, 8), matSkin,              -0.255, 0.79, 0.035);

  addPart(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 10), matShirt,  0.23, 1.24, 0.00, 0, 0, -0.08);
  addPart(new THREE.CylinderGeometry(0.044, 0.036, 0.34, 10), matSkin,   0.25, 0.97, 0.02, -0.06, 0, -0.04);
  addPart(new THREE.SphereGeometry(0.040, 10, 8), matSkin,               0.255, 0.79, 0.035);

  // Neck (Y: 1.41 -> 1.48)
  addPart(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10), matSkin, 0, 1.445, 0);

  // Head (Y: 1.47 -> 1.69, hair crown reaches exact 1.70m!)
  const head = addPart(new THREE.SphereGeometry(0.105, 16, 14), matSkin, 0, 1.58, 0.01);
  head.scale.set(0.92, 1.08, 0.98);
  // Neat dark hair cap
  const hair = addPart(new THREE.SphereGeometry(0.108, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair, 0, 1.595, -0.005, -0.18, 0, 0);
  hair.scale.set(0.95, 1.04, 1.02);

  furnitureGroup.add(p);
}
addScalePerson(2.48, 11.44, -0.32); // 1.70m person standing cleanly beside taupe pillar & S-Presso carport!

// 4.8 Suzuki S-Presso 1:1 Scale Model (Parked in 2.65 x 4.60 m Carport — Lazy Async GLB!)
//   Clear carport span: X 2.35 -> 4.88 (center 3.615), Z 7.40 -> 12.00 (gate at 12.10), slab top Y = 0.03
//   S-Presso 1:1 footprint: 1.52m body (1.776m w/ mirrors) x 3.565m length -> parked at (3.72, 0.03, 9.65)
//   Clearances: ~47cm rear to front bedroom wall, ~57cm front to gate, ~48cm left walkway, ~27cm right mirror!
carGroup.position.set(3.72, 0.03, 9.65);

// Soft radial ambient-occlusion contact shadow directly under tires (CPU-RAM DataTexture -> Android safe!)
function makeCarContactShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 256);
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(1, 2.0);
  const g = ctx.createRadialGradient(0, 0, 14, 0, 0, 56);
  g.addColorStop(0.0, "rgba(10, 15, 28, 0.62)");
  g.addColorStop(0.58, "rgba(10, 15, 28, 0.36)");
  g.addColorStop(0.84, "rgba(10, 15, 28, 0.10)");
  g.addColorStop(1.0, "rgba(10, 15, 28, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(-64, -64, 128, 128);
  ctx.restore();
  return canvasToSafeTexture(c);
}
const carAoShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.92, 3.82),
  new THREE.MeshBasicMaterial({ map: makeCarContactShadowTexture(), transparent: true, depthWrite: false })
);
carAoShadow.rotation.x = -Math.PI / 2;
carAoShadow.position.set(0, 0.005, 0);
carGroup.add(carAoShadow);

let carHlMat = null;
let carTlMat = null;
let carFallbackCtrl = null;
window.__CAR_LOADED__ = false;

function syncCarMood(mood) {
  if (carHlMat) {
    if (mood === "night") {
      carHlMat.emissive.setHex(0xfff4d6);
      carHlMat.emissiveIntensity = 1.65;
    } else if (mood === "sunset") {
      carHlMat.emissive.setHex(0xfff4d6);
      carHlMat.emissiveIntensity = 0.65;
    } else {
      carHlMat.emissive.setHex(0xfff4d6);
      carHlMat.emissiveIntensity = 0.08;
    }
  }
  if (carTlMat) {
    if (mood === "night") {
      carTlMat.emissive.setHex(0xef4444);
      carTlMat.emissiveIntensity = 1.55;
    } else if (mood === "sunset") {
      carTlMat.emissive.setHex(0xdc2626);
      carTlMat.emissiveIntensity = 0.65;
    } else {
      carTlMat.emissive.setHex(0xdc2626);
      carTlMat.emissiveIntensity = 0.14;
    }
  }
  if (carFallbackCtrl && typeof carFallbackCtrl.setLights === "function") {
    carFallbackCtrl.setLights(mood === "night" || mood === "sunset");
  }
}

function attachFallbackCar() {
  if (carGroup.userData.loaded) return;
  carGroup.userData.loaded = true;
  const fallback = createSuzukiSPresso({ color: 0xe65b19, lightsOn: currentMood === "night" });
  carFallbackCtrl = fallback.userData;
  carGroup.add(fallback);
  syncCarMood(currentMood);
  window.__CAR_LOADED__ = true;
  window.__CAR_SOURCE__ = "procedural-fallback";
  renderer.render(scene, camera);
}

function loadSPressoGLB() {
  const gltfLoader = new GLTFLoader();
  const onLoaded = (gltf, srcLabel) => {
    if (carGroup.userData.loaded) return;
    carGroup.userData.loaded = true;
    const model = gltf.scene;
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const m = obj.material;
      if (m) {
        if (m.name === "spresso_hl" || obj.name === "spresso_hl") carHlMat = m;
        if (m.name === "spresso_tl" || obj.name === "spresso_tl") carTlMat = m;
      }
    });
    carGroup.add(model);
    syncCarMood(currentMood);
    window.__CAR_LOADED__ = true;
    window.__CAR_SOURCE__ = srcLabel;
    renderer.render(scene, camera);
  };
  const loadRemote = () => {
    gltfLoader.load(
      "https://dkosonglima.vercel.app/spresso.glb",
      (gltf) => onLoaded(gltf, "remote:spresso.glb"),
      undefined,
      () => attachFallbackCar()
    );
  };
  if (!window.location.protocol.startsWith("http")) {
    loadRemote();
    return;
  }
  gltfLoader.load(
    "./spresso.glb",
    (gltf) => onLoaded(gltf, "spresso.glb"),
    undefined,
    () => loadRemote()
  );
}

// ============================================================================
// 5. 3D ARCHITECTURAL DIMENSION GUIDES (Exact Meters from Floor Plan!)
// ============================================================================
// Label berukuran tetap di layar (px), jadi tetap terbaca di HP sejauh apa pun kameranya.
const dimLabels = [];
function drawLabel(l) {
  const H = 72, PAD = 14;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const font = '600 50px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(l.text).width) + PAD * 2;
  c.height = H;
  ctx.fillStyle = l.accent ? "#ffd21f" : "#ffffff";
  ctx.fillRect(0, 0, c.width, H);
  ctx.strokeStyle = "#17181a";
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, c.width, H);
  ctx.fillStyle = "#17181a";
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(l.text, c.width / 2, H / 2 + 3);
  l.sprite.material.map?.dispose();
  l.sprite.material.map = canvasToSafeTexture(c);
  l.sprite.material.needsUpdate = true;
  l.ratio = c.width / H;
}
function makeLabelSprite(text, accent) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ sizeAttenuation: false, depthTest: false, toneMapped: false, fog: false }));
  sprite.renderOrder = 10;
  const l = { sprite, accent, text: text.replace(/(\d)\.(\d)/g, "$1,$2"), ratio: 3 };
  drawLabel(l);
  dimLabels.push(l);
  return sprite;
}

let labelPx = 21;
function sizeLabels(w, h) {
  labelPx = w < 768 ? 21 : 25;
  const k = (2 * labelPx * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
  dimLabels.forEach((l) => l.sprite.scale.set(k * l.ratio, k, 1));
  labelCamKey = "";
}

// Label yang bertabrakan digeser ke atas/bawah; kalau tetap tidak muat, disembunyikan sampai kamera mendekat.
let labelCamKey = "";
const _lp = new THREE.Vector3();
function layoutLabels() {
  if (!dimensionGroup.visible) return;
  const key = currentWorkMode + camera.position.toArray().concat(camera.quaternion.toArray()).map((v) => v.toFixed(3)).join();
  if (key === labelCamKey) return;
  labelCamKey = key;
  const { w, h } = getSize();
  camera.updateMatrixWorld();
  const placed = [];
  dimLabels.forEach((l) => {
    if (!l.sprite.parent.visible) return;
    l.sprite.getWorldPosition(_lp).project(camera);
    l.sprite.visible = _lp.z < 1;
    if (_lp.z >= 1) return; // di belakang kamera
    const x = ((_lp.x + 1) / 2) * w;
    const y = ((1 - _lp.y) / 2) * h;
    const hw = (labelPx * l.ratio) / 2;
    const fit = [0, -1.1, 1.1].find((s) => {
      const cy = y + s * labelPx;
      return placed.every((p) => Math.abs(p.x - x) >= p.hw + hw + 1 || Math.abs(p.y - cy) >= labelPx + 1);
    });
    l.sprite.visible = fit !== undefined;
    if (fit === undefined) return;
    l.sprite.center.set(0.5, 0.5 + fit);
    placed.push({ x, y: y + fit * labelPx, hw });
  });
}

const dimLineMat = new THREE.LineBasicMaterial({ color: 0x17181a });
const dimAccentMat = new THREE.LineBasicMaterial({ color: 0xc21f1f });

function addDimLine(x1, z1, x2, z2, label, y = 0.08, opts = {}) {
  const { accent = false, labelYOffset = 0.22, group = dimensionGroup } = opts;
  const mat = accent ? dimAccentMat : dimLineMat;
  const pts = [new THREE.Vector3(x1, y, z1), new THREE.Vector3(x2, y, z2)];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  const isHoriz = Math.abs(z1 - z2) < 0.01;
  const tk = accent ? 0.08 : 0.14;
  [[x1, z1], [x2, z2]].forEach(([px, pz]) => {
    const tpts = isHoriz
      ? [new THREE.Vector3(px, y, pz - tk), new THREE.Vector3(px, y, pz + tk)]
      : [new THREE.Vector3(px - tk, y, pz), new THREE.Vector3(px + tk, y, pz)];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tpts), mat));
  });
  const sp = makeLabelSprite(label, accent);
  sp.position.set((x1 + x2) / 2, y + labelYOffset, (z1 + z2) / 2);
  group.add(sp);
}

function addVertDimLine(x, z, y1, y2, label, labelOffsetX = -0.34, group = dimensionGroup) {
  const pts = [new THREE.Vector3(x, y1, z), new THREE.Vector3(x, y2, z)];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimAccentMat));
  const tk = 0.08;
  [y1, y2].forEach((py) => {
    const tpts = [new THREE.Vector3(x - tk, py, z), new THREE.Vector3(x + tk, py, z)];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tpts), dimAccentMat));
  });
  const sp = makeLabelSprite(label, true);
  sp.position.set(x + labelOffsetX, (y1 + y2) / 2, z);
  group.add(sp);
}

// 4 Job-Specific Dimension Sub-Groups (strictly synced to visible element only — ZERO dimensions on Full House!)
const dimWallGroup   = new THREE.Group();
const dimTableGroup  = new THREE.Group();
const dimGateGroup   = new THREE.Group();
const dimCanopyGroup = new THREE.Group();
const dimLivingGroup = new THREE.Group();
dimensionGroup.add(dimWallGroup, dimTableGroup, dimGateGroup, dimCanopyGroup, dimLivingGroup);

// --- A. DIMENSI TEMBOK DEPAN SAJA (dimWallGroup — tanpa ukuran meja/pagar/kanopi!) ---
addVertDimLine(0.06, 12.06, 0.00, 1.00, "T 1.00 m", 0.36, dimWallGroup);
addVertDimLine(4.94, 12.06, 0.00, 1.00, "T 1.00 m", -0.36, dimWallGroup);
// Tali air panels (62 · 62 · 61 cm) & taupe pillar (50 cm) along top of 2.35m front wall
addDimLine(0.00, 12.02, 0.62, 12.02, "62 cm", 1.15, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(0.62, 12.02, 1.24, 12.02, "62 cm", 1.15, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(1.24, 12.02, 1.85, 12.02, "61 cm", 1.15, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(1.85, 12.02, 2.35, 12.02, "50 cm", 1.15, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(0.00, 10.25, 0.12, 10.25, "12 cm", 1.14, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
// Front widths
addDimLine(0.00, 12.48, 1.85, 12.48, "1.85 m", 0.06, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(1.85, 12.48, 2.35, 12.48, "0.50 m", 0.06, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(2.35, 12.48, 4.88, 12.48, "2.53 m", 0.06, { accent: true, labelYOffset: 0.14, group: dimWallGroup });
addDimLine(0.00, 13.50, 2.35, 13.50, "2.35 m", 0.04, { labelYOffset: 0.08, group: dimWallGroup });
addDimLine(2.35, 13.50, 5.00, 13.50, "2.65 m", 0.04, { labelYOffset: 0.08, group: dimWallGroup });
addDimLine(0.00, 14.45, 5.00, 14.45, "5.00 m", 0.04, { labelYOffset: 0.08, group: dimWallGroup });
// Left & right side walls
addDimLine(-0.42, 7.40, -0.42, 12.00, "4.60 m", 0.08, { group: dimWallGroup });
addDimLine(5.42, 7.40, 5.42, 12.00, "4.60 m", 0.08, { group: dimWallGroup });

// --- B. DIMENSI MEJA OUTDOOR SAJA (dimTableGroup — terpisah dari tembok!) ---
// Panjang meja (1.32m), lebar dari tembok kiri (66cm), tinggi meja (72cm), jarak depan (94cm) & belakang (99cm)
addDimLine(0.84, 9.62, 0.84, 10.94, "1.32 m", 0.84, { accent: true, labelYOffset: 0.14, group: dimTableGroup });
addDimLine(0.12, 9.52, 0.78, 9.52, "66 cm", 0.84, { accent: true, labelYOffset: 0.14, group: dimTableGroup });
addVertDimLine(0.82, 10.96, 0.078, 0.798, "T 72 cm", 0.40, dimTableGroup);
addDimLine(0.50, 10.94, 0.50, 11.88, "94 cm", 0.42, { labelYOffset: 0.12, group: dimTableGroup });
addDimLine(0.50, 8.63, 0.50, 9.62, "99 cm", 0.42, { labelYOffset: 0.12, group: dimTableGroup });

// --- C. DIMENSI PAGAR DEPAN SAJA (dimGateGroup — hanya ukuran pagar & rel!) ---
addVertDimLine(4.94, 12.16, 0.05, 1.25, "T 1.20 m", -0.38, dimGateGroup);
addDimLine(2.34, 12.50, 4.00, 12.50, "1.66 m", 0.06, { accent: true, labelYOffset: 0.14, group: dimGateGroup });
addDimLine(4.00, 12.50, 4.86, 12.50, "0.86 m", 0.06, { accent: true, labelYOffset: 0.14, group: dimGateGroup });
addDimLine(2.34, 13.38, 4.86, 13.38, "2.53 m", 0.04, { labelYOffset: 0.08, group: dimGateGroup });
addDimLine(0.55, 14.22, 4.05, 14.22, "Rel 3.50 m", 0.04, { accent: true, labelYOffset: 0.08, group: dimGateGroup });

// --- D. DIMENSI KANOPI ALDERON RS SAJA (dimCanopyGroup) ---
addDimLine(0.04, 12.06, 4.96, 12.06, "L 4.92 m", 2.82, { accent: true, labelYOffset: 0.22, group: dimCanopyGroup });
addDimLine(5.22, 7.42, 5.22, 12.00, "P 4.58 m", 2.86, { accent: true, labelYOffset: 0.22, group: dimCanopyGroup });
addVertDimLine(5.16, 7.46, 0.00, 3.05, "T 3.05 m", 0.42, dimCanopyGroup);
addVertDimLine(5.16, 11.96, 0.00, 2.66, "T 2.66 m", 0.42, dimCanopyGroup);
addVertDimLine(-0.14, 11.92, 1.04, 2.67, "Tiang 1.63", -0.44, dimCanopyGroup);
addDimLine(1.28, 9.72, 2.50, 9.72, "Kaso 1.22", 2.54, { labelYOffset: -0.14, group: dimCanopyGroup });

// --- E. DIMENSI RUANG TAMU (mati saat dibuka, nyalakan lewat Lapisan) ---
addDimLine(0.13, 3.76, 2.635, 3.76, "2.50 m", 0.16, { accent: true, labelYOffset: 0.05, group: dimLivingGroup });
addDimLine(2.22, 2.665, 2.22, 6.335, "3.67 m", 0.16, { accent: true, labelYOffset: 0.05, group: dimLivingGroup });
addDimLine(1.02, 3.95, 1.02, 5.80, "Sofa 1.85", 0.60, { labelYOffset: 0.05, group: dimLivingGroup });
addDimLine(2.25, 4.78, 2.25, 6.18, "Rak 1.40", 0.66, { labelYOffset: 0.05, group: dimLivingGroup });
addDimLine(0.32, 3.38, 1.42, 3.38, "Meja 1.10", 0.88, { labelYOffset: 0.05, group: dimLivingGroup });
addVertDimLine(2.56, 4.60, FL, 3.06, "T 2.94 m", 0, dimLivingGroup);

dimensionGroup.visible = false;

// ============================================================================
// 6. INTERACTIVE CAMERA PRESETS, PATOKAN TUKANG WORK MODES, DEEP LINKS & UI
// ============================================================================
// `pos`/`target` menentukan arah pandang; `box` [x1,y1,z1,x2,y2,z2] adalah bagian yang wajib terlihat utuh.
const PRESETS = {
  front:        { pos: [2.50, 2.35, 20.6], target: [2.50, 1.95, 7.00], box: [-0.1, 0, 7.4, 5.1, 5.65, 12.1], roof: true },
  iso:          { pos: [12.4, 9.6, 19.8],  target: [2.50, 1.40, 6.80], box: [0, 0, 1.5, 5, 4.9, 12.2], roof: true },
  cutaway:      { pos: [-5.5, 9.8, 14.5],  target: [2.50, 0.80, 5.60], box: [0, 0, 0, 5, 3, 12], roof: false },
  top:          { pos: [2.50, 22.8, 6.02], target: [2.50, 0.00, 6.00], box: [0, 0, 0, 5, 3.1, 12], roof: false },
  back:         { pos: [-2.6, 4.6, -7.8],  target: [2.20, 2.00, 2.20], box: [0, 0, 0, 5, 4.6, 6], roof: true },
  wall_front:   { pos: [2.45, 5.20, 19.5], target: [2.45, 0.85, 11.40], box: [-0.45, 0, 11, 5.45, 1.5, 14.45], roof: true },
  wall_side:    { pos: [6.40, 3.60, 15.8], target: [1.20, 0.70, 10.20], box: [-0.5, 0, 7.4, 5.5, 1.2, 13.6], roof: true },
  table_iso:    { pos: [3.30, 3.40, 9.20], target: [0.68, 0.56, 10.28], box: [0, 0, 8.6, 1.5, 1.1, 11.9], roof: true },
  table_side:   { pos: [3.35, 1.12, 10.3], target: [0.48, 0.48, 10.30], box: [0, 0, 8.6, 1.2, 1.1, 11.9], roof: true },
  gate_front:   { pos: [2.55, 3.60, 20.4], target: [2.55, 0.85, 11.60], box: [0.2, 0, 12.1, 5.2, 1.4, 14.2], roof: true },
  canopy_top:   { pos: [10.4, 6.8, 17.6],  target: [2.50, 2.05, 9.60],  box: [-0.5, 0, 7.4, 5.6, 3.1, 12.1], roof: true },
  canopy_under: { pos: [2.55, 1.42, 16.4], target: [2.50, 2.72, 9.30],  box: [-0.55, 0.6, 8.5, 5.7, 3.1, 12.0], roof: true, low: true },
  // Ruang tamu. `walk`: berdiri di `at` [x, z] setinggi mata, menghadap `look`.
  live_door:    { walk: true, at: [1.62, 6.02], look: [1.12, 0.95, 3.30], roof: true },
  live_tv:      { walk: true, at: [0.70, 4.88], eyeH: 1.12, look: [2.60, 1.12, 5.36], roof: true },
  live_dine:    { walk: true, at: [1.92, 3.02], look: [0.95, 0.85, 5.55], roof: true },
  live_top:     { pos: [2.30, 10.4, 6.90], target: [1.38, 0.40, 4.50], box: [0.13, 0.12, 2.6, 2.7, 1.8, 6.4], roof: false },
};
const WALK_START = { at: [1.68, 8.10], look: [1.62, 1.45, 5.00] };

const HOUSE_VIEWS = [["front", "Rumah depan"], ["iso", "Serong"], ["cutaway", "Interior"], ["top", "Denah"], ["back", "Belakang"]];
const MODE_VIEWS = {
  wall:   [["wall_front", "Tembok depan"], ["wall_side", "Tembok samping"]],
  table:  [["table_iso", "Meja serong"], ["table_side", "Meja samping"]],
  gate:   [["gate_front", "Pagar depan"]],
  canopy: [["canopy_top", "Kanopi atas"], ["canopy_under", "Rangka bawah"]],
  living: [["live_door", "Dari pintu"], ["live_tv", "Duduk di sofa"], ["live_dine", "Meja makan"], ["live_top", "Dari atas"]],
  all:    [],
};

const MODE_SLUGS = {
  wall:   "tembok",
  table:  "meja",
  gate:   "pagar",
  canopy: "kanopi",
  living: "ruang-tamu",
  all:    "lengkap",
};
const SLUG_TO_MODE = {
  tembok: "wall",   wall: "wall",
  meja: "table",    table: "table",   cafe: "table",
  pagar: "gate",    gate: "gate",
  kanopi: "canopy", canopy: "canopy",
  "ruang-tamu": "living", tamu: "living", living: "living",
  lengkap: "all",   rumah: "all",     full: "all",    all: "all",
};

// Baris ukuran: [nama, nilai utama, catatan]
const WORK_SPECS = {
  wall: {
    name: "Tembok depan",
    rows: [
      ["Tinggi tembok", "1,00 m", "Ditambah topi/kopping abu 4 cm"],
      ["Tebal tembok", "12 cm", "Hebel 10 cm + plester aci"],
      ["Plint bawah", "10 cm", "Abu tua, anti cipratan air"],
      ["Tembok depan taman", "2,35 m", "Putih 1,85 m + pilar taupe 50 cm (maju 2 cm)"],
      ["Jarak tali air depan", "62 · 62 · 61 cm", "3 bidang. Samping kiri dan kanan polos"],
      ["Panjang samping kiri/kanan", "4,60 m", "Dari muka rumah ke depan"],
      ["Bukaan carport", "2,65 m", "As ke as. Bersih antar muka tembok 2,53 m"],
      ["Taman batu split", "3,45 × 2,35 m", "Asli penuh. Lis penahan tinggi 9 cm, tebal 8 cm"],
      ["Titik lampu tempel", "Tinggi 62 cm", "1 pilar depan, 2 dinding kiri, 1 dalam depan"],
    ],
  },
  table: {
    name: "Meja outdoor",
    rows: [
      ["Panjang meja", "1,32 m", "Sejajar tembok kiri"],
      ["Lebar meja", "66 cm", "Dari muka dalam tembok kiri ke arah taman"],
      ["Tinggi total meja", "72 cm", "Dari permukaan batu split (top table Y = 80 cm)"],
      ["Tebal top cor", "7,5 cm", "Beton ekspos aci halus + balok bawah nempel tembok 8 cm"],
      ["Kaki beton U-shape", "8 × 63 cm", "2 kaki plat cor di ujung meja (tebal × lebar)"],
      ["Jarak dari tembok depan", "94 cm", "Cukup untuk pot sudut dan sirkulasi kaki"],
      ["Jarak dari lis belakang", "99 cm", "Lalu-lalang dari teras dan pijakan batu"],
      ["Posisi meja", "Nempel tembok kiri", "Kotak minimalis, mulai X = 12 cm"],
      ["Kursi dan lampu", "2 kursi, 2 lampu", "Kursi cafe besi hitam + kayu oak. Lampu dinding kiri tepat mengapit meja"],
    ],
  },
  gate: {
    name: "Pagar depan",
    rows: [
      ["Tinggi daun pagar", "1,20 m", "Jarak bawah 4,5 cm untuk roda dan rel"],
      ["Daun sliding kiri", "1,66 m", "Geser penuh ke depan tembok taman 2,35 m"],
      ["Pintu swing kanan", "0,86 m", "Engsel kanan, buka ke depan (±94°)"],
      ["Total bukaan pagar", "2,53 m", "Bersih, antara pilar taupe dan tiang engsel kanan"],
      ["Panjang rel depan", "3,50 m", "Besi siku/behel, ±10 cm di depan muka tembok"],
      ["Sistem pagar", "1 rel di depan", "Rel tunggal, bukan rel double. Taman bersih"],
      ["Rangka dan isian", "Hollow 4 × 4 cm", "Hitam doff + 7 bilah woodplank horizontal"],
      ["Ukuran bilah", "12,2 cm", "Celah antar bilah ±2,6 cm, warna oak"],
      ["Handle dan guide", "Handle 30 cm", "Vertikal, tinggi 72 cm. Guide atas di sudut pilar taupe"],
    ],
  },
  canopy: {
    name: "Kanopi Alderon RS",
    rows: [
      ["Ukuran total", "4,92 × 4,58 m", "Lebar × panjang ke depan, tanpa tiang tengah"],
      ["Tinggi belakang", "3,05 m", "Menempel tepat di atas topi-topi teras (2,97 m) agar tidak terhalang"],
      ["Tinggi depan", "2,66 m", "Turun 39 cm (~8,5%)"],
      ["Atap", "Alderon RS putih", "1 lapis, rangka ekspos, tanpa plafon/gypsum"],
      ["Tiang depan", "8 × 8 cm", "Hollow, tinggi 1,63 m, di atas tembok samping"],
      ["Tiang belakang", "6 × 6 cm", "Hollow, tinggi 2,00 m, di atas tembok samping. Total 4 tiang"],
      ["Balok keliling", "5 × 9 cm"],
      ["Kaso memanjang", "3 buah, 4 × 8 cm", "Jarak 1,22 m"],
      ["Reng melintang", "6 buah, 4 × 4 cm", "Jarak ±76 cm. Talang depan hitam doff"],
      ["Titik lampu kanopi", "2 gantung, 4 spot", "Lampu gantung cafe tinggi 2,38 m, spot tempel rangka carport"],
    ],
  },
  living: {
    name: "Ruang tamu",
    rows: [
      ["Ukuran ruang", "2,50 × 3,67 m", "Bersih antar dinding, termasuk area makan"],
      ["Tinggi plafon", "2,94 m", "Usulan: tepi turun 14 cm selebar 28 cm, LED tersembunyi"],
      ["Panel dinding TV", "1,63 m", "Usulan: kisi kayu oak, 30 bilah 34 mm, jarak as 55 mm"],
      ["Rak TV gantung", "1,40 × 0,32 m", "Bawah rak 24 cm dari lantai, tinggi rak 28 cm"],
      ["TV", "50 inci", "Tepi bawah 78 cm dari lantai"],
      ["Sofa", "1,85 × 0,82 m", "Nempel dinding kiri, tinggi duduk 43 cm"],
      ["Meja makan", "1,10 × 0,60 m", "Tinggi 75 cm, 2 kursi"],
      ["Cat dinding sofa", "Taupe, tinggi 1,15 m", "Senada kolom fasad. Ambang oak untuk bingkai, putih di atasnya"],
      ["Lantai", "Motif kayu oak", "Usulan pengganti keramik terang, sampai lorong"],
      ["Jalur jalan", "± 50 cm", "Antara meja tamu dan rak TV"],
    ],
  },
  all: {
    name: "Rumah lengkap",
    rows: [
      ["Ukuran lahan", "5,00 × 12,00 m", "Tipe 36/60 tanpa tangga depan, fasad dan jendela sesuai foto asli"],
      ["Carport", "2,65 × 4,60 m", "Abu tua"],
      ["Taman batu split", "2,35 m", "Lebar asli"],
      ["Tembok depan", "Tinggi 1,00 m", "Tebal 12 cm, tali air depan 62 · 62 · 61 cm + pilar taupe 50 cm"],
      ["Meja outdoor", "132 × 66 cm", "Beton kotak, tinggi 72 cm, nempel kiri + 2 kursi cafe"],
      ["Pagar depan", "1,66 + 0,86 m", "Sliding 1 rel depan + pintu swing buka depan. Rel 3,50 m"],
      ["Kanopi", "4,92 × 4,58 m", "Alderon RS putih 1 lapis ekspos, tanpa gypsum"],
      ["Atap dan belakang", "Miring ke belakang", "Segitiga hanya di fasad depan. Dapur tutup penuh + jendela 1 × 1 m"],
      ["Mobil simulasi", "3,56 × 1,52 m", "Suzuki S-Presso skala 1:1. Bisa disembunyikan di Lapisan"],
    ],
  },
};

let animCam = null;
let currentPresetName = "iso";
let currentWorkMode = "all";
let doorT = 0, doorTarget = 0; // pintu depan: 0 tutup, 1 buka

let userMovedCam = false;
controls.addEventListener("start", () => { userMovedCam = true; animCam = null; });

// Ruang di tepi area 3D yang tertutup tombol, plus jarak aman untuk label ukuran.
function getStageInsets() {
  const tools = document.querySelector(".tools");
  const gate = document.querySelector(".gate-acts");
  const tw = tools.offsetWidth, th = tools.offsetHeight;
  return {
    t: tw > th ? th + 10 : 0,
    r: tw && tw < th ? tw + 10 : 0,
    b: gate.offsetHeight ? gate.offsetHeight + 10 : 0,
  };
}

// Cari posisi kamera terdekat yang memuat seluruh `box` preset, berapa pun bentuk layarnya.
function fitPreset(p) {
  const { w, h } = getSize();
  const { t, r, b } = getStageInsets();
  const fullV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fullH = fullV * (w / h);
  const tanV = (fullV * Math.max(h - t - b - 36, 80)) / h;
  const tanH = (fullH * Math.max(w - r - 56, 80)) / w;
  const dir = new THREE.Vector3(...p.pos).sub(new THREE.Vector3(...p.target)).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(right);
  const [x1, y1, z1, x2, y2, z2] = p.box;
  const target = new THREE.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const corners = [];
  for (const x of [x1, x2]) for (const y of [y1, y2]) for (const z of [z1, z2]) corners.push(new THREE.Vector3(x, y, z));
  let dist = 0;
  for (let i = 0; i < 5; i++) {
    const rel = corners.map((c) => c.clone().sub(target)).map((r) => [r.dot(right), r.dot(up), r.dot(dir)]);
    dist = Math.max(...rel.map(([x, y, z]) => z + Math.max(Math.abs(x) / tanH, Math.abs(y) / tanV)));
    const mid = (k) => {
      const v = rel.map((r) => r[k] / (dist - r[2]));
      return ((Math.min(...v) + Math.max(...v)) / 2) * dist;
    };
    target.addScaledVector(right, mid(0)).addScaledVector(up, mid(1));
  }
  target.addScaledVector(right, (r / w) * fullH * dist).addScaledVector(up, ((t - b) / h) * fullV * dist);
  dist = THREE.MathUtils.clamp(dist, controls.minDistance, controls.maxDistance);
  return { pos: target.clone().addScaledVector(dir, dist), target };
}

// Strict visible-only dimension synchronizer:
// - NEVER shows any dimension lines in Full House ("all") mode
// - NEVER shows dimensions for an element whose layer is currently hidden
function syncDimGroups() {
  const isFullHouse = currentWorkMode === "all";
  const dEl = document.getElementById("chk-dims");
  const dRow = document.getElementById("row-chk-dims");
  if (dRow) dRow.classList.toggle("dim-disabled", isFullHouse);
  if (dEl) dEl.disabled = isFullHouse;

  if (isFullHouse) {
    dimensionGroup.visible = false;
    if (dEl) dEl.checked = false;
    dimWallGroup.visible   = false;
    dimTableGroup.visible  = false;
    dimGateGroup.visible   = false;
    dimCanopyGroup.visible = false;
    dimLivingGroup.visible = false;
    return;
  }

  const dimsOn = dimensionGroup.visible;
  dimWallGroup.visible   = dimsOn && currentWorkMode === "wall";
  dimTableGroup.visible  = dimsOn && currentWorkMode === "table" && outdoorTableGroup.visible;
  dimGateGroup.visible   = dimsOn && currentWorkMode === "gate" && gateGroup.visible;
  dimCanopyGroup.visible = dimsOn && currentWorkMode === "canopy" && canopyGroup.visible;
  dimLivingGroup.visible = dimsOn && currentWorkMode === "living";
}

// Shareable Link Helpers (?mode=tembok on http/https, #mode=tembok on file/local)
function getModeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const qMode = (params.get("mode") || "").toLowerCase().trim();
    if (SLUG_TO_MODE[qMode]) return SLUG_TO_MODE[qMode];

    const rawHash = (window.location.hash || "").replace(/^#/, "").toLowerCase().trim();
    if (!rawHash) return null;
    if (SLUG_TO_MODE[rawHash]) return SLUG_TO_MODE[rawHash];
    const hashParams = new URLSearchParams(rawHash);
    const hMode = (hashParams.get("mode") || "").toLowerCase().trim();
    if (SLUG_TO_MODE[hMode]) return SLUG_TO_MODE[hMode];
  } catch (_) {}
  return null;
}

function buildShareUrl(mode) {
  const slug = MODE_SLUGS[mode] || "lengkap";
  try {
    const loc = window.location;
    if (loc.protocol === "http:" || loc.protocol === "https:") {
      const u = new URL(loc.href);
      u.searchParams.set("mode", slug);
      u.hash = "";
      return u.toString();
    }
    const base = loc.href.split("#")[0].split("?")[0];
    return `${base}#mode=${slug}`;
  } catch (_) {
    return `#mode=${slug}`;
  }
}

// Dari daftar -> pekerjaan menambah riwayat, supaya tombol Back di HP kembali ke daftar, bukan keluar.
function updateBrowserUrl(mode, push) {
  try {
    const url = buildShareUrl(mode);
    if (push) window.history.pushState({ fromHome: true }, "", url);
    else window.history.replaceState(window.history.state, "", url);
  } catch (_) {}
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("copy-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function copyTextSafe(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (_) {}
  document.body.removeChild(ta);
}

function copyModeLink(mode) {
  const url = buildShareUrl(mode);
  const name = WORK_SPECS[mode]?.name || mode;
  copyTextSafe(url).then(() => {
    showToast(`Link ${name} disalin`);
  });
}

function renderShareSheet() {
  document.getElementById("share-current-url").value = buildShareUrl(currentWorkMode);
  document.getElementById("share-current-label").textContent = WORK_SPECS[currentWorkMode].name;
  document.getElementById("btn-native-share").hidden = typeof navigator.share !== "function";
}

// Kotak penghalang di denah, diambil dari dinding & perabot asli (yang setinggi badan).
function collectBlocks() {
  houseGroup.updateMatrixWorld(true);
  const out = [], b = new THREE.Box3();
  const skip = new Set([roofGroup, canopyGroup, dimensionGroup, carGroup]);
  const visit = (o) => {
    if (skip.has(o) || !o.visible || o.userData.noBlock) return;
    if (o.isMesh) {
      b.setFromObject(o);
      if (b.max.y > 0.32 && b.min.y < 1.6) out.push([b.min.x, b.max.x, b.min.z, b.max.z]);
    }
    o.children.forEach(visit);
  };
  visit(houseGroup);
  if (carGroup.visible) {
    b.setFromObject(carGroup);
    if (!b.isEmpty()) out.push([b.min.x, b.max.x, b.min.z, b.max.z]);
  }
  return out;
}
const walk = createWalk({
  camera, scene,
  dom: renderer.domElement,
  bounds: [0.15, 4.85, 0.15, 11.8],
  floorAt: (x, z) => FL * THREE.MathUtils.clamp((7.55 - z) / 0.3, 0, 1),
  onWalk: () => document.body.classList.add("walked"),
});
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function applyFov() {
  const { w, h } = getSize();
  camera.aspect = w / h;
  if (walk.active) {
    const v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(39)) / camera.aspect);
    camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(v), 56, 80);
  } else {
    camera.fov = camera.aspect < 0.85 ? 44 : 40;
  }
  camera.updateProjectionMatrix();
  sizeLabels(w, h);
}
function setWalking(on) {
  document.body.classList.toggle("walking", on);
  controls.enabled = !on;
  applyFov();
}
function leaveWalk() {
  if (!walk.active) return;
  walk.leave();
  controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(controls.minDistance));
  setWalking(false);
}

function setCameraPreset(name, instant = false) {
  const p = PRESETS[name];
  if (!p) return;
  currentPresetName = name;
  userMovedCam = false;
  if (!p.walk) {
    leaveWalk();
    controls.maxPolarAngle = Math.PI * (p.low ? 0.62 : 0.495);
  }
  roofGroup.visible = p.roof;
  if (!p.roof) {
    canopyGroup.visible = false;
  } else {
    const cel = document.getElementById("chk-canopy");
    canopyGroup.visible = cel ? cel.checked : true;
  }
  syncDimGroups();
  if (p.walk) {
    animCam = null;
    // Datang dari luar: mulai di teras lalu masuk lewat pintu.
    walk.enter(p, { from: walk.active ? null : WALK_START, instant: instant || reduceMotion.matches, blocks: collectBlocks() });
    setWalking(true);
    markActiveView();
    return;
  }
  const { pos: endPos, target: endTgt } = fitPreset(p);
  if (instant) {
    camera.position.copy(endPos);
    controls.target.copy(endTgt);
    controls.update();
    animCam = null;
  } else {
    animCam = {
      startPos: camera.position.clone(),
      endPos,
      startTgt: controls.target.clone(),
      endTgt,
      t: 0,
    };
  }
  markActiveView();
}

function markActiveView() {
  document.querySelectorAll("#views [data-preset]").forEach((btn) => {
    const on = btn.dataset.preset === currentPresetName;
    btn.setAttribute("aria-pressed", String(on));
    if (on) btn.parentNode.scrollLeft = btn.offsetLeft - (btn.parentNode.clientWidth - btn.offsetWidth) / 2;
  });
}

function setLayerState(canopyVis, gateVis, tableVis, dimsVis, carVis = true) {
  canopyGroup.visible = canopyVis;
  gateGroup.visible = gateVis;
  outdoorTableGroup.visible = tableVis;
  dimensionGroup.visible = dimsVis;
  carGroup.visible = carVis;
  const cEl = document.getElementById("chk-canopy");
  const gEl = document.getElementById("chk-gate");
  const tEl = document.getElementById("chk-table");
  const dEl = document.getElementById("chk-dims");
  const carEl = document.getElementById("chk-car");
  if (cEl) cEl.checked = canopyVis;
  if (gEl) gEl.checked = gateVis;
  if (tEl) tEl.checked = tableVis;
  if (dEl) dEl.checked = dimsVis;
  if (carEl) carEl.checked = carVis;
  syncDimGroups();
}

function renderMode(mode) {
  const spec = WORK_SPECS[mode];
  const home = document.body.classList.contains("home-open");
  document.body.dataset.mode = mode;
  document.getElementById("page-title").textContent = home ? "Rumah D-05, 5 × 12 m" : spec.name;
  document.getElementById("spec").innerHTML = spec.rows
    .map(([k, v, note]) => `<div class="spec-row"><dt>${k}</dt><dd>${v}${note ? `<small>${note}</small>` : ""}</dd></div>`)
    .join("");
  document.querySelector(".panel").scrollTop = 0;
  document.querySelectorAll(".jobs [data-work-mode]").forEach((el) => {
    if (el.dataset.workMode === mode) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  document.getElementById("views").innerHTML = [...MODE_VIEWS[mode], ...HOUSE_VIEWS]
    .map(([id, label]) => `<button type="button" data-preset="${id}">${label}</button>`)
    .join("");
  markActiveView();
  renderShareSheet();
}

function showHome(instant = false) {
  closeSheets();
  setStageMax(false);
  document.body.classList.add("home-open");
  currentWorkMode = "all";
  doorTarget = 0;
  setLayerState(true, true, true, false, true);
  renderMode("all");
  syncSize();
  setCameraPreset("iso", instant);
}

function setWorkMode(mode, instant = false, syncUrl = true) {
  if (!WORK_SPECS[mode]) mode = "all";
  const fromHome = document.body.classList.contains("home-open");
  currentWorkMode = mode;
  doorTarget = mode === "living" ? 1 : 0;
  if (instant) doorT = doorTarget;
  document.body.classList.remove("home-open");
  closeSheets();
  renderMode(mode);
  syncSize();

  if (mode === "wall") {
    // Tembok Depan ONLY: hide canopy, gate, outdoor table & car so walls & dimensions are 100% clean
    setLayerState(false, false, false, true, false);
    setCameraPreset("wall_front", instant);
  } else if (mode === "table") {
    // Meja Outdoor ONLY: show outdoor concrete table + chairs, hide gate, canopy & car, show ONLY table dims
    setLayerState(false, false, true, true, false);
    setCameraPreset("table_iso", instant);
  } else if (mode === "gate") {
    // Pagar Depan ONLY: show gate + table + S-Presso car clearance, hide canopy, show ONLY gate dims
    setLayerState(false, true, true, true, true);
    setCameraPreset("gate_front", instant);
  } else if (mode === "canopy") {
    // Kanopi Alderon ONLY: show canopy + gate + table + S-Presso under canopy, show ONLY canopy dims
    setLayerState(true, true, true, true, true);
    setCameraPreset("canopy_top", instant);
  } else if (mode === "living") {
    // Ruang tamu: semua tampil, garis ukur mati dulu supaya desainnya bersih
    setLayerState(true, true, true, false, true);
    furnitureGroup.visible = true;
    document.getElementById("chk-furn").checked = true;
    setCameraPreset("live_door", instant);
  } else {
    // Rumah Lengkap: show everything cleanly including S-Presso (toggleable in Lapisan) with ZERO dimension lines!
    setLayerState(true, true, true, false, true);
    setCameraPreset("iso", instant);
  }
  if (syncUrl) updateBrowserUrl(mode, fromHome);
}

const MOOD_LABELS = { day: "Siang", sunset: "Sore", night: "Malam" };
const MOOD_ORDER = ["day", "sunset", "night"];
let currentMood = "day";

function setMood(mood) {
  currentMood = mood;
  if (mood === "night") {
    scene.background.setHex(0x0b1324);
    scene.fog.color.setHex(0x0b1324);
    sunLight.color.setHex(0x7aa2f7);
    sunLight.position.set(8.5, 14.0, 12.0);
    sunLight.intensity = 0.44;
    hemiLight.color.setHex(0x2b416b);
    hemiLight.groundColor.setHex(0x111827);
    hemiLight.intensity = 0.48;
    fillLight.intensity = 0.22;
    matWashUp.opacity = 0.94;
    matWashDn.opacity = 0.94;
    matPorchCone.opacity = 0.52;
    matCanopyCone.opacity = 0.54;
    matDownlightBulb.color.setHex(0xffefb8);
    matCanopyBulb.color.setHex(0xffecb3);
    matLampGlow.color.setHex(0xffe680);
    matGlass.color.setHex(0xffcf82);
    matGlass.emissive.setHex(0x8c5614);
    matGlass.opacity = 0.76;
    gardenLampLight.intensity = 6.2;
    canopyCarportLight.intensity = 6.4;
    porchPointLight.intensity = 6.2;
  } else if (mood === "sunset") {
    scene.background.setHex(0xfed7aa);
    scene.fog.color.setHex(0xfed7aa);
    sunLight.color.setHex(0xffb86c);
    sunLight.position.set(-10, 7.5, 14);
    sunLight.intensity = 2.05;
    hemiLight.color.setHex(0xfde68a);
    hemiLight.groundColor.setHex(0x8c7a66);
    hemiLight.intensity = 0.68;
    fillLight.intensity = 0.45;
    matWashUp.opacity = 0.78;
    matWashDn.opacity = 0.78;
    matPorchCone.opacity = 0.25;
    matCanopyCone.opacity = 0.26;
    matDownlightBulb.color.setHex(0xfff4c2);
    matCanopyBulb.color.setHex(0xfff2ba);
    matLampGlow.color.setHex(0xfef08a);
    matGlass.color.setHex(0xd9b98c);
    matGlass.emissive.setHex(0x3a2308);
    matGlass.opacity = 0.55;
    gardenLampLight.intensity = 2.8;
    canopyCarportLight.intensity = 3.0;
    porchPointLight.intensity = 2.8;
  } else {
    scene.background.setHex(0xdbeafe);
    scene.fog.color.setHex(0xdbeafe);
    sunLight.color.setHex(0xfffbeb);
    sunLight.position.set(9.5, 15.5, 13.5);
    sunLight.intensity = 2.15;
    hemiLight.color.setHex(0xf0f9ff);
    hemiLight.groundColor.setHex(0xc7bba8);
    hemiLight.intensity = 0.95;
    fillLight.intensity = 0.55;
    matWashUp.opacity = 0.28;
    matWashDn.opacity = 0.28;
    matPorchCone.opacity = 0.0;
    matCanopyCone.opacity = 0.0;
    matDownlightBulb.color.setHex(0xfffbeb);
    matCanopyBulb.color.setHex(0xf1f5f9);
    matLampGlow.color.setHex(0xfef08a);
    matGlass.color.setHex(0x8fb8d4);
    matGlass.emissive.setHex(0x000000);
    matGlass.opacity = 0.44;
    gardenLampLight.intensity = 0.15;
    canopyCarportLight.intensity = 0.0;
    porchPointLight.intensity = 0.10;
  }
  syncCarMood(mood);
  livingRoom.setMood(mood);
  const btn = document.getElementById("btn-mood");
  btn.querySelector("use").setAttribute("href", `#i-${mood}`);
  btn.querySelector("span").textContent = MOOD_LABELS[mood];
  btn.setAttribute("aria-label", `Waktu: ${MOOD_LABELS[mood]}. Ketuk untuk ganti`);
}

// Wire UI buttons & checkboxes
document.querySelectorAll("[data-work-mode]").forEach((btn) => {
  btn.addEventListener("click", () => setWorkMode(btn.dataset.workMode, false, true));
});
document.querySelectorAll("[data-card-copy]").forEach((btn) => {
  btn.addEventListener("click", () => copyModeLink(btn.dataset.cardCopy));
});
document.getElementById("btn-home")?.addEventListener("click", () => {
  if (window.history.state?.fromHome) {
    window.history.back();
    return;
  }
  try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {}
  showHome();
});
document.getElementById("views")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-preset]");
  if (btn) setCameraPreset(btn.dataset.preset, false);
});
document.getElementById("chk-canopy")?.addEventListener("change", (e) => {
  canopyGroup.visible = e.target.checked;
  syncDimGroups();
});
document.getElementById("chk-gate")?.addEventListener("change", (e) => {
  gateGroup.visible = e.target.checked;
  syncDimGroups();
});
document.getElementById("chk-table")?.addEventListener("change", (e) => {
  outdoorTableGroup.visible = e.target.checked;
  syncDimGroups();
});
document.getElementById("chk-dims")?.addEventListener("change", (e) => {
  dimensionGroup.visible = e.target.checked;
  syncDimGroups();
});
document.getElementById("chk-car")?.addEventListener("change", (e) => {
  carGroup.visible = e.target.checked;
});
document.getElementById("chk-furn")?.addEventListener("change", (e) => {
  furnitureGroup.visible = e.target.checked;
});
document.getElementById("btn-mood")?.addEventListener("click", () => {
  const next = MOOD_ORDER[(MOOD_ORDER.indexOf(currentMood) + 1) % MOOD_ORDER.length];
  setMood(next);
});
const gateBtn  = document.getElementById("btn-gate");
const swingBtn = document.getElementById("btn-swing");
function updateGateBtnLabels() {
  const fullOpen = slideTargetT > 0.5;
  const doorOpen = swingTargetT > 0.5;
  gateBtn.textContent = fullOpen ? "Tutup semua" : "Buka semua";
  gateBtn.setAttribute("aria-pressed", String(fullOpen));
  swingBtn.textContent = doorOpen && !fullOpen ? "Tutup pintu kecil" : "Buka pintu kecil";
  swingBtn.setAttribute("aria-pressed", String(doorOpen && !fullOpen));
}
gateBtn?.addEventListener("click", () => {
  const next = slideTargetT > 0.5 ? 0 : 1;
  slideTargetT = next;
  swingTargetT = next;
  updateGateBtnLabels();
});
swingBtn?.addEventListener("click", () => {
  if (slideTargetT > 0.5) {
    slideTargetT = 0;
    swingTargetT = 1;
  } else {
    swingTargetT = swingTargetT > 0.5 ? 0 : 1;
  }
  updateGateBtnLabels();
});

// Lembar Lapisan & Kirim: satu yang terbuka, Esc menutup, fokus kembali ke tombol pembuka.
const SHEETS = [["btn-layers", "layer-sheet"], ["btn-share", "share-sheet"]].map(([b, s]) => ({
  btn: document.getElementById(b),
  sheet: document.getElementById(s),
}));
function toggleSheet(target, open) {
  SHEETS.forEach(({ btn, sheet }) => {
    const on = sheet === target && open;
    if (!on && sheet.contains(document.activeElement)) btn.focus({ preventScroll: true });
    sheet.classList.toggle("open", on);
    btn.setAttribute("aria-expanded", String(on));
    if (on) {
      if (sheet.id === "share-sheet") renderShareSheet();
      sheet.scrollTop = 0;
      sheet.querySelector("[data-close-sheet]").focus({ preventScroll: true });
    }
  });
}
function closeSheets() {
  toggleSheet(null, false);
}
SHEETS.forEach(({ btn, sheet }) => {
  btn.addEventListener("click", () => toggleSheet(sheet, !sheet.classList.contains("open")));
});
document.querySelectorAll("[data-close-sheet]").forEach((btn) => btn.addEventListener("click", closeSheets));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheets(); });
renderer.domElement.addEventListener("pointerdown", () => {
  if (document.getElementById("share-sheet").classList.contains("open")) closeSheets();
});
document.getElementById("btn-copy-current")?.addEventListener("click", () => copyModeLink(currentWorkMode));
document.getElementById("btn-native-share")?.addEventListener("click", () => {
  if (typeof navigator.share === "function") {
    const spec = WORK_SPECS[currentWorkMode];
    navigator.share({
      title: `Patokan Tukang: ${spec.name}`,
      text: `Ukuran ${spec.name}, Rumah D-05`,
      url: buildShareUrl(currentWorkMode),
    }).catch(() => {});
  }
});
document.querySelectorAll("[data-copy-mode]").forEach((btn) => {
  btn.addEventListener("click", () => copyModeLink(btn.dataset.copyMode));
});
document.getElementById("btn-reset-cam")?.addEventListener("click", () => {
  setWorkMode(currentWorkMode, false, false);
  closeSheets();
});

// Perbesar: sembunyikan panel, plus layar penuh bila browser mendukung (Safari iPhone tidak).
const maxBtn = document.getElementById("btn-max");
const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function setStageMax(on) {
  document.body.classList.toggle("stage-max", on);
  maxBtn.setAttribute("aria-pressed", String(on));
  maxBtn.querySelector("use").setAttribute("href", on ? "#i-min" : "#i-max");
  maxBtn.querySelector("span").textContent = on ? "Perkecil" : "Perbesar";
  try {
    if (on && !isFullscreen()) {
      const el = document.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
    } else if (!on && isFullscreen()) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    }
  } catch (_) {}
}
maxBtn.addEventListener("click", () => {
  closeSheets();
  setStageMax(!document.body.classList.contains("stage-max"));
});
["fullscreenchange", "webkitfullscreenchange"].forEach((ev) =>
  document.addEventListener(ev, () => {
    if (!isFullscreen()) setStageMax(false);
    setTimeout(syncSize, 120);
  })
);
// Tombol tahan Maju/Mundur
document.querySelectorAll("[data-walk]").forEach((btn) => {
  const set = (v) => (e) => { e.preventDefault(); walk.pad.f = v; };
  btn.addEventListener("pointerdown", set(Number(btn.dataset.walk)));
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => btn.addEventListener(ev, set(0)));
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("keydown", (e) => { if (e.code === "Enter" || e.code === "Space") set(Number(btn.dataset.walk))(e); });
  btn.addEventListener("keyup", set(0));
  btn.addEventListener("blur", set(0));
});
window.addEventListener("popstate", () => {
  const m = getModeFromUrl();
  if (!m) showHome();
  else if (m !== currentWorkMode || document.body.classList.contains("home-open")) setWorkMode(m, false, false);
});

// Expose deterministic helper for headless QA screenshot capture
window.setViewForCapture = (preset, opts = {}) => {
  if (opts.homeVisible) showHome(true);
  if (opts.workMode) {
    setWorkMode(opts.workMode, true, false);
  }
  if (preset) setCameraPreset(preset, true);
  if (opts.dims !== undefined) dimensionGroup.visible = opts.dims;
  if (opts.roof !== undefined) roofGroup.visible = opts.roof;
  if (opts.canopy !== undefined) canopyGroup.visible = opts.canopy;
  if (opts.tableVisible !== undefined) {
    outdoorTableGroup.visible = opts.tableVisible;
    const tel = document.getElementById("chk-table");
    if (tel) tel.checked = opts.tableVisible;
  }
  if (opts.gateVisible !== undefined) {
    gateGroup.visible = opts.gateVisible;
    const gel = document.getElementById("chk-gate");
    if (gel) gel.checked = opts.gateVisible;
  }
  if (opts.carVisible !== undefined) {
    carGroup.visible = opts.carVisible;
    const celCar = document.getElementById("chk-car");
    if (celCar) celCar.checked = opts.carVisible;
  }
  syncDimGroups();
  if (opts.mood) setMood(opts.mood);
  if (opts.shareOpen !== undefined) toggleSheet(document.getElementById("share-sheet"), opts.shareOpen);
  if (opts.layersOpen !== undefined) toggleSheet(document.getElementById("layer-sheet"), opts.layersOpen);
  if (opts.gateOpen !== undefined || opts.swingOpen !== undefined) {
    slideTargetT = opts.gateOpen ? 1 : 0;
    swingTargetT = (opts.swingOpen !== undefined ? opts.swingOpen : opts.gateOpen) ? 1 : 0;
    applyGateState(slideTargetT, swingTargetT);
    updateGateBtnLabels();
  }
  syncSize();
};

// Ukuran area 3D berubah: bingkai ulang, kecuali pengguna sudah memutar kamera sendiri.
let lastW = 0, lastH = 0;
function syncSize() {
  const { w, h } = getSize();
  applyFov();
  renderer.setPixelRatio(getRenderDpr(w, h));
  renderer.setSize(w, h, false);
  if (w !== lastW || h !== lastH) {
    lastW = w;
    lastH = h;
    if (!userMovedCam && !walk.active) {
      const { pos, target } = fitPreset(PRESETS[currentPresetName]);
      if (animCam) {
        animCam.endPos = pos;
        animCam.endTgt = target;
      } else {
        camera.position.copy(pos);
        controls.target.copy(target);
        controls.update();
      }
    }
  }
  layoutLabels();
  renderer.render(scene, camera);
}
if (typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(syncSize);
  ro.observe(container);
}
window.addEventListener("resize", syncSize);
window.addEventListener("orientationchange", () => setTimeout(syncSize, 200));
window.addEventListener("load", syncSize);
requestAnimationFrame(syncSize);
setTimeout(syncSize, 180);
setTimeout(syncSize, 600);

// Mulai dari link langsung (?mode=tembok / #mode=meja), atau dari daftar pekerjaan.
const initialUrlMode = getModeFromUrl();
setMood("day");
if (initialUrlMode) setWorkMode(initialUrlMode, true, false);
else showHome(true);
// Label digambar di canvas, jadi gambar ulang setelah font siap.
document.fonts?.load('600 50px "Barlow Semi Condensed"', "0123456789").then(() => {
  dimLabels.forEach(drawLabel);
  syncSize();
}).catch(() => {});
loadSPressoGLB();

function startLoop() {
  if (rafId !== null || contextLost || document.hidden) return;
  rafId = requestAnimationFrame(animate);
}

let lastFrame = 0;
function animate(now) {
  // Durasi animasi mengikuti waktu, bukan jumlah frame, supaya sama cepat di HP yang lambat.
  const dt = Math.min(100, Math.max(0, now - lastFrame));
  lastFrame = now;
  rafId = null;
  if (contextLost || document.hidden) return;
  rafId = requestAnimationFrame(animate);
  if (animCam) {
    animCam.t = Math.min(1, animCam.t + dt / 320);
    const e = animCam.t * animCam.t * (3 - 2 * animCam.t);
    camera.position.lerpVectors(animCam.startPos, animCam.endPos, e);
    controls.target.lerpVectors(animCam.startTgt, animCam.endTgt, e);
    if (animCam.t >= 1) animCam = null;
  }
  if (Math.abs(slideOpenT - slideTargetT) > 0.001 || Math.abs(swingOpenT - swingTargetT) > 0.001) {
    const stepS = dt / 640, stepW = dt / 460;
    const ns = slideOpenT < slideTargetT
      ? Math.min(slideTargetT, slideOpenT + stepS)
      : Math.max(slideTargetT, slideOpenT - stepS);
    const nw = swingOpenT < swingTargetT
      ? Math.min(swingTargetT, swingOpenT + stepW)
      : Math.max(swingTargetT, swingOpenT - stepW);
    applyGateState(ns, nw);
  }
  // Pintu terbuka menutupi TV dari sofa: tutup selama duduk, buka lagi begitu berdiri.
  if (currentWorkMode === "living") doorTarget = currentPresetName === "live_tv" && walk.active && walk.pose.eye < 1.4 ? 0 : 1;
  if (doorT !== doorTarget) {
    doorT = doorT < doorTarget ? Math.min(doorTarget, doorT + dt / 700) : Math.max(doorTarget, doorT - dt / 700);
  }
  frontDoor.rotation.y = -1.45 * doorT * (2 - doorT);
  if (walk.active) walk.tick(dt);
  else controls.update();
  layoutLabels();
  renderer.render(scene, camera);
}
startLoop();
window.__HOUSE_READY__ = true;
window.__walk = walk; // untuk QA
