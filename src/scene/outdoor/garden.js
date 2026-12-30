import * as THREE from "three";
import {
  matAlumFrame, matSoil, matCafeConcrete, matWoodWarm, matWoodDark, matCeramic,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";

// Tanaman pot, meja beton, dan kursi cafe di taman depan.
export function buildGarden({ groups }) {
  const houseGroup = groups.house;
  const outdoorTableGroup = groups.table;
  const addBoxBounds = boxTool(houseGroup);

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
}
