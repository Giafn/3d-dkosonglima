import * as THREE from "three";

// Kotak penghalang di denah untuk mode jalan kaki, diambil dari dinding & perabot asli setinggi badan.
export function collectBlocks(groups) {
  groups.house.updateMatrixWorld(true);
  const out = [], b = new THREE.Box3();
  const skip = new Set([groups.roof, groups.canopy, groups.dimensions, groups.car]);
  const push = () => out.push([b.min.x, b.max.x, b.min.z, b.max.z]);
  const visit = (o) => {
    if (skip.has(o) || !o.visible || o.userData.noBlock) return;
    if (o.isMesh) {
      b.setFromObject(o);
      if (b.max.y > 0.32 && b.min.y < 1.6) push();
    }
    o.children.forEach(visit);
  };
  visit(groups.house);
  if (groups.car.visible && !b.setFromObject(groups.car).isEmpty()) push();
  return out;
}
