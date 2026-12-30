// Batas tiap ruangan untuk mode Indoor (meter).
//   inner / outer = [x1, x2, z1, z2]: muka dalam dan muka luar dinding.
//   extra = bagian tambahan untuk ruangan berbentuk L, bersambung tanpa dinding.
//   cut = tinggi potong dinding (dipakai "Semua ruangan"); tanpa cut, dinding utuh dan sisi depan hilang otomatis.
export const ROOMS = {
  all:     { inner: [0, 5, 0, 7.41], outer: [0, 5, 0, 7.41], cut: 1.3 },
  living:  { inner: [0.13, 2.635, 2.665, 6.335], outer: [0, 2.765, 2.535, 6.465] },
  kitchen: { inner: [0.13, 2.635, 0.13, 2.535], outer: [0, 2.765, 0, 2.665] },
  front:   { inner: [2.765, 4.87, 4.765, 7.27], outer: [2.635, 5, 4.635, 7.41],
    extra: [{ inner: [2.765, 3.55, 4.36, 4.765], outer: [2.635, 3.67, 4.23, 4.765] }] },
  back:    { inner: [2.765, 4.87, 0.13, 2.535], outer: [2.635, 5, 0, 2.665] },
  bath:    { inner: [3.67, 4.87, 2.665, 4.635], outer: [3.55, 5, 2.535, 4.765] },
  hall:    { inner: [2.635, 3.55, 2.665, 4.23], outer: [2.635, 3.67, 2.535, 4.36] },
};
