import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CEILING_Y, FL } from "../house/levels.js";
import { pipeGeometry } from "../engine/pipe.js";
import { canvasToSafeTexture } from "../engine/textures.js";
import { addCeilingBulb } from "../decor/ceiling-bulb.js";
import { BULBS } from "./room-lamp.js";

// Ruang kerja sekaligus ruang ganti, bisa dipakai salat berdua (X 2.765 -> 4.87, Z 0.13 -> 2.535).
// Dinding: setengah bawah sage green, sisanya putih.
// Meja menempel di dinding lorong (Z 2.535). Kiblat ke dinding belakang rumah (Z 0.13),
// jadi lantai di antaranya dibiarkan kosong.
export function buildStudy({ groups, finish }) {
  const { furniture } = groups;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const paint = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = canvasToSafeTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wood = (base, dark, light) => paint(256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      c.fillStyle = rnd() > 0.4 ? dark : light;
      c.globalAlpha = 0.05 + rnd() * 0.13;
      c.fillRect(0, rnd() * h, w, 0.6 + rnd() * 2.4);
    }
    c.globalAlpha = 1;
  });
  const M = {
    teak: std({ map: wood("#9c5a2b", "#5e2f12", "#cf8a4c"), roughness: 0.42 }),
    teakDark: std({ color: 0x5d3216, roughness: 0.6 }),
    oak: std({ map: wood("#d8bd92", "#a47f4f", "#f1dfc0"), roughness: 0.6 }),
    white: std({ color: 0xf2f3f4, roughness: 0.42 }),
    black: std({ color: 0x1f2022, roughness: 0.6 }),
    seat: std({ color: 0x232427, roughness: 0.95 }),
    chrome: std({ color: 0xc9ccd0, roughness: 0.25, metalness: 0.7 }),
    silver: std({ color: 0xbfc3c8, roughness: 0.35, metalness: 0.4 }),
    screen: std({ color: 0x1a2433, emissive: 0x3a5f8f, emissiveIntensity: 0.35, roughness: 0.2 }),
    bulb: std({ color: 0xfff4dc, emissive: 0xffd9a0, emissiveIntensity: 0.2 }),
    mesh: std({ color: 0x17181a, roughness: 0.9, transparent: true, opacity: 0.86, side: THREE.DoubleSide }),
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
    put(p, new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 3, r), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const cyl = (p, r1, r2, h, x, y, z, mat, seg = 20) => put(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
  const rod = (p, a, b, r, mat) => {
    const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), len = v.length();
    const m = put(p, new THREE.CylinderGeometry(r, r, len, 10), mat, ...A.addScaledVector(v, 0.5).toArray());
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    return m;
  };
  const group = (x, y, z, ry = 0, wall = "") => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.userData.wall = wall;
    furniture.add(g);
    return g;
  };

  // ---------- Meja kayu 120 x 60 x 75 cm: 3 laci di kiri, laci + lemari di kanan ----------
  const deskX = 4.255, deskZ = 2.23;
  const D = group(deskX, FL, deskZ, Math.PI); // muka laci = +z lokal
  soft(D, -0.60, 0.60, 0.722, 0.75, -0.30, 0.30, M.teak, 0.006);
  for (const x of [-0.548, 0.548]) for (const z of [-0.25, 0.25]) box(D, x - 0.024, x + 0.024, 0, 0.722, z - 0.024, z + 0.024, M.teak);
  const front = 0.262;
  const handle = (x, y, len, upright) => {
    const h = put(D, new RoundedBoxGeometry(upright ? 0.012 : len, upright ? len : 0.012, 0.010, 2, 0.004), M.chrome, x, y, front + 0.026);
    [-1, 1].forEach((k) => box(D, x + (upright ? 0 : k * len * 0.4) - 0.004, x + (upright ? 0 : k * len * 0.4) + 0.004,
      y + (upright ? k * len * 0.4 : 0) - 0.004, y + (upright ? k * len * 0.4 : 0) + 0.004, front, front + 0.022, M.chrome));
    return h;
  };
  const panel = (x1, x2, y1, y2) => {
    box(D, x1, x2, y1, y2, front - 0.008, front - 0.001, M.teakDark);
    soft(D, x1 + 0.007, x2 - 0.007, y1 + 0.007, y2 - 0.007, front - 0.010, front + 0.006, M.teak, 0.004);
  };
  [-1, 1].forEach((k) => {
    const a = k * 0.225, b = k * 0.545, x1 = Math.min(a, b), x2 = Math.max(a, b);
    box(D, x1, x2, 0.18, 0.722, -0.255, front - 0.008, M.teak);
    if (k < 0) [[0.55, 0.70], [0.385, 0.535], [0.20, 0.37]].forEach(([y1, y2]) => {
      panel(x1 + 0.028, x2 - 0.012, y1, y2);
      handle((x1 + x2) / 2 + 0.008, (y1 + y2) / 2, 0.11);
    });
    else {
      panel(x1 + 0.012, x2 - 0.028, 0.55, 0.70);
      handle((x1 + x2) / 2 - 0.008, 0.625, 0.11);
      panel(x1 + 0.012, x2 - 0.028, 0.20, 0.535);
      handle(x1 + 0.038, 0.43, 0.12, true);
    }
  });
  box(D, -0.225, 0.225, 0.30, 0.722, -0.215, -0.200, M.teak);
  box(D, -0.225, 0.225, 0.26, 0.30, -0.225, -0.185, M.teak);

  // ---------- Laptop dan mouse (barang sendiri, sebagai pembanding skala) ----------
  const L = group(deskX, FL + 0.75, deskZ + 0.02, Math.PI);
  soft(L, -0.16, 0.16, 0.002, 0.016, -0.11, 0.11, M.silver, 0.005);
  box(L, -0.135, 0.135, 0.016, 0.0165, -0.075, 0.02, M.black);
  const lid = new THREE.Group();
  lid.position.set(0, 0.014, -0.108);
  lid.rotation.x = -0.28;
  L.add(lid);
  soft(lid, -0.16, 0.16, 0, 0.215, -0.006, 0, M.silver, 0.003);
  box(lid, -0.152, 0.152, 0.010, 0.207, 0, 0.0012, M.screen);
  put(L, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.black, 0.235, 0.001, 0.05).scale.set(0.030, 0.026, 0.050);

  // ---------- Lampu arsitek MT-811 hitam, dijepit di sudut meja ----------
  const A = group(4.78, FL + 0.75, 2.40);
  box(A, -0.022, 0.022, -0.055, 0.012, -0.022, 0.030, M.black);
  cyl(A, 0.010, 0.010, 0.05, 0, 0.03, 0, M.black);
  const elbow = [-0.02, 0.38, 0.05], tip = [-0.24, 0.50, -0.14];
  [-0.012, 0.012].forEach((d) => {
    rod(A, [d, 0.05, 0], [elbow[0] + d, elbow[1], elbow[2]], 0.005, M.black);
    rod(A, [elbow[0], elbow[1] + d, elbow[2]], [tip[0], tip[1] + d, tip[2]], 0.005, M.black);
  });
  put(A, new THREE.SphereGeometry(0.016, 14, 10), M.black, ...elbow);
  const shade = new THREE.Group();
  shade.position.set(...tip);
  shade.rotation.set(0.25, 0, 0.35);
  A.add(shade);
  const matShade = std({ color: 0x1f2022, roughness: 0.5, side: THREE.DoubleSide });
  put(shade, new THREE.LatheGeometry([[0.022, 0.03], [0.030, 0], [0.040, -0.03], [0.072, -0.085], [0.078, -0.12]].map(([r, y]) => new THREE.Vector2(r, y)), 36), matShade, 0, 0, 0);
  put(shade, new THREE.SphereGeometry(0.030, 16, 12), M.bulb, 0, -0.075, 0);

  // ---------- Kursi KUCADI BlackNet 50 x 50 cm, tinggi 106 cm (bisa 102 - 110) ----------
  const C = group(deskX, FL, 1.665); // menghadap meja, +z
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, x = Math.sin(a), z = Math.cos(a);
    rod(C, [x * 0.03, 0.115, z * 0.03], [x * 0.215, 0.075, z * 0.215], 0.017, M.white);
    const w = cyl(C, 0.026, 0.026, 0.036, x * 0.222, 0.026, z * 0.222, M.black, 16);
    w.rotation.set(0, a + 0.6, Math.PI / 2, "YXZ");
    cyl(C, 0.010, 0.010, 0.03, x * 0.218, 0.062, z * 0.218, M.black, 10);
  }
  cyl(C, 0.040, 0.046, 0.055, 0, 0.115, 0, M.white);
  cyl(C, 0.026, 0.026, 0.14, 0, 0.20, 0, M.black);
  cyl(C, 0.016, 0.016, 0.16, 0, 0.32, 0, M.chrome);
  box(C, -0.09, 0.09, 0.375, 0.40, -0.10, 0.10, M.black);
  soft(C, -0.24, 0.24, 0.395, 0.47, -0.21, 0.25, M.seat, 0.034);

  // Bingkai putih berlubang; `w1`/`w2` = lebar bawah/atas
  const outline = (P, w1, w2, h, r) => {
    P.moveTo(-w1 / 2 + r, 0);
    P.lineTo(w1 / 2 - r, 0);
    P.quadraticCurveTo(w1 / 2, 0, w1 / 2 + (w2 - w1) / 2 * (r / h), r);
    P.lineTo(w2 / 2 - (w2 - w1) / 2 * (r / h), h - r);
    P.quadraticCurveTo(w2 / 2, h, w2 / 2 - r, h);
    P.lineTo(-w2 / 2 + r, h);
    P.quadraticCurveTo(-w2 / 2, h, -w2 / 2 + (w2 - w1) / 2 * (r / h), h - r);
    P.lineTo(-w1 / 2 - (w2 - w1) / 2 * (r / h), r);
    P.quadraticCurveTo(-w1 / 2, 0, -w1 / 2 + r, 0);
    return P;
  };
  const bend = (geo, k) => { // melengkung mengikuti punggung
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * p.getX(i) ** 2);
    geo.computeVertexNormals();
    return geo;
  };
  const ring = (parent, w1, w2, h, r, t, k) => {
    const shape = outline(new THREE.Shape(), w1, w2, h, r);
    const hole = new THREE.Path(outline(new THREE.Path(), w1 - t * 2, w2 - t * 2, h - t * 2, r * 0.8).getPoints(8).map((q) => new THREE.Vector2(q.x, q.y + t)));
    shape.holes.push(hole);
    put(parent, bend(new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 8 }), k), M.white, 0, 0, -0.008);
    const net = new THREE.PlaneGeometry(1, 1, 10, 2);
    const p = net.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.5, w = w1 + (w2 - w1) * v - t * 1.7;
      p.setXY(i, p.getX(i) * w, t * 0.85 + v * (h - t * 1.7));
    }
    put(parent, bend(net, k), M.mesh, 0, 0, 0.002);
  };
  const B = new THREE.Group(); // sandaran, sedikit rebah ke belakang
  B.position.set(0, 0.455, -0.195);
  B.rotation.x = -0.10;
  C.add(B);
  ring(B, 0.40, 0.44, 0.44, 0.07, 0.036, 0.55);
  soft(B, -0.165, 0.165, 0.150, 0.166, -0.004, 0.020, M.white, 0.005);
  soft(B, -0.105, 0.105, 0.050, 0.145, -0.022, -0.010, M.white, 0.005);
  for (let i = 0; i < 9; i++) box(B, -0.088 + i * 0.022 - 0.003, -0.088 + i * 0.022 + 0.003, 0.062, 0.134, -0.024, -0.021, M.black);
  soft(B, -0.022, 0.022, 0.36, 0.52, -0.034, -0.014, M.white, 0.008);
  const N = new THREE.Group();
  N.position.set(0, 0.475, 0.012);
  N.rotation.x = 0.12;
  B.add(N);
  ring(N, 0.24, 0.27, 0.13, 0.05, 0.022, 1.3);
  [-1, 1].forEach((k) => { // sandaran tangan
    put(C, pipeGeometry([[k * 0.18, 0.425, -0.05], [k * 0.236, 0.44, -0.13], [k * 0.236, 0.625, -0.13], [k * 0.236, 0.645, 0.02]], 0.015, 0.06), M.white, 0, 0, 0);
    soft(C, k * 0.236 - 0.024, k * 0.236 + 0.024, 0.640, 0.662, -0.13, 0.11, M.white, 0.010);
  });

  // ---------- 2 ambalan motif oak 60 x 20 x 4 cm di atas meja ----------
  const S = group(deskX, FL + 1.38, 2.435, 0, "s");
  box(S, -0.60, -0.001, 0, 0.04, -0.10, 0.10, M.oak);
  box(S, 0.001, 0.60, 0, 0.04, -0.10, 0.10, M.oak);
  const books = [[0.026, 0.21, 0x2f4858], [0.034, 0.23, 0xe6dfd1], [0.022, 0.19, 0x9a5a3c], [0.030, 0.22, 0x55624a], [0.024, 0.20, 0x1f2022], [0.036, 0.24, 0xc9b48f], [0.024, 0.21, 0x7a8b99]];
  let bx = -0.50;
  books.forEach(([w, h, color]) => { box(S, bx, bx + w - 0.002, 0.04, 0.04 + h, -0.075, 0.075, std({ color, roughness: 0.75 })); bx += w; });
  // 2 sajadah vanilla 70 x 110 cm, dilipat jadi 37 x 18 cm
  const matMat = std({ color: 0xe2d2b2, roughness: 1 }), matEdge = std({ color: 0xc3a87c, roughness: 1 });
  for (let n = 0; n < 2; n++) for (let i = 0; i < 4; i++) {
    const y = 0.041 + n * 0.054 + i * 0.013;
    soft(S, -0.235 + n * 0.004, 0.135 - n * 0.004, y, y + 0.0128, -0.090, 0.088, i === 3 ? matEdge : matMat, 0.006);
  }
  // Al-Qur'an di atas dudukan kayu kecil
  const Q = new THREE.Group();
  Q.position.set(0.40, 0.04, 0);
  S.add(Q);
  box(Q, -0.085, 0.085, 0, 0.012, -0.055, 0.055, M.oak);
  const quran = std({ map: paint(128, 180, (c, w, h) => {
    c.fillStyle = "#1f5140";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d8b766";
    c.lineWidth = 4;
    c.strokeRect(9, 9, w - 18, h - 18);
    c.lineWidth = 2;
    c.strokeRect(16, 16, w - 32, h - 32);
    c.fillStyle = "#d8b766";
    c.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 24 : 34; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); }
    c.fill();
    c.fillStyle = "#1f5140";
    c.beginPath(); c.arc(w / 2, h / 2, 17, 0, 7); c.fill();
  }), roughness: 0.5 });
  const cover = std({ color: 0x1f5140, roughness: 0.5 });
  const book = put(Q, new THREE.BoxGeometry(0.145, 0.205, 0.035), [std({ color: 0xefe6d0 }), cover, cover, cover, quran, quran], 0, 0.112, 0.012);
  book.rotation.x = 0.2;

  // ---------- Lemari besi geser 120 x 50 x 185 cm, dua pintu putih polos, di dinding kanan ----------
  // Dinding belakang (arah kiblat) tetap kosong, dan sisa lantai di depannya 1,60 m.
  const W = group(4.865, FL, 0.735, -Math.PI / 2, "e");
  const cw = 0.60, cd = 0.50, ch = 1.85, foot = 0.02;
  box(W, -cw, -cw + 0.02, foot, ch, 0, cd, M.white);
  box(W, cw - 0.02, cw, foot, ch, 0, cd, M.white);
  box(W, -cw + 0.02, cw - 0.02, foot, 0.07, 0, cd, M.white);
  box(W, -cw + 0.02, cw - 0.02, ch - 0.06, ch, 0, cd, M.white);
  box(W, -cw + 0.02, cw - 0.02, 0.07, ch - 0.06, 0, 0.42, M.white);
  for (const x of [-cw + 0.05, 0, cw - 0.05]) for (const z of [0.06, cd - 0.05]) cyl(W, 0.020, 0.020, foot, x, foot / 2, z, M.black);
  box(W, -cw + 0.022, 0.015, 0.075, ch - 0.065, 0.470, 0.492, M.white);
  box(W, -0.015, cw - 0.022, 0.075, ch - 0.065, 0.444, 0.466, M.white);
  soft(W, -0.568, -0.550, 0.82, 1.04, 0.486, 0.496, M.silver, 0.004);
  soft(W, 0.550, 0.568, 0.82, 1.04, 0.460, 0.470, M.silver, 0.004);
  soft(W, -0.012, 0.004, 0.88, 0.99, 0.488, 0.499, M.silver, 0.004); // kunci

  // ---------- Gantungan 45 cm, mukena dan sarung: di dinding kiri, antara jendela dapur dan pintu ----------
  const H = group(2.767, FL + 1.65, 1.47, Math.PI, "w");
  box(H, -0.006, 0, -0.02, 0.02, -0.225, 0.225, M.black);
  for (let i = 0; i < 5; i++) {
    const z = -0.18 + i * 0.09;
    put(H, pipeGeometry([[0, 0.008, z], [-0.045, 0.012, z], [-0.050, 0.035, z]], 0.005, 0.012), M.black, 0, 0, 0);
    put(H, pipeGeometry([[0, -0.008, z], [-0.032, -0.030, z], [-0.040, -0.008, z]], 0.005, 0.012), M.black, 0, 0, 0);
  }
  const cloth = (z, w, h, mat, waves) => { // kain tergantung: menyempit di kait, melebar ke bawah
    const geo = new THREE.PlaneGeometry(1, 1, 36, 14), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = 0.5 - p.getY(i), s = 0.28 + 0.72 * Math.min(1, v * 2.6) ** 0.6;
      p.setXYZ(i, -0.042 - 0.016 * Math.sin(u * waves) * (0.4 + v) - 0.012 * v, 0.012 - v * h - 0.02 * Math.cos(u * 3) * v, z + u * w * s);
    }
    geo.computeVertexNormals();
    put(H, geo, mat, 0, 0, 0);
  };
  cloth(-0.115, 0.23, 0.86, std({ color: 0xf0ede6, roughness: 0.95, side: THREE.DoubleSide }), 24);
  cloth(0.12, 0.20, 0.66, std({ side: THREE.DoubleSide, roughness: 0.95, map: paint(128, 128, (c, w, h) => {
    c.fillStyle = "#56616b";
    c.fillRect(0, 0, w, h);
    [[0, 26, "rgba(28,36,46,.55)"], [44, 8, "rgba(235,230,215,.5)"], [70, 22, "rgba(28,36,46,.4)"], [106, 5, "rgba(190,150,95,.7)"]].forEach(([a, b, col]) => {
      c.fillStyle = col;
      c.fillRect(a, 0, b, h);
      c.fillRect(0, a, w, b);
    });
  }, 2, 5) }), 20);

  // ---------- Karpet bulu coklat 120 x 160 cm, melintang; cukup untuk dua sajadah ----------
  // Bulunya beberapa lapis tipis berlubang; makin atas makin jarang dan makin terang.
  const K = group(3.565, FL, 0.76, Math.PI / 2);
  const RUG = 0.014, SHELLS = 6;
  box(K, -0.595, 0.595, 0.001, 0.004, -0.795, 0.795, std({ color: 0x74492c, roughness: 1 }));
  const fur = [];
  for (let i = 0; i < 5200; i++) fur.push([rnd() * 256, rnd() * 256, rnd(), rnd() * 6.3, rnd()]);
  for (let k = 1; k <= SHELLS; k++) {
    const t = k / SHELLS;
    const map = paint(256, 256, (c) => {
      for (const [x, y, len, a, tone] of fur) {
        if (len < t * 0.8) continue;
        const v = 0.72 + t * 0.30 + tone * 0.22;
        c.fillStyle = `rgb(${(182 * v) | 0},${(130 * v) | 0},${(90 * v) | 0})`;
        c.fillRect(x + Math.cos(a) * t * 3, y + Math.sin(a) * t * 3, 2.6 - t, 2.6 - t);
      }
    }, 5, 7);
    const geo = new THREE.PlaneGeometry(1.19 + t * 0.012, 1.59 + t * 0.012);
    geo.rotateX(-Math.PI / 2);
    put(K, geo, std({ map, alphaTest: 0.5, roughness: 1 }), 0, 0.004 + t * (RUG - 0.004), 0).castShadow = false;
  }

  // ---------- Cat sage green: setengah dinding 1,20 m ----------
  const sage = std({ color: 0xa3b496, roughness: 0.92 });
  const [x1, x2, z1, z2] = [2.765, 4.87, 0.13, 2.535], half = FL + 1.20, thin = 0.003;
  const coat = (...b) => { box(finish, ...b, sage).castShadow = false; };
  coat(x2 - thin, x2, FL, half, z1, z2);
  coat(3.62, x2, FL, half, z2 - thin, z2);
  coat(x1, x2, FL, half, z1, z1 + thin);
  coat(x1, x1 + thin, FL, half, z1, 0.30);
  coat(x1, x1 + thin, FL, 1.15, 0.30, 1.15); // di bawah jendela dapur
  coat(x1, x1 + thin, FL, half, 1.15, z2);

  // ---------- Gitar akustik 102 x 40 cm di gantungan dinding, sejangkauan kursi ----------
  // y = 0 di titik gantung (pangkal kepala gitar), +z menjauhi dinding.
  const G = group(4.867, FL + 1.80, 1.56, -Math.PI / 2, "e");
  const top = std({ map: wood("#d9ab68", "#b07c3c", "#eccb93"), roughness: 0.35 });
  top.map.repeat.set(3, 3);
  top.map.rotation = Math.PI / 2;
  const rosewood = std({ color: 0x3a2318, roughness: 0.5 });
  const mahogany = std({ color: 0x7a3e20, roughness: 0.4 });
  const side = [[0.0, -0.36], [0.095, -0.362], [0.143, -0.40], [0.140, -0.47], [0.121, -0.545], [0.150, -0.62], [0.198, -0.69], [0.192, -0.79], [0.120, -0.838], [0.0, -0.856]];
  const curve = new THREE.CatmullRomCurve3([...side, ...side.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector3(x, y, 0)), true, "centripetal");
  const body = new THREE.Shape(curve.getPoints(110).map((q) => new THREE.Vector2(q.x, q.y)));
  put(G, new THREE.ExtrudeGeometry(body, { depth: 0.092, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), [top, mahogany], 0, 0, 0.030);
  const disc = (r, z, mat) => { put(G, new THREE.CircleGeometry(r, 40), mat, 0, -0.50, z).castShadow = false; };
  disc(0.062, 0.1254, rosewood);
  disc(0.057, 0.1257, top);
  disc(0.050, 0.1260, M.black);
  box(G, -0.080, 0.080, -0.715, -0.688, 0.125, 0.134, rosewood); // bridge
  box(G, -0.024, 0.024, -0.39, 0, 0.104, 0.126, mahogany); // leher
  box(G, -0.026, 0.026, -0.455, 0, 0.126, 0.132, rosewood); // papan nada
  for (let i = 1; i <= 17; i++) box(G, -0.026, 0.026, -0.648 * (1 - 2 ** (-i / 12)) - 0.0006, -0.648 * (1 - 2 ** (-i / 12)) + 0.0006, 0.132, 0.1328, M.chrome).castShadow = false;
  box(G, -0.024, 0.024, -0.003, 0.003, 0.126, 0.1345, M.white); // nut
  const head = put(G, new RoundedBoxGeometry(0.074, 0.175, 0.016, 2, 0.006), rosewood, 0, 0.088, 0.108);
  head.rotation.x = -0.16;
  for (const k of [-1, 1]) for (const y of [0.045, 0.090, 0.135]) cyl(G, 0.007, 0.007, 0.022, k * 0.046, y, 0.112 - y * 0.16, M.chrome, 12).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) box(G, -0.0195 + i * 0.0078 - 0.0005, -0.0195 + i * 0.0078 + 0.0005, -0.700, 0, 0.1345, 0.1353, M.silver).castShadow = false;
  soft(G, -0.035, 0.035, -0.04, 0.06, 0, 0.014, M.black, 0.005); // gantungan: pelat dan garpu berlapis busa
  rod(G, [0, 0.010, 0.010], [0, 0.010, 0.075], 0.006, M.black);
  [-1, 1].forEach((k) => put(G, pipeGeometry([[0, 0.010, 0.075], [k * 0.040, 0.010, 0.080], [k * 0.040, 0.010, 0.135], [k * 0.040, 0.026, 0.142]], 0.008, 0.012), M.black, 0, 0, 0));

  // ---------- Strip LED warm white di bawah ambalan ----------
  const led = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });
  box(S, -0.59, 0.59, -0.004, 0, 0.074, 0.082, led).castShadow = false;
  const glow = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(8, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#d9a968");
    g.addColorStop(0.35, "#4d3820");
    g.addColorStop(1, "#000000");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }) });
  glow.map.wrapT = THREE.ClampToEdgeWrapping; // supaya terang di atas tidak bocor ke tepi bawah
  const wash = put(S, new THREE.PlaneGeometry(1.2, 0.60), glow, 0, -0.30, 0.095);
  wash.rotation.y = Math.PI;
  wash.castShadow = wash.receiveShadow = false;

  const { at: [lampX, lampZ], color } = BULBS.back;
  const bulb = addCeilingBulb(furniture, lampX, CEILING_Y, lampZ, color);

  return {
    setMood(mood) {
      bulb.setMood(mood);
      glow.opacity = { day: 0.25, sunset: 0.75, night: 0.95 }[mood];
      M.bulb.emissiveIntensity = { day: 0.2, sunset: 1.0, night: 1.6 }[mood];
      M.screen.emissiveIntensity = { day: 0.35, sunset: 0.6, night: 0.8 }[mood];
    },
  };
}
