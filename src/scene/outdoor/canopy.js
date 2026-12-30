import * as THREE from "three";
import {
  matAlumFrame,
} from "../engine/materials.js";
import { canvasToSafeTexture } from "../engine/textures.js";
import { boxTool } from "../engine/box-tool.js";

// Kanopi Alderon RS satu lapis di atas carport dan taman, beserta lampunya.
export function buildCanopy({ groups }) {
  const houseGroup = groups.house;
  const canopyGroup = groups.canopy;
  const addBoxBounds = boxTool(houseGroup);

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

  return { cones: matCanopyCone, bulbs: matCanopyBulb, light: canopyCarportLight };
}
