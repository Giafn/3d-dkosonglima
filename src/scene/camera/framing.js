import * as THREE from "three";

// Posisi kamera terdekat yang memuat seluruh `box` sebuah sudut pandang, berapa pun bentuk layarnya.
// `insets` = bagian tepi layar yang tertutup tombol (px).
export function frameView(view, { camera, w, h, insets: { t, r, b }, minDistance, maxDistance }) {
  const fullV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fullH = fullV * (w / h);
  const tanV = (fullV * Math.max(h - t - b - 36, 80)) / h;
  const tanH = (fullH * Math.max(w - r - 56, 80)) / w;
  const dir = new THREE.Vector3(...view.pos).sub(new THREE.Vector3(...view.target)).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(right);
  const [x1, y1, z1, x2, y2, z2] = view.box;
  const target = new THREE.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  const corners = [];
  for (const x of [x1, x2]) for (const y of [y1, y2]) for (const z of [z1, z2]) corners.push(new THREE.Vector3(x, y, z));
  let dist = 0;
  for (let i = 0; i < 5; i++) {
    const rel = corners.map((c) => c.clone().sub(target)).map((v) => [v.dot(right), v.dot(up), v.dot(dir)]);
    dist = Math.max(...rel.map(([x, y, z]) => z + Math.max(Math.abs(x) / tanH, Math.abs(y) / tanV)));
    const mid = (k) => {
      const v = rel.map((p) => p[k] / (dist - p[2]));
      return ((Math.min(...v) + Math.max(...v)) / 2) * dist;
    };
    target.addScaledVector(right, mid(0)).addScaledVector(up, mid(1));
  }
  target.addScaledVector(right, (r / w) * fullH * dist).addScaledVector(up, ((t - b) / h) * fullV * dist);
  dist = THREE.MathUtils.clamp(dist, minDistance, maxDistance);
  return { pos: target.clone().addScaledVector(dir, dist), target };
}
