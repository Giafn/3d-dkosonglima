// Mode aplikasi. `view` dan `layers` = keadaan awal saat mode dibuka; `dims` = garis ukur langsung menyala.
const show = (canopy, gate, table, car) => ({ canopy, gate, table, car });

export const MODES = {
  wall:   { slug: "tembok",     view: "wall_front", layers: show(false, false, false, false), dims: true },
  table:  { slug: "meja",       view: "table_iso",  layers: show(false, false, true, false),  dims: true },
  gate:   { slug: "pagar",      view: "gate_front", layers: show(false, true, true, true),    dims: true },
  canopy: { slug: "kanopi",     view: "canopy_top", layers: show(true, true, true, true),     dims: true },
  living: { slug: "ruang-tamu", view: "live_door",  layers: { ...show(true, true, true, true), furniture: true }, dims: false, inside: true },
  indoor: { slug: "indoor",     view: "room_all",   layers: show(true, true, true, true),     dims: false, inside: true },
  all:    { slug: "lengkap",    view: "iso",        layers: show(true, true, true, true),     dims: false },
};

const ALIASES = { cafe: "table", tamu: "living", ruangan: "indoor", rumah: "all", full: "all" };

export function modeFromSlug(text) {
  const slug = (text ?? "").toLowerCase().trim();
  if (Object.hasOwn(MODES, slug)) return slug;
  if (Object.hasOwn(ALIASES, slug)) return ALIASES[slug];
  return Object.keys(MODES).find((id) => MODES[id].slug === slug) ?? null;
}

// Mode yang punya garis ukur.
export const hasDimensions = (mode) => mode !== "all" && mode !== "indoor";

// Ruangan yang punya link sendiri: ?ruang=dapur
export const ROOM_SLUGS = {
  room_living: "ruang-tamu", room_living_seven: "ruang-tamu-7-orang", room_kitchen: "dapur", room_kitchen_window: "dapur-jendela",
  room_front: "kamar-depan", room_front_window: "kamar-depan-jendela", room_front_mirror: "kamar-depan-cermin", room_back: "ruang-kerja", room_bath: "kamar-mandi", room_hall: "lorong",
};
const OLD_ROOM_SLUGS = { "kamar-belakang": "room_back" }; // link lama tetap jalan
export function roomFromSlug(text) {
  const slug = (text ?? "").toLowerCase().trim();
  if (Object.hasOwn(OLD_ROOM_SLUGS, slug)) return OLD_ROOM_SLUGS[slug];
  return Object.keys(ROOM_SLUGS).find((view) => ROOM_SLUGS[view] === slug) ?? null;
}
