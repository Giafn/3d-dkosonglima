// Ketinggian dan tebal dinding (meter). 1 unit = 1 m.
//   X: 0 kiri -> 5 kanan, Z: 0 belakang -> 12 jalan depan, Y: 0 lantai carport.
export const FL = 0.12;            // lantai dalam, 12 cm di atas carport
export const T = 0.13;             // tebal dinding
export const Y_TOP = FL + 3.0;     // puncak dinding
export const EAVE_Y = Y_TOP;
export const CEILING_Y = EAVE_Y - 0.06;
