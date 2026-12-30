import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Ruang tamu + makan. Batas bersih: X 0.13 -> 2.635 (2,50 m), Z 2.665 -> 6.335 (3,67 m).
// Dinding TV hanya ada di Z 4.70 -> 6.335; sebelum itu bukaan ke lorong.
export function buildLivingRoom({ FL, ceilingY, safeTexture, furniture, finish, ceiling, lights }) {
  let seed = 911;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function paint(size, draw, rx = 1, ry = 1) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const t = safeTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  }
  function grain(ctx, x, w, s, base) {
    ctx.fillStyle = base;
    ctx.fillRect(x, 0, w, s);
    for (let i = 0; i < w * 0.9; i++) {
      ctx.fillStyle = `rgba(${rnd() > 0.45 ? "92,58,26" : "255,236,206"},${0.03 + rnd() * 0.09})`;
      ctx.fillRect(x + rnd() * w, 0, 0.6 + rnd() * 2.2, s);
    }
  }
  const floorTex = (rx, ry) => paint(512, (ctx, s) => {
    const n = 8, w = s / n;
    const tones = ["#c9a67c", "#c19c70", "#d0af87", "#bd986d", "#caa880"];
    for (let i = 0; i < n; i++) {
      grain(ctx, i * w, w, s, tones[i % tones.length]);
      ctx.fillStyle = "rgba(70,44,20,.5)";
      ctx.fillRect(i * w, 0, 1.4, s);
      ctx.fillRect(i * w, ((i * 197) % 512), w, 1.6);
    }
  }, rx, ry);
  const weave = (base, dark, light, rep) => paint(128, (ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = (x + y) % 8 ? dark : light;
      ctx.globalAlpha = 0.12 + rnd() * 0.22;
      ctx.fillRect(x, y, 3.4, 3.4);
    }
    ctx.globalAlpha = 1;
  }, rep, rep);

  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const M = {
    oak: std({ map: paint(256, (c, s) => grain(c, 0, s, s, "#c59d6e")), roughness: 0.55 }),
    slatBack: std({ color: 0x3a2f26 }),
    black: std({ color: 0x1d1e20, roughness: 0.45, metalness: 0.4 }),
    linen: std({ map: weave("#ddd3c3", "#a99c87", "#ffffff", 3), roughness: 0.95 }),
    clay: std({ map: weave("#a85f42", "#6f3a26", "#d08a6c", 2), roughness: 0.95 }),
    olive: std({ map: weave("#6e7355", "#474b36", "#9aa07c", 2), roughness: 0.95 }),
    cream: std({ map: weave("#f0e9dc", "#c9bda8", "#ffffff", 2), roughness: 0.95 }),
    taupe: std({ color: 0xbfa98a, roughness: 0.95 }),
    white: std({ color: 0xf6f3ed, roughness: 0.9 }),
    ceramic: std({ color: 0xe9e2d6, roughness: 0.35 }),
    leaf: std({ color: 0x4f6f3f, roughness: 0.6, side: THREE.DoubleSide }),
    trunk: std({ color: 0x6b4c33 }),
    screen: std({ color: 0x0c0e11, roughness: 0.12, metalness: 0.3 }),
    led: new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
    lantern: std({ color: 0xfff3dc, emissive: 0xffc980, emissiveIntensity: 0.4 }),
  };

  function put(parent, geo, mat, x, y, z, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p, x1, x2, y1, y2, z1, z2, mat, cast = true) =>
    put(p, new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, cast);
  const soft = (p, x1, x2, y1, y2, z1, z2, mat, r = 0.05) =>
    put(p, new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 3, r), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const cyl = (p, r1, r2, h, x, y, z, mat, seg = 24) => put(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);

  // ---------- Lantai, dinding, plafon ----------
  const F = FL + 0.006;
  [[0.13, 2.635, 2.60, 6.335], [2.635, 3.55, 2.665, 4.635]].forEach(([x1, x2, z1, z2]) => {
    box(finish, x1, x2, FL - 0.002, F, z1, z2, std({ map: floorTex((x2 - x1) / 1.1, (z2 - z1) / 1.8), roughness: 0.5 }), false);
  });

  box(finish, 0.13, 0.135, F, FL + 1.15, 2.665, 6.335, M.taupe, false);
  box(finish, 0.13, 0.20, FL + 1.15, FL + 1.175, 2.665, 6.335, M.oak, false);
  box(finish, 0.135, 0.147, F, FL + 0.08, 2.665, 6.335, M.white, false);

  // Panel kisi oak setinggi plafon di dinding TV
  box(finish, 2.617, 2.636, F, ceilingY - 0.14, 4.70, 6.335, M.slatBack, false);
  const slatN = 30, slatH = ceilingY - 0.14 - F;
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.028, slatH, 0.034), M.oak, slatN);
  const mx = new THREE.Matrix4();
  for (let i = 0; i < slatN; i++) slats.setMatrixAt(i, mx.makeTranslation(2.603, F + slatH / 2, 4.722 + i * 0.0548));
  slats.receiveShadow = true;
  finish.add(slats);
  box(finish, 2.60, 2.636, F, ceilingY - 0.14, 4.688, 4.70, M.led, false);

  // Plafon turun 14 cm di sekeliling, lampu LED tersembunyi di tepinya
  const D = ceilingY - 0.14, B = 0.28;
  [[0.13, 2.635, 2.665, 2.665 + B], [0.13, 2.635, 6.335 - B, 6.335], [0.13, 0.13 + B, 2.665 + B, 6.335 - B], [2.635 - B, 2.635, 2.665 + B, 6.335 - B]]
    .forEach(([x1, x2, z1, z2]) => box(ceiling, x1, x2, D, ceilingY, z1, z2, M.white, false));
  const i1 = 0.13 + B, i2 = 2.635 - B, k1 = 2.665 + B, k2 = 6.335 - B, y1 = ceilingY - 0.055, y2 = ceilingY - 0.02;
  box(ceiling, i1, i2, y1, y2, k1, k1 + 0.012, M.led, false);
  box(ceiling, i1, i2, y1, y2, k2 - 0.012, k2, M.led, false);
  box(ceiling, i1, i1 + 0.012, y1, y2, k1, k2, M.led, false);
  box(ceiling, i2 - 0.012, i2, y1, y2, k1, k2, M.led, false);
  [[0.27, 4.2], [0.27, 5.6], [2.49, 5.0], [2.49, 5.95]].forEach(([x, z]) => {
    const d = cyl(ceiling, 0.035, 0.035, 0.006, x, D - 0.002, z, M.led, 16);
    d.castShadow = false;
  });

  // ---------- Sofa 3 dudukan 1,85 × 0,82 m ----------
  const S = new THREE.Group();
  furniture.add(S);
  const s1 = 3.95, s2 = 5.80;
  soft(S, 0.16, 0.95, F + 0.12, F + 0.28, s1, s2, M.linen, 0.04);
  soft(S, 0.16, 0.34, F + 0.20, F + 0.70, s1, s2, M.linen, 0.07);
  soft(S, 0.16, 0.95, F + 0.14, F + 0.56, s1, s1 + 0.15, M.linen, 0.06);
  soft(S, 0.16, 0.95, F + 0.14, F + 0.56, s2 - 0.15, s2, M.linen, 0.06);
  [[4.105, 4.87], [4.88, 5.645]].forEach(([a, b]) => {
    soft(S, 0.32, 0.97, F + 0.26, F + 0.43, a, b, M.linen, 0.055);
    soft(S, 0.30, 0.48, F + 0.42, F + 0.80, a + 0.01, b - 0.01, M.linen, 0.075).rotation.z = 0.14;
  });
  [[0.24, s1 + 0.1], [0.87, s1 + 0.1], [0.24, s2 - 0.1], [0.87, s2 - 0.1]].forEach(([x, z]) => cyl(S, 0.018, 0.013, 0.13, x, F + 0.065, z, M.oak, 12));
  [[4.27, M.clay, 0.42, 0.25], [4.60, M.cream, 0.36, 0.1], [5.46, M.olive, 0.42, -0.25]].forEach(([z, mat, w, ry]) => {
    const p = put(S, new RoundedBoxGeometry(0.13, w, w, 4, 0.06), mat, 0.56, F + 0.43 + w / 2 - 0.02, z);
    p.rotation.set(0, ry, 0.32);
  });
  // Selimut tersampir di sandaran tangan
  soft(S, 0.52, 0.86, F + 0.555, F + 0.578, s2 - 0.17, s2 + 0.015, M.clay, 0.01);
  soft(S, 0.52, 0.86, F + 0.22, F + 0.57, s2 - 0.002, s2 + 0.018, M.clay, 0.009);

  // ---------- Karpet dan meja ----------
  const rugTex = paint(512, (ctx, s) => {
    ctx.fillStyle = "#ece3d3";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(150,128,98,.16)" : "rgba(255,255,255,.3)";
      ctx.fillRect(rnd() * s, rnd() * s, 3, 1.4);
    }
    ctx.strokeStyle = "#8d7455";
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 16, s - 48, s - 32);
    ctx.lineWidth = 3;
    for (let r = 1; r < 6; r++) { // garis atap D-05
      const y = 16 + (r * (s - 32)) / 6;
      ctx.beginPath();
      ctx.moveTo(24, y + 26); ctx.lineTo(s * 0.64, y - 26); ctx.lineTo(s - 24, y + 14);
      ctx.stroke();
    }
  });
  box(furniture, 0.78, 2.16, F, F + 0.012, 3.88, 5.86, std({ map: rugTex, roughness: 1 }), false);

  const R = F + 0.012;
  cyl(furniture, 0.29, 0.28, 0.035, 1.44, R + 0.36, 4.72, M.oak, 40);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    cyl(furniture, 0.014, 0.014, 0.35, 1.44 + Math.cos(a) * 0.2, R + 0.175, 4.72 + Math.sin(a) * 0.2, M.black, 10);
  }
  cyl(furniture, 0.19, 0.19, 0.018, 1.36, R + 0.27, 5.16, M.black, 32);
  cyl(furniture, 0.012, 0.012, 0.26, 1.36, R + 0.13, 5.16, M.black, 10);
  cyl(furniture, 0.13, 0.13, 0.012, 1.36, R + 0.006, 5.16, M.black, 28);
  const top = R + 0.378;
  box(furniture, 1.30, 1.48, top, top + 0.022, 4.60, 4.74, M.olive).rotation.y = 0.2;
  box(furniture, 1.31, 1.46, top + 0.022, top + 0.040, 4.61, 4.72, M.cream).rotation.y = -0.1;
  cyl(furniture, 0.036, 0.028, 0.065, 1.55, top + 0.033, 4.84, M.ceramic, 20);
  cyl(furniture, 0.034, 0.026, 0.06, 1.36, R + 0.309, 5.14, M.ceramic, 20);

  // ---------- Rak TV gantung 1,40 m + TV 50 inci ----------
  soft(furniture, 2.27, 2.592, F + 0.24, F + 0.52, 4.78, 6.18, M.oak, 0.012);
  [5.245, 5.715].forEach((z) => box(furniture, 2.267, 2.272, F + 0.25, F + 0.51, z - 0.002, z + 0.002, M.black, false));
  box(furniture, 2.40, 2.58, F + 0.228, F + 0.24, 4.84, 6.12, M.led, false);
  soft(furniture, 2.545, 2.588, F + 0.78, F + 1.42, 4.925, 6.035, M.black, 0.008);
  box(furniture, 2.543, 2.546, F + 0.79, F + 1.41, 4.935, 6.025, M.screen, false);
  cyl(furniture, 0.035, 0.06, 0.20, 2.42, F + 0.62, 6.04, M.ceramic, 24);
  cyl(furniture, 0.004, 0.004, 0.30, 2.42, F + 0.84, 6.04, M.trunk, 6).rotation.x = 0.18;
  cyl(furniture, 0.004, 0.004, 0.26, 2.42, F + 0.82, 6.03, M.trunk, 6).rotation.x = -0.3;
  [[4.84, 0.035, M.clay], [4.88, 0.03, M.cream], [4.915, 0.03, M.olive]].forEach(([z, w, m], i) =>
    box(furniture, 2.36, 2.50, F + 0.52, F + 0.70 - i * 0.015, z, z + w, m));

  // ---------- Bingkai di ambang dinding sofa ----------
  const art = (draw) => std({ map: paint(256, draw), roughness: 0.95 });
  const bg = (c, s, col) => { c.fillStyle = col; c.fillRect(0, 0, s, s); };
  const frame = (z, w, h, mat, a) => {
    const g = new THREE.Group();
    g.position.set(0.172, FL + 1.175, z);
    g.rotation.z = 0.06;
    box(g, -0.01, 0.01, 0, h, -w / 2, w / 2, mat);
    const p = put(g, new THREE.PlaneGeometry(w - 0.035, h - 0.035), a, 0.0115, h / 2, 0, false);
    p.rotation.y = Math.PI / 2;
    furniture.add(g);
  };
  frame(4.62, 0.46, 0.62, M.oak, art((c, s) => { // fasad rumah
    bg(c, s, "#f3ede1");
    c.fillStyle = "#bfa27a"; c.fillRect(40, 150, 176, 70);
    c.strokeStyle = "#26231f"; c.lineWidth = 5; c.lineJoin = "round";
    c.beginPath(); c.moveTo(40, 220); c.lineTo(40, 96); c.lineTo(152, 40); c.lineTo(216, 84); c.lineTo(216, 220); c.closePath(); c.stroke();
    c.strokeRect(74, 162, 34, 58); c.strokeRect(134, 156, 46, 36);
  }));
  frame(5.10, 0.34, 0.45, M.black, art((c, s) => { // matahari dan bukit
    bg(c, s, "#efe6d6");
    c.fillStyle = "#b5684a"; c.beginPath(); c.arc(150, 92, 42, 0, 7); c.fill();
    c.fillStyle = "#6e7355"; c.beginPath(); c.moveTo(0, 190); c.quadraticCurveTo(90, 110, 256, 176); c.lineTo(256, 256); c.lineTo(0, 256); c.fill();
  }));
  frame(5.44, 0.24, 0.32, M.oak, art((c, s) => {
    bg(c, s, "#d8c7ab");
    c.strokeStyle = "#2b2824"; c.lineWidth = 6;
    c.beginPath(); c.moveTo(128, 226); c.quadraticCurveTo(116, 130, 140, 40); c.stroke();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(128 + (i % 2 ? 34 : -28), 74 + i * 30, 30, 11, i % 2 ? -0.5 : 0.5, 0, 7); c.stroke(); }
  }));

  // Lampu baca dinding
  cyl(furniture, 0.045, 0.045, 0.02, 0.145, FL + 1.78, 4.06, M.black).rotation.z = Math.PI / 2;
  cyl(furniture, 0.008, 0.008, 0.30, 0.29, FL + 1.80, 4.06, M.black, 8).rotation.z = Math.PI / 2 + 0.12;
  furniture.children.slice(-2).forEach((m) => { m.userData.wall = "w"; });
  const shade = put(furniture, new THREE.CylinderGeometry(0.03, 0.095, 0.11, 28, 1, true), M.black, 0.44, FL + 1.75, 4.06);
  shade.material = M.black.clone();
  shade.material.side = THREE.DoubleSide;
  put(furniture, new THREE.SphereGeometry(0.03, 14, 10), M.led, 0.44, FL + 1.72, 4.06, false).userData.wall = "w";
  shade.userData.wall = "w";

  // ---------- Meja makan 1,10 × 0,60 m, 2 kursi, lampu lampion ----------
  soft(furniture, 0.32, 1.42, F + 0.71, F + 0.745, 2.76, 3.36, M.oak, 0.016);
  [[0.40, 2.84], [1.34, 2.84], [0.40, 3.28], [1.34, 3.28]].forEach(([x, z]) => cyl(furniture, 0.02, 0.014, 0.71, x, F + 0.355, z, M.oak, 14));
  const chair = (x, z, ry) => {
    const g = new THREE.Group();
    g.position.set(x, F, z);
    g.rotation.y = ry;
    soft(g, -0.21, 0.21, 0.42, 0.46, -0.20, 0.20, M.cream, 0.018);
    [[-0.18, -0.17, 0.42], [0.18, -0.17, 0.42], [-0.18, 0.18, 0.76], [0.18, 0.18, 0.76]].forEach(([a, b, h]) => cyl(g, 0.013, 0.012, h, a, h / 2, b, M.black, 10));
    const back = put(g, new THREE.CylinderGeometry(0.26, 0.26, 0.10, 24, 1, true, -0.8, 1.6), M.oak.clone(), 0, 0.71, -0.03);
    back.material.side = THREE.DoubleSide;
    furniture.add(g);
  };
  chair(0.60, 3.46, 0.08);
  chair(1.14, 3.46, -0.1);
  cyl(furniture, 0.13, 0.07, 0.055, 0.84, F + 0.775, 3.02, M.ceramic, 32);
  [[0.80, 3.0], [0.88, 3.04], [0.84, 2.97]].forEach(([x, z], i) => put(furniture, new THREE.SphereGeometry(0.036, 16, 12), i ? M.clay : M.olive, x, F + 0.815, z));

  const lx = 0.86, ly = FL + 1.86, lz = 3.06;
  cyl(furniture, 0.004, 0.004, ceilingY - ly - 0.12, lx, (ceilingY + ly + 0.12) / 2, lz, M.black, 6).castShadow = false;
  const lantern = put(furniture, new THREE.SphereGeometry(0.22, 32, 20), M.lantern, lx, ly, lz, false);
  lantern.scale.y = 0.68;
  for (let i = -3; i <= 3; i++) { // rusuk lampion
    const y = i * 0.04, r = 0.221 * Math.sqrt(Math.max(0, 1 - (y / 0.15) ** 2));
    const ring = put(furniture, new THREE.TorusGeometry(r, 0.0016, 5, 40), M.oak, lx, ly + y, lz, false);
    ring.rotation.x = Math.PI / 2;
  }

  // ---------- Tanaman, keset, gantungan ----------
  const px = 0.40, pz = 6.08;
  cyl(furniture, 0.15, 0.115, 0.28, px, F + 0.14, pz, M.ceramic, 32);
  cyl(furniture, 0.135, 0.135, 0.01, px, F + 0.275, pz, M.trunk, 24);
  cyl(furniture, 0.012, 0.016, 1.0, px, F + 0.75, pz, M.trunk, 8);
  const leafN = 34;
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  const leaves = new THREE.InstancedMesh(leafGeo, M.leaf, leafN);
  const o = new THREE.Object3D();
  for (let i = 0; i < leafN; i++) {
    const a = i * 2.4, h = 0.62 + (i / leafN) * 0.80, r = 0.10 + 0.09 * Math.sin((i / leafN) * Math.PI);
    o.position.set(px + Math.cos(a) * r, F + h, pz + Math.sin(a) * r);
    o.rotation.set(0, -a, 0.55 - (i / leafN) * 0.2);
    o.scale.set(0.105, 0.008, 0.062);
    o.updateMatrix();
    leaves.setMatrixAt(i, o.matrix);
  }
  leaves.castShadow = true;
  leaves.userData.wall = ""; // tanaman berdiri sendiri, jangan ikut hilang bersama dinding
  furniture.add(leaves);

  box(furniture, 1.34, 1.98, F, F + 0.012, 5.93, 6.31, M.trunk, false);
  box(furniture, 2.18, 2.56, FL + 1.62, FL + 1.68, 6.315, 6.335, M.oak, false);
  [2.24, 2.37, 2.50].forEach((x) => (cyl(furniture, 0.011, 0.011, 0.06, x, FL + 1.65, 6.29, M.black, 10).rotation.x = Math.PI / 2));

  // ---------- Cahaya ----------
  const main = new THREE.PointLight(0xffe2bd, 0, 5.5, 1.6);
  main.position.set(1.40, FL + 2.45, 4.95);
  const dining = new THREE.PointLight(0xffcf96, 0, 4, 1.7);
  dining.position.set(lx, ly - 0.25, lz + 0.05);
  lights.add(main, dining);

  return {
    setMood(mood) {
      const L = { day: [2.4, 0.7, 0.45], sunset: [2.6, 1.5, 0.9], night: [2.8, 2.2, 1.35] }[mood];
      main.intensity = L[0];
      dining.intensity = L[1];
      M.lantern.emissiveIntensity = L[2];
    },
  };
}
