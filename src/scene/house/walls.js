import * as THREE from "three";
import {
  matFacadeWhite, matInnerWall, matGroove, matAccentBeige, matSilverFrame, matGlass, matWoodDoor, matTileLiving, matTilePorch, matTileBath,
} from "../engine/materials.js";
import { boxTool } from "../engine/box-tool.js";
import { FL, T, Y_TOP } from "./levels.js";
import { aroundPit, joinPattern } from "./washer-pit.js";
import { createOpenings } from "./openings.js";
import { addExhaustFan } from "./exhaust-fan.js";

// Lantai, dinding luar, sekat ruangan, pintu, dan jendela.
export function buildWalls({ groups }) {
  const houseGroup = groups.house;
  const addBoxBounds = boxTool(houseGroup);
  const { addAlumWindow, addInteriorDoor } = createOpenings({ groups });

  // Recessed Covered Front Terrace (Teras Depan — FLAT! X 0.00 -> 2.70, Z 6.40 -> 7.40 = 1.00m under canopy)
  addBoxBounds(0.00, 2.70, 0.00, FL, 6.40, 7.40, matTilePorch, houseGroup, false);

  // Main Interior Floor Slab (FULL ENCLOSED — back garden converted to tiled indoor kitchen floor!):
  //   Left wing (Back Kitchen + Living + Dining): X 0.00 -> 2.70, Z 0.00 -> 6.40
  //   Pojok dapur dilubangi untuk cekungan mesin cuci.
  const wing = [0.00, 2.70, 0.00, 6.40];
  aroundPit(...wing).forEach(([x1, x2, z1, z2]) =>
    joinPattern(addBoxBounds(x1, x2, 0.00, FL, z1, z2, matTileLiving, houseGroup, false), ...wing));
  //   Right wing (Back Bedroom + Hall + Front Bedroom): X 2.70 -> 5.00, Z 0.00 -> 7.40
  addBoxBounds(2.70, 5.00, 0.00, FL, 0.00, 7.40, matTileLiving, houseGroup, false);
  //   Bathroom slightly recessed wet floor: X 3.60 -> 5.00, Z 2.60 -> 4.70
  addBoxBounds(3.60, 4.92, 0.00, FL + 0.003, 2.60, 4.70, matTileBath, houseGroup, false);

  // 2. WALLS, PARTITIONS, DOORS & WINDOWS (Wall thickness T = 0.13m, Height H = 3.00m)

  // --- A. PERIMETER WALLS (FULL ENCLOSED REAR!) ---
  // 1. Rear Property Boundary Wall (Z = 0.00 -> 0.13) — FULL HEIGHT ACROSS ENTIRE 5.00m WIDTH!
  //    Back Kitchen Wall (X 0.00 -> 2.70) with centered 0.80m x 1.00m portrait aluminum window (X 0.98 -> 1.78, Y 1.25 -> 2.25)
  const kwX1 = 0.98, kwX2 = 1.78, kwY1 = 1.25, kwY2 = 2.25; // 0.80m x 1.00m portrait, centered at X = 1.38m
  //    Exhaust dinding 8 inci: di atas sisi kompor, tepat di tengah antara dinding kiri dan jendela.
  //    Lubang 25 x 25 cm, tepi bawah 2,35 m dari lantai.
  const exX = 0.555, exY = FL + 2.48, exR = 0.125;
  addBoxBounds(0.00, exX - exR, 0.00, Y_TOP, 0.00, T, matFacadeWhite);
  addBoxBounds(exX + exR, kwX1, 0.00, Y_TOP, 0.00, T, matFacadeWhite);
  addBoxBounds(exX - exR, exX + exR, 0.00, exY - exR, 0.00, T, matFacadeWhite);
  addBoxBounds(exX - exR, exX + exR, exY + exR, Y_TOP, 0.00, T, matFacadeWhite);
  addBoxBounds(kwX2, 2.70, 0.00, Y_TOP, 0.00, T, matFacadeWhite);
  addBoxBounds(kwX1, kwX2, 0.00, kwY1, 0.00, T, matFacadeWhite);
  addBoxBounds(kwX1, kwX2, kwY2, Y_TOP, 0.00, T, matFacadeWhite);
  addAlumWindow(kwX1, kwX2, kwY1, kwY2, T / 2, false, 0.50, false); // 2 daun, potret
  addExhaustFan(houseGroup, exX, exY);
  //    Back Bedroom Wall (X 2.70 -> 5.00, full height)
  addBoxBounds(2.70, 5.00, 0.00, Y_TOP, 0.00, T, matFacadeWhite);

  // 2. Left Boundary Wall (X = 0.00 -> 0.13, FULL HEIGHT Z 0.00 -> 7.40!)
  addBoxBounds(0.00, T, 0.00, Y_TOP, 0.00, 7.40, matFacadeWhite);

  // 3. Right Boundary Wall (X = 4.87 -> 5.00, Z 0.00 -> 7.40)
  addBoxBounds(5.00 - T, 5.00, 0.00, Y_TOP, 0.00, 7.40, matFacadeWhite);

  // --- B. INTERIOR PARTITION WALLS (EXACT FLOOR PLAN LAYOUT) ---
  // 1. Spine Wall at X = 2.635 -> 2.765 (centered at X = 2.70)
  //    a) Back Bedroom Left Wall (Z 0.13 -> 2.60) with window to back garden (Z 0.25 -> 1.15, Y 1.15 -> 2.35)
  addBoxBounds(2.635, 2.765, FL, Y_TOP, 0.13, 0.30, matInnerWall);
  addBoxBounds(2.635, 2.765, FL, 1.15, 0.30, 1.15, matInnerWall);
  addBoxBounds(2.635, 2.765, 2.35, Y_TOP, 0.30, 1.15, matInnerWall);
  addAlumWindow(0.30, 1.15, 1.15, 2.35, 2.70, true, 0);
  addBoxBounds(2.635, 2.765, FL, Y_TOP, 1.15, 2.60, matInnerWall);

  //    b) Front Bedroom Left Wall / TV Wall (Z 4.23 -> 7.40) — leaves open hallway at Z 2.665 -> 4.23!
  addBoxBounds(2.635, 2.765, FL, Y_TOP, 4.23, 7.40, matFacadeWhite);

  // 2. Kitchen / Living Divider Wall at Z = 2.535 -> 2.665 (X 0.13 -> 2.70)
  //    Left wall behind dining/kitchen counter (X 0.13 -> 1.78) with pass-through/window above counter
  addBoxBounds(0.13, 1.78, FL, 1.20, 2.535, 2.665, matInnerWall);
  addBoxBounds(0.13, 0.95, 1.20, Y_TOP, 2.535, 2.665, matInnerWall);
  addBoxBounds(0.95, 1.78, 2.30, Y_TOP, 2.535, 2.665, matInnerWall);
  addAlumWindow(0.95, 1.78, 1.20, 2.30, 2.60, false, 0);
  //    Back door opening to kitchen/back garden (X 1.78 -> 2.635, door height 2.15m)
  addBoxBounds(1.78, 2.635, FL + 2.15, Y_TOP, 2.535, 2.665, matInnerWall);
  addInteriorDoor(2.58, 2.60, 0.80, Math.PI * 0.72, false);

  // 3. Back Bedroom Bottom Wall at Z = 2.535 -> 2.665 (X 2.765 -> 4.87)
  //    Door opening at X 2.82 -> 3.62, solid wall X 3.62 -> 4.87
  addBoxBounds(2.765, 3.62, FL + 2.12, Y_TOP, 2.535, 2.665, matInnerWall);
  addBoxBounds(3.62, 4.87, FL, Y_TOP, 2.535, 2.665, matInnerWall);
  addInteriorDoor(2.84, 2.56, 0.76, Math.PI * 0.46, false); // membuka ke dalam ruang kerja, rapat ke dinding kiri

  // 4. Bathroom Enclosure (X 3.60 -> 4.87, Z 2.665 -> 4.70)
  //    Left bathroom wall at X = 3.55 -> 3.67 with door opening at Z 3.25 -> 3.98
  addBoxBounds(3.55, 3.67, FL, Y_TOP, 2.665, 3.25, matInnerWall);
  addBoxBounds(3.55, 3.67, FL + 2.08, Y_TOP, 3.25, 3.98, matInnerWall);
  addBoxBounds(3.55, 3.67, FL, Y_TOP, 3.98, 4.635, matInnerWall);
  addInteriorDoor(3.62, 3.96, 0.70, Math.PI * 0.72, true);

  // 5. Dinding depan kamar depan. Kamarnya berbentuk L: bagian pintu maju ke lorong
  //    sampai Z 4.23, 25 cm dari bukaan pintu kamar mandi (Z 3.98). Pintunya membuka ke dalam kamar.
  addBoxBounds(3.55, 4.87, FL, Y_TOP, 4.635, 4.765, matInnerWall);
  addBoxBounds(2.765, 3.55, FL + 2.12, Y_TOP, 4.23, 4.36, matInnerWall);
  addInteriorDoor(2.79, 4.295, 0.74, -Math.PI * 0.44, false);

  // --- C. ICONIC FRONT FACADE (EXACT MATCH TO PHOTO 2 & PHOTO 3 — NO STAIRS!) ---
  // 1. Recessed Front Entrance Wall at Z = 6.335 -> 6.465 (X 0.13 -> 2.635)
  //    Left wall jamb (0.13 -> 0.85), Door + Side-Window Ensemble (0.85 -> 2.15), Right jamb (2.15 -> 2.635)
  addBoxBounds(0.13, 0.85, FL, Y_TOP, 6.335, 6.465, matFacadeWhite);
  addBoxBounds(2.15, 2.635, FL, Y_TOP, 6.335, 6.465, matFacadeWhite);
  addBoxBounds(0.85, 2.15, FL + 2.52, Y_TOP, 6.335, 6.465, matFacadeWhite);

  // Front Door + Side Glass Sidelight + Top Transom (EXACT Photo 2 & Photo 3 design!)
  //   Outer aluminum frame around entire unit (X 0.85 -> 2.15, Y FL -> FL+2.52)
  const dTop = FL + 2.52;
  const dTransomY = FL + 2.14;
  addBoxBounds(0.85, 2.15, dTop - 0.05, dTop, 6.35, 6.45, matSilverFrame);
  addBoxBounds(0.85, 0.90, FL, dTop, 6.35, 6.45, matSilverFrame);
  addBoxBounds(2.10, 2.15, FL, dTop, 6.35, 6.45, matSilverFrame);
  addBoxBounds(1.25, 1.30, FL, dTransomY, 6.35, 6.45, matSilverFrame); // vertical divider between sidelight & door
  addBoxBounds(0.85, 2.15, dTransomY - 0.04, dTransomY, 6.35, 6.45, matSilverFrame); // transom bar
  //   Side glass horizontal bar (matches Photo 2 & 3!)
  addBoxBounds(0.85, 1.30, FL + 0.72, FL + 0.76, 6.35, 6.45, matSilverFrame);
  //   Sidelight glass + Transom glass
  addBoxBounds(0.90, 1.25, FL + 0.04, dTransomY - 0.04, 6.39, 6.41, matGlass, houseGroup, false);
  addBoxBounds(0.90, 2.10, dTransomY, dTop - 0.05, 6.39, 6.41, matGlass, houseGroup, false);
  //   Warm Light-Oak Front Door Leaf (X 1.30 -> 2.10, Y FL -> dTransomY - 0.04)
  //   Engsel di kanan (X 2.10), membuka ke dalam saat mode Ruang tamu.
  const frontDoor = new THREE.Group();
  frontDoor.position.set(2.10, 0, 6.40);
  frontDoor.userData.noBlock = true;
  houseGroup.add(frontDoor);
  const matDoorHandle = new THREE.MeshStandardMaterial({ color: 0xb4b6b8, metalness: 0.6, roughness: 0.3 });
  addBoxBounds(-0.80, 0, FL + 0.01, dTransomY - 0.04, -0.025, 0.025, matWoodDoor, frontDoor);
  addBoxBounds(-0.75, -0.64, FL + 1.02, FL + 1.05, 0.02, 0.07, matDoorHandle, frontDoor);
  addBoxBounds(-0.75, -0.64, FL + 1.02, FL + 1.05, -0.07, -0.02, matDoorHandle, frontDoor);

  // 2. Front Bedroom Protruding Wall at Z = 7.27 -> 7.40 (X 2.635 -> 5.00)
  //    Exact ratio from real built photo:
  //    - Warm Beige-Taupe Accent Column: X 2.64 -> 3.74 (right edge aligns flush with canopy end 3.74!)
  //    - Tall Aluminum Window: X 2.78 -> 3.72 (0.94m wide, 14cm beige pier on left, flush right edge),
  //      Y 1.05 -> 2.86 (1.81m tall touching flush under canopy soffit; 1.05m beige wall below -> exact 37:64 ratio!)
  //    - Upper horizontal transom at 81% (34cm tall bovenlicht) + left opening casement inner sash frame!
  const winX1 = 2.78, winX2 = 3.72, winY1 = 1.05, winY2 = 2.86;
  //    Warm beige column below window (X 2.64 -> 3.74, Y 0.00 -> winY1)
  addBoxBounds(2.64, 3.74, 0.00, winY1, 7.27, 7.405, matAccentBeige);
  //    Left beige pier beside window (X 2.64 -> winX1, Y winY1 -> 2.95) & slim right trim
  addBoxBounds(2.64, winX1, winY1, 2.95, 7.27, 7.405, matAccentBeige);
  addBoxBounds(winX2, 3.74, winY1, 2.95, 7.27, 7.405, matAccentBeige);
  addBoxBounds(2.64, 3.74, winY2, Y_TOP, 7.27, 7.40, matFacadeWhite);
  //    Front bedroom tall aluminum window matching real photo!
  addAlumWindow(winX1, winX2, winY1, winY2, 7.34, false, 0.52, true, 0.81, true);
  //    Right white/grey facade wall (X 3.74 -> 5.00, Y 0.00 -> Y_TOP) with TRUE INWARD-RECESSED vertical tali air at X = 4.35!
  addBoxBounds(3.74, 5.00, 0.00, Y_TOP, 7.27, 7.392, matFacadeWhite);
  addBoxBounds(4.336, 4.364, 0.00, Y_TOP, 7.391, 7.394, matGroove, houseGroup, false);
  addBoxBounds(3.74, 4.336, 0.00, 2.962, 7.392, 7.410, matFacadeWhite);
  addBoxBounds(4.364, 5.00, 0.00, 2.962, 7.392, 7.410, matFacadeWhite);

  return { frontDoor };
}
