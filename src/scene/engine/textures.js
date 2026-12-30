import * as THREE from "three";

// Tekstur digambar di canvas lalu disalin ke DataTexture, supaya tidak jadi hitam saat Android membuang memori GPU.
export function canvasToSafeTexture(c) {
  try {
    const ctx = c.getContext("2d");
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const tex = new THREE.DataTexture(new Uint8Array(img.data), c.width, c.height, THREE.RGBAFormat);
    tex.flipY = true;
    const isPOT = (v) => v > 0 && (v & (v - 1)) === 0;
    const pot = isPOT(c.width) && isPOT(c.height);
    tex.generateMipmaps = pot;
    tex.minFilter = pot ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  } catch (_) {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}

export function makeTileTexture(bg = "#f3f4f6", line = "#d1d5db", repeatX = 6, repeatY = 6) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeConcreteTexture(repeatX = 2, repeatY = 3) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#878b91";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle mottled troweled concrete variations (same pattern, slightly darker grey tone!)
  for (let i = 0; i < 180; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512, r = 14 + (i % 5) * 10;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.065)" : "rgba(32,36,42,0.09)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Scored carport expansion joint grid lines
  ctx.strokeStyle = "rgba(42,46,52,0.52)";
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 508, 508);
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.moveTo(0, 256); ctx.lineTo(512, 256);
  ctx.stroke();
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGrassTexture(rx = 2, ry = 3) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5a8f3b";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const x = (i * 59) % 256, y = (i * 107) % 256;
    ctx.fillStyle = i % 3 === 0 ? "#6da648" : (i % 3 === 1 ? "#4b7b2f" : "#7cb853");
    ctx.fillRect(x, y, 3, 5);
  }
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeWoodDoorTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#cfa97c";
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(120,78,36,0.08)" : "rgba(255,240,210,0.08)";
    ctx.fillRect(i * 6.5, 0, 4, 512);
  }
  // Horizontal modern minimalist grooves (matching Photo 2 & Photo 3!)
  ctx.strokeStyle = "rgba(95,62,28,0.45)";
  ctx.lineWidth = 4;
  [110, 210, 310, 410].forEach((y) => {
    ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(246, y); ctx.stroke();
  });
  ctx.strokeStyle = "rgba(95,62,28,0.35)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 504);
  const tex = canvasToSafeTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSplitStoneTexture(rx = 3, ry = 5) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  // Dark gravel shadow bed underneath crushed split stones
  ctx.fillStyle = "#525860";
  ctx.fillRect(0, 0, 256, 256);
  const shades = ["#cbd1d8", "#b4bcc4", "#9aa3ad", "#858f99", "#dfe3e8", "#707882", "#c3c7cc"];
  // Deterministic angular crushed stone polygons (batu split!)
  let seed = 4217;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 620; i++) {
    const cx = rnd() * 256;
    const cy = rnd() * 256;
    const r = 4.5 + rnd() * 6.5;
    const sides = 5 + Math.floor(rnd() * 3);
    const a0 = rnd() * Math.PI * 2;
    ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = a0 + (s / sides) * Math.PI * 2;
      const rr = r * (0.65 + rnd() * 0.45);
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(30,35,42,0.38)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  const tex = canvasToSafeTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
