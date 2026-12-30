import { flushSync } from "svelte";
import { MODES, ROOM_SLUGS, hasDimensions } from "../domain/modes.js";
import { nextMood } from "../domain/moods.js";
import { ROOM_SPECS, WORK_SPECS } from "../domain/specs.js";
import { HOUSE_VIEWS, MODE_VIEWS, VIEWS } from "../domain/views.js";

// Semua keadaan aplikasi dan aksi pengguna. Tidak tahu Three.js maupun DOM:
// `scene` (dunia 3D) dan `navigation` (alamat halaman) disambungkan dari luar.
export class Session {
  home = $state(true);
  mode = $state("all");
  view = $state("iso");
  mood = $state("day");
  layers = $state({ canopy: true, gate: true, table: true, car: true, furniture: true });
  dims = $state(false);
  gate = $state({ slide: false, swing: false });
  sheet = $state(null); // "layers" | "share" | null
  maximized = $state(false);
  walking = $state(false);
  walked = $state(false);
  toast = $state("");
  status = $state.raw({ text: "Memuat model 3D…" }); // null = 3D siap

  room = $derived(VIEWS[this.view].room ?? "");
  inside = $derived(!!MODES[this.mode].inside);
  spec = $derived((this.room && ROOM_SPECS[this.view]) || WORK_SPECS[this.mode]);
  title = $derived(this.home ? "Rumah D-05, 5 × 12 m" : this.spec.name);
  views = $derived(this.mode === "indoor" ? MODE_VIEWS.indoor : [...MODE_VIEWS[this.mode], ...HOUSE_VIEWS]);
  dimsAvailable = $derived(hasDimensions(this.mode));

  #scene = null;
  #navigation;
  #lastOutdoor = "all";
  #toastTimer;

  constructor(navigation) {
    this.#navigation = navigation;
    const place = navigation.current();
    if (place) this.#enter(place.mode, { instant: true, view: place.view });
    navigation.onChange((next) => {
      if (!next) this.#showHome();
      else if (this.home || next.mode !== this.mode || (next.view && next.view !== this.view)) this.#enter(next.mode, { view: next.view });
    });
  }

  // Dunia 3D selesai dimuat: samakan dengan keadaan saat ini.
  attach(scene) {
    this.#scene = scene;
    this.status = null;
    scene.setMood(this.mood);
    scene.setGate($state.snapshot(this.gate));
    this.#sync(true);
    scene.start();
  }

  // --- Pindah halaman ---
  openMode(mode) {
    const fromHome = this.home;
    this.#enter(mode);
    this.#navigation.open(mode, this.view, fromHome);
  }
  goHome() {
    if (!this.#navigation.backToHome()) this.#showHome();
  }
  openOutdoor() {
    if (this.home) this.openMode("all");
    else if (this.inside) this.openMode(this.#lastOutdoor);
  }
  // Dari jalan kaki di ruang tamu, Indoor membuka ruang tamu dari luar.
  openIndoor() {
    if (!this.home && this.mode === "indoor") return;
    const fromLiving = !this.home && this.mode === "living";
    this.openMode("indoor");
    if (fromLiving) this.setView("room_living");
  }
  reset() {
    if (this.mode === "indoor") this.setView(this.view);
    else this.#enter(this.mode);
    this.sheet = null;
  }

  // --- Tampilan ---
  setView(view) {
    this.view = view;
    // Alamat mengikuti ruangan yang dibuka, jadi bisa langsung disalin dari browser.
    if (this.mode === "indoor") this.#navigation.open("indoor", view, false);
    this.#scene?.setView(view);
  }
  setLayer(id, on) {
    this.layers[id] = on;
    this.#scene?.setLayers($state.snapshot(this.layers));
  }
  setDims(on) {
    this.dims = on;
    this.#scene?.setDimensions(on ? this.mode : null);
  }
  cycleMood() {
    this.mood = nextMood(this.mood);
    this.#scene?.setMood(this.mood);
  }
  toggleSwing() {
    this.#setGate(this.gate.slide ? { slide: false, swing: true } : { slide: false, swing: !this.gate.swing });
  }
  toggleGate() {
    const open = !this.gate.slide;
    this.#setGate({ slide: open, swing: open });
  }
  walkPad(direction) { this.#scene?.setWalkPad(direction); }
  toggleSheet(id) { this.sheet = this.sheet === id ? null : id; }

  // --- Bagikan ---
  // `view` = ruangan tertentu di mode Indoor (boleh kosong).
  linkFor(mode, view) { return this.#navigation.urlFor(mode, view); }
  nameOf(mode, view) {
    return (ROOM_SLUGS[view] && MODE_VIEWS.indoor.find(([id]) => id === view)?.[1]) || WORK_SPECS[mode].name;
  }
  notify(text) {
    this.toast = text;
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => { this.toast = ""; }, 2200);
  }

  // --- Dalam ---
  #setGate(gate) {
    this.gate = gate;
    this.#scene?.setGate(gate);
  }
  #showHome() {
    this.maximized = false;
    this.#enter("all", { home: true });
  }
  #enter(mode, { instant = false, home = false, view } = {}) {
    const setup = MODES[mode];
    if (!setup.inside) this.#lastOutdoor = mode;
    this.home = home;
    this.sheet = null;
    this.mode = mode;
    this.view = view ?? setup.view;
    this.dims = setup.dims;
    Object.assign(this.layers, setup.layers);
    this.#sync(instant);
  }
  #sync(instant = false) {
    const scene = this.#scene;
    if (!scene) return;
    flushSync(); // panel harus sudah berubah ukuran sebelum kamera membingkai
    scene.resize();
    scene.setLayers($state.snapshot(this.layers));
    scene.setDimensions(this.dims ? this.mode : null);
    scene.setFrontDoor(this.mode === "living", instant);
    scene.setView(this.view, instant);
  }
}
