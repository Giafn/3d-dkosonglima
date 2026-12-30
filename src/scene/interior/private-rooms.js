import * as THREE from "three";
import { matCeramic } from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";
import { FL } from "../house/levels.js";

// Perabot kamar mandi. Ruang kerja ada di study.js, kamar depan di bedroom.js.
export function buildPrivateRooms({ groups }) {
  const houseGroup = groups.house;
  const furnitureGroup = groups.furniture;
  const addBoxBounds = boxTool(houseGroup);

  // 4.4 Bathroom (X 3.68 -> 4.86, Z 2.68 -> 4.62)
  //   Sink/wastafel at back-right
  addBoxBounds(4.28, 4.84, FL + 0.78, FL + 0.86, 2.72, 3.22, matCeramic, furnitureGroup);
  //   Sitting toilet at front-right (Z 4.02 -> 4.54)
  addBoxBounds(4.56, 4.84, FL, FL + 0.78, 4.08, 4.48, matCeramic, furnitureGroup); // tank
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.40, 16), matCeramic);
  bowl.position.set(4.40, FL + 0.20, 4.28);
  furnitureGroup.add(bowl);
}
