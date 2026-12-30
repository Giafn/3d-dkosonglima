import * as THREE from "three";
import { ROOMS } from "../../domain/rooms.js";
import { aroundPit } from "../house/washer-pit.js";

// Mode Indoor: tampilkan satu ruangan saja. Dinding dipotong tepat di batas ruangan (potongannya padat),
// lalu sisi yang membelakangi kamera disembunyikan setiap frame, jadi isi ruangan tidak pernah terhalang.
const NEAR_WALL = 0.16;

export function createRoomView({ scene, houseGroup, finish, furniture, frontDoor, FL, yTop, baseMat }) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  let current = null, showFurniture = true, layout = "daily";
  let region = null; // bagian ruangan yang sedang dibangun
  let parts = []; // { obj, inner, sides: "w" | "e" | "n" | "s" (boleh gabungan), furn }
  let owned = []; // geometri hasil potong, dibuang saat ganti ruangan
  const box = new THREE.Box3(), mid = new THREE.Vector3();

  function add(obj, sides = "", furn = false) {
    group.add(obj);
    parts.push({ obj, inner: region.inner, sides, furn });
  }

  // Potong kotak ke batas lo..hi, UV ikut dipotong supaya tekstur tidak melar.
  function clip(mesh, lo, hi) {
    const o = mesh.position.toArray();
    const g = mesh.geometry.clone();
    const P = g.attributes.position.array, U = g.attributes.uv.array;
    for (let f = 0; f < 6; f++) {
      const v = [0, 1, 2, 3].map((i) => [0, 1, 2].map((k) => P[(f * 4 + i) * 3 + k]));
      const ua = [0, 1, 2].find((k) => Math.abs(v[1][k] - v[0][k]) > 1e-7);
      const va = [0, 1, 2].find((k) => Math.abs(v[2][k] - v[0][k]) > 1e-7);
      const uv = [0, 1, 2].map((i) => [U[(f * 4 + i) * 2], U[(f * 4 + i) * 2 + 1]]);
      v.forEach((p, i) => {
        const q = p.map((c, k) => THREE.MathUtils.clamp(c, lo[k] - o[k], hi[k] - o[k]));
        const n = f * 4 + i;
        P.set(q, n * 3);
        U[n * 2] = THREE.MathUtils.lerp(uv[0][0], uv[1][0], (q[ua] - v[0][ua]) / (v[1][ua] - v[0][ua]));
        U[n * 2 + 1] = THREE.MathUtils.lerp(uv[0][1], uv[2][1], (q[va] - v[0][va]) / (v[2][va] - v[0][va]));
      });
    }
    g.boundingBox = null;
    g.computeBoundingSphere();
    owned.push(g);
    const m = new THREE.Mesh(g, mesh.material);
    m.position.copy(mesh.position);
    m.castShadow = mesh.castShadow;
    m.receiveShadow = mesh.receiveShadow;
    return m;
  }

  // Sisi dinding tempat benda menempel (jarak < 16 cm).
  function touching([x1, x2, z1, z2]) {
    return (box.min.x - x1 < NEAR_WALL ? "w" : "") + (x2 - box.max.x < NEAR_WALL ? "e" : "") +
      (box.min.z - z1 < NEAR_WALL ? "n" : "") + (z2 - box.max.z < NEAR_WALL ? "s" : "");
  }
  const holds = ([x1, x2, z1, z2], p) => p.x > x1 && p.x < x2 && p.z > z1 && p.z < z2;

  function addBox(mesh, room, isFinish) {
    const { inner: I, outer: O, cut } = room;
    const { min, max } = box;
    if (max.y <= FL + 0.01) { // lantai: hanya di dalam ruangan, alasnya dibuat terpisah
      const lo = [Math.max(min.x, I[0]), Math.max(min.y, FL - 0.012), Math.max(min.z, I[2])];
      const hi = [Math.min(max.x, I[1]), max.y, Math.min(max.z, I[3])];
      if (lo.every((v, k) => hi[k] - v > 1e-4)) add(clip(mesh, lo, hi));
      return;
    }
    const y1 = Math.max(min.y, FL), y2 = Math.min(max.y, cut ?? yTop);
    if (y2 - y1 < 0.002) return;
    const X = [[O[0], I[0], "w"], [I[0], I[1], ""], [I[1], O[1], "e"]];
    const Z = [[O[2], I[2], "n"], [I[2], I[3], ""], [I[3], O[3], "s"]];
    for (const [xa, xb, sx] of X) for (const [za, zb, sz] of Z) {
      const lo = [Math.max(min.x, xa), y1, Math.max(min.z, za)];
      const hi = [Math.min(max.x, xb), y2, Math.min(max.z, zb)];
      const dx = hi[0] - lo[0], dz = hi[2] - lo[2];
      // Buang irisan tipis sisa dinding tetangga, tapi pertahankan bagian yang aslinya memang tipis.
      if (dx < Math.min(0.012, (max.x - min.x) * 0.9) || dz < Math.min(0.012, (max.z - min.z) * 0.9)) continue;
      let sides = sx + sz;
      if (isFinish && !sides && !cut) { // cat, plint, panel: ikut dindingnya
        const near = touching(I);
        sides = (dx < dz ? near.replace(/[ns]/g, "") : near.replace(/[we]/g, "")) || near.slice(0, 1);
      }
      add(clip(mesh, lo, hi), sides);
    }
  }

  function addOther(src, room, isDoor) {
    const { inner: I, outer: O, cut } = room;
    box.getCenter(mid);
    if (!holds(O, mid) || (cut && box.min.y > cut)) return;
    const c = src.clone();
    if (src === frontDoor) c.rotation.y = 0;
    if (cut) {
      if (box.max.y > cut) c.scale.y = (cut - c.position.y) / (box.max.y - c.position.y);
      return add(c);
    }
    if (!isDoor) return add(c, src.userData.wall ?? touching(I)[0] ?? "");
    const { x, z } = src.position; // pintu ikut dinding tempat engselnya
    add(c, (x < I[0] ? "w" : x > I[1] ? "e" : "") + (z < I[2] ? "n" : z > I[3] ? "s" : ""));
  }

  function build(room) {
    region = room;
    const { inner: I, outer: O, cut } = room;
    for (const [x1, x2, z1, z2] of aroundPit(...O)) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, FL - 0.004, z2 - z1), baseMat);
      owned.push(base.geometry);
      base.position.set((x1 + x2) / 2, (FL - 0.004) / 2, (z1 + z2) / 2);
      base.receiveShadow = true;
      add(base);
    }

    houseGroup.updateMatrixWorld(true);
    for (const parent of [houseGroup, finish]) {
      for (const o of parent.children) {
        const isBox = o.isMesh && !o.isInstancedMesh && o.geometry.type === "BoxGeometry";
        if (!isBox && !o.isInstancedMesh && !o.userData.noBlock && !o.userData.inRoom) continue; // noBlock = daun pintu
        box.setFromObject(o);
        if (isBox) addBox(o, room, parent === finish);
        else addOther(o, room, !!o.userData.noBlock);
      }
    }
    for (const o of furniture.children) {
      box.setFromObject(o);
      box.getCenter(mid);
      if (!holds(I, mid)) continue;
      if (cut && (box.min.y > cut - 0.05 || o.userData.fullHeight)) continue; // gantungan & bingkai di atas potongan dinding
      if (cut && box.max.y > cut && o.isMesh && o.geometry.type === "BoxGeometry") { // lemari ikut terpotong
        add(clip(o, box.min.toArray(), [box.max.x, cut, box.max.z]), "", true);
        continue;
      }
      // Benda tinggi atau tergantung yang nempel dinding (lemari, TV, bingkai) ikut hilang bersama dindingnya.
      const tall = box.max.y > FL + 1.2;
      const sides = cut ? "" : o.userData.wall ?? (tall ? touching(I) : "");
      const copy = o.clone();
      copy.visible = true;
      add(copy, sides.length > 1 ? nearest(sides, I) : sides, true);
    }
  }
  // Benda di pojok: pilih satu dinding, yaitu yang sejajar sisi panjangnya.
  function nearest(sides, I) {
    const gap = { w: box.min.x - I[0], e: I[1] - box.max.x, n: box.min.z - I[2], s: I[3] - box.max.z };
    const alongX = box.max.x - box.min.x > box.max.z - box.min.z;
    const pick = [...sides].filter((s) => (alongX ? "ns" : "we").includes(s));
    return (pick.length ? pick : [...sides]).sort((a, b) => gap[a] - gap[b])[0];
  }

  return {
    get current() { return current; },
    show(id) {
      const room = ROOMS[id] ?? null;
      houseGroup.visible = !room;
      group.visible = !!room;
      if (current === (room ? id : null)) return;
      group.clear();
      owned.forEach((g) => g.dispose());
      parts = [];
      owned = [];
      current = room ? id : null;
      if (room) [room, ...(room.extra ?? [])].forEach(build);
    },
    setFurniture(on) { showFurniture = on; },
    setLayout(id) { layout = id; },
    update(camera) {
      if (!current) return;
      const { cut } = ROOMS[current];
      const p = camera.position;
      const behind = { w: (I) => p.x < I[0], e: (I) => p.x > I[1], n: (I) => p.z < I[2], s: (I) => p.z > I[3] };
      for (const { obj, inner, sides, furn } of parts) {
        obj.visible = (!furn || showFurniture) && (obj.userData.layout ?? layout) === layout && (!!cut || ![...sides].some((s) => behind[s](inner)));
      }
    },
  };
}
