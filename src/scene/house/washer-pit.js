// Cekungan lantai untuk mesin cuci di pojok dapur. Dasarnya 10 cm di bawah lantai dapur.
export const WASHER_PIT = { x1: 0.13, x2: 0.83, z1: 0.13, z2: 0.77, depth: 0.10 };

// Bagi lantai menjadi potongan di sekeliling cekungan. Lantai yang tidak memuat cekungan kembali utuh.
export function aroundPit(x1, x2, z1, z2) {
  const p = WASHER_PIT;
  if (p.x1 < x1 || p.x2 > x2 || p.z1 < z1 || p.z2 > z2) return [[x1, x2, z1, z2]];
  return [[x1, x2, z1, p.z1], [x1, x2, p.z2, z2], [x1, p.x1, p.z1, p.z2], [p.x2, x2, p.z1, p.z2]]
    .filter(([a, b, c, d]) => b - a > 1e-6 && d - c > 1e-6);
}

// Pola ubin di muka atas tetap menyambung antar potongan, seolah lantainya satu lembar x1..z2.
export function joinPattern(mesh, x1, x2, z1, z2) {
  const { position, uv } = mesh.geometry.attributes;
  for (let i = 8; i < 12; i++) {
    uv.setXY(i, (position.getX(i) + mesh.position.x - x1) / (x2 - x1), 1 - (position.getZ(i) + mesh.position.z - z1) / (z2 - z1));
  }
}
