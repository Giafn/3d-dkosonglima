import * as THREE from "three";

// Kotak dari batas min/max denah, jadi angkanya bisa dibaca langsung sebagai ukuran.
export const boxTool = (defaultParent) =>
  function addBoxBounds(x1, x2, y1, y2, z1, z2, mat, parent = defaultParent, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
