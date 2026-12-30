import * as THREE from "three";
import { CEILING_Y } from "../house/levels.js";

// Satu sumber cahaya dipakai bergantian oleh ruang kerja dan kamar depan, supaya tetap ringan di HP.
export const BULBS = {
  back:  { at: [3.82, 1.33], color: 0xf3f7ff }, // Philips 8 W putih
  front: { at: [3.82, 5.70], color: 0xffdcb0 }, // Philips 8 W kuning hangat
};

export function createRoomLamp(scene) {
  const light = new THREE.PointLight(0xffffff, 0, 4.5, 1.5);
  scene.add(light);
  const lamp = {
    moveTo(room) {
      const { at: [x, z], color } = BULBS[room] ?? BULBS.back;
      light.position.set(x, CEILING_Y - 0.30, z);
      light.color.setHex(color);
    },
    setMood(mood) { light.intensity = { day: 1.6, sunset: 2.6, night: 3.6 }[mood]; },
  };
  lamp.moveTo("back");
  return lamp;
}
