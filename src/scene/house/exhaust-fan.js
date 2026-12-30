import * as THREE from "three";
import { boxTool } from "../engine/box-tool.js";
import { T } from "./levels.js";

// Exhaust dinding 12 inci: kipas diameter 30 cm, bingkai 40 cm menutup tepi lubang di dalam dan luar.
export function addExhaustFan(houseGroup, exX, exY) {
  const addBoxBounds = boxTool(houseGroup);
  const fan = new THREE.Group();
  fan.position.set(exX, exY, 0);
  fan.userData.inRoom = true; // ikut tampil di mode Indoor
  houseGroup.add(fan);
  const matFan = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.45 });
  const matBlade = new THREE.MeshStandardMaterial({ color: 0x8b98a5, roughness: 0.4, metalness: 0.2 });
  const r = 0.20; // bingkai 40 cm menutup tepi lubang, di dalam dan di luar
  [[T, T + 0.02], [-0.02, 0]].forEach(([z1, z2]) => {
    addBoxBounds(-r, r, r - 0.04, r, z1, z2, matFan, fan);
    addBoxBounds(-r, r, -r, -r + 0.04, z1, z2, matFan, fan);
    addBoxBounds(-r, -r + 0.04, -r + 0.04, r - 0.04, z1, z2, matFan, fan);
    addBoxBounds(r - 0.04, r, -r + 0.04, r - 0.04, z1, z2, matFan, fan);
  });
  // Kipas diameter 30 cm, 5 bilah
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 24), matFan);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.095;
  fan.add(hub);
  for (let i = 0; i < 5; i++) {
    const arm = new THREE.Group();
    arm.position.z = 0.085;
    arm.rotation.z = (i / 5) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.115, 0.004), matBlade);
    blade.position.y = 0.0925;
    blade.rotation.y = 0.5;
    arm.add(blade);
    fan.add(arm);
  }
  // Pelindung kawat sisi dapur
  [0.06, 0.105, 0.15].forEach((gr) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.0025, 6, 40), matFan);
    ring.position.z = T + 0.012;
    fan.add(ring);
  });
  [0, Math.PI / 2].forEach((a) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.005, 0.005), matFan);
    bar.position.z = T + 0.012;
    bar.rotation.z = a;
    fan.add(bar);
  });
  // Kisi miring sisi luar, penahan hujan
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.062, 0.005), matFan);
    slat.position.set(0, -0.135 + i * 0.054, 0.006);
    slat.rotation.x = 0.45;
    slat.castShadow = true;
    fan.add(slat);
  }
}
