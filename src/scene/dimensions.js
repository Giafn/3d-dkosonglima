import * as THREE from "three";
import { FL } from "./house/levels.js";
import { createLabels } from "./engine/labels.js";

// Garis ukur per pekerjaan. Hanya satu kelompok yang tampil pada satu waktu.
export function buildDimensions({ groups }) {
  const root = groups.dimensions;
  const labels = createLabels(root);
  const jobs = {};
  for (const id of ["wall", "table", "gate", "canopy", "living"]) root.add((jobs[id] = new THREE.Group()));

  const dimLineMat = new THREE.LineBasicMaterial({ color: 0x17181a });
  const dimAccentMat = new THREE.LineBasicMaterial({ color: 0xc21f1f });

  function addDimLine(x1, z1, x2, z2, label, y = 0.08, opts = {}) {
    const { accent = false, labelYOffset = 0.22, group } = opts;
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
    const sp = labels.add(label, accent);
    sp.position.set((x1 + x2) / 2, y + labelYOffset, (z1 + z2) / 2);
    group.add(sp);
  }

  function addVertDimLine(x, z, y1, y2, label, labelOffsetX = -0.34, group) {
    const pts = [new THREE.Vector3(x, y1, z), new THREE.Vector3(x, y2, z)];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimAccentMat));
    const tk = 0.08;
    [y1, y2].forEach((py) => {
      const tpts = [new THREE.Vector3(x - tk, py, z), new THREE.Vector3(x + tk, py, z)];
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tpts), dimAccentMat));
    });
    const sp = labels.add(label, true);
    sp.position.set(x + labelOffsetX, (y1 + y2) / 2, z);
    group.add(sp);
  }

  // --- A. DIMENSI TEMBOK DEPAN SAJA (jobs.wall — tanpa ukuran meja/pagar/kanopi!) ---
  addVertDimLine(0.06, 12.06, 0.00, 1.00, "T 1.00 m", 0.36, jobs.wall);
  addVertDimLine(4.94, 12.06, 0.00, 1.00, "T 1.00 m", -0.36, jobs.wall);
  // Tali air panels (62 · 62 · 61 cm) & taupe pillar (50 cm) along top of 2.35m front wall
  addDimLine(0.00, 12.02, 0.62, 12.02, "62 cm", 1.15, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(0.62, 12.02, 1.24, 12.02, "62 cm", 1.15, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(1.24, 12.02, 1.85, 12.02, "61 cm", 1.15, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(1.85, 12.02, 2.35, 12.02, "50 cm", 1.15, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(0.00, 10.25, 0.12, 10.25, "12 cm", 1.14, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  // Front widths
  addDimLine(0.00, 12.48, 1.85, 12.48, "1.85 m", 0.06, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(1.85, 12.48, 2.35, 12.48, "0.50 m", 0.06, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(2.35, 12.48, 4.88, 12.48, "2.53 m", 0.06, { accent: true, labelYOffset: 0.14, group: jobs.wall });
  addDimLine(0.00, 13.50, 2.35, 13.50, "2.35 m", 0.04, { labelYOffset: 0.08, group: jobs.wall });
  addDimLine(2.35, 13.50, 5.00, 13.50, "2.65 m", 0.04, { labelYOffset: 0.08, group: jobs.wall });
  addDimLine(0.00, 14.45, 5.00, 14.45, "5.00 m", 0.04, { labelYOffset: 0.08, group: jobs.wall });
  // Left & right side walls
  addDimLine(-0.42, 7.40, -0.42, 12.00, "4.60 m", 0.08, { group: jobs.wall });
  addDimLine(5.42, 7.40, 5.42, 12.00, "4.60 m", 0.08, { group: jobs.wall });

  // --- B. DIMENSI MEJA OUTDOOR SAJA (jobs.table — terpisah dari tembok!) ---
  // Panjang meja (1.32m), lebar dari tembok kiri (66cm), tinggi meja (72cm), jarak depan (94cm) & belakang (99cm)
  addDimLine(0.84, 9.62, 0.84, 10.94, "1.32 m", 0.84, { accent: true, labelYOffset: 0.14, group: jobs.table });
  addDimLine(0.12, 9.52, 0.78, 9.52, "66 cm", 0.84, { accent: true, labelYOffset: 0.14, group: jobs.table });
  addVertDimLine(0.82, 10.96, 0.078, 0.798, "T 72 cm", 0.40, jobs.table);
  addDimLine(0.50, 10.94, 0.50, 11.88, "94 cm", 0.42, { labelYOffset: 0.12, group: jobs.table });
  addDimLine(0.50, 8.63, 0.50, 9.62, "99 cm", 0.42, { labelYOffset: 0.12, group: jobs.table });

  // --- C. DIMENSI PAGAR DEPAN SAJA (jobs.gate — hanya ukuran pagar & rel!) ---
  addVertDimLine(4.94, 12.16, 0.05, 1.25, "T 1.20 m", -0.38, jobs.gate);
  addDimLine(2.34, 12.50, 4.00, 12.50, "1.66 m", 0.06, { accent: true, labelYOffset: 0.14, group: jobs.gate });
  addDimLine(4.00, 12.50, 4.86, 12.50, "0.86 m", 0.06, { accent: true, labelYOffset: 0.14, group: jobs.gate });
  addDimLine(2.34, 13.38, 4.86, 13.38, "2.53 m", 0.04, { labelYOffset: 0.08, group: jobs.gate });
  addDimLine(0.55, 14.22, 4.05, 14.22, "Rel 3.50 m", 0.04, { accent: true, labelYOffset: 0.08, group: jobs.gate });

  // --- D. DIMENSI KANOPI ALDERON RS SAJA (jobs.canopy) ---
  addDimLine(0.04, 12.06, 4.96, 12.06, "L 4.92 m", 2.82, { accent: true, labelYOffset: 0.22, group: jobs.canopy });
  addDimLine(5.22, 7.42, 5.22, 12.00, "P 4.58 m", 2.86, { accent: true, labelYOffset: 0.22, group: jobs.canopy });
  addVertDimLine(5.16, 7.46, 0.00, 3.05, "T 3.05 m", 0.42, jobs.canopy);
  addVertDimLine(5.16, 11.96, 0.00, 2.66, "T 2.66 m", 0.42, jobs.canopy);
  addVertDimLine(-0.14, 11.92, 1.04, 2.67, "Tiang 1.63", -0.44, jobs.canopy);
  addDimLine(1.28, 9.72, 2.50, 9.72, "Kaso 1.22", 2.54, { labelYOffset: -0.14, group: jobs.canopy });

  // --- E. DIMENSI RUANG TAMU (mati saat dibuka, nyalakan lewat Lapisan) ---
  addDimLine(0.13, 3.76, 2.635, 3.76, "2.50 m", 0.16, { accent: true, labelYOffset: 0.05, group: jobs.living });
  addDimLine(2.22, 2.665, 2.22, 6.335, "3.67 m", 0.16, { accent: true, labelYOffset: 0.05, group: jobs.living });
  addDimLine(1.02, 3.80, 1.02, 5.80, "Sofa 2.00", 0.60, { labelYOffset: 0.05, group: jobs.living });
  addDimLine(2.48, 4.23, 2.48, 6.335, "Dinding TV 2.11", 0.66, { labelYOffset: 0.05, group: jobs.living });
  addDimLine(0.90, 4.45, 2.52, 4.45, "Kosong 1.62", 0.30, { labelYOffset: 0.05, group: jobs.living });
  addVertDimLine(2.56, 4.17, FL, 3.06, "T 2.94 m", 0, jobs.living);

  root.visible = false;
  return {
    labels,
    show(id) {
      root.visible = !!jobs[id];
      for (const key in jobs) jobs[key].visible = key === id;
    },
  };
}
