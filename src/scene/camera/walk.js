import * as THREE from "three";

// Mode jalan kaki: seret = menoleh, ketuk lantai = jalan ke sana, WASD/panah = jalan,
// scroll/cubit = maju-mundur, dua jari = geser. Tidak bisa menembus `blocks` (kotak di denah).
export function createWalk({ camera, dom, bounds, floorAt, scene, onWalk }) {
  const RADIUS = 0.17, EYE = 1.55, SPEED = 1.5;
  let active = false, blocks = [];
  let x = 0, z = 0, eye = EYE, yaw = 0, pitch = 0, glide = null, goal = null;
  const keys = new Set();
  const pad = { f: 0 };

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.09, 0.13, 40),
    new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, depthWrite: false, toneMapped: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  const blocked = (px, pz) =>
    px < bounds[0] || px > bounds[1] || pz < bounds[2] || pz > bounds[3] ||
    blocks.some((b) => px > b[0] - RADIUS && px < b[1] + RADIUS && pz > b[2] - RADIUS && pz < b[3] + RADIUS);

  // Langkah kecil per sumbu, jadi tubuh meluncur di sepanjang dinding. Dari posisi duduk boleh keluar bebas.
  function step(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
    let moved = false;
    for (let i = 0; i < n; i++) {
      const stuck = blocked(x, z);
      if (stuck || !blocked(x + dx / n, z)) { x += dx / n; moved ||= Math.abs(dx) > 1e-6; }
      if (stuck || !blocked(x, z + dz / n)) { z += dz / n; moved ||= Math.abs(dz) > 1e-6; }
    }
    return moved;
  }
  function move(f, s) {
    glide = null;
    onWalk();
    return step(-Math.sin(yaw) * f + Math.cos(yaw) * s, -Math.cos(yaw) * f - Math.sin(yaw) * s);
  }
  function apply() {
    camera.position.set(x, floorAt(x, z) + eye, z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  }
  function poseOf(p) {
    const e = p.eyeH ?? EYE;
    const dx = p.look[0] - p.at[0], dy = p.look[1] - (floorAt(...p.at) + e), dz = p.look[2] - p.at[1];
    return { x: p.at[0], z: p.at[1], eye: e, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  const setPose = (p) => { ({ x, z, eye, yaw, pitch } = p); };

  // --- Sentuhan & mouse ---
  const pts = new Map();
  let tap = null;
  const centroid = () => {
    const a = [...pts.values()];
    const cx = a.reduce((s, p) => s + p.x, 0) / a.length, cy = a.reduce((s, p) => s + p.y, 0) / a.length;
    return { cx, cy, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 };
  };
  dom.addEventListener("pointerdown", (e) => {
    if (!active) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { dom.setPointerCapture(e.pointerId); } catch (_) {}
    tap = pts.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  });
  dom.addEventListener("pointermove", (e) => {
    if (!active || !pts.has(e.pointerId)) return;
    const a = centroid();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = centroid();
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
    if (tap) return;
    if (pts.size > 1 || e.buttons === 2) {
      goal = null;
      move((b.d - a.d) * 0.008 + (b.cy - a.cy) * 0.005, -(b.cx - a.cx) * 0.005);
      return;
    }
    glide = null;
    const k = THREE.MathUtils.degToRad(camera.fov) / dom.clientHeight;
    yaw += (b.cx - a.cx) * k;
    pitch = THREE.MathUtils.clamp(pitch + (b.cy - a.cy) * k, -1.2, 1.2);
  });
  const ray = new THREE.Raycaster();
  function release(e) {
    pts.delete(e.pointerId);
    if (!active || e.type !== "pointerup" || !tap || performance.now() - tap.t > 400) { tap = null; return; }
    tap = null;
    const r = dom.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    const h = o.y - floorAt(x, z);
    const flat = Math.hypot(d.x, d.z) || 1;
    // Ketuk lantai: tepat ke titik itu. Ketuk dinding/atas: maju 1,5 m ke arahnya.
    const len = d.y < -0.05 ? Math.min((h / -d.y) * flat, 5) : 1.5;
    goal = { x: o.x + (d.x / flat) * len, z: o.z + (d.z / flat) * len };
    glide = null;
    onWalk();
  }
  dom.addEventListener("pointerup", release);
  dom.addEventListener("pointercancel", release);
  dom.addEventListener("wheel", (e) => {
    if (!active) return;
    e.preventDefault();
    goal = null;
    move(THREE.MathUtils.clamp(-e.deltaY * 0.003, -0.4, 0.4), 0);
  }, { passive: false });

  const KEY = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", KeyD: "r", ArrowLeft: "tl", ArrowRight: "tr" };
  window.addEventListener("keydown", (e) => {
    if (!active || !KEY[e.code] || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, .sheet")) return;
    e.preventDefault();
    keys.add(KEY[e.code]);
  });
  window.addEventListener("keyup", (e) => keys.delete(KEY[e.code]));
  window.addEventListener("blur", () => { keys.clear(); pad.f = 0; });

  return {
    get active() { return active; },
    pad,
    blocked,
    get pose() { return { x, z, yaw, pitch, eye }; },
    enter(p, { from = null, instant = false, blocks: b }) {
      blocks = b;
      const to = poseOf(p);
      goal = null;
      if (from) setPose(poseOf(from));
      if (instant || (!active && !from)) { setPose(to); glide = null; }
      else {
        to.yaw = yaw + Math.atan2(Math.sin(to.yaw - yaw), Math.cos(to.yaw - yaw));
        const dist = Math.hypot(to.x - x, to.z - z);
        glide = { a: { x, z, eye, yaw, pitch }, b: to, t: 0, ms: 500 + dist * 380 };
      }
      active = true;
      apply();
    },
    leave() {
      active = false;
      glide = goal = null;
      pts.clear();
      keys.clear();
      pad.f = 0;
      ring.visible = false;
    },
    tick(dt) {
      if (glide) {
        glide.t = Math.min(1, glide.t + dt / glide.ms);
        const e = glide.t * glide.t * (3 - 2 * glide.t);
        const { a, b } = glide;
        setPose({ x: a.x + (b.x - a.x) * e, z: a.z + (b.z - a.z) * e, eye: a.eye + (b.eye - a.eye) * e, yaw: a.yaw + (b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e });
        if (glide.t >= 1) glide = null;
      }
      const s = (dt / 1000) * SPEED;
      const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0) + pad.f;
      const side = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0);
      const turn = (keys.has("tl") ? 1 : 0) - (keys.has("tr") ? 1 : 0);
      if (turn) { glide = null; yaw += (turn * dt) / 700; }
      let walking = false;
      if (f || side) { goal = null; walking = move(f * s, side * s); }
      else if (goal) {
        const dx = goal.x - x, dz = goal.z - z, d = Math.hypot(dx, dz);
        const bx = x, bz = z;
        if (d > 0.03) step((dx / d) * Math.min(s, d), (dz / d) * Math.min(s, d));
        walking = Math.hypot(x - bx, z - bz) > s * 0.15;
        if (d <= 0.03 || !walking) goal = null;
      }
      if (walking) eye += (EYE - eye) * Math.min(1, dt / 200);
      ring.visible = !!goal;
      if (goal) ring.position.set(goal.x, floorAt(goal.x, goal.z) + 0.025, goal.z);
      apply();
    },
  };
}
