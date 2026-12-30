import * as THREE from "three";

function open(options) {
  return new THREE.WebGLRenderer({ alpha: false, preserveDrawingBuffer: false, ...options });
}

// Batasi jumlah piksel, bukan DPR: area 3D di HP kecil, jadi bisa lebih tajam dengan beban GPU yang sama.
function pixelRatio(w, h) {
  const dpr = window.devicePixelRatio || 1;
  if (Math.min(window.innerWidth, window.innerHeight) >= 768) return Math.min(dpr, 1.5);
  return Math.min(dpr, 2, Math.max(1.25, Math.sqrt(520000 / (w * h))));
}

export function createRenderer(container) {
  let renderer;
  try {
    renderer = open({ antialias: true, powerPreference: "default" });
  } catch {
    renderer = open({ antialias: false, powerPreference: "low-power" });
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  Object.assign(renderer.domElement.style, { display: "block", width: "100%", height: "100%" });
  container.appendChild(renderer.domElement);

  return {
    renderer,
    size() {
      const r = container.getBoundingClientRect();
      return { w: Math.max(120, Math.round(r.width)), h: Math.max(120, Math.round(r.height)) };
    },
    fit(w, h) {
      renderer.setPixelRatio(pixelRatio(w, h));
      renderer.setSize(w, h, false);
    },
  };
}
