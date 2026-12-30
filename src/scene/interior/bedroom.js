import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CEILING_Y, FL } from "../house/levels.js";
import { pipeGeometry } from "../engine/pipe.js";
import { canvasToSafeTexture } from "../engine/textures.js";
import { addCeilingBulb } from "../decor/ceiling-bulb.js";
import { BULBS } from "./room-lamp.js";

// Kamar depan untuk berdua (X 2.765 -> 4.87, Z 4.765 -> 7.27, ditambah lorong pintu di Z 4.36).
// Kasur melintang di sisi jendela, kepala di dinding kanan. Lemari geser di dinding seberangnya,
// jadi jalur 60 cm di antaranya cukup: tidak ada pintu lemari yang membuka ke arah kasur.
export function buildBedroom({ groups, finish }) {
  const { furniture } = groups;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const paint = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = canvasToSafeTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const weave = (base, dark, light, rep) => paint(128, 128, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      c.globalAlpha = 0.06 + rnd() * 0.14;
      c.fillStyle = (x + y) % 8 ? dark : light;
      c.fillRect(x, y, 3.4, 3.4);
    }
    c.globalAlpha = 1;
  }, rep, rep);
  const M = {
    wall: std({ color: 0xc09a84, roughness: 0.95 }),
    white: std({ color: 0xf3f3f1, roughness: 0.4 }),
    steel: std({ color: 0x1d1e20, roughness: 0.5, metalness: 0.3 }),
    grey: std({ color: 0xa9adb1, roughness: 0.35, metalness: 0.5 }),
    latte: std({ map: weave("#dcc3a9", "#b3957a", "#f3e2d0", 5), roughness: 0.95 }),
    lattePillow: std({ map: weave("#e6d1ba", "#bfa188", "#f8eadb", 3), roughness: 0.95 }),
    throw: std({ map: weave("#7b5a45", "#4d3526", "#a07c62", 6), roughness: 1 }),
    curtain: std({ map: weave("#efe4d0", "#cfbfa4", "#fff8ea", 4), roughness: 0.95, side: THREE.DoubleSide }),
    oscar: std({ color: 0xe9dcc6, roughness: 0.55 }),
    gap: std({ color: 0x5b5146, roughness: 1 }),
    felt: std({ roughness: 1, map: paint(256, 256, (c, w, h) => { // bludru abu muda berbintik
      c.fillStyle = "#b4b2ae";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        c.globalAlpha = 0.10 + rnd() * 0.22;
        c.fillStyle = rnd() > 0.5 ? "#8b8985" : "#d9d7d2";
        c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2);
      }
      c.globalAlpha = 1;
    }, 2.2, 2.2) }),
    oak: std({ color: 0xd8bd92, roughness: 0.6 }),
    lamp: std({ color: 0xfff6e6, emissive: 0xffc987, emissiveIntensity: 0.5 }),
    leaf: std({ color: 0x5d7c4a, roughness: 0.6, side: THREE.DoubleSide }),
  };
  const put = (p, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const box = (p, x1, x2, y1, y2, z1, z2, mat) =>
    put(p, new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const soft = (p, x1, x2, y1, y2, z1, z2, mat, r) =>
    put(p, new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 4, r), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const cyl = (p, r, h, x, y, z, mat, seg = 20) => put(p, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z);
  const group = (x, y, z, ry = 0, wall = "") => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.userData.wall = wall;
    furniture.add(g);
    return g;
  };
  const [x1, x2, z1, z2] = [2.765, 4.87, 4.765, 7.27];

  // ---------- Cat terakota lembut: setengah dinding 1 m ----------
  const half = FL + 1.00, thin = 0.003;
  const coat = (a, b, y, c, d) => { box(finish, a, b, FL, y, c, d, M.wall).castShadow = false; };
  coat(x2 - thin, x2, half, z1, z2);
  coat(3.55, x2, half, z1, z1 + thin);
  coat(x1, x1 + thin, half, z1, z2);
  coat(x1, 3.74, 1.05, z2 - thin, z2); // di bawah jendela
  coat(3.74, x2, half, z2 - thin, z2);

  // ---------- Karpet bludru meteran selebar 2 m, tebal 5 mm: satu lembar 2,91 m sampai ambang pintu ----------
  // Celah 10 cm di dinding kanan ditutup potongan sisa dari bagian pintu.
  const cut = [
    [[x1, 4.36], [3.55, 4.36], [3.55, z1], [x1 + 2.0, z1], [x1 + 2.0, z2], [x1, z2]],
    [[x1 + 2.0, 5.20], [x2, 5.20], [x2, 5.95], [x1 + 2.0, 5.95]],
  ].map((pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  const rug = new THREE.ExtrudeGeometry(cut, { depth: 0.005, bevelEnabled: false });
  rug.rotateX(-Math.PI / 2);
  put(furniture, rug, M.felt, 0, FL + 0.001, 0).castShadow = false;

  // ---------- Divan box 140 x 200 cm, 2 laci di sisi jalur jalan + kasur in the box 140 x 200 ----------
  // Tinggi divan 28 cm dan tebal kasur 20 cm masih perkiraan.
  const bedZ = 6.565; // sumbu kasur
  const B = group(3.862, FL + 0.006, bedZ); // x lokal: -1 kaki, +1 kepala; -z = jalur jalan
  const L = 1.0, W = 0.70, top = 0.28;
  soft(B, -L, L, 0.04, top, -W + 0.006, W, M.oscar, 0.012);
  box(B, -L + 0.05, L - 0.05, top, top + 0.002, -W + 0.05, W - 0.05, M.steel);
  for (const x of [-L + 0.06, 0, L - 0.06]) for (const z of [-W + 0.08, W - 0.06]) cyl(B, 0.022, 0.04, x, 0.02, z, M.steel);
  [[-0.84, -0.06], [0.00, 0.78]].forEach(([a, b]) => {
    box(B, a - 0.006, b + 0.006, 0.064, 0.246, -W + 0.002, -W + 0.008, M.gap);
    soft(B, a, b, 0.07, 0.24, -W - 0.006, -W + 0.010, M.oscar, 0.005);
    soft(B, (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 0.172, 0.186, -W - 0.022, -W - 0.004, M.grey, 0.005);
  });
  const bed = top + 0.20;
  soft(B, -L, L, top, bed, -W, W, M.latte, 0.055);
  [-0.345, 0.345].forEach((z, i) => { // bantal dan guling masing-masing
    const p = put(B, new RoundedBoxGeometry(0.42, 0.15, 0.62, 5, 0.07), M.lattePillow, 0.74, bed + 0.085, z);
    p.rotation.set(0, i ? 0.05 : -0.04, 0.28);
    const g = put(B, new THREE.CapsuleGeometry(0.085, 0.52, 8, 24), M.lattePillow, 0.41, bed + 0.080, z);
    g.rotation.x = Math.PI / 2;
  });
  // Selimut terlipat di bagian kaki, menjuntai di sisi jalur jalan
  soft(B, -0.90, -0.18, bed - 0.002, bed + 0.018, -W - 0.012, W + 0.004, M.throw, 0.008);
  soft(B, -0.90, -0.18, bed - 0.19, bed + 0.016, -W - 0.014, -W + 0.002, M.throw, 0.007);
  soft(B, -0.40, -0.18, bed + 0.016, bed + 0.032, -W - 0.014, W + 0.004, M.throw, 0.008);

  // ---------- Lemari besi geser 120 x 50 x 185 cm, dua pintu putih polos ----------
  const C = group(4.255, FL, z1 + 0.005, 0, "n");
  const cw = 0.60, cd = 0.50, ch = 1.85, foot = 0.02;
  box(C, -cw, -cw + 0.02, foot, ch, 0, cd, M.white);
  box(C, cw - 0.02, cw, foot, ch, 0, cd, M.white);
  box(C, -cw + 0.02, cw - 0.02, foot, 0.07, 0, cd, M.white);
  box(C, -cw + 0.02, cw - 0.02, ch - 0.06, ch, 0, cd, M.white);
  box(C, -cw + 0.02, cw - 0.02, 0.07, ch - 0.06, 0, 0.42, M.white);
  for (const x of [-cw + 0.05, 0, cw - 0.05]) for (const z of [0.06, cd - 0.05]) cyl(C, 0.020, foot, x, foot / 2, z, M.steel);
  box(C, -cw + 0.022, 0.015, 0.075, ch - 0.065, 0.470, 0.492, M.white);
  box(C, -0.015, cw - 0.022, 0.075, ch - 0.065, 0.444, 0.466, M.white);
  soft(C, -0.568, -0.550, 0.82, 1.04, 0.486, 0.496, M.grey, 0.004);
  soft(C, 0.550, 0.568, 0.82, 1.04, 0.460, 0.470, M.grey, 0.004);
  soft(C, -0.012, 0.004, 0.88, 0.99, 0.488, 0.499, M.grey, 0.004); // kunci

  // ---------- Cermin gantung 40 x 122 cm di dinding kiri ----------
  // Di antara ujung daun pintu yang terbuka (Z 5.02) dan kaki kasur (Z 5.865).
  // Tepi bawah 55 cm: pada tinggi ini badan terlihat dari kepala sampai kaki.
  const V = group(x1 + thin, FL + 0.55, 5.45, Math.PI / 2, "w");
  const plate = (w, h, r) => {
    const a = w / 2, k = new THREE.Shape();
    k.moveTo(-a + r, 0); k.lineTo(a - r, 0); k.absarc(a - r, r, r, -Math.PI / 2, 0);
    k.lineTo(a, h - r); k.absarc(a - r, h - r, r, 0, Math.PI / 2);
    k.lineTo(-a + r, h); k.absarc(-a + r, h - r, r, Math.PI / 2, Math.PI);
    k.lineTo(-a, r); k.absarc(-a + r, r, r, Math.PI, Math.PI * 1.5);
    return k;
  };
  const glass = paint(320, 1024, (c, w, h) => { // pantulan kamar yang disederhanakan
    const g = c.createLinearGradient(0, 0, 0, h);
    [[0, "#e6e9ea"], [0.42, "#eeece8"], [0.425, "#c4a28d"], [0.70, "#b9947f"], [0.705, "#dcc6af"], [0.86, "#c9b098"], [0.865, "#bdbbb7"], [1, "#a9a7a3"]].forEach(([k, col]) => g.addColorStop(k, col));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,.24)";
    [[0.20, 0.22], [0.54, 0.07]].forEach(([u, d]) => {
      c.beginPath(); c.moveTo((u + 0.50) * w, 0); c.lineTo((u + 0.50 + d) * w, 0); c.lineTo((u - 0.20 + d) * w, h); c.lineTo((u - 0.20) * w, h); c.fill();
    });
  });
  glass.repeat.set(1 / 0.37, 1 / 1.19); // UV ShapeGeometry memakai satuan meter
  glass.offset.set(0.5, 0);
  put(V, new THREE.ExtrudeGeometry(plate(0.40, 1.22, 0.06), { depth: 0.022, bevelEnabled: false, curveSegments: 48 }), M.steel, 0, 0, 0);
  put(V, new THREE.ShapeGeometry(plate(0.37, 1.19, 0.045), 48), new THREE.MeshStandardMaterial({ map: glass, roughness: 0.12, metalness: 0.15 }), 0, 0.015, 0.0235).castShadow = false;

  // ---------- Nakas melayang: ambalan 60 x 20 cm, satu untuk tiap orang ----------
  const shelf = (x, y, z, ry, wall) => {
    const g = group(x, y, z, ry, wall);
    box(g, -0.30, 0.30, 0, 0.04, 0, 0.20, M.oak);
    return g;
  };
  const S1 = shelf(x2, FL + 0.54, 5.565, -Math.PI / 2, "e"); // sisi lemari, setinggi kasur
  const S2 = shelf(4.555, FL + 0.90, z2, Math.PI, "s"); // sisi jendela
  soft(S1, 0.02, 0.10, 0.04, 0.049, 0.05, 0.20, M.steel, 0.004); // ponsel
  cyl(S1, 0.034, 0.10, -0.14, 0.09, 0.10, M.white, 28); // gelas
  box(S2, -0.02, 0.14, 0.04, 0.062, 0.03, 0.18, std({ color: 0xc09a84 }));
  box(S2, -0.01, 0.13, 0.062, 0.080, 0.04, 0.18, std({ color: 0xefe6d6 }));
  cyl(S2, 0.040, 0.075, -0.18, 0.078, 0.10, M.white, 28);
  for (let i = 0; i < 11; i++) {
    const m = put(S2, new THREE.SphereGeometry(1, 10, 6), M.leaf, -0.18, 0.15, 0.10), a = i * 2.4, t = 0.35 + (i % 3) * 0.35;
    m.scale.set(0.045, 0.004, 0.020);
    m.rotation.set(0, a, t, "YXZ");
    m.position.add(new THREE.Vector3(Math.cos(a) * 0.036, Math.sin(t) * 0.04 - 0.01, -Math.sin(a) * 0.036));
  }

  // ---------- Kepala kasur: 2 bingkai dan 2 lampu dinding akrilik 14 x 6 cm ----------
  // fullHeight = tidak ikut tampil saat dinding dipotong rendah ("Semua ruangan")
  const H = group(x2 - thin, FL + 1.10, bedZ, -Math.PI / 2, "e"); // +x lokal = ke jendela
  H.userData.fullHeight = true;
  const art = (draw) => std({ map: paint(300, 400, (c, w, h) => { c.fillStyle = "#f4ecdf"; c.fillRect(0, 0, w, h); draw(c, w, h); }), roughness: 0.95 });
  const pics = [
    art((c) => { // matahari
      c.fillStyle = "#c4785a"; c.beginPath(); c.arc(150, 150, 66, 0, 7); c.fill();
      c.strokeStyle = "#5a4032"; c.lineWidth = 6;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40, 268 + i * 26); c.quadraticCurveTo(150, 240 + i * 26, 260, 268 + i * 26); c.stroke(); }
    }),
    art((c) => { // bulan
      c.fillStyle = "#5a4032"; c.beginPath(); c.arc(150, 150, 66, 0, 7); c.fill();
      c.fillStyle = "#f4ecdf"; c.beginPath(); c.arc(178, 134, 58, 0, 7); c.fill();
      c.strokeStyle = "#c4785a"; c.lineWidth = 6;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40, 268 + i * 26); c.quadraticCurveTo(150, 296 + i * 26, 260, 268 + i * 26); c.stroke(); }
    }),
  ];
  pics.forEach((mat, i) => {
    const x = i ? 0.20 : -0.20;
    box(H, x - 0.165, x + 0.165, 0, 0.43, 0, 0.018, M.steel);
    put(H, new THREE.PlaneGeometry(0.29, 0.39), mat, x, 0.215, 0.019).castShadow = false;
  });
  const halo = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#e0a765");
    g.addColorStop(0.4, "#58401f");
    g.addColorStop(1, "#000000");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }) });
  [-0.55, 0.55].forEach((x) => {
    soft(H, x - 0.030, x + 0.030, 0.10, 0.24, 0.022, 0.030, M.lamp, 0.003);
    box(H, x - 0.032, x + 0.032, 0.155, 0.185, 0, 0.035, M.white);
    const h = put(H, new THREE.PlaneGeometry(0.62, 0.72), halo, x, 0.17, 0.003);
    h.castShadow = h.receiveShadow = false;
  });

  // ---------- Gorden blackout cream 2 lembar, tinggi 200 cm ----------
  const G = group(3.30, 0, z2, 0, "s");
  G.userData.fullHeight = true;
  const rodY = 2.95, rodZ = -0.075;
  put(G, pipeGeometry([[-0.52, rodY, rodZ], [0.56, rodY, rodZ]], 0.009, 0), M.steel, 0, 0, 0);
  [-0.525, 0.565].forEach((x) => put(G, new THREE.SphereGeometry(0.016, 16, 12), M.steel, x, rodY, rodZ));
  [-0.47, 0.51].forEach((x) => box(G, x - 0.006, x + 0.006, rodY - 0.012, rodY + 0.012, rodZ, 0, M.steel));
  [[-0.51, -0.17], [0.21, 0.55]].forEach(([a, b]) => {
    const geo = new THREE.PlaneGeometry(1, 2.0, 120, 12), p = geo.attributes.position, n = 6;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i) / 2;
      p.setXYZ(i, a + (b - a) * u, rodY + 0.03 - v * 2.0, rodZ + Math.sin(u * Math.PI * 2 * n) * (0.028 + 0.010 * v));
    }
    geo.computeVertexNormals();
    put(G, geo, M.curtain, 0, 0, 0);
  });

  const { at: [bx, bz], color } = BULBS.front;
  const bulb = addCeilingBulb(furniture, bx, CEILING_Y, bz, color);

  return {
    setMood(mood) {
      const [shine, spread] = { day: [0.35, 0.10], sunset: [0.9, 0.6], night: [1.2, 0.95] }[mood];
      M.lamp.emissiveIntensity = shine;
      halo.opacity = spread;
      bulb.setMood(mood);
    },
  };
}
