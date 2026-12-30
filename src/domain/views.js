// Sudut pandang yang bisa dipilih. Murni data, tanpa Three.js dan tanpa DOM.
// `pos`/`target` menentukan arah pandang; `box` [x1,y1,z1,x2,y2,z2] adalah bagian yang wajib terlihat utuh.
export const VIEWS = {
  front:        { pos: [2.50, 2.35, 20.6], target: [2.50, 1.95, 7.00], box: [-0.1, 0, 7.4, 5.1, 5.65, 12.1], roof: true },
  porch:        { walk: true, at: [1.62, 9.15], look: [1.36, 1.22, 6.47], roof: true },
  iso:          { pos: [12.4, 9.6, 19.8],  target: [2.50, 1.40, 6.80], box: [0, 0, 1.5, 5, 4.9, 12.2], roof: true },
  cutaway:      { pos: [-5.5, 9.8, 14.5],  target: [2.50, 0.80, 5.60], box: [0, 0, 0, 5, 3, 12], roof: false },
  top:          { pos: [2.50, 22.8, 6.02], target: [2.50, 0.00, 6.00], box: [0, 0, 0, 5, 3.1, 12], roof: false },
  back:         { pos: [-2.6, 4.6, -7.8],  target: [2.20, 2.00, 2.20], box: [0, 0, 0, 5, 4.6, 6], roof: true },
  wall_front:   { pos: [2.45, 5.20, 19.5], target: [2.45, 0.85, 11.40], box: [-0.45, 0, 11, 5.45, 1.5, 14.45], roof: true },
  wall_side:    { pos: [6.40, 3.60, 15.8], target: [1.20, 0.70, 10.20], box: [-0.5, 0, 7.4, 5.5, 1.2, 13.6], roof: true },
  table_iso:    { pos: [3.30, 3.40, 9.20], target: [0.68, 0.56, 10.28], box: [0, 0, 8.6, 1.5, 1.1, 11.9], roof: true },
  table_side:   { pos: [3.35, 1.12, 10.3], target: [0.48, 0.48, 10.30], box: [0, 0, 8.6, 1.2, 1.1, 11.9], roof: true },
  gate_front:   { pos: [2.55, 3.60, 20.4], target: [2.55, 0.85, 11.60], box: [0.2, 0, 12.1, 5.2, 1.4, 14.2], roof: true },
  canopy_top:   { pos: [10.4, 6.8, 17.6],  target: [2.50, 2.05, 9.60],  box: [-0.5, 0, 7.4, 5.6, 3.1, 12.1], roof: true },
  canopy_under: { pos: [2.55, 1.42, 16.4], target: [2.50, 2.72, 9.30],  box: [-0.55, 0.6, 8.5, 5.7, 3.1, 12.0], roof: true, low: true },
  // Ruang tamu. `walk`: berdiri di `at` [x, z] setinggi mata, menghadap `look`.
  live_door:    { walk: true, at: [1.62, 6.02], look: [1.12, 0.95, 3.30], roof: true },
  live_tv:      { walk: true, at: [0.70, 4.80], eyeH: 0.98, look: [2.60, 1.05, 4.80], roof: true },
  live_dine:    { walk: true, at: [1.92, 3.02], look: [0.95, 0.85, 5.55], roof: true },
  live_seven:   { walk: true, at: [1.72, 6.10], look: [1.42, 0.55, 4.05], roof: true, guests: true },
  live_top:     { pos: [2.30, 10.4, 6.90], target: [1.38, 0.40, 4.50], box: [0.13, 0.12, 2.6, 2.7, 1.8, 6.4], roof: false },
  // Mode Indoor. `room` = kunci ROOMS di rooms.js; arah dipilih agar isi ruangan terlihat semua.
  room_all:     { room: "all",     pos: [-3.6, 11.0, 9.6], target: [0, 0, 0], box: [0, 0, 0, 5, 1.6, 7.41] },
  room_living:  { room: "living",  pos: [5.0, 5.2, 4.2],   target: [0, 0, 0], box: [0, 0, 2.535, 2.765, 3.12, 6.465] },
  room_living_seven: { room: "living", guests: true, pos: [4.6, 7.4, 5.6], target: [0, 0, 0], box: [0, 0, 2.535, 2.765, 2.4, 6.465] },
  room_kitchen: { room: "kitchen", pos: [4.2, 4.6, -5.0],  target: [0, 0, 0], box: [0, 0, 0, 2.765, 3.12, 2.665] },
  room_kitchen_window: { room: "kitchen", pos: [4.2, 3.6, 5.0], target: [0, 0, 0], box: [0, 0, 0, 2.765, 3.12, 2.665] },
  room_front:   { room: "front",   pos: [-4.4, 5.0, 4.6],  target: [0, 0, 0], box: [2.635, 0, 4.23, 5, 3.12, 7.41] },
  room_front_window: { room: "front", pos: [-4.0, 4.3, -4.9], target: [0, 0, 0], box: [2.635, 0, 4.23, 5, 3.12, 7.41] },
  room_front_mirror: { room: "front", pos: [4.4, 4.2, 4.0], target: [0, 0, 0], box: [2.635, 0, 4.23, 5, 3.12, 7.41] },
  room_back:    { room: "back",    pos: [-4.4, 5.0, -4.6], target: [0, 0, 0], box: [2.635, 0, 0, 5, 3.12, 2.665] },
  room_bath:    { room: "bath",    pos: [-5.0, 5.0, 3.4],  target: [0, 0, 0], box: [3.55, 0, 2.535, 5, 3.12, 4.765] },
  room_hall:    { room: "hall",    pos: [-5.0, 4.0, 2.6],  target: [0, 0, 0], box: [2.635, 0, 2.535, 3.67, 3.12, 4.36] },
};
export const WALK_START = { at: [1.68, 8.10], look: [1.62, 1.45, 5.00] };

export const HOUSE_VIEWS = [["front", "Rumah depan"], ["porch", "Teras"], ["iso", "Serong"], ["cutaway", "Interior"], ["top", "Denah"], ["back", "Belakang"]];
export const MODE_VIEWS = {
  wall:   [["wall_front", "Tembok depan"], ["wall_side", "Tembok samping"]],
  table:  [["table_iso", "Meja serong"], ["table_side", "Meja samping"]],
  gate:   [["gate_front", "Pagar depan"]],
  canopy: [["canopy_top", "Kanopi atas"], ["canopy_under", "Rangka bawah"]],
  living: [["live_door", "Dari pintu"], ["live_tv", "Duduk di sofa"], ["live_dine", "Dari dapur"], ["live_seven", "7 orang"], ["live_top", "Dari atas"]],
  all:    [],
  indoor: [["room_all", "Semua ruangan"], ["room_living", "Ruang tamu"], ["room_living_seven", "Ruang tamu 7 orang"], ["room_kitchen", "Dapur"], ["room_kitchen_window", "Dapur sisi jendela"], ["room_front", "Kamar depan"], ["room_front_window", "Kamar sisi jendela"], ["room_front_mirror", "Kamar sisi cermin"], ["room_back", "Ruang kerja"], ["room_bath", "Kamar mandi"], ["room_hall", "Lorong"]],
};
