import * as THREE from "three";
import {
  matRoad,
} from "../engine/materials.js";

// Tanah sekitar dan jalan depan rumah (Z > 12).
export function buildGround({ scene, groups }) {

  // --- Surrounding Ground & Front Residential Paving (Street outside Z > 12.00) ---
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.95 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(2.5, -0.02, 6.0);
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  const frontStreet = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 4.2), matRoad);
  frontStreet.position.set(2.5, -0.02, 14.1);
  frontStreet.receiveShadow = true;
  scene.add(frontStreet);

  return { street: frontStreet };
}
