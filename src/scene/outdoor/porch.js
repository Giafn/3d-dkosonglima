import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addSnakePlant } from "../decor/snake-plant.js";
import { boxTool } from "../engine/box-tool.js";
import { pipeGeometry } from "../engine/pipe.js";
import { canvasToSafeTexture } from "../engine/textures.js";
import { FL, Y_TOP } from "../house/levels.js";

// Hiasan teras depan (X 0.13 -> 2.635, Z 6.465 -> 7.40): dinding tetap putih. Rak sepatu,
// lidah mertua, pot dinding sirih gading, keset, dan satu lampu dinding.
export function buildPorch({ groups, addWallSconce }) {
  const { house, furniture } = groups;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const put = (parent, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const cyl = (p, r1, r2, h, x, y, z, mat, seg = 32) => put(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
  const paint = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = canvasToSafeTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const black = std({ color: 0x202123, roughness: 0.7 });
  const pot = std({ color: 0x2b2d30, roughness: 0.5 });
  const white = std({ color: 0xf1efe9, roughness: 0.6 });

  // ---------- Cat putih. Sedikit menyala supaya tetap terbaca putih walau teras teduh ----------
  const matWall = std({ color: 0xffffff, emissive: 0xffffff, roughness: 0.85 });
  const wall = boxTool(house);
  [
    [0.13, 0.85, FL, Y_TOP, 6.465, 6.468],
    [2.15, 2.635, FL, Y_TOP, 6.465, 6.468],
    [0.85, 2.15, FL + 2.52, Y_TOP, 6.465, 6.468],
    [0.13, 0.133, FL, Y_TOP, 6.468, 7.40],
    [2.632, 2.635, FL, Y_TOP, 6.468, 7.27],
  ].forEach((b) => wall(...b, matWall, house, false));
  addWallSconce(0.58, 1.86, 6.468, "+z");

  // ---------- Rak sepatu GiantMeng tipe A hitam 5 susun, 41 x 26 x 74 cm ----------
  // Tiap sisi satu pipa lengkung yang melebar ke bawah, jadi rak bawah lebih dalam dari rak atas.
  const rack = new THREE.Group();
  rack.position.set(0.275, FL, 6.72);
  furniture.add(rack);
  const half = 0.205, r = 0.011, foot = 0.119, head = 0.075, tall = 0.74 - r;
  [-1, 1].forEach((k) => {
    const z = k * (half - r);
    put(rack, pipeGeometry([[-foot, 0, z], [-head, tall, z], [head, tall, z], [foot, 0, z]], r, 0.07), black, 0, 0, 0);
  });
  const shelfY = (i) => 0.09 + i * 0.1375;
  for (let i = 0; i < 5; i++) {
    const y = shelfY(i), d = foot - (foot - head) * (y / tall);
    [[-d, 0.008], [-d / 3, 0.005], [d / 3, 0.005], [d, 0.008]].forEach(([x, q]) => {
      cyl(rack, q, q, (half - r) * 2, x, y, 0, black, 8).rotation.x = Math.PI / 2;
    });
  }

  // Sepatu dan sandal
  const upper = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  function pair(level, z, color, sandal) {
    const top = std({ color, roughness: 0.85 }), sole = sandal ? top : white;
    [-0.048, 0.048].forEach((dz) => {
      const g = new THREE.Group();
      g.position.set(0.012, shelfY(level) + 0.008, z + dz);
      rack.add(g);
      put(g, new RoundedBoxGeometry(0.255, 0.022, 0.082, 3, 0.010), sole, 0, 0.011, 0);
      if (sandal) {
        const strap = put(g, new THREE.TorusGeometry(0.038, 0.006, 6, 20, Math.PI), black, 0.03, 0.018, 0);
        strap.rotation.y = Math.PI / 2;
        strap.scale.z = 5;
      } else {
        put(g, upper, top, 0.02, 0.02, 0).scale.set(0.105, 0.045, 0.038);
        put(g, upper, top, -0.062, 0.02, 0).scale.set(0.060, 0.078, 0.036);
      }
    });
  }
  pair(0, -0.10, 0x33363b, false);
  pair(0, 0.10, 0x8a5a36, true);
  pair(1, 0.09, 0xb9bcc0, false);
  pair(2, -0.09, 0x3f4f63, false);
  pair(3, 0.08, 0x4a4d50, true);

  // ---------- Lidah mertua, pot hitam diameter 25 cm ----------
  addSnakePlant(furniture, 0.58, FL, 6.67, 0.62, 15);
  addSnakePlant(furniture, 2.40, FL, 6.67, 0.54, 13);

  // ---------- 3 pot dinding di atas rak sepatu, isi sirih gading ----------
  const shape = new THREE.Shape(); // daun bentuk hati
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.62, -0.22, -0.62, 0.55, 0, 1);
  shape.bezierCurveTo(0.62, 0.55, 0.62, -0.22, 0, 0);
  const heart = new THREE.ShapeGeometry(shape, 6);
  const matVine = std({ color: 0x5f8f42, roughness: 0.5, side: THREE.DoubleSide });
  const tones = [0x5f8f42, 0x7fa84f, 0x4b7a3a, 0x9bbb62].map((c) => new THREE.Color(c));
  matVine.color.set(0xffffff);
  const potShape = new THREE.CylinderGeometry(0.085, 0.060, 0.13, 28, 1, false, 0, Math.PI);
  const PER = 34;
  function wallPot(z, seed) {
    const g = new THREE.Group();
    g.position.set(0.133, FL + 1.42, z);
    furniture.add(g);
    put(g, potShape, pot, 0, 0, 0);
    put(g, new THREE.BoxGeometry(0.006, 0.15, 0.17), pot, 0.003, 0.005, 0);
    const leaves = new THREE.InstancedMesh(heart, matVine, PER), o = new THREE.Object3D();
    o.rotation.order = "YXZ";
    for (let i = 0; i < PER; i++) {
      const strand = i % 5, k = Math.floor(i / 5), u = (strand - 2) / 2; // 5 sulur menjuntai
      const drop = k * 0.045 * (1 + ((strand * 7 + seed) % 4) * 0.22);
      o.position.set(0.055 + 0.045 * Math.min(1, k * 0.6) * (1 - Math.abs(u) * 0.4) + (i % 2) * 0.010, 0.085 - drop, u * 0.075 + Math.sin(i * 1.9 + seed) * 0.014);
      o.rotation.set(k ? 2.5 : 0.9, Math.PI / 2 + Math.sin(i * 2.3 + seed) * 0.9, 0);
      o.scale.setScalar(0.046 + ((i * 5 + seed) % 4) * 0.006);
      o.updateMatrix();
      leaves.setMatrixAt(i, o.matrix);
      leaves.setColorAt(i, tones[(i * 3 + seed) % 4]);
    }
    leaves.castShadow = true;
    g.add(leaves);
  }
  [6.62, 6.92, 7.22].forEach((z, i) => wallPot(z, i * 3 + 1));

  // ---------- Keset PVC "welcome" 60 x 40 cm ----------
  const matMat = std({ roughness: 1, map: paint(384, 256, (c, w, h) => {
    c.fillStyle = "#4b4d50";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = `rgba(${i % 2 ? "20,20,22" : "150,152,155"},.16)`;
      c.fillRect((i * 97.3) % w, (i * 53.7) % h, 2, 2);
    }
    c.strokeStyle = c.fillStyle = "#d9d3c6";
    c.lineWidth = 5;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.font = "600 64px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("welcome", w / 2, h / 2 + 2);
  }) });
  put(furniture, new THREE.BoxGeometry(0.60, 0.012, 0.40), [black, black, matMat, black, black, black], 1.70, FL + 0.007, 6.74);

  return { setMood(mood) { matWall.emissiveIntensity = { day: 0.24, sunset: 0.08, night: 0 }[mood]; } };
}
