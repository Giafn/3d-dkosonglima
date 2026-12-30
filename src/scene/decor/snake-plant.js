import * as THREE from "three";
import { matSoil } from "../engine/materials.js";
import { canvasToSafeTexture } from "../engine/textures.js";

let kit = null; // geometri dan bahan dipakai bersama semua tanaman
function makeKit() {
  const c = document.createElement("canvas"), w = c.width = 64, h = c.height = 256, x2 = c.getContext("2d");
  x2.fillStyle = "#4d7346";
  x2.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) {
    x2.fillStyle = y % 2 ? "rgba(28,56,34,.55)" : "rgba(150,178,128,.35)";
    x2.beginPath();
    x2.moveTo(0, y);
    for (let x = 0; x <= w; x += 8) x2.lineTo(x, y + Math.sin(x * 0.4 + y) * 3);
    x2.lineTo(w, y + 5);
    x2.lineTo(0, y + 5);
    x2.fill();
  }
  x2.fillStyle = "#d3cd7a";
  x2.fillRect(0, 0, 7, h);
  x2.fillRect(w - 7, 0, 7, h);

  // Daun setinggi 1 satuan: meruncing di ujung, sedikit cekung dan terpuntir.
  const sword = new THREE.PlaneGeometry(1, 1, 2, 12);
  sword.translate(0, 0.5, 0);
  const p = sword.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i), a = t * 0.7;
    const x = p.getX(i) * (t < 0.55 ? 0.72 + 0.5 * t : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2)) * 0.995);
    const z = Math.abs(x) * 0.35;
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), t, x * Math.sin(a) + z * Math.cos(a));
  }
  sword.computeVertexNormals();
  return {
    sword,
    leaf: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, map: canvasToSafeTexture(c) }),
    pot: new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.5 }),
  };
}

// Lidah mertua di pot plastik hitam diameter 25 cm. `tall` = tinggi daun, `n` = jumlah daun.
export function addSnakePlant(parent, x, y, z, tall, n) {
  kit ??= makeKit();
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.wall = "";
  parent.add(g);
  const cyl = (r1, r2, h, cy, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 40), mat);
    m.position.y = cy;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  cyl(0.120, 0.092, 0.22, 0.11, kit.pot);
  cyl(0.125, 0.125, 0.022, 0.212, kit.pot);
  cyl(0.112, 0.112, 0.004, 0.225, matSoil);
  const leaves = new THREE.InstancedMesh(kit.sword, kit.leaf, n), o = new THREE.Object3D();
  o.rotation.order = "YXZ";
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.075 * Math.sqrt(i / n);
    o.position.set(Math.sin(a) * r, 0.215, Math.cos(a) * r);
    o.rotation.set(0.04 + r * 2.6, a, 0);
    o.scale.set(0.058, tall * (1 - (i / n) * 0.42 - (i % 3) * 0.05), 0.058);
    o.updateMatrix();
    leaves.setMatrixAt(i, o.matrix);
  }
  leaves.castShadow = true;
  g.add(leaves);
  return g;
}
