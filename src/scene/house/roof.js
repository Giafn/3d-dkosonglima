import * as THREE from "three";
import {
  matFacadeWhite, matInnerWall, matTrimGrey, matGroove, matAccentBeige, matAlumFrame, matRoofMetal,
} from "../engine/materials.js";
import { canvasToSafeTexture } from "../engine/textures.js";
import { boxTool } from "../engine/box-tool.js";
import { T, EAVE_Y } from "./levels.js";

// Topi-topi teras, gunungan fasad, plafon, dan atap miring.
export function buildRoof({ scene, groups }) {
  const houseGroup = groups.house;
  const roofGroup = groups.roof;
  const addBoxBounds = boxTool(houseGroup);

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

  // 3. SCANDINAVIAN FRONT TRIANGLE PARAPET + STRAIGHT MONO-SLOPE ROOF TO BACK
  //    The asymmetric triangle is ONLY the front facade wall (gunungan fasad);
  //    behind it, the roof slopes straight gently downward toward the back covering FULL house!
  const PEAK_X = 3.20; // Slightly right-of-center asymmetric Scandinavian gable peak (exact Photo 2!)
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

  return { cones: matPorchCone, bulbs: matDownlightBulb, light: porchPointLight };
}
