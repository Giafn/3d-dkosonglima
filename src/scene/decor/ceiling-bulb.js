import * as THREE from "three";

// Bohlam Philips LED 8 W di fitting plafon, menempel tanpa kabel gantung. y = tinggi plafon.
export function addCeilingBulb(parent, x, y, z, glow) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.wall = "";
  parent.add(g);
  const holder = new THREE.MeshStandardMaterial({ color: 0xf5f5f3, roughness: 0.4, side: THREE.DoubleSide });
  const bulb = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: glow, roughness: 0.6, side: THREE.DoubleSide });
  const turn = (mat, pts) => g.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 36), mat));
  turn(holder, [[0.001, 0], [0.050, 0], [0.050, -0.010], [0.034, -0.018], [0.026, -0.030], [0.024, -0.050], [0.001, -0.050]]);
  turn(holder, [[0.016, -0.050], [0.020, -0.066], [0.028, -0.092]]);
  turn(bulb, [[0.028, -0.092], [0.030, -0.110], [0.029, -0.125], [0.022, -0.142], [0.011, -0.151], [0.001, -0.153]]);
  return { setMood(mood) { bulb.emissiveIntensity = { day: 0.9, sunset: 1.0, night: 1.3 }[mood]; } };
}
