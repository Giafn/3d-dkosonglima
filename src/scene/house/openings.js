import * as THREE from "three";
import {
  matTrimGrey, matAlumFrame, matGlass, matWoodDoor,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";
import { FL } from "./levels.js";

// Pembuat jendela aluminium dan pintu dalam.
export function createOpenings({ groups }) {
  const houseGroup = groups.house;
  const addBoxBounds = boxTool(houseGroup);

  // Helper to build a framed glass window + aluminum mullions
  function addAlumWindow(x1, x2, y1, y2, zCenter, alongZ = false, splitRatio = 0.45, withTransom = true, transomRatio = 0.68, leftCasement = false) {
    const frameD = 0.09, bar = 0.04;
    if (!alongZ) {
      const w = x2 - x1, h = y2 - y1, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      addBoxBounds(x1, x2, y1, y1 + bar, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
      addBoxBounds(x1, x2, y2 - bar, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
      addBoxBounds(x1, x1 + bar, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
      addBoxBounds(x2 - bar, x2, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
      if (splitRatio > 0 && splitRatio < 1) {
        const mx = x1 + w * splitRatio;
        addBoxBounds(mx - bar / 2, mx + bar / 2, y1, y2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
        if (withTransom) {
          // Horizontal transom bar matching real photo!
          const my = y1 + h * transomRatio;
          addBoxBounds(x1, x2, my - bar / 2, my + bar / 2, zCenter - frameD / 2, zCenter + frameD / 2, matAlumFrame);
          if (leftCasement) {
            // Inner casement opening sash frame on left lower pane (exact detail from real built photo!)
            const sb = 0.032;
            const sx1 = x1 + bar + 0.015, sx2 = mx - bar / 2 - 0.015;
            const sy1 = y1 + bar + 0.015, sy2 = my - bar / 2 - 0.015;
            addBoxBounds(sx1, sx2, sy1, sy1 + sb, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
            addBoxBounds(sx1, sx2, sy2 - sb, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
            addBoxBounds(sx1, sx1 + sb, sy1, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
            addBoxBounds(sx2 - sb, sx2, sy1, sy2, zCenter - 0.025, zCenter + 0.038, matTrimGrey);
          }
        }
      }
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - bar * 2, h - bar * 2, 0.015), matGlass);
      glass.position.set(cx, cy, zCenter);
      houseGroup.add(glass);
    } else {
      const d = x2 - x1; // here x1,x2 represent z1,z2
      const h = y2 - y1, cz = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y1 + bar, x1, x2, matAlumFrame);
      addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y2 - bar, y2, x1, x2, matAlumFrame);
      addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y2, x1, x1 + bar, matAlumFrame);
      addBoxBounds(zCenter - frameD / 2, zCenter + frameD / 2, y1, y2, x2 - bar, x2, matAlumFrame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.015, h - bar * 2, d - bar * 2), matGlass);
      glass.position.set(zCenter, cy, cz);
      houseGroup.add(glass);
    }
  }

  // Helper for interior wooden door (slightly ajar for clear architectural floorplan readability!)
  function addInteriorDoor(hingeX, hingeZ, width, openAngleY, isBathroom = false) {
    const frameMat = isBathroom ? matAlumFrame : matAlumFrame;
    const leafMat = isBathroom
      ? new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 })
      : matWoodDoor;
    const pivot = new THREE.Group();
    pivot.position.set(hingeX, FL, hingeZ);
    pivot.rotation.y = openAngleY;
    pivot.userData.noBlock = true;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, 2.08, 0.045), leafMat);
    leaf.position.set(width / 2, 1.04, 0);
    leaf.castShadow = true;
    pivot.add(leaf);
    // Door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.08), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 }));
    handle.position.set(width - 0.12, 1.02, 0);
    pivot.add(handle);
    houseGroup.add(pivot);
  }

  return { addAlumWindow, addInteriorDoor };
}
