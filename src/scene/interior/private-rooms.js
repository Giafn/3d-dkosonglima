import * as THREE from "three";
import {
  matWoodWarm, matBedDark, matBedSheet, matPillow, matCeramic,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";
import { FL } from "../house/levels.js";

// Perabot kamar mandi dan kamar depan. Ruang kerja ada di study.js.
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

  // 4.5 Front Master Bedroom (X 2.77 -> 4.86, Z 4.77 -> 7.26)
  //   Double bed at front-right (X 2.95 -> 4.82, Z 5.82 -> 7.22)
  addBoxBounds(2.92, 4.82, FL, FL + 0.28, 5.82, 7.22, matWoodWarm, furnitureGroup);
  addBoxBounds(2.96, 4.78, FL + 0.28, FL + 0.50, 5.85, 7.19, matBedDark, furnitureGroup);
  addBoxBounds(4.25, 4.785, FL + 0.281, FL + 0.51, 5.845, 7.195, matBedSheet, furnitureGroup);
  addBoxBounds(4.46, 4.74, FL + 0.51, FL + 0.62, 5.98, 6.46, matPillow, furnitureGroup);
  addBoxBounds(4.46, 4.74, FL + 0.51, FL + 0.62, 6.56, 7.04, matPillow, furnitureGroup);
  //   Wardrobe against top wall (X 3.65 -> 4.84, Z 4.78 -> 5.28)
  addBoxBounds(3.65, 4.84, FL, FL + 2.05, 4.78, 5.28, matWoodWarm, furnitureGroup);
}
