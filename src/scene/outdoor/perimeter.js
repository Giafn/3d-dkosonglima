import * as THREE from "three";
import {
  matFacadeWhite, matTrimGrey, matGroove, matAccentBeige, matCurbWhite, matAlumFrame, matSplitStone, matCafeConcrete,
} from "../engine/materials.js";
import { canvasToSafeTexture, makeConcreteTexture } from "../engine/textures.js";
import { boxTool } from "../engine/box-tool.js";

// Lantai carport, taman batu split, tembok keliling 1 m, dan lampu dindingnya.
export function buildPerimeter({ scene, groups }) {
  const houseGroup = groups.house;
  const addBoxBounds = boxTool(houseGroup);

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

  return { washes: [matWashUp, matWashDn], lampGlow: matLampGlow, light: gardenLampLight, addWallSconce };
}
