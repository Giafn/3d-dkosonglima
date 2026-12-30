const MAPS = ["map", "alphaMap", "bumpMap", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"];

function restoreTextures(scene, renderer) {
  const seen = new Set();
  scene.traverse((o) => {
    for (const m of [o.material].flat()) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      for (const k of MAPS) if (m[k]?.isTexture) m[k].needsUpdate = true;
      m.needsUpdate = true;
    }
  });
  renderer.shadowMap.needsUpdate = true;
}

// Android sering membuang konteks WebGL saat pindah tab. Hentikan gambar saat tersembunyi, pulihkan saat kembali.
export function guardContext({ scene, renderer, onPause, onResume, onStatus }) {
  let lost = false, hidden = false, timer = null;
  const RESTORING = { text: "Memulihkan tampilan 3D…", retry: true };

  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    onPause();
    if (!document.hidden) onStatus(RESTORING);
  });
  // Tekstur canvas ikut hilang bersama konteks, jadi muat ulang dari cache lebih aman daripada memulihkan satu per satu.
  renderer.domElement.addEventListener("webglcontextrestored", () => window.location.reload());

  function resume() {
    clearTimeout(timer);
    if (document.hidden) {
      hidden = true;
      onPause();
      return;
    }
    if (lost || renderer.getContext().isContextLost()) {
      onStatus(RESTORING);
      timer = setTimeout(() => window.location.reload(), 220);
      return;
    }
    if (hidden) {
      hidden = false;
      restoreTextures(scene, renderer);
    }
    onResume();
  }
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("focus", resume);
  window.addEventListener("pageshow", (e) => (e.persisted ? window.location.reload() : resume()));

  return { get blocked() { return lost || document.hidden; } };
}
