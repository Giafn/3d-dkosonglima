import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  build: {
    chunkSizeWarningLimit: 800, // Three.js memang besar; dimuat setelah UI tampil
    rollupOptions: {
      output: {
        // Three.js jarang berubah, jadi dipisah supaya tetap tersimpan di cache HP setelah deploy baru.
        manualChunks: (id) => (id.includes("node_modules/three/") ? "three" : undefined),
      },
    },
  },
});
