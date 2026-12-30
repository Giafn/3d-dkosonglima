import * as THREE from "three";
import { boxTool } from "../engine/box-tool.js";
import { T } from "./levels.js";

// Exhaust dinding 8 inci putih (acuan bentuk: Sekai WCF 883): baling-baling diameter 20 cm,
// bingkai 30 cm menutup tepi lubang di dalam dan luar.
export function addExhaustFan(houseGroup, exX, exY) {
  const addBoxBounds = boxTool(houseGroup);
  const fan = new THREE.Group();
  fan.position.set(exX, exY, 0);
  fan.userData.inRoom = true; // ikut tampil di mode Indoor
  houseGroup.add(fan);
  const matFan = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });
  const matBlade = new THREE.MeshStandardMaterial({ color: 0xc3cad1, roughness: 0.45 });
  const r = 0.15, open = 0.112; // setengah bingkai, jari-jari bukaan bulat

  // Muka dalam: pelat persegi dengan bukaan bulat dan bilah mendatar
  const plate = new THREE.Shape([[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => new THREE.Vector2(x, y)));
  plate.holes.push(new THREE.Path().absarc(0, 0, open, 0, Math.PI * 2, true));
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.020, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 40 }), matFan);
  face.position.z = T;
  face.castShadow = true;
  fan.add(face);
  for (let i = -5; i <= 5; i++) {
    const y = i * 0.0195, w = Math.sqrt(open * open - y * y) * 2;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, 0.012), matFan);
    slat.position.set(0, y, T + 0.016);
    fan.add(slat);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.012, 32), matFan);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = T + 0.022;
  fan.add(cap);

  // Kipas diameter 20 cm, 5 bilah
  for (let i = 0; i < 5; i++) {
    const arm = new THREE.Group();
    arm.position.z = 0.095;
    arm.rotation.z = (i / 5) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.078, 0.003), matBlade);
    blade.position.y = 0.060;
    blade.rotation.y = 0.5;
    arm.add(blade);
    fan.add(arm);
  }

  // Sisi luar: bingkai dan kisi miring penahan hujan
  const e = r - 0.03;
  addBoxBounds(-r, r, e, r, -0.02, 0, matFan, fan);
  addBoxBounds(-r, r, -r, -e, -0.02, 0, matFan, fan);
  addBoxBounds(-r, -e, -e, e, -0.02, 0, matFan, fan);
  addBoxBounds(e, r, -e, e, -0.02, 0, matFan, fan);
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.236, 0.054, 0.004), matFan);
    slat.position.set(0, -0.094 + i * 0.047, 0.006);
    slat.rotation.x = 0.45;
    slat.castShadow = true;
    fan.add(slat);
  }
}
