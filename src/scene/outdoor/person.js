import * as THREE from "three";

// Orang setinggi 1,70 m sebagai pembanding skala.
export function buildScalePerson({ groups }) {
  const furnitureGroup = groups.furniture;

  // 4.7 Architectural Scale Human Figure (Exact 1.70m tall standing on carport near 1.00m wall!)
  function addScalePerson(x, z, rotY = -0.22) {
    const p = new THREE.Group();
    p.position.set(x, 0.03, z); // stands directly on carport slab top (Y = 0.03)
    p.rotation.y = rotY;

    const matSkin  = new THREE.MeshStandardMaterial({ color: 0xd9a782, roughness: 0.72 });
    const matHair  = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.85 });
    const matShirt = new THREE.MeshStandardMaterial({ color: 0x334e68, roughness: 0.82 }); // clean slate-navy casual shirt
    const matPants = new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.88 }); // dark charcoal chinos
    const matShoe  = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.60 }); // white sneakers

    const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      p.add(m);
      return m;
    };

    // Shoes (Y: 0.00 -> 0.08)
    addPart(new THREE.BoxGeometry(0.10, 0.08, 0.24), matShoe, -0.105, 0.04, 0.03);
    addPart(new THREE.BoxGeometry(0.10, 0.08, 0.24), matShoe,  0.105, 0.04, -0.01);

    // Legs (Y: 0.08 -> 0.86)
    addPart(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12), matPants, -0.10, 0.47, 0.01, 0.03, 0, 0);
    addPart(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12), matPants,  0.10, 0.47, -0.02, -0.03, 0, 0);

    // Pelvis / Waist (Y: 0.82 -> 0.94)
    addPart(new THREE.BoxGeometry(0.32, 0.14, 0.19), matPants, 0, 0.88, 0);

    // Torso / Casual Shirt (Y: 0.92 -> 1.41)
    addPart(new THREE.BoxGeometry(0.37, 0.49, 0.21), matShirt, 0, 1.165, 0);
    // Rounded shoulders
    addPart(new THREE.SphereGeometry(0.082, 12, 10), matShirt, -0.20, 1.35, 0);
    addPart(new THREE.SphereGeometry(0.082, 12, 10), matShirt,  0.20, 1.35, 0);

    // Upper arms (short sleeves) + forearms + hands (relaxed pose)
    addPart(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 10), matShirt, -0.23, 1.24, 0.00, 0, 0, 0.08);
    addPart(new THREE.CylinderGeometry(0.044, 0.036, 0.34, 10), matSkin,  -0.25, 0.97, 0.02, -0.06, 0, 0.04);
    addPart(new THREE.SphereGeometry(0.040, 10, 8), matSkin,              -0.255, 0.79, 0.035);

    addPart(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 10), matShirt,  0.23, 1.24, 0.00, 0, 0, -0.08);
    addPart(new THREE.CylinderGeometry(0.044, 0.036, 0.34, 10), matSkin,   0.25, 0.97, 0.02, -0.06, 0, -0.04);
    addPart(new THREE.SphereGeometry(0.040, 10, 8), matSkin,               0.255, 0.79, 0.035);

    // Neck (Y: 1.41 -> 1.48)
    addPart(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10), matSkin, 0, 1.445, 0);

    // Head (Y: 1.47 -> 1.69, hair crown reaches exact 1.70m!)
    const head = addPart(new THREE.SphereGeometry(0.105, 16, 14), matSkin, 0, 1.58, 0.01);
    head.scale.set(0.92, 1.08, 0.98);
    // Neat dark hair cap
    const hair = addPart(new THREE.SphereGeometry(0.108, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), matHair, 0, 1.595, -0.005, -0.18, 0, 0);
    hair.scale.set(0.95, 1.04, 1.02);

    furnitureGroup.add(p);
  }
  addScalePerson(2.48, 11.44, -0.32); // 1.70m person standing cleanly beside taupe pillar & S-Presso carport!
}
