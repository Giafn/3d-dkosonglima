import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { buildGuests } from "./guests.js";

// Ruang tamu. Batas bersih: X 0.13 -> 2.635 (2,50 m), Z 2.665 -> 6.335 (3,67 m).
// Dinding TV ada di Z 4.23 -> 6.335; sebelum itu bukaan ke lorong.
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

  // Pantulan ruangan sederhana, hanya untuk rak krom
  const shine = paint(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    [[0, "#e9ebee"], [0.45, "#a4a7ab"], [0.55, "#5d5f63"], [1, "#c9ccd0"]].forEach(([k, c]) => g.addColorStop(k, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    [[0.04, 0.07, "#25272a"], [0.16, 0.05, "#ffffff"], [0.30, 0.09, "#2b2d30"], [0.45, 0.05, "#ffffff"], [0.56, 0.08, "#232528"], [0.70, 0.05, "#ffffff"], [0.82, 0.09, "#2d2f32"]]
      .forEach(([u, w, c]) => { ctx.fillStyle = c; ctx.fillRect(u * s, s * 0.12, w * s, s * 0.76); });
  });
  shine.mapping = THREE.EquirectangularReflectionMapping;

  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const M = {
    chrome: std({ color: 0xd4d7da, roughness: 0.1, metalness: 1, envMap: shine }),
    rubber: std({ color: 0x5b5d60, roughness: 0.9 }),
    maroon: std({ color: 0x5a0f18, roughness: 0.16, envMap: shine, envMapIntensity: 0.45 }),
    glaze: std({ color: 0xf4f2ec, roughness: 0.18 }),
    blue: std({ color: 0x2f63b8, roughness: 0.4 }),
    cover: std({ map: weave("#8b8e92", "#686b6f", "#b4b7bb", 3), roughness: 0.95, side: THREE.DoubleSide }),
    matte: std({ color: 0x202123, roughness: 0.7 }),
    mat: std({ map: weave("#55585b", "#333538", "#85888c", 3), roughness: 1 }),
    black: std({ color: 0x1d1e20, roughness: 0.45, metalness: 0.4 }),
    fabric: std({ map: weave("#8f9296", "#5f6367", "#c9ccd0", 4), roughness: 0.95 }),
    seam: std({ color: 0x63666a, roughness: 1 }),
    tan: std({ map: weave("#b8763f", "#8a5228", "#d99a63", 1), roughness: 0.6 }),
    beige: std({ map: weave("#cdbfae", "#9d8f7e", "#efe6da", 2), roughness: 0.95 }),
    houndstooth: std({ map: paint(128, (ctx, s) => {
      ctx.fillStyle = "#efeeea";
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = "#1f2022";
      const q = s / 8;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const X = x * q * 2, Y = y * q * 2;
        ctx.fillRect(X, Y, q, q);
        ctx.beginPath(); ctx.moveTo(X + q, Y); ctx.lineTo(X + q * 1.6, Y); ctx.lineTo(X + q, Y + q * 0.6); ctx.fill();
        ctx.beginPath(); ctx.moveTo(X, Y + q); ctx.lineTo(X, Y + q * 1.6); ctx.lineTo(X + q * 0.6, Y + q); ctx.fill();
      }
    }, 3, 3), roughness: 0.95 }),
    taupe: std({ color: 0xbfa98a, roughness: 0.95 }),
    white: std({ color: 0xf6f3ed, roughness: 0.9 }),
    leaf: std({ color: 0x4f6f3f, roughness: 0.6, side: THREE.DoubleSide }),
    screen: std({ color: 0x0c0e11, roughness: 0.12, metalness: 0.3 }),
    paleOak: std({ map: paint(256, (c, s) => grain(c, 0, s, s, "#d9c3a0")), roughness: 0.6 }),
    lamp: std({ color: 0xf7f5ef, emissive: 0xfff1dc, emissiveIntensity: 0.5, roughness: 0.5 }),
  };

  M.cover.map.repeat.set(12, 6);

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

  // ---------- Dinding ----------
  // Lantai keramik putih dan plafon rata bawaan rumah dipakai apa adanya. Hiasannya cukup cat taupe.
  const F = FL + 0.001;
  box(finish, 0.13, 0.133, F, FL + 1.15, 2.665, 6.335, M.taupe, false);
  box(finish, 0.133, 0.145, F, FL + 0.08, 2.665, 6.335, M.white, false);
  box(finish, 2.633, 2.636, F, ceilingY, 4.23, 6.335, M.taupe, false);

  // ---------- Sofabed MeeXi Density 23, varian 25 cm: 200 cm, tinggi 50, dudukan 25 x 50 cm ----------
  // Sandaran dan tangan tebal 25 cm. Dalam total 75 cm = dudukan 50 + sandaran 25.
  const S = new THREE.Group();
  furniture.add(S);
  const s1 = 3.80, s2 = 5.80, a = 0.25, bx = 0.15, H = 0.25;
  const uShape = (y) => { // lapisan bentuk U: sandaran + dua tangan
    const w = s2 - s1, d = 0.50, r = 0.06, sh = new THREE.Shape();
    const pts = [[0, 0, r], [d, 0, r], [d, a, r], [a, a, 0.04], [a, w - a, 0.04], [d, w - a, r], [d, w, r], [0, w, r]];
    pts.forEach(([x, z, q], i) => {
      const [px, pz] = pts[(i + 7) % 8], [nx, nz] = pts[(i + 1) % 8];
      const toward = (tx, tz) => { const l = Math.hypot(tx - x, tz - z); return [x + ((tx - x) / l) * q, z + ((tz - z) / l) * q]; };
      const p1 = toward(px, pz), p2 = toward(nx, nz);
      if (i) sh.lineTo(...p1); else sh.moveTo(...p1);
      sh.quadraticCurveTo(x, z, ...p2);
    });
    sh.closePath();
    const bev = 0.018;
    const geo = new THREE.ExtrudeGeometry(sh, { depth: H - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 6 });
    geo.rotateX(Math.PI / 2);
    const uv = geo.attributes.uv; // UV dalam meter, jadi tenunannya seukuran di semua sisi
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 1.4);
    return put(S, geo, M.fabric, bx, y + H - bev, s1);
  };
  uShape(F);
  uShape(F + H);
  box(S, bx + 0.012, bx + 0.488, F + H - 0.004, F + H + 0.004, s1 + 0.012, s1 + a - 0.012, M.seam, false);
  box(S, bx + 0.012, bx + 0.488, F + H - 0.004, F + H + 0.004, s2 - a + 0.012, s2 - 0.012, M.seam, false);
  soft(S, bx + a - 0.02, bx + 0.75, F, F + H, s1 + a + 0.004, s2 - a - 0.004, M.fabric, 0.045);
  // Tiga bantal bonus, disingkirkan saat 7 orang duduk
  const pillows = new THREE.Group();
  pillows.userData = { layout: "daily", wall: "" };
  furniture.add(pillows);
  [[4.20, M.tan, 0.42, 0.42, 0.45], [4.53, M.beige, 0.30, 0.42, 0.15], [5.32, M.houndstooth, 0.42, 0.42, -0.35]].forEach(([z, mat, h, w, ry]) => {
    const p = put(pillows, new RoundedBoxGeometry(0.12, h, w, 4, 0.055), mat, bx + a + 0.13, F + H + h / 2 - 0.015, z);
    p.rotation.set(0, ry, 0.3);
  });

  // ---------- Tikar SWAN diamond grey 120 x 180 cm ----------
  const rugTex = paint(1024, (ctx, s) => {
    ctx.fillStyle = "#e6e4df";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#6f7176";
    ctx.lineWidth = 24;
    const nx = 4, nz = 6, w = s / nx, h = s / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = (i + 0.5) * w, cy = (j + 0.5) * h;
      ctx.beginPath(); ctx.moveTo(cx, cy - h * 0.62); ctx.lineTo(cx + w * 0.62, cy); ctx.lineTo(cx, cy + h * 0.62); ctx.lineTo(cx - w * 0.62, cy); ctx.closePath(); ctx.stroke();
    }
    ctx.fillStyle = "rgba(40,40,44,.13)"; // alur anyaman
    for (let y = 0; y < s; y += 6) ctx.fillRect(0, y, s, 2);
    ctx.strokeStyle = "#6f7176";
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, s - 20, s - 20);
  });
  box(furniture, 0.91, 2.11, F, F + 0.005, 3.90, 5.70, std({ map: rugTex, roughness: 0.85 }), false);

  // ---------- IKEA LACK meja samping 55 x 55 x 45 cm, motif oak muda ----------
  const t1 = 0.16, t2 = 0.71, u1 = 3.16, u2 = 3.71;
  box(furniture, t1, t2, F + 0.40, F + 0.45, u1, u2, M.paleOak);
  [[t1, u1], [t2 - 0.05, u1], [t1, u2 - 0.05], [t2 - 0.05, u2 - 0.05]].forEach(([x, z]) => box(furniture, x, x + 0.05, F, F + 0.40, z, z + 0.05, M.paleOak));

  // ---------- Xiaomi TV A 43 FHD 2025 (95,5 x 55,1 x 8,1 cm), digantung di bracket ----------
  const bz = 4.80, tv1 = F + 0.72, tx = 2.522, half = 0.9547 / 2;
  box(furniture, tx, tx + 0.018, tv1, tv1 + 0.5513, bz - half, bz + half, M.black);
  box(furniture, tx + 0.018, tx + 0.081, tv1 + 0.03, tv1 + 0.34, bz - 0.30, bz + 0.30, M.black);
  box(furniture, tx - 0.002, tx, tv1 + 0.018, tv1 + 0.545, bz - half + 0.006, bz + half - 0.006, M.screen, false);
  box(furniture, tx + 0.081, 2.633, tv1 + 0.08, tv1 + 0.30, bz - 0.11, bz + 0.11, M.black, false);

  // ---------- IKEA FISKBO 30 x 40 cm, 3 buah, digantung di dinding ----------
  const art = (draw) => std({ map: paint(256, draw), roughness: 0.95 });
  const bg = (c, s, col) => { c.fillStyle = col; c.fillRect(0, 0, s, s); };
  const frame = (z, art3) => {
    const w = 0.33, h = 0.43;
    const g = new THREE.Group();
    g.position.set(0.142, FL + 1.32, z);
    box(g, -0.01, 0.01, 0, h, -w / 2, w / 2, M.black);
    const p = put(g, new THREE.PlaneGeometry(0.29, 0.39), art3, 0.0115, h / 2, 0, false);
    p.rotation.y = Math.PI / 2;
    furniture.add(g);
  };
  frame(4.35, art((c, s) => { // fasad rumah
    bg(c, s, "#f3ede1");
    c.fillStyle = "#bfa27a"; c.fillRect(40, 150, 176, 70);
    c.strokeStyle = "#26231f"; c.lineWidth = 5; c.lineJoin = "round";
    c.beginPath(); c.moveTo(40, 220); c.lineTo(40, 96); c.lineTo(152, 40); c.lineTo(216, 84); c.lineTo(216, 220); c.closePath(); c.stroke();
    c.strokeRect(74, 162, 34, 58); c.strokeRect(134, 156, 46, 36);
  }));
  frame(4.80, art((c, s) => { // matahari dan bukit
    bg(c, s, "#efe6d6");
    c.fillStyle = "#b5684a"; c.beginPath(); c.arc(150, 92, 42, 0, 7); c.fill();
    c.fillStyle = "#6e7355"; c.beginPath(); c.moveTo(0, 190); c.quadraticCurveTo(90, 110, 256, 176); c.lineTo(256, 256); c.lineTo(0, 256); c.fill();
  }));
  frame(5.25, art((c, s) => {
    bg(c, s, "#d8c7ab");
    c.strokeStyle = "#2b2824"; c.lineWidth = 6;
    c.beginPath(); c.moveTo(128, 226); c.quadraticCurveTo(116, 130, 140, 40); c.stroke();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(128 + (i % 2 ? 34 : -28), 74 + i * 30, 30, 11, i % 2 ? -0.5 : 0.5, 0, 7); c.stroke(); }
  }));

  // Pipa mengikuti titik-titik, sudutnya dibulatkan sebesar `bend`.
  const pipe = (g, pts, r, bend, mat, closed = false) => {
    const v = pts.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath(), n = v.length;
    const toward = (a, b) => a.clone().addScaledVector(b.clone().sub(a).normalize(), Math.min(bend, a.distanceTo(b) * 0.49));
    let from = closed ? toward(v[0], v[1]) : v[0];
    for (let i = 1; i < (closed ? n + 1 : n - 1); i++) {
      const c = v[i % n], a = toward(c, v[i - 1]), b = toward(c, v[(i + 1) % n]);
      path.add(new THREE.LineCurve3(from, a));
      path.add(new THREE.QuadraticBezierCurve3(a, c, b));
      from = b;
    }
    if (!closed) path.add(new THREE.LineCurve3(from, v[n - 1]));
    return put(g, new THREE.TubeGeometry(path, n * 14, r, 8, closed), mat, 0, 0, 0);
  };

  // ---------- Dispenser: rak krom 35 x 35 x 68 cm, guci Trisensa, galon 19 L bersarung abu ----------
  // Ukuran guci (29 x 27,5 cm) dan galon (27 x 49 cm) masih perkiraan dari foto.
  const W = new THREE.Group();
  W.position.set(0.36, F, 2.90);
  W.rotation.y = Math.PI / 2; // kran menghadap ke tengah ruangan
  W.userData.wall = "";
  furniture.add(W);
  [-1, 1].forEach((k) => {
    const x = k * 0.158;
    pipe(W, [[k * 0.164, 0.01, -0.164], [x, 0.17, -0.125], [x, 0.669, -0.125], [x, 0.669, 0.125], [x, 0.17, 0.125], [k * 0.164, 0.01, 0.164]], 0.011, 0.085, M.chrome);
    [-0.164, 0.164].forEach((z) => cyl(W, 0.014, 0.015, 0.035, k * 0.164, 0.0175, z, M.rubber, 14));
  });
  [0.20, 0.59].forEach((y) => {
    pipe(W, [[-0.137, y, -0.145], [0.137, y, -0.145], [0.137, y, 0.145], [-0.137, y, 0.145]], 0.010, 0.05, M.chrome, true);
    [-0.084, -0.028, 0.028, 0.084].forEach((x) => (cyl(W, 0.003, 0.003, 0.29, x, y + 0.006, 0, M.chrome, 6).rotation.x = Math.PI / 2));
  });
  const lathe = (pts, mat, y, seg = 48) => put(W, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat, 0, y, 0);
  const jy = 0.60;
  lathe([[0, 0], [0.118, 0], [0.128, 0.008], [0.139, 0.04], [0.145, 0.09], [0.145, 0.15], [0.140, 0.19], [0.126, 0.215], [0.114, 0.228], [0.114, 0.245], [0.121, 0.252], [0.121, 0.270], [0.112, 0.275], [0.100, 0.272]], M.maroon, jy);
  // Kran
  cyl(W, 0.016, 0.016, 0.022, 0, jy + 0.055, 0.152, M.glaze, 18).rotation.x = Math.PI / 2;
  cyl(W, 0.009, 0.009, 0.045, 0, jy + 0.055, 0.175, M.glaze, 14).rotation.x = Math.PI / 2;
  cyl(W, 0.011, 0.009, 0.05, 0, jy + 0.045, 0.195, M.glaze, 16);
  cyl(W, 0.0125, 0.0125, 0.014, 0, jy + 0.062, 0.195, M.blue, 16);
  soft(W, -0.008, 0.008, jy + 0.069, jy + 0.108, 0.189, 0.199, M.glaze, 0.004).rotation.x = -0.25;
  // Galon terbalik, seluruhnya tertutup sarung kain
  const coverGeo = new THREE.LatheGeometry([[0.150, 0], [0.143, 0.022], [0.137, 0.036], [0.139, 0.06], [0.141, 0.16], [0.141, 0.28], [0.137, 0.335], [0.122, 0.366], [0.085, 0.382], [0.03, 0.388], [0, 0.388]].map(([r, h]) => new THREE.Vector2(r, h)), 96);
  const vp = coverGeo.attributes.position;
  for (let i = 0; i < vp.count; i++) { // kerutan kain: kuat di rumbai bawah, halus di badan
    const x = vp.getX(i), y = vp.getY(i), z = vp.getZ(i), t = Math.atan2(z, x);
    const f = 1 + (y < 0.03 ? 0.035 * Math.sin(t * 24) : 0.006 * Math.sin(t * 9 + y * 20));
    vp.setXYZ(i, x * f, y, z * f);
  }
  coverGeo.computeVertexNormals();
  put(W, coverGeo, M.cover, 0, jy + 0.262, 0);
  pipe(W, Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * 0.143, jy + 0.298, Math.sin(i * Math.PI / 6) * 0.143]), 0.004, 0.03, M.rubber, true);

  // ---------- Rak sepatu mini GiantMeng hitam 5 susun (42 x 20 x 79 cm masih perkiraan) ----------
  const K = new THREE.Group();
  K.position.set(0.26, F, 6.09);
  furniture.add(K);
  const kw = 0.21, kd = 0.10, kh = 0.79;
  [-1, 1].forEach((k) => pipe(K, [[-kd + 0.008, 0, k * (kw - 0.008)], [-kd + 0.008, kh - 0.008, k * (kw - 0.008)], [kd - 0.008, kh - 0.008, k * (kw - 0.008)], [kd - 0.008, 0, k * (kw - 0.008)]], 0.008, 0.035, M.matte));
  for (let i = 0; i < 5; i++) {
    const y = 0.07 + i * 0.158;
    [-kd + 0.008, kd - 0.008].forEach((x) => (cyl(K, 0.005, 0.005, kw * 2 - 0.02, x, y, 0, M.matte, 8).rotation.x = Math.PI / 2));
    [-0.055, -0.018, 0.018, 0.055].forEach((x) => (cyl(K, 0.003, 0.003, kw * 2 - 0.02, x, y, 0, M.matte, 6).rotation.x = Math.PI / 2));
    [-1, 1].forEach((k) => (cyl(K, 0.004, 0.004, kd * 2 - 0.02, 0, y, k * (kw - 0.008), M.matte, 6).rotation.z = Math.PI / 2));
  }

  // ---------- Philips Eridani LED 24 W, diameter 30 cm, menempel di plafon ----------
  const lx = 1.385, lz = 4.50;
  [[0.150, 0.026, 0.013, M.white], [0.138, 0.006, 0.029, M.lamp]].forEach(([r, h, down, mat]) => {
    cyl(ceiling, r, r, h, lx, ceilingY - down, lz, mat, 48).castShadow = false;
  });

  // ---------- IKEA FEJKA set 3 tanaman kecil, keset FLOTTBRO 40 x 60 cm ----------
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  const plant = (x, y, z, n, len, up) => {
    cyl(furniture, 0.034, 0.026, 0.065, x, y + 0.0325, z, M.white, 24);
    const leaves = new THREE.InstancedMesh(leafGeo, M.leaf, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const t = i * 2.4, tilt = up + (i % 3) * 0.2;
      o.position.set(x + Math.cos(t) * len * 0.75, y + 0.075 + Math.sin(tilt) * len, z + Math.sin(t) * len * 0.75);
      o.rotation.set(0, -t, tilt);
      o.scale.set(len, 0.004, len * 0.5);
      o.updateMatrix();
      leaves.setMatrixAt(i, o.matrix);
    }
    leaves.castShadow = true;
    furniture.add(leaves);
  };
  plant(0.27, F + 0.45, 3.28, 9, 0.045, 0.55);
  plant(0.40, F + 0.45, 3.24, 11, 0.045, 0.3);
  plant(0.26, F + 0.705, 6.20, 10, 0.045, 0.7);
  soft(furniture, 1.40, 2.00, F, F + 0.010, 5.92, 6.32, M.mat, 0.004);

  // ---------- Cahaya ----------
  const main = new THREE.PointLight(0xffe9cf, 0, 6, 1.5);
  main.position.set(lx, ceilingY - 0.35, lz);
  lights.add(main);

  buildGuests({ furniture, F });

  return {
    setMood(mood) {
      const [light, glow] = { day: [3.0, 0.5], sunset: [3.6, 0.9], night: [4.4, 1.2] }[mood];
      main.intensity = light;
      M.lamp.emissiveIntensity = glow;
    },
  };
}
