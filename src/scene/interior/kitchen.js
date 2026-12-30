import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { WASHER_PIT, aroundPit, joinPattern } from "../house/washer-pit.js";

// Dapur L hitam. Batas bersih: X 0.13 -> 2.635 (2,50 m), Z 0.13 -> 2.535 (2,40 m).
// Kaki pendek (sink) di dinding ruang tamu, kaki panjang (kompor, mesin cuci) di dinding kiri.
// Tinggi meja mengikuti mesin cuci: 85 - 10 (cekungan lantai) + 3 = 78 cm.
// Ukuran acuan: top table dalam 63,5, KILSVIKEN 56x46, kompor 2 tungku 73x42, Changhong CRF-208 48,6x55,4x126,
// HULTARP 60, Electrolux EWF8004E3WB 60x57,5x85.
export function buildKitchen({ FL, ceilingY, safeTexture, furniture, finish, lights }) {
  let seed = 4271;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const F = FL + 0.006;         // muka lantai jadi
  const TOP = F + 0.78;         // muka meja: kaki 8 + kabinet 68 + top 2 cm
  const X0 = 0.13, X1 = 2.635, Z0 = 0.13, Z1 = 2.535;

  // ---------- Tekstur & material ----------
  function paint(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = safeTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const tiles = (n, colors, grout, gap) => (ctx, w) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, w, w);
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      ctx.fillRect(x * s + gap / 2, y * s + gap / 2, s - gap, s - gap);
      ctx.fillStyle = "rgba(255,255,255,.22)"; // pantulan glasir di tepi atas
      ctx.fillRect(x * s + gap / 2, y * s + gap / 2, s - gap, 2);
    }
  };
  // Keramik dinding marmer hitam 60 x 60 cm (satu gambar = dua keping, 120 x 60 cm)
  function vein(ctx, x, y, angle, length, width, alpha) {
    for (let i = 0; i < length; i += 7) {
      const nx = x + Math.cos(angle) * 7, ny = y + Math.sin(angle) * 7;
      ctx.strokeStyle = `rgba(232,228,220,${alpha * (0.45 + rnd() * 0.55)})`;
      ctx.lineWidth = width * (0.4 + rnd() * 0.9);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      if (width > 1.6 && rnd() < 0.09) vein(ctx, nx, ny, angle + (rnd() > 0.5 ? 0.7 : -0.7), 50 + rnd() * 130, width * 0.4, alpha * 0.7);
      x = nx; y = ny;
      angle += (rnd() - 0.5) * 0.42;
    }
  }
  const marbleTile = (w, h) => std({ roughness: 0.16, map: paint(1024, 512, (ctx, W, H) => {
    ctx.lineCap = "round";
    for (const x0 of [0, H]) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, 0, H, H); ctx.clip();
      ctx.fillStyle = "#121315";
      ctx.fillRect(x0, 0, H, H);
      for (let i = 0; i < 16; i++) { // awan abu tipis di bawah urat
        const x = x0 + rnd() * H, y = rnd() * H, r = 50 + rnd() * 130;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(120,124,130,.13)");
        g.addColorStop(1, "rgba(120,124,130,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x0, 0, H, H);
      }
      const slope = 0.75 + (rnd() - 0.5) * 0.5;
      for (let i = 0; i < 3; i++) vein(ctx, x0 - 20 + rnd() * H * 0.7, -10 + i * H * 0.3 * rnd(), slope, 760, 2.6 + rnd() * 1.8, 0.85);
      for (let i = 0; i < 7; i++) vein(ctx, x0 + rnd() * H, rnd() * H, slope + (rnd() - 0.5) * 1.6, 90 + rnd() * 260, 1.1, 0.42);
      ctx.restore();
      ctx.strokeStyle = "#2c2d30"; // nat 2 mm
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, 0, H, H);
    }
  }, w / 1.2, h / 0.6) });
  // Keramik cekungan mesin cuci 10 x 10 cm (satu gambar = 50 cm), lantai 30 x 30 cm (satu gambar = 60 cm)
  const pitWallTile = (w, h) => std({ roughness: 0.22, map: paint(512, 512, tiles(5, ["#8b8d90", "#86888b", "#909295"], "#6f7174", 4), w / 0.5, h / 0.5) });
  const floorTile = std({ roughness: 0.55, map: paint(512, 512, (ctx, w) => {
    tiles(2, ["#8b8d90", "#86888b", "#909295"], "#6f7174", 4)(ctx, w);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.12)" : "rgba(40,42,46,.14)";
      ctx.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2.4, 1 + rnd() * 2.4);
    }
  }, (X1 - X0) / 0.6, (2.6 - Z0) / 0.6) });
  const wood = (base) => paint(256, 256, (ctx, w) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, w);
    for (let i = 0; i < 230; i++) {
      ctx.fillStyle = `rgba(${rnd() > 0.45 ? "92,58,26" : "255,236,206"},${0.03 + rnd() * 0.09})`;
      ctx.fillRect(0, rnd() * w, w, 0.6 + rnd() * 2.2);
    }
  });
  const M = {
    front: std({ color: 0x27292c, roughness: 0.58 }),
    carcass: std({ color: 0x191a1c, roughness: 0.75 }),
    top: std({ color: 0x1c1d1f, roughness: 0.36 }),
    quartz: std({ color: 0x2e3033, roughness: 0.62 }),
    glass: std({ color: 0x08090b, roughness: 0.08, metalness: 0.25 }),
    iron: std({ color: 0x17181a, roughness: 0.7, metalness: 0.3 }),
    black: std({ color: 0x1f2023, roughness: 0.42, metalness: 0.4 }),
    brass: std({ color: 0xb8925a, roughness: 0.34, metalness: 0.75 }),
    steel: std({ color: 0xc3c7cb, roughness: 0.24, metalness: 0.8 }),
    white: std({ color: 0xf4f5f5, roughness: 0.32 }),
    panel: std({ color: 0xd9dcdf, roughness: 0.4 }),
    ceramic: std({ color: 0xeee8dc, roughness: 0.3 }),
    clay: std({ color: 0xb0654a, roughness: 0.8 }),
    olive: std({ color: 0x6e7355, roughness: 0.75 }),
    oak: std({ map: wood("#c59d6e"), roughness: 0.55 }),
    walnut: std({ map: wood("#8a5f3c"), roughness: 0.55 }),
    shelf: std({ map: wood("#c3b29b"), roughness: 0.6 }),
    linen: std({ color: 0xe6dfd1, roughness: 0.95 }),
    leaf: std({ color: 0x55783f, roughness: 0.6, side: THREE.DoubleSide }),
    soil: std({ color: 0x4a3626 }),
    amber: std({ color: 0x7a4316, roughness: 0.15, transparent: true, opacity: 0.88 }),
    led: new THREE.MeshBasicMaterial({ color: 0xffe2b0 }),
    jar: std({ color: 0xdfe9ea, roughness: 0.08, transparent: true, opacity: 0.36 }),
    pasta: std({ color: 0xdcb364 }),
    coffee: std({ color: 0x4b2d1a }),
    rice: std({ color: 0xf2ecdc }),
  };

  // ---------- Pembantu geometri ----------
  function put(p, geo, mat, x, y, z, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    p.add(m);
    return m;
  }
  const box = (p, x1, x2, y1, y2, z1, z2, mat, cast = true) =>
    put(p, new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, cast);
  const soft = (p, x1, x2, y1, y2, z1, z2, mat, r = 0.004) =>
    put(p, new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 2, r), mat, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const cyl = (p, r1, r2, h, x, y, z, mat, seg = 24) => put(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
  const lathe = (p, pts, mat, x, y, z) => put(p, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 32), mat, x, y, z);
  const tube = (p, pts, r, mat, seg = 28) =>
    put(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), seg, r, 10), mat, 0, 0, 0);
  // `wall`: dinding tempat menempel (ikut hilang di mode Indoor). "" = tidak pernah ikut hilang.
  const set = (wall) => {
    const g = new THREE.Group();
    if (wall !== undefined) g.userData.wall = wall;
    furniture.add(g);
    return g;
  };
  function plant(p, x, y, z, r, h, n, size) {
    const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), M.leaf, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = i / n;
      o.position.set(x + Math.cos(a) * r * (0.35 + 0.65 * Math.sin(k * 3)), y + h * k, z + Math.sin(a) * r * (0.35 + 0.65 * Math.sin(k * 3)));
      o.rotation.set(0, -a, 0.6 - k * 0.5);
      o.scale.set(size, size * 0.1, size * 0.6);
      o.updateMatrix();
      leaves.setMatrixAt(i, o.matrix);
    }
    leaves.castShadow = true;
    p.add(leaves);
  }

  // ---------- Lantai & keramik dinding ----------
  const floor = [X0, X1, Z0, 2.60];
  aroundPit(...floor).forEach(([a, b, c, d]) => joinPattern(box(finish, a, b, FL - 0.002, F, c, d, floorTile, false), ...floor));
  const ty = TOP + 0.60, t = 0.008, th = ty - TOP;
  box(finish, X0, X0 + t, TOP, ty, Z0, Z1, marbleTile(Z1 - Z0, th), false);
  box(finish, X0 + t, 0.765, TOP, ty, Z0, Z0 + t, marbleTile(0.765 - X0, th), false);
  box(finish, X0 + t, 0.95, TOP, ty, Z1 - t, Z1, marbleTile(0.95 - X0, th), false);
  box(finish, 0.95, 1.72, TOP, 1.20, Z1 - t, Z1, marbleTile(0.77, 1.20 - TOP), false);

  // ---------- Cekungan mesin cuci: dasar, dinding tepi, bibir, saringan air ----------
  const pit = WASHER_PIT, pitY = F - pit.depth;
  const basin = new THREE.Group();
  Object.assign(basin.userData, { inRoom: true, wall: "" }); // bagian lantai, jadi tidak ikut hilang bersama dinding
  finish.add(basin);
  const pitTile = pitWallTile(0.70, 0.64), pitSide = pitWallTile(0.70, 0.10);
  box(basin, pit.x1, pit.x2, 0, pitY, pit.z1, pit.z2, pitTile, false);
  [[pit.x1, pit.x1 + t, pit.z1, pit.z2], [pit.x2 - t, pit.x2, pit.z1, pit.z2], [pit.x1, pit.x2, pit.z1, pit.z1 + t], [pit.x1, pit.x2, pit.z2 - t, pit.z2]]
    .forEach(([a, b, c, d]) => box(basin, a, b, pitY, F - 0.001, c, d, pitSide, false));
  box(basin, pit.x2 - t, pit.x2 + 0.006, F - 0.001, F + 0.002, pit.z1, pit.z2, M.steel, false);
  cyl(basin, 0.030, 0.030, 0.004, pit.x2 - 0.040, pitY + 0.002, 0.20, M.steel, 24);

  // ---------- Kabinet bawah ----------
  const C = set();
  const y0 = F + 0.08, y1 = F + 0.76, cz = pit.z2;
  box(C, X0, 0.73, y0, y1, cz, 1.935, M.carcass);
  box(C, X0, 1.70, y0, y1, 1.935, Z1, M.carcass);
  box(C, X0, 0.69, F, y0, cz, 1.975, M.carcass);
  box(C, X0, 1.70, F, y0, 1.975, Z1, M.carcass);
  soft(C, 1.70, 1.718, F, y1, 1.919, Z1, M.front, 0.002);
  // Muka kabinet tebal 1,6 cm, celah 3 mm
  const G = 0.0015;
  const drawer = (z1, z2, a, b) => {
    soft(C, 0.73, 0.746, y0 + a + G, y0 + b - G, z1 + G, z2 - G, M.front, 0.002);
    const hy = y0 + b - 0.045, zc = (z1 + z2) / 2, half = Math.min(0.16, (z2 - z1) * 0.32);
    box(C, 0.768, 0.776, hy - 0.005, hy + 0.005, zc - half, zc + half, M.brass);
    [0.02 - half, half - 0.02].forEach((d) => box(C, 0.746, 0.770, hy - 0.004, hy + 0.004, zc + d - 0.004, zc + d + 0.004, M.brass, false));
  };
  drawer(cz, 1.02, 0, 0.68); // rak tarik botol 25 cm
  drawer(1.02, 1.77, 0.34, 0.68); drawer(1.02, 1.77, 0, 0.34); // di bawah kompor
  box(C, 0.73, 0.746, y0, y1, 1.77 + G, 1.935, M.front); // penutup sudut
  box(C, 0.746, 0.90 - G, y0, y1, 1.919, 1.935, M.front);
  [[0.90, 1.30, 1.255], [1.30, 1.70, 1.345]].forEach(([a, b, hx]) => {
    soft(C, a + G, b - G, y0 + G, y1 - G, 1.919, 1.935, M.front, 0.002);
    box(C, hx - 0.005, hx + 0.005, y1 - 0.40, y1 - 0.08, 1.889, 1.897, M.brass);
    [-0.38, -0.10].forEach((d) => box(C, hx - 0.004, hx + 0.004, y1 + d - 0.004, y1 + d + 0.004, 1.895, 1.919, M.brass, false));
  });

  // ---------- Top table hitam, dipotong untuk sink ----------
  const s = { x1: 1.02, x2: 1.58, z1: 1.965, z2: 2.425 };
  [[X0, 0.765, Z0, 1.90], [X0, s.x1, 1.90, Z1], [s.x2, 1.72, 1.90, Z1], [s.x1, s.x2, 1.90, s.z1], [s.x1, s.x2, s.z2, Z1]]
    .forEach(([a, b, c, d]) => box(C, a, b, y1, TOP, c, d, M.top));

  // ---------- Sink kuarsa hitam 56 x 46 cm ----------
  const bx1 = s.x1 + 0.035, bx2 = s.x2 - 0.035, bz1 = s.z1 + 0.03, bz2 = s.z2 - 0.085, rim = TOP + 0.007, by = TOP - 0.18;
  [[s.x1, s.x2, s.z1, bz1], [s.x1, s.x2, bz2, s.z2], [s.x1, bx1, bz1, bz2], [bx2, s.x2, bz1, bz2]]
    .forEach(([a, b, c, d]) => box(C, a, b, by, rim, c, d, M.quartz));
  box(C, bx1, bx2, by, by + 0.01, bz1, bz2, M.quartz);
  cyl(C, 0.042, 0.042, 0.004, 1.30, by + 0.012, (bz1 + bz2) / 2, M.steel);
  // Lap tangan di gagang pintu sink
  soft(C, 1.375, 1.565, y1 - 0.43, y1 - 0.06, 1.899, 1.911, M.linen, 0.004);
  [0.05, 0.07, 0.09].forEach((d) => box(C, 1.375, 1.565, y1 - 0.43 + d, y1 - 0.422 + d, 1.8975, 1.9, M.clay, false));
  box(C, 1.37, 1.57, y1 - 0.066, y1 - 0.056, 1.892, 1.90, M.brass);
  [1.374, 1.566].forEach((x) => box(C, x - 0.004, x + 0.004, y1 - 0.065, y1 - 0.057, 1.90, 1.919, M.brass, false));

  // ---------- Kompor tanam gas 2 tungku memanjang 73 x 42 cm ----------
  const hx = 0.4475, hz = 1.395, gy = TOP + 0.008, grateY = gy + 0.032, burnerZ = 0.215;
  soft(C, hx - 0.21, hx + 0.21, TOP, gy, hz - 0.365, hz + 0.365, M.glass, 0.003);
  [-burnerZ, burnerZ].forEach((dz) => {
    const zc = hz + dz;
    cyl(C, 0.066, 0.072, 0.006, hx, gy + 0.003, zc, M.steel, 40);
    cyl(C, 0.052, 0.056, 0.012, hx, gy + 0.012, zc, M.iron, 40);
    cyl(C, 0.046, 0.050, 0.006, hx, gy + 0.021, zc, M.brass, 40);
    cyl(C, 0.020, 0.022, 0.008, hx, gy + 0.024, zc, M.iron, 28);
    // Dudukan panci besi cor: bingkai, empat kaki, dan delapan jari ke arah api
    const x1 = hx - 0.155, x2 = hx + 0.140, a = zc - 0.130, b = zc + 0.130, w = 0.011;
    const bar = (p, q, c, d) => soft(C, p, q, grateY, grateY + 0.010, c, d, M.iron, 0.003);
    bar(x1, x2, a, a + w); bar(x1, x2, b - w, b); bar(x1, x1 + w, a, b); bar(x2 - w, x2, a, b);
    [-0.045, 0.045].forEach((d) => {
      bar(x1, hx - 0.040, zc + d - w / 2, zc + d + w / 2); bar(hx + 0.040, x2, zc + d - w / 2, zc + d + w / 2);
      bar(hx + d - w / 2, hx + d + w / 2, a, zc - 0.040); bar(hx + d - w / 2, hx + d + w / 2, zc + 0.040, b);
    });
    [[x1, a], [x1, b - w], [x2 - w, a], [x2 - w, b - w]].forEach(([p, c]) => box(C, p, p + w, gy, grateY, c, c + w, M.iron));
  });
  [-0.045, 0.045].forEach((d) => { // dua kenop di tengah depan
    cyl(C, 0.018, 0.021, 0.024, hx + 0.172, gy + 0.012, hz + d, M.steel, 28);
    box(C, hx + 0.172, hx + 0.189, gy + 0.024, gy + 0.026, hz + d - 0.0015, hz + d + 0.0015, M.black, false);
  });

  // ---------- Mesin cuci Electrolux EWF8004E3WB 60 x 57,5 x 85 cm, berdiri di cekungan ----------
  const W = set("");
  const wz1 = 0.15, wz2 = 0.75, wx1 = 0.18, wx2 = 0.755, wc = (wz1 + wz2) / 2, wy = pitY + 0.012, wt = pitY + 0.85;
  soft(W, wx1, wx2, wy, wt, wz1, wz2, M.white, 0.012);
  [[0.23, 0.20], [0.23, 0.70], [0.70, 0.20], [0.70, 0.70]].forEach(([x, z]) => cyl(W, 0.018, 0.018, 0.014, x, pitY + 0.007, z, M.black, 12));
  soft(W, wx2 - 0.004, wx2 + 0.004, wt - 0.105, wt - 0.012, wz1 + 0.008, wz2 - 0.008, M.panel, 0.003); // panel kontrol
  soft(W, wx2, wx2 + 0.007, wt - 0.092, wt - 0.026, wz2 - 0.150, wz2 - 0.020, M.white, 0.003);          // laci deterjen
  const knob = cyl(W, 0.022, 0.024, 0.020, wx2 + 0.013, wt - 0.058, wc + 0.01, M.steel, 28);
  knob.rotation.z = -Math.PI / 2;
  soft(W, wx2, wx2 + 0.005, wt - 0.076, wt - 0.040, wz1 + 0.035, wz1 + 0.125, M.glass, 0.002);           // layar
  [0, 1, 2].forEach((i) => { cyl(W, 0.005, 0.005, 0.006, wx2 + 0.006, wt - 0.058, wz1 + 0.150 + i * 0.022, M.steel, 12).rotation.z = Math.PI / 2; });
  const dy = pitY + 0.42; // pintu bulat
  const ring = (r, tubeR, mat, x) => { put(W, new THREE.TorusGeometry(r, tubeR, 12, 56), mat, x, dy, wc).rotation.y = Math.PI / 2; };
  ring(0.205, 0.016, M.panel, wx2 + 0.004);
  ring(0.178, 0.012, M.steel, wx2 + 0.010);
  const door = put(W, new THREE.SphereGeometry(0.170, 36, 20), M.glass, wx2 + 0.002, dy, wc);
  door.scale.x = 0.18;
  soft(W, wx2 + 0.012, wx2 + 0.026, dy - 0.045, dy + 0.045, wc - 0.212, wc - 0.190, M.steel, 0.005);
  soft(W, wx2, wx2 + 0.003, pitY + 0.030, pitY + 0.095, wz1 + 0.03, wz1 + 0.12, M.panel, 0.001);              // tutup filter
  const logo = put(W, new THREE.PlaneGeometry(0.105, 0.021), new THREE.MeshStandardMaterial({
    transparent: true, roughness: 0.5, map: paint(512, 102, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#10233f";
      ctx.font = "600 88px Arial, Helvetica, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Electrolux", w / 2, h / 2 + 4, w - 8);
    }),
  }), wx2 + 0.0015, wt - 0.128, wz2 - 0.085, false);
  logo.rotation.y = Math.PI / 2;

  // ---------- Keran & barang di atas meja ----------
  const D = set("");
  tube(D, [[1.30, rim, 2.385], [1.30, rim + 0.20, 2.385], [1.30, rim + 0.30, 2.375], [1.30, rim + 0.345, 2.30], [1.30, rim + 0.30, 2.235], [1.30, rim + 0.235, 2.228]], 0.011, M.steel, 40);
  cyl(D, 0.023, 0.025, 0.05, 1.30, rim + 0.025, 2.385, M.steel);
  tube(D, [[1.322, rim + 0.035, 2.385], [1.345, rim + 0.042, 2.385], [1.375, rim + 0.075, 2.385]], 0.006, M.steel, 10);
  [[1.635, 0.030, M.amber], [1.69, 0.024, M.ceramic]].forEach(([x, r, m]) => { // sabun
    cyl(D, r, r, 0.13, x, TOP + 0.065, 2.45, m);
    cyl(D, 0.007, 0.010, 0.035, x, TOP + 0.147, 2.45, M.black, 12);
    box(D, x - 0.005, x + 0.005, TOP + 0.160, TOP + 0.168, 2.405, 2.455, M.black);
  });
  // Ketel di satu tungku; panci krem di sudut meja supaya dudukan besi tungku lain terlihat
  const py = grateY + 0.010;
  const pot = [0.28, 2.385], ket = [hx, hz + burnerZ];
  cyl(D, 0.105, 0.100, 0.115, pot[0], TOP + 0.0575, pot[1], M.ceramic, 40);
  lathe(D, [[0.109, 0], [0.108, 0.008], [0.06, 0.024], [0, 0.028]], M.ceramic, pot[0], TOP + 0.115, pot[1]);
  cyl(D, 0.014, 0.010, 0.02, pot[0], TOP + 0.152, pot[1], M.brass, 20);
  [-1, 1].forEach((k) => soft(D, pot[0] - 0.035, pot[0] + 0.035, TOP + 0.082, TOP + 0.094, pot[1] + k * 0.115 - 0.017, pot[1] + k * 0.115 + 0.017, M.ceramic, 0.005));
  lathe(D, [[0, 0], [0.085, 0], [0.095, 0.02], [0.088, 0.075], [0.055, 0.115], [0.035, 0.122], [0, 0.124]], M.steel, ket[0], py, ket[1]);
  cyl(D, 0.010, 0.010, 0.018, ket[0], py + 0.132, ket[1], M.black, 16);
  tube(D, [[ket[0], py + 0.10, ket[1] - 0.065], [ket[0], py + 0.185, ket[1] - 0.045], [ket[0], py + 0.20, ket[1]], [ket[0], py + 0.185, ket[1] + 0.045], [ket[0], py + 0.10, ket[1] + 0.065]], 0.007, M.oak, 24);
  tube(D, [[ket[0] + 0.075, py + 0.045, ket[1]], [ket[0] + 0.115, py + 0.075, ket[1]], [ket[0] + 0.135, py + 0.115, ket[1]]], 0.010, M.steel, 12);
  // Talenan bersandar, tempat sutil, mangkuk buah
  [[0.85, 0.27, 0.38, M.oak, 0.180], [0.75, 0.20, 0.29, M.walnut, 0.215]].forEach(([z, w, h, m, x]) => {
    const b = put(D, new RoundedBoxGeometry(0.018, h, w, 2, 0.008), m, x, TOP + h / 2, z);
    b.rotation.z = 0.12;
  });
  lathe(D, [[0, 0], [0.052, 0], [0.058, 0.14], [0.052, 0.14], [0.047, 0.012], [0, 0.012]], M.ceramic, 0.25, TOP, 0.585);
  [[0.012, 0.0, 0.12, M.oak], [-0.018, 0.012, -0.10, M.walnut], [0.004, -0.02, 0.03, M.black]].forEach(([dx, dz, tilt, m]) => {
    const u = new THREE.Group();
    u.position.set(0.25 + dx, TOP + 0.015, 0.585 + dz);
    u.rotation.set(tilt, 0, -tilt);
    cyl(u, 0.005, 0.005, 0.22, 0, 0.11, 0, m, 10);
    soft(u, -0.004, 0.004, 0.21, 0.285, -0.026, 0.026, m, 0.003);
    D.add(u);
  });
  lathe(D, [[0, 0], [0.05, 0], [0.13, 0.055], [0.135, 0.065], [0.125, 0.062], [0.045, 0.010], [0, 0.010]], M.walnut, 0.50, TOP, 2.27);
  [[0, 0, M.clay], [0.06, 0.02, M.pasta], [-0.045, 0.04, M.olive], [0.01, -0.06, M.pasta]].forEach(([dx, dz, m]) =>
    put(D, new THREE.SphereGeometry(0.036, 18, 14), m, 0.50 + dx, TOP + 0.055, 2.27 + dz));
  // Ujung meja di atas mesin cuci: nampan bumbu dan pot basil
  soft(D, 0.22, 0.42, TOP, TOP + 0.014, 0.24, 0.52, M.oak, 0.005);
  cyl(D, 0.022, 0.026, 0.12, 0.29, TOP + 0.074, 0.31, M.walnut, 20);
  cyl(D, 0.022, 0.026, 0.12, 0.35, TOP + 0.074, 0.34, M.ceramic, 20);
  cyl(D, 0.030, 0.030, 0.17, 0.31, TOP + 0.099, 0.44, M.amber, 24);
  cyl(D, 0.011, 0.014, 0.05, 0.31, TOP + 0.209, 0.44, M.black, 14);
  cyl(D, 0.060, 0.048, 0.10, 0.56, TOP + 0.05, 0.25, M.clay, 28);
  cyl(D, 0.054, 0.054, 0.004, 0.56, TOP + 0.099, 0.25, M.soil, 24);
  plant(D, 0.56, TOP + 0.11, 0.25, 0.085, 0.13, 34, 0.036);

  // ---------- Kabinet atas oak: satu saja, tinggi 70, dalam 30 cm ----------
  // Di atas kompor dibiarkan kosong, sudut dekat sink hanya ambalan tipis, supaya dapur tetap lega.
  const U = set("w");
  const u1 = F + 1.38, u2 = F + 2.08, ux = X0 + 0.30, uz1 = Z0 + 0.004, uz2 = 1.02, uzm = (uz1 + uz2) / 2;
  box(U, X0, ux - 0.017, u1, u2, uz1, uz2, M.oak);
  [[uz1, uzm], [uzm, uz2]].forEach(([a, b]) => soft(U, ux - 0.016, ux, u1 + G, u2 - G, a + G, b - G, M.oak, 0.002));
  // Dua ambalan oak tipis, dalam 20 cm
  const r1 = F + 1.50, r2 = F + 1.84;
  [r1, r2].forEach((y) => soft(U, X0 + 0.002, X0 + 0.20, y, y + 0.025, 1.83, 2.50, M.oak, 0.002));
  // LED di bawah kabinet. Cahayanya di keramik cukup selembar gradasi, tanpa lampu tambahan yang berat di HP.
  box(U, X0 + 0.030, X0 + 0.042, u1 - 0.006, u1, uz1 + 0.03, uz2 - 0.03, M.led, false);
  const glow = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, map: paint(16, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#ffd9a0"); g.addColorStop(0.35, "#7a6242"); g.addColorStop(1, "#000000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }) });
  const wash = put(U, new THREE.PlaneGeometry(uz2 - uz1, u1 - TOP), glow, X0 + 0.0095, (u1 + TOP) / 2, uzm, false);
  wash.rotation.y = Math.PI / 2;
  wash.receiveShadow = false;
  const R = set("w"); // isi ambalan
  R.position.z = 0.355;
  const a1 = r1 + 0.025, a2 = r2 + 0.025;
  for (let i = 0; i < 5; i++) cyl(R, 0.088, 0.055, 0.010, 0.235, a1 + 0.006 + i * 0.011, 1.54, i % 2 ? M.linen : M.ceramic, 36);
  for (let i = 0; i < 3; i++) lathe(R, [[0, 0], [0.03, 0], [0.066, 0.045], [0.062, 0.045], [0.028, 0.006], [0, 0.006]], i === 1 ? M.olive : M.ceramic, 0.235, a1 + i * 0.018, 1.74);
  [[1.90, M.clay], [2.01, M.ceramic], [2.12, M.olive]].forEach(([z, m]) => {
    lathe(R, [[0, 0], [0.036, 0], [0.040, 0.085], [0.036, 0.085], [0.033, 0.008], [0, 0.008]], m, 0.235, a1, z);
    put(R, new THREE.TorusGeometry(0.024, 0.0045, 8, 24, Math.PI * 1.2), m, 0.275, a1 + 0.044, z).rotation.z = -Math.PI * 0.6;
  });
  [[1.52, 0.19, M.pasta], [1.64, 0.15, M.rice], [1.76, 0.12, M.coffee]].forEach(([z, h, m]) => { // toples
    cyl(R, 0.044, 0.044, h * 0.72, 0.235, a2 + h * 0.36 + 0.003, z, m, 24);
    cyl(R, 0.049, 0.049, h, 0.235, a2 + h / 2, z, M.jar, 28).castShadow = false;
    cyl(R, 0.050, 0.050, 0.018, 0.235, a2 + h + 0.009, z, M.oak, 28);
  });
  cyl(R, 0.060, 0.046, 0.10, 0.235, a2 + 0.05, 2.08, M.ceramic, 28);
  plant(R, 0.245, a2 + 0.10, 2.08, 0.10, 0.12, 36, 0.042);
  [[0.31, 0.02, 2.13], [0.325, -0.06, 2.10], [0.32, -0.13, 2.14], [0.335, -0.02, 2.03], [0.33, -0.10, 2.02]].forEach(([x, d, z], i) => { // sulur menjuntai
    const l = put(R, new THREE.SphereGeometry(1, 8, 5), M.leaf, x, a2 + 0.07 + d, z);
    l.scale.set(0.012, 0.036, 0.024);
    l.rotation.x = i * 0.5 - 1;
  });

  // ---------- Rel gantung 60 cm di dinding ruang tamu ----------
  const H = set("s");
  const ry = FL + 1.30, rz = Z1 - 0.055;
  cyl(H, 0.008, 0.008, 0.60, 0.60, ry, rz, M.black, 14).rotation.z = Math.PI / 2;
  [0.34, 0.86].forEach((x) => { cyl(H, 0.007, 0.007, 0.05, x, ry, rz + 0.025, M.black, 10).rotation.x = Math.PI / 2; });
  [0.42, 0.53, 0.64, 0.78].forEach((x) => { put(H, new THREE.TorusGeometry(0.012, 0.002, 6, 18, Math.PI * 1.5), M.black, x, ry - 0.006, rz, false).rotation.y = Math.PI / 2; });
  cyl(H, 0.004, 0.004, 0.19, 0.42, ry - 0.115, rz, M.steel, 10);
  put(H, new THREE.SphereGeometry(0.036, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.steel, 0.42, ry - 0.205, rz);
  cyl(H, 0.004, 0.004, 0.17, 0.53, ry - 0.105, rz, M.oak, 10);
  soft(H, 0.495, 0.565, ry - 0.265, ry - 0.185, rz - 0.003, rz + 0.003, M.oak, 0.002);
  soft(H, 0.634, 0.646, ry - 0.125, ry - 0.018, rz - 0.004, rz + 0.004, M.black, 0.003);
  cyl(H, 0.072, 0.062, 0.030, 0.64, ry - 0.195, rz, M.black, 32).rotation.x = -Math.PI / 2;
  soft(H, 0.72, 0.84, ry - 0.27, ry - 0.018, rz - 0.006, rz + 0.006, M.linen, 0.005);
  [0.235, 0.215].forEach((d) => box(H, 0.72, 0.84, ry - d, ry - d + 0.007, rz - 0.0075, rz - 0.005, M.olive, false));

  // ---------- Kulkas 2 pintu Changhong CRF-208, 48,6 x 55,4 x 126 cm ----------
  // Di dinding belakang, tepat di bawah jam dinding, menghadap ruangan. Dibuat menghadap -X di titik nol, lalu diputar.
  const E = set("");
  E.position.set(2.22 - 0.243, 0, Z0 + 0.05 + 0.554);
  E.rotation.y = Math.PI / 2;
  const ez1 = 0, ez2 = 0.486, ex1 = 0, ex2 = 0.554, eTop = F + 1.26, eSplit = F + 0.85, eDoor = ex1 + 0.052;
  const fridgeBody = std({ color: 0x17181a, roughness: 0.5 });
  const fridgeDoor = std({ color: 0x1b1c1f, roughness: 0.2, metalness: 0.35 });
  soft(E, eDoor + 0.004, ex2, F + 0.020, eTop, ez1 + 0.003, ez2 - 0.003, fridgeBody, 0.008);
  [[eDoor + 0.05, ez1 + 0.05], [eDoor + 0.05, ez2 - 0.05], [ex2 - 0.05, ez1 + 0.05], [ex2 - 0.05, ez2 - 0.05]]
    .forEach(([x, z]) => cyl(E, 0.018, 0.018, 0.020, x, F + 0.010, z, M.black, 12));
  soft(E, ex1, eDoor, F + 0.045, eSplit - 0.003, ez1, ez2, fridgeDoor, 0.010); // pintu kulkas
  soft(E, ex1, eDoor, eSplit + 0.003, eTop - 0.004, ez1, ez2, fridgeDoor, 0.010); // pintu freezer
  // Gagang di sisi kompor, engsel di sisi dinding kanan
  [[eSplit - 0.26, eSplit - 0.03], [eSplit + 0.03, eSplit + 0.20]].forEach(([a, b]) => {
    box(E, ex1 - 0.001, ex1 + 0.004, a, b, ez1 + 0.022, ez1 + 0.050, M.iron, false);
    box(E, ex1 - 0.004, ex1 + 0.002, a, b, ez1 + 0.050, ez1 + 0.054, M.steel, false);
  });
  const badge = put(E, new THREE.PlaneGeometry(0.115, 0.020), new THREE.MeshStandardMaterial({
    transparent: true, roughness: 0.4, map: paint(512, 90, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#d5d8dc";
      ctx.font = "700 70px Arial, Helvetica, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CHANGHONG", w / 2, h / 2 + 3, w - 8);
    }),
  }), ex1 - 0.0015, eTop - 0.075, ez1 + 0.095, false);
  badge.rotation.y = -Math.PI / 2;
  // Tanaman di atas kulkas
  cyl(E, 0.085, 0.065, 0.15, 0.30, eTop + 0.075, 0.27, M.ceramic, 32);
  cyl(E, 0.076, 0.076, 0.004, 0.30, eTop + 0.149, 0.27, M.soil, 24);
  plant(E, 0.30, eTop + 0.17, 0.27, 0.13, 0.30, 44, 0.062);

  // ---------- Karpet lorong dapur 60 x 130 cm ----------
  const rug = std({ roughness: 1, map: paint(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d9cfbd";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(120,100,74,.18)" : "rgba(255,255,255,.28)";
      ctx.fillRect(rnd() * w, rnd() * h, 3, 1.4);
    }
    ctx.fillStyle = "#2a2b2d";
    [26, 44, h - 50, h - 32].forEach((y) => ctx.fillRect(0, y, w, 6));
    ctx.fillStyle = "#a85f42";
    [68, h - 80].forEach((y) => ctx.fillRect(0, y, w, 12));
  }) });
  box(furniture, 0.90, 1.50, F, F + 0.007, 0.60, 1.90, rug, false);

  // ---------- Poster dan jam dinding ----------
  const P = set("e");
  box(P, X1 - 0.022, X1 - 0.002, FL + 1.30, FL + 1.80, 1.40, 1.80, M.oak);
  const art = put(P, new THREE.PlaneGeometry(0.36, 0.46), std({ roughness: 0.95, map: paint(360, 460, (ctx, w, h) => {
    ctx.fillStyle = "#f0e8d9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#b5684a"; // teko dan lemon
    ctx.beginPath(); ctx.ellipse(170, 270, 88, 78, 0, 0, 7); ctx.fill();
    ctx.fillRect(130, 170, 80, 36);
    ctx.lineWidth = 16; ctx.strokeStyle = "#b5684a";
    ctx.beginPath(); ctx.arc(262, 262, 40, -1.4, 1.5); ctx.stroke();
    ctx.fillStyle = "#6e7355"; ctx.fillRect(40, 346, 280, 10);
    ctx.fillStyle = "#dcae4c";
    ctx.beginPath(); ctx.ellipse(276, 328, 30, 21, 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a2b2d"; ctx.font = "600 34px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("dapur", w / 2, 418);
  }) }), X1 - 0.0235, FL + 1.55, 1.60, false);
  art.rotation.y = -Math.PI / 2;

  const K = set("n");
  const face = cyl(K, 0.14, 0.14, 0.03, 2.22, FL + 1.95, Z0 + 0.016, M.black, 48);
  face.rotation.x = Math.PI / 2;
  cyl(K, 0.128, 0.128, 0.004, 2.22, FL + 1.95, Z0 + 0.033, M.ceramic, 48).rotation.x = Math.PI / 2;
  [[0.065, 0.9, 0.007], [0.095, -0.7, 0.005]].forEach(([len, a, w]) => {
    const n = put(K, new THREE.BoxGeometry(w, len, 0.002), M.black, 2.22 + Math.sin(a) * len / 2, FL + 1.95 + Math.cos(a) * len / 2, Z0 + 0.037, false);
    n.rotation.z = -a;
  });

  // ---------- Cahaya dapur dari arah plafon (tanpa bentuk lampu) ----------
  const lamp = new THREE.PointLight(0xffdfb4, 0, 4.5, 1.6);
  lamp.position.set(1.45, ceilingY - 0.25, 1.20);
  lights.add(lamp);

  return {
    setMood(mood) {
      lamp.intensity = { day: 1.4, sunset: 2.4, night: 3.5 }[mood];
      glow.opacity = { day: 0.22, sunset: 0.45, night: 0.6 }[mood];
    },
  };
}
