import * as THREE from "three";
import {
  matWoodWarm, matWoodDark, matBedDark, matBedSheet, matPillow, matCeramic,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";
import { FL } from "../house/levels.js";

// Perabot kamar belakang, kamar mandi, dan kamar depan.
export function buildPrivateRooms({ groups }) {
  const houseGroup = groups.house;
  const furnitureGroup = groups.furniture;
  const addBoxBounds = boxTool(houseGroup);

  // 4.3 Back Bedroom (X 2.77 -> 4.86, Z 0.14 -> 2.53)
  //   Single bed along top wall (Z 0.18 -> 1.08, X 2.90 -> 4.80)
  addBoxBounds(2.90, 4.82, FL, FL + 0.28, 0.18, 1.08, matWoodWarm, furnitureGroup);
  addBoxBounds(2.94, 4.78, FL + 0.28, FL + 0.48, 0.20, 1.06, matBedDark, furnitureGroup);
  addBoxBounds(4.25, 4.785, FL + 0.281, FL + 0.49, 0.195, 1.065, matBedSheet, furnitureGroup);
  addBoxBounds(4.46, 4.74, FL + 0.49, FL + 0.60, 0.34, 0.92, matPillow, furnitureGroup);
  //   Study desk against right wall (X 4.32 -> 4.84, Z 1.24 -> 1.80)
  addBoxBounds(4.32, 4.84, FL + 0.72, FL + 0.76, 1.24, 1.80, matWoodWarm, furnitureGroup);
  addBoxBounds(4.34, 4.38, FL, FL + 0.72, 1.26, 1.78, matWoodDark, furnitureGroup);
  //   Wardrobe against bottom wall (X 3.65 -> 4.84, Z 2.00 -> 2.50)
  addBoxBounds(3.65, 4.84, FL, FL + 2.05, 2.02, 2.52, matWoodWarm, furnitureGroup);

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
