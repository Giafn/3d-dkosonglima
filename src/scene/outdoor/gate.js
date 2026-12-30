import * as THREE from "three";
import {
  matAlumFrame, matCafeConcrete,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";

// Gerak pagar: target 0 (tutup) sampai 1 (buka), waktunya mengikuti jam, bukan jumlah frame.
function createGateMotion(slideLeaf, swingDoor) {
  let slide = 0, swing = 0, slideTarget = 0, swingTarget = 0;
  const ease = (t) => t * t * (3 - 2 * t);
  const toward = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
  function apply() {
    slideLeaf.position.x = 2.34 + (0.64 - 2.34) * ease(slide);
    swingDoor.rotation.y = Math.PI * 0.52 * ease(swing); // +94 derajat, ke arah jalan
  }
  apply();
  return {
    setOpen({ slide: s, swing: w }) { slideTarget = s ? 1 : 0; swingTarget = w ? 1 : 0; },
    tick(dt) {
      if (slide === slideTarget && swing === swingTarget) return;
      slide = toward(slide, slideTarget, dt / 640);
      swing = toward(swing, swingTarget, dt / 460);
      apply();
    },
  };
}

// Pagar depan: daun geser 1,66 m + pintu ayun 0,86 m.
export function buildGate({ groups }) {
  const houseGroup = groups.house;
  const gateGroup = groups.gate;
  const addBoxBounds = boxTool(houseGroup);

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

  return createGateMotion(slideLeaf, swingDoorPivot);
}
