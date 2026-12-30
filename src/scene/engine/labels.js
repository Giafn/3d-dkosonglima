import * as THREE from "three";
import { canvasToSafeTexture } from "./textures.js";

// Label ukuran. Besarnya tetap di layar (px), jadi terbaca di HP sejauh apa pun kameranya.
export function createLabels(root) {
  const labels = [];
  const point = new THREE.Vector3();
  let px = 21, lastKey = "";

  function draw(l) {
    const H = 72, PAD = 14;
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    const font = '600 50px "Barlow Semi Condensed", "Arial Narrow", sans-serif';
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(l.text).width) + PAD * 2;
    c.height = H;
    ctx.fillStyle = l.accent ? "#ffd21f" : "#ffffff";
    ctx.fillRect(0, 0, c.width, H);
    ctx.strokeStyle = "#17181a";
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, c.width, H);
    ctx.fillStyle = "#17181a";
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(l.text, c.width / 2, H / 2 + 3);
    l.sprite.material.map?.dispose();
    l.sprite.material.map = canvasToSafeTexture(c);
    l.sprite.material.needsUpdate = true;
    l.ratio = c.width / H;
  }

  return {
    add(text, accent) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ sizeAttenuation: false, depthTest: false, toneMapped: false, fog: false }));
      sprite.renderOrder = 10;
      const l = { sprite, accent, text: text.replace(/(\d)\.(\d)/g, "$1,$2"), ratio: 3 };
      draw(l);
      labels.push(l);
      return sprite;
    },
    redraw() { labels.forEach(draw); },
    resize(camera, w, h) {
      px = w < 768 ? 21 : 25;
      const k = (2 * px * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
      labels.forEach((l) => l.sprite.scale.set(k * l.ratio, k, 1));
      lastKey = "";
    },
    invalidate() { lastKey = ""; },
    // Label yang bertabrakan digeser ke atas/bawah; kalau tetap tidak muat, disembunyikan sampai kamera mendekat.
    layout(camera, w, h) {
      if (!root.visible) return;
      const key = [...camera.position.toArray(), ...camera.quaternion.toArray()].map((v) => v.toFixed(3)).join();
      if (key === lastKey) return;
      lastKey = key;
      camera.updateMatrixWorld();
      const placed = [];
      for (const l of labels) {
        if (!l.sprite.parent.visible) continue;
        l.sprite.getWorldPosition(point).project(camera);
        l.sprite.visible = point.z < 1;
        if (point.z >= 1) continue; // di belakang kamera
        const x = ((point.x + 1) / 2) * w;
        const y = ((1 - point.y) / 2) * h;
        const hw = (px * l.ratio) / 2;
        const fit = [0, -1.1, 1.1].find((s) => {
          const cy = y + s * px;
          return placed.every((p) => Math.abs(p.x - x) >= p.hw + hw + 1 || Math.abs(p.y - cy) >= px + 1);
        });
        l.sprite.visible = fit !== undefined;
        if (fit === undefined) continue;
        l.sprite.center.set(0.5, 0.5 + fit);
        placed.push({ x, y: y + fit * px, hw });
      }
    },
  };
}
