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
- **6. Rumah Lengkap (Tanpa Garis Ukur):** https://dkosonglima.vercel.app/?mode=lengkap

## Struktur File
- `index.html` — Build produksi siap tayang (static HTML, langsung dideploy Vercel)
- `spresso.glb` — Model 3D Suzuki S-Presso teroptimasi (skala 1:1 meter, 8 draw calls)
- `vercel.json` — Konfigurasi header MIME & immutable cache untuk `spresso.glb`
- `src/main.js` — Source code utama Three.js (arsitektur rumah, pagar, kanopi, lampu malam, dimensi & UI)
- `src/living-room.js` — Desain interior ruang tamu + area makan
- `src/walk.js` — Mode jalan kaki (menoleh, ketuk lantai, WASD, anti tembus dinding)
- `src/suzuki-spresso.js` — Modul cadangan Suzuki S-Presso prosedural untuk mode offline
- `src/template.html` — Template HTML/CSS UI mobile-first (HP: model di atas, ukuran di bawah; laptop: panel di kiri)
- `fonts/` — Font Barlow (lisensi OFL), ikut di-deploy bersama `index.html`
- `scripts/build.mjs` — Script rebuild `index.html` dari `src/`

## Cara Edit & Rebuild
```bash
npm install
npm run build:html
```
Lalu `git commit` & `git push` ke branch `main` — Vercel akan otomatis men-deploy versi terbaru ke `dkosonglima.vercel.app`.
