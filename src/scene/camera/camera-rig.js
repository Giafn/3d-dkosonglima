import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WALK_START } from "../../domain/views.js";
import { FL } from "../house/levels.js";
import { frameView } from "./framing.js";
import { createWalk } from "./walk.js";

// Satu pintu untuk kamera: memutar model dari luar, atau jalan kaki di dalam.
export function createCameraRig({ scene, dom, getInsets, getBlocks, onWalking, onWalked }) {
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const controls = new OrbitControls(camera, dom);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, minDistance: 2.5, maxDistance: 36 });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let view = null, anim = null, touched = false, w = 0, h = 0;
  controls.addEventListener("start", () => { touched = true; anim = null; });

  const walk = createWalk({
    camera, scene, dom,
    bounds: [0.15, 4.85, 0.15, 11.8],
    floorAt: (x, z) => FL * THREE.MathUtils.clamp((7.55 - z) / 0.3, 0, 1),
    onWalk: onWalked,
  });

  const frame = () => frameView(view, { camera, w, h, insets: getInsets(), minDistance: controls.minDistance, maxDistance: controls.maxDistance });
  function place({ pos, target }) {
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
  }
  function updateLens() {
    camera.aspect = w / h;
    if (walk.active) {
      const v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(39)) / camera.aspect);
      camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(v), 56, 80);
    } else {
      camera.fov = camera.aspect < 0.85 ? 44 : 40;
    }
    camera.updateProjectionMatrix();
  }
  function setWalking(on) {
    controls.enabled = !on;
    updateLens();
    onWalking(on);
  }

  return {
    camera, controls, walk,
    resize(nw, nh) {
      const changed = nw !== w || nh !== h;
      w = nw;
      h = nh;
      updateLens();
      // Bingkai ulang, kecuali pengguna sudah memutar kamera sendiri.
      if (!changed || !view || touched || walk.active) return;
      const next = frame();
      if (anim) Object.assign(anim, { endPos: next.pos, endTarget: next.target });
      else place(next);
    },
    go(next, instant) {
      view = next;
      touched = false;
      anim = null;
      if (view.walk) {
        // Datang dari luar: mulai di teras lalu masuk lewat pintu.
        walk.enter(view, { from: walk.active ? null : WALK_START, instant: instant || reduceMotion.matches, blocks: getBlocks() });
        setWalking(true);
        return;
      }
      if (walk.active) {
        walk.leave();
        controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(controls.minDistance));
        setWalking(false);
      }
      controls.maxPolarAngle = Math.PI * (view.low ? 0.62 : 0.495);
      const end = frame();
      if (instant) place(end);
      else anim = { startPos: camera.position.clone(), endPos: end.pos, startTarget: controls.target.clone(), endTarget: end.target, t: 0 };
    },
    tick(dt) {
      if (anim) {
        anim.t = Math.min(1, anim.t + dt / 320);
        const e = anim.t * anim.t * (3 - 2 * anim.t);
        camera.position.lerpVectors(anim.startPos, anim.endPos, e);
        controls.target.lerpVectors(anim.startTarget, anim.endTarget, e);
        if (anim.t >= 1) anim = null;
      }
      if (walk.active) walk.tick(dt);
      else controls.update();
    },
  };
}
