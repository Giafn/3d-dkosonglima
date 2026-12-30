import * as THREE from "three";

// Pipa mengikuti titik-titik, sudutnya dibulatkan sebesar `bend`.
export function pipeGeometry(pts, r, bend, closed = false) {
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
  return new THREE.TubeGeometry(path, n * 14, r, 8, closed);
}
