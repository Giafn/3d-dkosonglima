import * as THREE from "three";
import { matGlass } from "./engine/materials.js";

// Suasana siang, sore, malam. `lamps` = kekuatan lampu taman, kanopi, teras.
const MOODS = {
  day: {
    sky: 0xdbeafe, sun: [0xfffbeb, 2.15, [9.5, 15.5, 13.5]], hemi: [0xf0f9ff, 0xc7bba8, 0.95], fill: 0.55,
    wash: 0.28, porch: 0, canopy: 0, bulbs: [0xfffbeb, 0xf1f5f9, 0xfef08a], glass: [0x8fb8d4, 0x000000, 0.44], lamps: [0.15, 0, 0.1],
  },
  sunset: {
    sky: 0xfed7aa, sun: [0xffb86c, 2.05, [-10, 7.5, 14]], hemi: [0xfde68a, 0x8c7a66, 0.68], fill: 0.45,
    wash: 0.78, porch: 0.25, canopy: 0.26, bulbs: [0xfff4c2, 0xfff2ba, 0xfef08a], glass: [0xd9b98c, 0x3a2308, 0.55], lamps: [2.8, 3.0, 2.8],
  },
  night: {
    sky: 0x0b1324, sun: [0x7aa2f7, 0.44, [8.5, 14, 12]], hemi: [0x2b416b, 0x111827, 0.48], fill: 0.22,
    wash: 0.94, porch: 0.52, canopy: 0.54, bulbs: [0xffefb8, 0xffecb3, 0xffe680], glass: [0xffcf82, 0x8c5614, 0.76], lamps: [6.2, 6.4, 6.2],
  },
};

export function createLighting(scene) {
  scene.background = new THREE.Color(0xdbeafe);
  scene.fog = new THREE.Fog(0xdbeafe, 24, 65);

  const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xc7bba8, 0.95);
  const sun = new THREE.DirectionalLight(0xfffbeb, 2.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { near: 1, far: 45, left: -10, right: 10, top: 12, bottom: -10 });
  const fill = new THREE.DirectionalLight(0xbfdbfe, 0.55);
  fill.position.set(-8, 7, -6);
  scene.add(hemi, sun, fill);

  return {
    // `perimeter`, `canopy`, `roof` = hasil pembuat masing-masing; `followers` punya setMood sendiri.
    apply(mood, { perimeter, canopy, roof, followers }) {
      const m = MOODS[mood];
      scene.background.setHex(m.sky);
      scene.fog.color.setHex(m.sky);
      sun.color.setHex(m.sun[0]);
      sun.intensity = m.sun[1];
      sun.position.set(...m.sun[2]);
      hemi.color.setHex(m.hemi[0]);
      hemi.groundColor.setHex(m.hemi[1]);
      hemi.intensity = m.hemi[2];
      fill.intensity = m.fill;
      perimeter.washes.forEach((w) => { w.opacity = m.wash; });
      roof.cones.opacity = m.porch;
      canopy.cones.opacity = m.canopy;
      roof.bulbs.color.setHex(m.bulbs[0]);
      canopy.bulbs.color.setHex(m.bulbs[1]);
      perimeter.lampGlow.color.setHex(m.bulbs[2]);
      matGlass.color.setHex(m.glass[0]);
      matGlass.emissive.setHex(m.glass[1]);
      matGlass.opacity = m.glass[2];
      perimeter.light.intensity = m.lamps[0];
      canopy.light.intensity = m.lamps[1];
      roof.light.intensity = m.lamps[2];
      followers.forEach((f) => f.setMood(mood));
    },
  };
}
