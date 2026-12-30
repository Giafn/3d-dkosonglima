import * as THREE from "three";
import { makeTileTexture, makeConcreteTexture, makeGrassTexture, makeWoodDoorTexture, makeSplitStoneTexture } from "./textures.js";

// --- Materials (Faithful to Photo 2 & Real Photo 3!) ---
export const matFacadeWhite = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.78 });
export const matInnerWall   = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.85 });
export const matTrimGrey    = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.65 });
export const matGroove      = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 });
export const matAccentBeige = new THREE.MeshStandardMaterial({ color: 0xb9a279, roughness: 0.74 }); // exact warm taupe-beige canopy & window column!
export const matCurbWhite   = new THREE.MeshStandardMaterial({ color: 0xdedbd4, roughness: 0.82 });
export const matAlumFrame   = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.35, metalness: 0.65 });
export const matSilverFrame = new THREE.MeshStandardMaterial({ color: 0xdadde0, roughness: 0.34, metalness: 0.12 }); // kusen pintu dan jendela
export const matGlass       = new THREE.MeshStandardMaterial({
  color: 0x8fb8d4, transparent: true, opacity: 0.44, roughness: 0.12, metalness: 0.2,
});
export const matWoodDoor    = new THREE.MeshStandardMaterial({ map: makeWoodDoorTexture(), roughness: 0.62 });
export const matRoofMetal   = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.52, metalness: 0.25 });
export const matTileLiving  = new THREE.MeshStandardMaterial({ map: makeTileTexture("#f5f5f4", "#d6d3d1", 6, 10), roughness: 0.32 });
export const matTilePorch   = new THREE.MeshStandardMaterial({ map: makeTileTexture("#e7e5e4", "#a8a29e", 4, 2), roughness: 0.45 });
export const matTileBath    = new THREE.MeshStandardMaterial({ map: makeTileTexture("#d6d3d1", "#a8a29e", 3, 4), roughness: 0.55 });
export const matCarport     = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(1.5, 2.5), roughness: 0.88 });
export const matRoad        = new THREE.MeshStandardMaterial({ color: 0xd6d1c7, roughness: 0.92 });
export const matGrassFront  = new THREE.MeshStandardMaterial({ map: makeGrassTexture(2, 3), roughness: 0.95 });
export const matGrassBack   = new THREE.MeshStandardMaterial({ map: makeGrassTexture(2, 1.5), roughness: 0.95 });
export const matSoil        = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.96 });
export const matSplitStone   = new THREE.MeshStandardMaterial({ map: makeSplitStoneTexture(3.2, 5.2), roughness: 0.94 });
export const matCafeConcrete = new THREE.MeshStandardMaterial({ color: 0xb7bcc2, roughness: 0.78 });
export const matWoodWarm = new THREE.MeshStandardMaterial({ color: 0xb88958, roughness: 0.65 });
export const matWoodDark = new THREE.MeshStandardMaterial({ color: 0x7c5736, roughness: 0.7 });
export const matBedDark  = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88 });
export const matBedSheet = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 });
export const matPillow   = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
export const matCeramic  = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
