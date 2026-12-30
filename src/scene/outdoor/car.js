import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { canvasToSafeTexture } from "../engine/textures.js";

const LIGHTS = {
  day:    { head: 0.08, tail: 0.14, tailColor: 0xdc2626 },
  sunset: { head: 0.65, tail: 0.65, tailColor: 0xdc2626 },
  night:  { head: 1.65, tail: 1.55, tailColor: 0xef4444 },
};

function contactShadow() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.translate(64, 128);
  ctx.scale(1, 2);
  const g = ctx.createRadialGradient(0, 0, 14, 0, 0, 56);
  g.addColorStop(0.0, "rgba(10, 15, 28, 0.62)");
  g.addColorStop(0.58, "rgba(10, 15, 28, 0.36)");
  g.addColorStop(0.84, "rgba(10, 15, 28, 0.10)");
  g.addColorStop(1.0, "rgba(10, 15, 28, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(-64, -64, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 3.82),
    new THREE.MeshBasicMaterial({ map: canvasToSafeTexture(c), transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.005;
  return mesh;
}

// Suzuki S-Presso 1:1 (3,565 x 1,52 m) di carport. Model dimuat belakangan supaya rumah tampil dulu.
export function buildCar({ groups, url }) {
  const group = groups.car;
  group.position.set(3.72, 0.03, 9.65);
  group.add(contactShadow());
  let head = null, tail = null, fallback = null, mood = "day";

  function setMood(next) {
    mood = next;
    const l = LIGHTS[mood];
    if (head) { head.emissive.setHex(0xfff4d6); head.emissiveIntensity = l.head; }
    if (tail) { tail.emissive.setHex(l.tailColor); tail.emissiveIntensity = l.tail; }
    fallback?.setLightsOn(mood !== "day");
  }

  async function load() {
    try {
      const { scene: model } = await new GLTFLoader().loadAsync(url);
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        if (o.material.name === "spresso_hl" || o.name === "spresso_hl") head = o.material;
        if (o.material.name === "spresso_tl" || o.name === "spresso_tl") tail = o.material;
      });
      group.add(model);
    } catch {
      // Berkas mobil gagal dimuat: pakai model yang digambar kode. Hanya diunduh bila perlu.
      const { createSuzukiSPresso } = await import("./suzuki-spresso.js");
      fallback = createSuzukiSPresso({ color: 0xe65b19 });
      group.add(fallback.group);
    }
    setMood(mood);
  }
  return { setMood, load };
}
