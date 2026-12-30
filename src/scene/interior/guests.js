import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Simulasi 7 orang di ruang tamu: 3 di sofa, 4 lesehan. Badan setara tinggi 1,70 m.
// Benda bertanda `userData.layout` hanya tampil pada susunannya: "daily" atau "gather".
const SOFA_SEAT = 0.25, CUSHION = 0.05;
const SOFA = [4.28, 4.80, 5.32].map((z) => [0.52, z, Math.PI / 2]);
const FLOOR = [[1.22, 3.42, 0.05], [2.02, 3.66, -0.55], [2.26, 4.42, -1.45], [2.26, 5.18, -1.75]];
const SHIRTS = [0x4f6d8a, 0xb9674a, 0xe4dfd4, 0x6f7f5c, 0x3b4252, 0xc9a35c, 0x8a5a6b];
const PANTS = [0x2f3440, 0x4b4f57, 0x5b4a3c];
const SKIN = [0xd9a782, 0xc68f68, 0xb57f59];

export function buildGuests({ furniture, F }) {
  const std = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
  const fabric = std(0x85888c, 0.95);
  const pad = new RoundedBoxGeometry(0.40, CUSHION, 0.40, 3, 0.022);

  const add = (layout, x, y, z, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.userData = { layout, wall: "", noBlock: layout === "gather" };
    furniture.add(g);
    return g;
  };
  const put = (g, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const up = new THREE.Vector3(0, 1, 0);
  const limb = (g, a, b, r, mat) => {
    const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), len = v.length();
    const m = put(g, new THREE.CapsuleGeometry(r, len, 4, 10), mat, ...A.clone().addScaledVector(v, 0.5).toArray());
    m.quaternion.setFromUnitVectors(up, v.divideScalar(len));
  };

  // Hadap +z, `h` = tinggi dudukan. Di sofa kaki menjulur ke lantai; di lantai duduk bersila.
  function person(i, [x, z, ry], h, crossed) {
    const g = add("gather", x, F, z, ry);
    const skin = std(SKIN[i % SKIN.length], 0.7), shirt = std(SHIRTS[i % SHIRTS.length]), pants = std(PANTS[i % PANTS.length]), hair = std(0x1f1c1b);
    const hip = h + 0.09;
    [-1, 1].forEach((s) => {
      if (crossed) {
        limb(g, [s * 0.09, hip, 0], [s * 0.31, h + 0.10, 0.25], 0.066, pants);
        limb(g, [s * 0.31, h + 0.08, 0.25], [-s * 0.10, 0.06, 0.33 + s * 0.035], 0.048, pants);
      } else {
        limb(g, [s * 0.09, hip, 0], [s * 0.11, h + 0.23, 0.42], 0.068, pants);
        limb(g, [s * 0.11, h + 0.23, 0.42], [s * 0.11, 0.09, 0.52], 0.048, pants);
        put(g, new RoundedBoxGeometry(0.085, 0.06, 0.22, 2, 0.025), skin, s * 0.11, 0.032, 0.56);
      }
      limb(g, [s * 0.185, h + 0.55, 0], [s * 0.235, h + 0.33, 0.08], 0.046, shirt);
      limb(g, [s * 0.235, h + 0.33, 0.08], [s * 0.13, h + (crossed ? 0.20 : 0.30), 0.27], 0.035, skin);
    });
    put(g, new RoundedBoxGeometry(0.33, 0.20, 0.21, 3, 0.07), pants, 0, h + 0.10, 0);
    put(g, new RoundedBoxGeometry(0.38, 0.48, 0.21, 4, 0.09), shirt, 0, h + 0.38, 0);
    limb(g, [0, h + 0.60, 0], [0, h + 0.68, 0.01], 0.047, skin);
    put(g, new THREE.SphereGeometry(0.10, 20, 16), skin, 0, h + 0.78, 0.015).scale.set(0.9, 1.1, 0.97);
    const cap = put(g, new THREE.SphereGeometry(0.106, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, 0, h + 0.79, 0.004);
    cap.scale.set(0.93, 1.1, 1);
    cap.rotation.x = -0.32;
  }

  SOFA.forEach((seat, i) => person(i, seat, SOFA_SEAT, false));
  FLOOR.forEach((seat, i) => {
    const [x, z, ry] = seat;
    put(add("gather", x, F, z, ry), pad, fabric, 0, CUSHION / 2 + 0.005, 0);
    person(i + 3, seat, CUSHION, true);
  });

  // Sehari-hari keempat bantal ditumpuk di bawah meja tamu.
  const stack = add("daily", 0.435, F, 3.435);
  FLOOR.forEach((_, i) => { put(stack, pad, fabric, 0, CUSHION * (i + 0.5) + 0.002, 0).rotation.y = (i % 2 ? 1 : -1) * 0.04; });
}
