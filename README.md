# Patokan Tukang 3D — Rumah D-05 (5 × 12 m)

Visualisasi arsitektur 3D interaktif skala **1:1 meter** untuk patokan tukang Rumah Tipe 36/60 **D-05** (tanpa tangga depan), lengkap dengan simulasi parkir **Suzuki S-Presso** skala 1:1 yang bisa di-show/hide.

🌐 **Live Demo:** https://dkosonglima.vercel.app

## Link Langsung per Mode Tukang
- **Menu Utama:** https://dkosonglima.vercel.app
- **1. Tembok Depan:** https://dkosonglima.vercel.app/?mode=tembok
- **2. Meja Outdoor:** https://dkosonglima.vercel.app/?mode=meja
- **3. Pagar Depan:** https://dkosonglima.vercel.app/?mode=pagar
- **4. Kanopi Alderon RS:** https://dkosonglima.vercel.app/?mode=kanopi
- **5. Ruang Tamu (bisa dimasuki):** https://dkosonglima.vercel.app/?mode=ruang-tamu
- **Mode Indoor (per ruangan, tanpa terhalang):** https://dkosonglima.vercel.app/?mode=indoor
- **Satu ruangan saja:** https://dkosonglima.vercel.app/?ruang=dapur (juga `dapur-jendela`, `ruang-tamu`, `ruang-tamu-7-orang`, `kamar-depan`, `kamar-depan-jendela`, `kamar-depan-cermin`, `ruang-kerja`, `kamar-mandi`, `lorong`)
- **6. Rumah Lengkap (Tanpa Garis Ukur):** https://dkosonglima.vercel.app/?mode=lengkap

## Menjalankan
```bash
npm install        # sekali saja
npm run dev        # buka http://localhost:5173, langsung berubah saat kode disimpan
npm run dev -- --host   # supaya bisa dibuka dari HP di WiFi yang sama
npm run build      # hasil siap tayang di dist/
npm run preview    # coba hasil build
```

## Deploy
`git push` ke `main`. Vercel menjalankan `npm run build` dan menayangkan `dist/` (diatur di `vercel.json`). Folder `dist/` tidak perlu di-commit.

## Teknologi
Svelte 5 + Vite untuk UI, Three.js untuk 3D. UI tampil dulu, Three.js dimuat menyusul dalam berkas terpisah.

## Struktur
Ketergantungan hanya mengarah ke bawah: `ui` → `application` → `domain`. `scene` dan `browser` disambungkan dari luar.

```
src/
  domain/        Data murni: mode, sudut pandang, ukuran, batas ruangan. Tanpa Three.js dan DOM
  application/   session.svelte.js: semua keadaan aplikasi dan aksi pengguna
  scene/         Dunia 3D, dipakai lewat satu antarmuka: house-scene.js
    engine/      Renderer, tekstur, material, label
    camera/      Putar model, bingkai otomatis, jalan kaki
    house/       Dinding, pintu, jendela, exhaust, atap
    interior/    Ruang tamu, dapur, kamar, isolasi ruangan (mode Indoor)
    outdoor/     Tembok, pagar, kanopi, taman, mobil
  browser/       Alamat halaman, salin/kirim link, layar penuh
  ui/            Komponen Svelte dan app.css
public/          Font dan spresso.glb
```

## Mau ubah apa, buka file mana
- Angka di panel ukuran: `src/domain/specs.js`
- Sudut kamera dan nama tombolnya: `src/domain/views.js`
- Desain dapur: `src/scene/interior/kitchen.js`
- Dinding dan jendela: `src/scene/house/walls.js`
- Warna dan tata letak UI: `src/ui/app.css`
