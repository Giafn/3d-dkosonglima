import * as THREE from "three";
import { VIEWS } from "../domain/views.js";
import { createRenderer } from "./engine/renderer.js";
import { guardContext } from "./engine/context-guard.js";
import { canvasToSafeTexture } from "./engine/textures.js";
import { matTrimGrey } from "./engine/materials.js";
import { createLighting } from "./lighting.js";
import { createCameraRig } from "./camera/camera-rig.js";
import { collectBlocks } from "./collision.js";
import { FL, Y_TOP, CEILING_Y } from "./house/levels.js";
import { buildWalls } from "./house/walls.js";
import { buildRoof } from "./house/roof.js";
import { buildGround } from "./outdoor/ground.js";
import { buildPerimeter } from "./outdoor/perimeter.js";
import { buildGate } from "./outdoor/gate.js";
import { buildCanopy } from "./outdoor/canopy.js";
import { buildGarden } from "./outdoor/garden.js";
import { buildPorch } from "./outdoor/porch.js";
import { buildScalePerson } from "./outdoor/person.js";
import { buildCar } from "./outdoor/car.js";
import { buildLivingRoom } from "./interior/living-room.js";
import { buildKitchen } from "./interior/kitchen.js";
import { buildPrivateRooms } from "./interior/private-rooms.js";
import { buildStudy } from "./interior/study.js";
import { buildBedroom } from "./interior/bedroom.js";
import { createRoomLamp } from "./interior/room-lamp.js";
import { createRoomView } from "./interior/room-view.js";
import { buildDimensions } from "./dimensions.js";

// Garis ukur hanya tampil kalau benda yang diukur juga tampil.
const DIMENSION_LAYER = { table: "table", gate: "gate", canopy: "canopy" };

function createGroups(scene) {
  const groups = { house: new THREE.Group() };
  for (const id of ["roof", "canopy", "gate", "table", "car", "furniture", "dimensions"]) {
    groups[id] = new THREE.Group();
    groups.house.add(groups[id]);
  }
  scene.add(groups.house);
  return groups;
}

// Seluruh dunia 3D di balik satu antarmuka kecil. UI tidak pernah menyentuh Three.js langsung.
export function createHouseScene(container, { carUrl, getInsets, onStatus, onWalking, onWalked }) {
  const { renderer, size, fit } = createRenderer(container);
  const scene = new THREE.Scene();
  const lighting = createLighting(scene);
  const groups = createGroups(scene);
  const ctx = { scene, groups };

  // --- Bangun rumah ---
  const { street } = buildGround(ctx);
  const perimeter = buildPerimeter(ctx);
  const gate = buildGate(ctx);
  const canopy = buildCanopy(ctx);
  const { frontDoor } = buildWalls(ctx);
  const roof = buildRoof(ctx);
  const finish = new THREE.Group();
  groups.house.add(finish);
  const room = { FL, ceilingY: CEILING_Y, safeTexture: canvasToSafeTexture, furniture: groups.furniture, finish, lights: scene };
  const living = buildLivingRoom({ ...room, ceiling: groups.roof });
  const kitchen = buildKitchen(room);
  buildPrivateRooms(ctx);
  const study = buildStudy({ groups, finish });
  const bedroom = buildBedroom({ groups, finish });
  const roomLamp = createRoomLamp(scene);
  buildGarden(ctx);
  const porch = buildPorch({ groups, addWallSconce: perimeter.addWallSconce });
  buildScalePerson(ctx);
  const car = buildCar({ groups, url: carUrl });
  const dimensions = buildDimensions(ctx);
  const rooms = createRoomView({
    scene, houseGroup: groups.house, frontDoor, FL, finish, furniture: groups.furniture, yTop: Y_TOP, baseMat: matTrimGrey,
  });

  const rig = createCameraRig({
    scene, dom: renderer.domElement, getInsets, onWalked,
    getBlocks: () => collectBlocks(groups),
    onWalking,
  });

  // --- Keadaan ---
  let layers = {}, dimensionJob = null, viewId = null;
  let door = 0, doorOpen = false;

  function syncDimensions() {
    const layer = DIMENSION_LAYER[dimensionJob];
    dimensions.show(!layer || groups[layer].visible ? dimensionJob : null);
    dimensions.labels.invalidate();
  }
  function draw() {
    const { w, h } = size();
    dimensions.labels.layout(rig.camera, w, h);
    rooms.update(rig.camera);
    renderer.render(scene, rig.camera);
  }
  function resize() {
    const { w, h } = size();
    fit(w, h);
    rig.resize(w, h);
    dimensions.labels.resize(rig.camera, w, h);
    draw();
  }
  function moveDoor(dt) {
    // Pintu terbuka menutupi TV dari sofa: tutup selama duduk (atau saat 7 orang berkumpul), buka lagi begitu berdiri.
    const seated = viewId === "live_tv" && rig.walk.active && rig.walk.pose.eye < 1.4;
    const target = doorOpen && !seated && !VIEWS[viewId]?.guests ? 1 : 0;
    door = door < target ? Math.min(target, door + dt / 700) : Math.max(target, door - dt / 700);
    frontDoor.rotation.y = -1.45 * door * (2 - door);
  }

  // --- Putaran gambar ---
  let raf = null, last = 0;
  const guard = guardContext({
    scene, renderer, onStatus,
    onPause() {
      cancelAnimationFrame(raf);
      raf = null;
    },
    onResume() {
      onStatus(null);
      resize();
      start();
    },
  });
  function start() {
    if (raf === null && !guard.blocked) raf = requestAnimationFrame(loop);
  }
  function loop(now) {
    // Animasi mengikuti waktu, bukan jumlah frame, supaya sama cepat di HP yang lambat.
    const dt = Math.min(100, Math.max(0, now - last));
    last = now;
    raf = null;
    if (guard.blocked) return;
    raf = requestAnimationFrame(loop);
    gate.tick(dt);
    moveDoor(dt);
    rig.tick(dt);
    draw();
  }

  new ResizeObserver(resize).observe(container);
  // Label digambar di canvas, jadi gambar ulang setelah font siap.
  document.fonts?.load('600 50px "Barlow Semi Condensed"', "0123456789").then(() => {
    dimensions.labels.redraw();
    resize();
  }).catch(() => {});
  car.load();

  return {
    start,
    resize,
    setMood(mood) { lighting.apply(mood, { perimeter, canopy, roof, followers: [living, kitchen, study, bedroom, roomLamp, porch, car] }); },
    setLayers(next) {
      // Hanya yang berubah: kanopi bisa sedang disembunyikan oleh sudut pandang tanpa atap.
      for (const id in next) if (next[id] !== layers[id]) groups[id].visible = next[id];
      layers = { ...next };
      rooms.setFurniture(layers.furniture);
      syncDimensions();
    },
    // `job` = kelompok garis ukur, atau null untuk mematikan.
    setDimensions(job) {
      dimensionJob = job;
      syncDimensions();
    },
    setGate: gate.setOpen,
    setFrontDoor(open, instant) {
      doorOpen = open;
      if (instant) door = open ? 1 : 0;
    },
    setView(id, instant = false) {
      const view = VIEWS[id];
      viewId = id;
      const layout = view.guests ? "gather" : "daily";
      rooms.setLayout(layout);
      for (const o of groups.furniture.children) if (o.userData.layout) o.visible = o.userData.layout === layout;
      rooms.show(view.room);
      roomLamp.moveTo(view.room);
      street.visible = !view.room;
      groups.roof.visible = !!view.roof;
      groups.canopy.visible = !!view.roof && layers.canopy;
      syncDimensions();
      rig.go(view, instant);
      const { w, h } = size();
      dimensions.labels.resize(rig.camera, w, h);
    },
    setWalkPad(direction) { rig.walk.pad.f = direction; },
    debug: { scene, rooms, camera: rig.camera, controls: rig.controls, walk: rig.walk },
  };
}
