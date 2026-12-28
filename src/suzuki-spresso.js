import * as THREE from "three";

/**
 * High-Detail 1:1 Scale 3D Model of Suzuki S-Presso (Indonesia Spec)
 * Real-world dimensions (1 unit = 1 meter):
 *   Length: 3.565 m (Z: -1.7825 rear -> +1.7825 front)
 *   Width:  1.520 m body (X: -0.76 -> +0.76, ~1.74 m incl. mirrors)
 *   Height: 1.565 m (Y: 0.00 ground -> 1.565 roof peak)
 *   Wheelbase: 2.380 m (Front axle Z = +1.155, Rear axle Z = -1.225)
 *   Ground clearance: 0.180 m
 *   Tires: 165/70 R14 (OD ~0.586 m, radius 0.293 m, width 0.168 m)
 */
export function createSuzukiSPresso(options = {}) {
  const {
    color = 0xe85d1a, // Iconic Sizzle Orange
    lightsOn = false,
    plateText = "D 1205 SP",
    plateSub = "08 · 29",
  } = options;

  const root = new THREE.Group();
  root.name = "SuzukiSPresso";

  // --- Shared Procedural Textures ---
  function makePlateTexture(mainText, subText) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 148;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 512, 148);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 132);
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 72px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mainText, 256, 62);
    ctx.font = "700 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(subText, 256, 114);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGrilleMeshTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0e1116";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#252b34";
    ctx.lineWidth = 4;
    for (let y = 8; y < 128; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 8; x < 256; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeRearBadgeTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 56;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 56);
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "800 32px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S·PRESSO", 128, 28);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeTireTreadTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1a1e24";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#0b0d11";
    [52, 108, 148, 204].forEach((x) => ctx.fillRect(x, 0, 12, 256));
    ctx.strokeStyle = "#0f1116";
    ctx.lineWidth = 6;
    for (let y = 0; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(52, y + 10);
      ctx.moveTo(256, y);
      ctx.lineTo(204, y + 10);
      ctx.moveTo(68, y + 6);
      ctx.lineTo(104, y);
      ctx.moveTo(152, y);
      ctx.lineTo(196, y + 6);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSpeedoTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("00", 64, 54);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("km/h", 64, 82);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // --- Automotive PBR Materials (Gloss Clearcoat Paint + Satin Cladding + Realistic Tinted Glass) ---
  const matBody = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.24,
    metalness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const matCladding = new THREE.MeshStandardMaterial({
    color: 0x1d2128, // Matte-black SUV polypropylene cladding
    roughness: 0.86,
    metalness: 0.05,
  });
  const matTrimBlack = new THREE.MeshStandardMaterial({
    color: 0x101319, // Gloss/satin black pillar & trim
    roughness: 0.30,
    metalness: 0.28,
  });
  const matSkidSilver = new THREE.MeshStandardMaterial({
    color: 0xa4acb8,
    roughness: 0.36,
    metalness: 0.65,
  });
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.94,
  });
  const matGrilleMesh = new THREE.MeshStandardMaterial({
    map: makeGrilleMeshTexture(),
    roughness: 0.78,
    metalness: 0.12,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0x152230,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.54, // Semi-transparent tinted auto glass so the real cabin interior shows through!
    side: THREE.DoubleSide,
  });
  const matHeadlightGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.05,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
  });
  const matHeadlightBulb = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xffe49e,
    emissiveIntensity: lightsOn ? 2.0 : 0.10,
    roughness: 0.2,
  });
  const matAmberLens = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: lightsOn ? 0.55 : 0.08,
    roughness: 0.24,
    metalness: 0.12,
  });
  const matDRL = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: lightsOn ? 1.85 : 0.18,
    roughness: 0.14,
  });
  const matTailRed = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xdc2626,
    emissiveIntensity: lightsOn ? 1.15 : 0.12, // Deep rich ruby red (never pink!)
    roughness: 0.18,
    metalness: 0.12,
  });
  const matTailClear = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.28,
  });
  const matInteriorDark = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.90,
  });
  const matHeadliner = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.92,
  });
  const matSeatFabric = new THREE.MeshStandardMaterial({
    color: 0x2b323e,
    roughness: 0.92,
  });
  const matRubber = new THREE.MeshStandardMaterial({
    map: makeTireTreadTexture(),
    color: 0x242932,
    roughness: 0.88,
    metalness: 0.04,
  });
  const matSidewall = new THREE.MeshStandardMaterial({
    color: 0x1a1e25,
    roughness: 0.84,
    metalness: 0.04,
  });
  const matRimBlack = new THREE.MeshStandardMaterial({
    color: 0x13161c,
    roughness: 0.26,
    metalness: 0.62,
  });
  const matRimAlloy = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.88,
  });
  const matRotor = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.36,
    metalness: 0.82,
  });
  const matCaliper = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.42,
    metalness: 0.65,
  });
  const matPlate = new THREE.MeshStandardMaterial({
    map: makePlateTexture(plateText, plateSub),
    roughness: 0.35,
    metalness: 0.08,
  });
  const matRearBadge = new THREE.MeshBasicMaterial({
    map: makeRearBadgeTexture(),
    transparent: true,
    depthWrite: false,
  });

  // Helper: Extrude side-profile shape (u = world Z, v = world Y) along world X
  function extrudeSideProfile(shape, width, bevel = {}, transformFn = null) {
    const bThick = bevel.thickness || 0;
    const depth = Math.max(0.02, width - bThick * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bThick > 0,
      bevelThickness: bThick,
      bevelSize: bevel.size || bThick,
      bevelSegments: bevel.segments || 4,
      curveSegments: 20,
    });
    geo.translate(0, 0, -depth / 2);
    geo.rotateY(-Math.PI / 2);

    if (transformFn) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const res = transformFn(x, y, z);
        if (typeof res === "number") pos.setX(i, x * res);
        else pos.setXYZ(i, res[0], res[1], res[2]);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    return geo;
  }

  function addMesh(geo, mat, parent = root, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // Exact axle & wheel parameters (wheelbase = 2.380 m)
  const Z_FRONT = 1.155;
  const Z_REAR  = -1.225;
  const TIRE_R  = 0.293;  // 165/70 R14 outer radius
  const ARCH_R  = 0.342;  // Wheel arch cutout radius
  const ARCH_CY = 0.305;  // Wheel arch center Y
  const TRACK_X = 0.672;  // Wheel center X

  // Helper: cabin half-width at height Y (exact authentic S-Presso tumblehome!)
  // Beltline Y=0.95 -> halfW=0.730 (1.46m), Roof Y=1.55 -> halfW=0.595 (1.19m)
  function cabinHalfW(y) {
    const t = Math.max(0, Math.min(1, (y - 0.95) / 0.60));
    return 0.730 - 0.135 * Math.pow(t, 1.08);
  }

  // Helper: Precision flush sheared pillar prism (top face 100% horizontal at yTop, bottom face 100% horizontal at yBot!)
  // Follows exact cabin tumblehome xOut(y) = cabinHalfW(y) so ZERO corners ever poke above the roof!
  function addFlushPillar(side, zBotFront, zBotBack, zTopFront, zTopBack, yBot, yTop, wallThick, mat, xScale = 0.99) {
    const xbOut = side * cabinHalfW(yBot) * xScale;
    const xtOut = side * cabinHalfW(yTop) * xScale;
    const xbIn  = xbOut - side * wallThick;
    const xtIn  = xtOut - side * wallThick;

    // 8 vertices of a clean hexahedron (0..3 outer face, 4..7 inner face)
    const v = [
      [xbOut, yBot, zBotFront], // 0: bot-front-out
      [xbOut, yBot, zBotBack],  // 1: bot-back-out
      [xtOut, yTop, zTopBack],  // 2: top-back-out
      [xtOut, yTop, zTopFront], // 3: top-front-out
      [xbIn,  yBot, zBotFront], // 4: bot-front-in
      [xbIn,  yBot, zBotBack],  // 5: bot-back-in
      [xtIn,  yTop, zTopBack],  // 6: top-back-in
      [xtIn,  yTop, zTopFront], // 7: top-front-in
    ];
    // Outward-facing triangles (respecting mirror side winding!)
    const quads = [
      [0, 1, 2, 3], // outer
      [5, 4, 7, 6], // inner
      [4, 0, 3, 7], // front
      [1, 5, 6, 2], // back
      [3, 2, 6, 7], // top
      [4, 5, 1, 0], // bottom
    ];
    const positions = [];
    for (const [a, b, c, d] of quads) {
      if (side > 0) {
        positions.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
      } else {
        positions.push(...v[a], ...v[c], ...v[b], ...v[a], ...v[d], ...v[c]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  // ==========================================================================
  // 1. UNDERBODY CHASSIS FLOORPAN + PROPERLY ORIENTED WHEELHOUSE LINERS + EXHAUST
  // ==========================================================================
  const floorpan = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 3.16), matCladding);
  floorpan.position.set(0, 0.23, -0.02);
  floorpan.castShadow = true;
  root.add(floorpan);

  // Dark recessed wheelhouse liners (aligned strictly along X-axis INSIDE wheel wells — zero bulge!)
  const linerShape = new THREE.Shape();
  linerShape.absarc(0, 0, ARCH_R + 0.005, -0.08, Math.PI + 0.08, false);
  linerShape.lineTo(-(ARCH_R + 0.005), -0.04);
  linerShape.lineTo(ARCH_R + 0.005, -0.04);
  linerShape.closePath();
  const linerGeo = new THREE.ExtrudeGeometry(linerShape, { depth: 0.24, bevelEnabled: false, curveSegments: 20 });
  linerGeo.translate(0, 0, -0.12);
  linerGeo.rotateY(-Math.PI / 2);

  [-1, 1].forEach((side) => {
    [Z_FRONT, Z_REAR].forEach((wz) => {
      const liner = new THREE.Mesh(linerGeo, matTrimBlack);
      liner.position.set(side * 0.565, ARCH_CY, wz);
      root.add(liner);
    });
  });

  // Rear axle beam + tucked stainless exhaust muffler & tip
  const axleRear = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.20, 10), matCladding);
  axleRear.rotation.z = Math.PI / 2;
  axleRear.position.set(0, 0.25, Z_REAR);
  root.add(axleRear);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.32, 12), matSkidSilver);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.36, 0.22, -1.46);
  root.add(muffler);
  const tailpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12), matChrome);
  tailpipe.rotation.x = Math.PI / 2 + 0.10;
  tailpipe.position.set(0.38, 0.20, -1.67);
  root.add(tailpipe);

  // ==========================================================================
  // 2. SCULPTED LOWER BODY SHELL (Z: -1.67 -> +1.67 + 0.032 bevel -> smooth automotive sides!)
  // ==========================================================================
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-1.65, 0.36);
  lowerShape.lineTo(Z_REAR - ARCH_R, 0.32);
  lowerShape.absarc(Z_REAR, ARCH_CY, ARCH_R, Math.PI, 0, true);
  lowerShape.lineTo(Z_FRONT - ARCH_R, 0.27);
  lowerShape.absarc(Z_FRONT, ARCH_CY, ARCH_R, Math.PI, 0, true);
  lowerShape.lineTo(1.64, 0.34);
  lowerShape.lineTo(1.665, 0.62);
  lowerShape.quadraticCurveTo(1.665, 0.84, 1.59, 0.90);
  // Iconic high boxy S-Presso hood line
  lowerShape.quadraticCurveTo(1.24, 0.94, 0.82, 0.96);
  // Straight SUV beltline along doors
  lowerShape.lineTo(-1.46, 0.975);
  // Rear shoulder curving cleanly down to tailgate
  lowerShape.quadraticCurveTo(-1.63, 0.955, -1.655, 0.84);
  lowerShape.lineTo(-1.665, 0.56);
  lowerShape.closePath();

  const lowerGeo = extrudeSideProfile(
    lowerShape,
    1.512,
    { thickness: 0.044, size: 0.032, segments: 5 },
    (x, y, z) => {
      let sx = 1.0;
      if (z > 1.32) {
        const t = (z - 1.32) / 0.38;
        sx *= 1.0 - 0.068 * t * t;
      } else if (z < -1.36) {
        const t = (-1.36 - z) / 0.34;
        sx *= 1.0 - 0.052 * t * t;
      }
      if (y > 0.72) {
        const ty = (y - 0.72) / 0.27;
        sx *= 1.0 - 0.032 * ty;
      }
      return sx;
    }
  );
  addMesh(lowerGeo, matBody);

  // Subtle sculpted hood power-dome crown
  const hoodCrown = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.028, 0.74), matBody);
  hoodCrown.position.set(0, 0.942, 1.22);
  hoodCrown.rotation.x = 0.075;
  hoodCrown.castShadow = true;
  root.add(hoodCrown);

  // Matte-black recessed windshield wiper cowl panel
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.045, 0.16), matCladding);
  cowl.position.set(0, 0.968, 0.81);
  root.add(cowl);

  // ==========================================================================
  // 3. REAL OPEN-GLASS CABIN GREENHOUSE (SEAMLESS FLUSH A/B/C/D PILLARS + CROWNED ROOF!)
  // ==========================================================================
  const Y_BELT = 0.955;
  const Y_ROOF = 1.525;
  const Z_A_BOT = 0.80, Z_A_TOP = 0.39;
  const Z_B_BOT = -0.14, Z_B_TOP = -0.15;
  const Z_C_BOT = -0.96, Z_C_TOP = -0.92;
  const Z_D_BOT = -1.58, Z_D_TOP = -1.32;

  // 3.1 Sculpted Crowned Roof Panel + Integrated Rear Roof Spoiler (sits flush ON TOP of all pillars!)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(Z_A_TOP + 0.01, Y_ROOF - 0.015);
  roofShape.quadraticCurveTo(-0.42, 1.568, -1.26, Y_ROOF + 0.012);
  roofShape.lineTo(-1.39, 1.515); // Integrated rear roof spoiler lip!
  roofShape.lineTo(-1.34, Y_ROOF - 0.042);
  roofShape.lineTo(Z_A_TOP - 0.04, Y_ROOF - 0.042);
  roofShape.closePath();
  const roofGeo = extrudeSideProfile(roofShape, 1.235, { thickness: 0.032, size: 0.022, segments: 4 }, (x, y, z) => {
    let sx = 1.0;
    if (z > 0.22) sx *= 1.0 - 0.032 * ((z - 0.22) / 0.22);
    if (z < -1.18) sx *= 1.0 - 0.032 * ((-1.18 - z) / 0.24);
    return sx;
  });
  addMesh(roofGeo, matBody);

  // Light-grey interior ceiling headliner tucked cleanly inside roof
  const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.024, 1.56), matHeadliner);
  headliner.position.set(0, Y_ROOF - 0.044, -0.46);
  root.add(headliner);

  // 3.2 Seamless Flush Sheared Pillars (top & bottom edges 100% horizontal -> zero poking ears!)
  [-1, 1].forEach((side) => {
    // Body-color front A-pillar
    addFlushPillar(side, Z_A_BOT + 0.035, Z_A_BOT - 0.055, Z_A_TOP + 0.030, Z_A_TOP - 0.060, Y_BELT - 0.02, Y_ROOF, 0.068, matBody, 0.995);
    // Gloss-black middle B-pillar (exact S-Presso blacked-out pillar!)
    addFlushPillar(side, Z_B_BOT + 0.060, Z_B_BOT - 0.060, Z_B_TOP + 0.058, Z_B_TOP - 0.058, Y_BELT, Y_ROOF - 0.022, 0.048, matTrimBlack, 0.992);
    // Slim gloss-black rear quarter-glass divider C-pillar
    addFlushPillar(side, Z_C_BOT + 0.024, Z_C_BOT - 0.024, Z_C_TOP + 0.024, Z_C_TOP - 0.024, Y_BELT, Y_ROOF - 0.022, 0.042, matTrimBlack, 0.992);
    // Chunky sculpted body-color SUV rear D-pillar!
    addFlushPillar(side, Z_D_BOT + 0.20, Z_D_BOT - 0.025, Z_D_TOP + 0.14, Z_D_TOP - 0.035, Y_BELT - 0.02, Y_ROOF, 0.072, matBody, 0.995);

    // Lower black window weatherstrip sill
    const beltStrip = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.024, 2.22), matTrimBlack);
    beltStrip.position.set(side * cabinHalfW(Y_BELT) * 0.998, Y_BELT + 0.012, -0.36);
    root.add(beltStrip);
  });

  // 3.3 Real Recessed Clear-Tinted Glass Panes (Windshield, Side Windows, Rear Tailgate Glass!)
  function makeQuadGlass(pBL, pBR, pTR, pTL, mat = matGlass) {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      ...pBL, ...pBR, ...pTR,
      ...pBL, ...pTR, ...pTL,
    ]);
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    root.add(mesh);
    return mesh;
  }

  // Front Windshield (flush between A-pillars, zero orange bleed!)
  const wxb = cabinHalfW(Y_BELT) * 0.94;
  const wxt = cabinHalfW(Y_ROOF) * 0.94;
  makeQuadGlass(
    [-wxb, Y_BELT + 0.01, Z_A_BOT - 0.005],
    [ wxb, Y_BELT + 0.01, Z_A_BOT - 0.005],
    [ wxt, Y_ROOF - 0.025, Z_A_TOP + 0.005],
    [-wxt, Y_ROOF - 0.025, Z_A_TOP + 0.005]
  );

  // Twin articulated front windshield wipers
  const wsRun = Z_A_BOT - Z_A_TOP;
  const wsRise = Y_ROOF - Y_BELT;
  const wsAngle = Math.atan2(wsRun, wsRise);
  const wiperGroup = new THREE.Group();
  wiperGroup.position.set(0, Y_BELT + 0.055, Z_A_BOT - 0.01);
  wiperGroup.rotation.x = -wsAngle;
  root.add(wiperGroup);
  [-0.28, 0.22].forEach((wx, idx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.016), matTrimBlack);
    arm.position.set(wx + 0.14, idx * 0.014, 0.018);
    arm.rotation.z = 0.13;
    wiperGroup.add(arm);
  });

  // Left & Right Side Window Panes (continuous flush tilted quad following exact tumblehome!)
  [-1, 1].forEach((side) => {
    const sb = side * (cabinHalfW(Y_BELT) * 0.97);
    const st = side * (cabinHalfW(Y_ROOF) * 0.97);
    makeQuadGlass(
      [sb, Y_BELT + 0.015, Z_A_BOT - 0.04],
      [sb, Y_BELT + 0.015, Z_D_BOT + 0.19],
      [st, Y_ROOF - 0.028, Z_D_TOP + 0.13],
      [st, Y_ROOF - 0.028, Z_A_TOP - 0.04]
    );
  });

  // Rear Tailgate Glass (flush between D-pillars, zero orange bleed!)
  makeQuadGlass(
    [ wxb * 0.94, Y_BELT + 0.015, Z_D_BOT - 0.012],
    [-wxb * 0.94, Y_BELT + 0.015, Z_D_BOT - 0.012],
    [-wxt * 0.93, Y_ROOF - 0.030, Z_D_TOP - 0.018],
    [ wxt * 0.93, Y_ROOF - 0.030, Z_D_TOP - 0.018]
  );

  // High-Mounted LED 3rd Brake Light (HMSL) + Rear Wiper on tailgate glass
  const rgRun = Math.abs(Z_D_BOT - Z_D_TOP);
  const rgRise = Y_ROOF - Y_BELT;
  const rgAngle = Math.atan2(rgRun, rgRise);
  const rearGlassAcc = new THREE.Group();
  rearGlassAcc.position.set(0, (Y_BELT + Y_ROOF) / 2, (Z_D_BOT + Z_D_TOP) / 2 - 0.026);
  rearGlassAcc.rotation.x = rgAngle;
  root.add(rearGlassAcc);

  const hmslHousing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.022), matTrimBlack);
  hmslHousing.position.set(0, 0.22, 0);
  rearGlassAcc.add(hmslHousing);
  const hmslLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.026), matTailRed);
  hmslLed.position.set(0, 0.22, -0.004);
  rearGlassAcc.add(hmslLed);

  const rWiper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.018), matTrimBlack);
  rWiper.position.set(0.11, -0.22, -0.006);
  rWiper.rotation.z = 0.08;
  rearGlassAcc.add(rWiper);

  // ==========================================================================
  // 4. VISIBLE REAL INTERIOR CABIN (DASH, ROUND CENTER SPEEDO, RHD STEERING, SEATS!)
  // ==========================================================================
  const interior = new THREE.Group();
  root.add(interior);

  // Dark cabin inner floor & rear parcel shelf so lower cabin looks deep and realistic
  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.34, 2.02), matInteriorDark);
  cabinFloor.position.set(0, 0.72, -0.44);
  interior.add(cabinFloor);

  // Sculpted Dashboard + Iconic S-Presso Round Center Speedometer Pod!
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.44), matInteriorDark);
  dash.position.set(0, 0.96, 0.48);
  interior.add(dash);

  const speedoRing = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.055, 22), matSkidSilver);
  speedoRing.rotation.x = Math.PI / 2;
  speedoRing.position.set(0, 1.05, 0.29);
  interior.add(speedoRing);
  const speedoFace = new THREE.Mesh(new THREE.CircleGeometry(0.095, 22), new THREE.MeshBasicMaterial({ map: makeSpeedoTexture() }));
  speedoFace.rotation.y = Math.PI;
  speedoFace.position.set(0, 1.05, 0.260);
  interior.add(speedoFace);

  // Right-Hand Drive (Indonesia!) Steering Wheel on X = -0.31
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 10, 24), matTrimBlack);
  steerWheel.position.set(-0.31, 1.06, 0.22);
  steerWheel.rotation.x = 0.35;
  interior.add(steerWheel);
  const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.042, 14), matTrimBlack);
  steerHub.rotation.x = Math.PI / 2 + 0.35;
  steerHub.position.set(-0.31, 1.06, 0.22);
  interior.add(steerHub);

  // 2 Sculpted Front Bucket Seats + Headrests
  [-0.31, 0.31].forEach((sx) => {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.13), matSeatFabric);
    back.position.set(sx, 1.04, -0.24);
    back.rotation.x = -0.18;
    interior.add(back);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.095), matSeatFabric);
    headrest.position.set(sx, 1.32, -0.30);
    interior.add(headrest);
  });

  // Rear Bench Backrest + 2 Headrests
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 0.14), matSeatFabric);
  rearBack.position.set(0, 1.04, -1.04);
  rearBack.rotation.x = -0.16;
  interior.add(rearBack);
  [-0.34, 0.34].forEach((hx) => {
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.15, 0.085), matSeatFabric);
    hr.position.set(hx, 1.30, -1.09);
    interior.add(hr);
  });

  // Interior Rearview Mirror
  const intMirror = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.052, 0.032), matTrimBlack);
  intMirror.position.set(0, 1.40, 0.36);
  interior.add(intMirror);

  // ==========================================================================
  // 5. ICONIC SUZUKI S-PRESSO FRONT FASCIA (4-SLOT CHROME GRILLE + SCULPTED SUV BUMPER)
  //    Mounted cleanly proud of lowerGeo front face (Z = +1.70) — ZERO orange bleed!
  // ==========================================================================
  const frontGroup = new THREE.Group();
  root.add(frontGroup);

  // 5.1 Upper Matte-Black Grille Mask bridging both headlights (full width 1.34 m!)
  const upperMask = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.152, 0.075), matTrimBlack);
  upperMask.position.set(0, 0.788, 1.690);
  frontGroup.add(upperMask);

  // Recessed honeycomb mesh behind grille slots
  const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.118, 0.020), matGrilleMesh);
  upperMesh.position.set(0, 0.788, 1.724);
  frontGroup.add(upperMesh);

  // Signature 4 Chunky Rectangular Chrome-Bezel Teeth Slots ([ ][ ] S [ ][ ])
  [-0.315, -0.155, 0.155, 0.315].forEach((gx) => {
    const slotOuter = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.088, 0.026), matChrome);
    slotOuter.position.set(gx, 0.788, 1.732);
    frontGroup.add(slotOuter);
    const slotInner = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.058, 0.030), matTrimBlack);
    slotInner.position.set(gx, 0.788, 1.734);
    frontGroup.add(slotInner);
  });

  // Authentic Geometric Chrome Suzuki "S" Emblem (true S orientation, NOT Z!)
  function addSuzukiEmblem(x, y, z, scale = 1.0, flipY = false) {
    const s = new THREE.Shape();
    // Classic angular Suzuki S silhouette (clean vector coordinates)
    s.moveTo(-0.026,  0.036);
    s.lineTo( 0.012,  0.036);
    s.lineTo( 0.038,  0.014);
    s.lineTo( 0.008,  0.014);
    s.lineTo(-0.006,  0.022);
    s.lineTo( 0.032, -0.004);
    s.lineTo( 0.026, -0.036);
    s.lineTo(-0.012, -0.036);
    s.lineTo(-0.038, -0.014);
    s.lineTo(-0.008, -0.014);
    s.lineTo( 0.006, -0.022);
    s.lineTo(-0.032,  0.004);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 });
    geo.translate(0, 0, -0.006);
    const m = new THREE.Mesh(geo, matChrome);
    m.position.set(x, y, z);
    if (flipY) m.rotation.y = Math.PI;
    m.scale.setScalar(scale);
    root.add(m);
    return m;
  }
  addSuzukiEmblem(0, 0.788, 1.748, 1.15, false);

  // 5.2 Sculpted Squarish S-Presso Headlights (proud & clean — ZERO body clipping!)
  [-1, 1].forEach((side) => {
    const hl = new THREE.Group();
    hl.position.set(side * 0.545, 0.788, 1.690);
    hl.rotation.y = side * 0.14;
    frontGroup.add(hl);

    // Matte-black sculpted reflector housing
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.152, 0.095), matTrimBlack);
    hl.add(housing);
    // Chrome upper brow trim inside headlight
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.014, 0.025), matChrome);
    brow.position.set(0, 0.056, 0.040);
    hl.add(brow);
    // Main halogen chrome reflector bowl + warm bulb
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.036, 0.036, 18), matChrome);
    bowl.rotation.x = Math.PI / 2;
    bowl.position.set(-side * 0.028, 0.00, 0.038);
    hl.add(bowl);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), matHeadlightBulb);
    bulb.position.set(-side * 0.028, 0.00, 0.048);
    hl.add(bulb);
    // Outer corner amber indicator lamp
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.096, 0.026), matAmberLens);
    turn.position.set(side * 0.088, 0.00, 0.044);
    hl.add(turn);
    // Clear sculpted outer polycarbonate lens
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.288, 0.154, 0.022), matHeadlightGlass);
    lens.position.set(0, 0, 0.054);
    hl.add(lens);
  });

  // 5.3 Rounded Sculpted Matte-Black Front SUV Bumper (plan-view curved ExtrudeGeometry!)
  const fbShape = new THREE.Shape();
  fbShape.moveTo(-0.745, -0.18);
  fbShape.lineTo(-0.745,  0.04);
  fbShape.quadraticCurveTo(-0.735, 0.16, -0.56, 0.19);
  fbShape.lineTo( 0.56,  0.19);
  fbShape.quadraticCurveTo( 0.735, 0.16,  0.745, 0.04);
  fbShape.lineTo( 0.745, -0.18);
  fbShape.closePath();
  const fbGeo = new THREE.ExtrudeGeometry(fbShape, {
    depth: 0.31,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 3,
    curveSegments: 16,
  });
  fbGeo.rotateX(Math.PI / 2); // Shape Y (+0.19) -> world +Z (front!), extrusion depth -> world -Y!
  const frontBumper = addMesh(fbGeo, matCladding, frontGroup);
  frontBumper.position.set(0, 0.64, 1.565);

  // Lower trapezoidal air intake + horizontal slats + silver ribbed SUV skid-plate
  const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.165, 0.036), matGrilleMesh);
  lowerIntake.position.set(0, 0.435, 1.762);
  frontGroup.add(lowerIntake);
  [0.405, 0.465].forEach((by) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.015, 0.028), matCladding);
    bar.position.set(0, by, 1.775);
    frontGroup.add(bar);
  });

  // Chunky Silver Front Faux Skid Plate with 3 sculpted vertical ribs!
  const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.072, 0.09), matSkidSilver);
  frontSkid.position.set(0, 0.305, 1.740);
  frontSkid.rotation.x = 0.22;
  frontGroup.add(frontSkid);
  [-0.22, 0, 0.22].forEach((rx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.076, 0.026), matSkidSilver);
    rib.position.set(rx, 0.306, 1.782);
    rib.rotation.x = 0.22;
    frontGroup.add(rib);
  });

  // Side vertical bumper DRL / Fog lamp recesses
  [-1, 1].forEach((side) => {
    const sideRecess = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.165, 0.034), matTrimBlack);
    sideRecess.position.set(side * 0.545, 0.505, 1.748);
    sideRecess.rotation.y = side * 0.20;
    frontGroup.add(sideRecess);
    const drlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.028, 0.022), matDRL);
    drlStrip.position.set(side * 0.545, 0.555, 1.764);
    drlStrip.rotation.y = side * 0.20;
    frontGroup.add(drlStrip);
  });

  // Front License Plate
  const frontPlateHolder = new THREE.Mesh(new THREE.BoxGeometry(0.375, 0.108, 0.024), matTrimBlack);
  frontPlateHolder.position.set(0, 0.565, 1.774);
  frontGroup.add(frontPlateHolder);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.355, 0.096), matPlate);
  frontPlate.position.set(0, 0.565, 1.788);
  frontGroup.add(frontPlate);

  // ==========================================================================
  // 6. ICONIC SUZUKI S-PRESSO REAR FASCIA (C-SHAPED RUBY TAILLIGHTS + SCULPTED BUMPER)
  //    Mounted cleanly proud of lowerGeo rear face (Z = -1.697) — ZERO clipping!
  // ==========================================================================
  const rearGroup = new THREE.Group();
  root.add(rearGroup);

  // 6.1 Signature High-Mounted C-Shaped Corner Taillights (Ruby-red outer C-ring + clear/amber center!)
  [-1, 1].forEach((side) => {
    const tl = new THREE.Group();
    tl.position.set(side * 0.58, 0.87, -1.668);
    tl.rotation.y = -side * 0.14;
    rearGroup.add(tl);

    // Gloss-black outer housing bezel
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.195, 0.072), matTrimBlack);
    tl.add(bezel);
    // C-shaped ruby-red LED brake light ring (top bar, outer vertical bar, bottom bar!)
    const redTop = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.044, 0.026), matTailRed);
    redTop.position.set(0, 0.068, -0.032);
    const redBot = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.044, 0.026), matTailRed);
    redBot.position.set(0, -0.068, -0.032);
    const redOut = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.180, 0.026), matTailRed);
    redOut.position.set(side * 0.086, 0, -0.032);
    tl.add(redTop, redBot, redOut);
    // Inner amber turn-signal (top) & clear reverse lamp (bottom) tucked inside the C-ring!
    const sig = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.042, 0.024), matAmberLens);
    sig.position.set(-side * 0.028, 0.023, -0.031);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.042, 0.024), matTailClear);
    rev.position.set(-side * 0.028, -0.023, -0.031);
    tl.add(sig, rev);
  });

  // Rear Chrome Suzuki "S" Emblem + "S·PRESSO" nameplate + Recessed Tailgate License Plate (cleanly proud at Z = -1.71!)
  addSuzukiEmblem(0, 0.885, -1.706, 1.05, true);

  const badgePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.052), matRearBadge);
  badgePlane.rotation.y = Math.PI;
  badgePlane.position.set(0.42, 0.725, -1.710);
  rearGroup.add(badgePlane);

  const rearPlateRecess = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.135, 0.026), matTrimBlack);
  rearPlateRecess.position.set(0, 0.72, -1.702);
  rearGroup.add(rearPlateRecess);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.355, 0.096), matPlate);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, 0.72, -1.718);
  rearGroup.add(rearPlate);

  // 6.2 Rounded Sculpted Matte-Black Rear SUV Bumper + Twin Ruby Reflectors + Silver Diffuser
  const rbShape = new THREE.Shape();
  rbShape.moveTo(-0.745,  0.16);
  rbShape.lineTo(-0.745, -0.04);
  rbShape.quadraticCurveTo(-0.735, -0.16, -0.56, -0.19);
  rbShape.lineTo( 0.56, -0.19);
  rbShape.quadraticCurveTo( 0.735, -0.16,  0.745, -0.04);
  rbShape.lineTo( 0.745,  0.16);
  rbShape.closePath();
  const rbGeo = new THREE.ExtrudeGeometry(rbShape, {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 3,
    curveSegments: 16,
  });
  rbGeo.rotateX(Math.PI / 2);
  const rearBumper = addMesh(rbGeo, matCladding, rearGroup);
  rearBumper.position.set(0, 0.60, -1.565);

  [-1, 1].forEach((side) => {
    const refl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.024), matTailRed);
    refl.position.set(side * 0.52, 0.47, -1.766);
    refl.rotation.y = -side * 0.14;
    rearGroup.add(refl);

    const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 10), matTrimBlack);
    sensor.rotation.x = Math.PI / 2;
    sensor.position.set(side * 0.28, 0.46, -1.772);
    rearGroup.add(sensor);
  });

  // Silver rear faux skid-plate diffuser with 3 ribs
  const rearSkid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.078, 0.085), matSkidSilver);
  rearSkid.position.set(0, 0.305, -1.735);
  rearSkid.rotation.x = -0.18;
  rearGroup.add(rearSkid);
  [-0.22, 0, 0.22].forEach((rx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.080, 0.024), matSkidSilver);
    rib.position.set(rx, 0.305, -1.772);
    rib.rotation.x = -0.18;
    rearGroup.add(rib);
  });

  // ==========================================================================
  // 7. SUV BODY CLADDING, SCULPTED MIRRORS, DOOR HANDLES & ROOF ANTENNA
  // ==========================================================================
  const archShape = new THREE.Shape();
  const rOut = ARCH_R + 0.052;
  const rIn  = ARCH_R - 0.008;
  archShape.absarc(0, 0, rOut, -0.05, Math.PI + 0.05, false);
  archShape.absarc(0, 0, rIn,  Math.PI + 0.05, -0.05, true);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 22,
  });
  archGeo.translate(0, 0, -0.028);
  archGeo.rotateY(-Math.PI / 2);

  // Rounded aerodynamic wing mirror housing geometry
  const mirShape = new THREE.Shape();
  mirShape.moveTo(-0.065, -0.042);
  mirShape.quadraticCurveTo(0.068, -0.046, 0.074, 0.0);
  mirShape.quadraticCurveTo(0.068, 0.048, -0.065, 0.044);
  mirShape.quadraticCurveTo(-0.076, 0.0, -0.065, -0.042);
  const mirGeo = new THREE.ExtrudeGeometry(mirShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 14,
  });
  mirGeo.translate(0, 0, -0.028);

  [-1, 1].forEach((side) => {
    [Z_FRONT, Z_REAR].forEach((az) => {
      const flare = new THREE.Mesh(archGeo, matCladding);
      flare.position.set(side * 0.742, ARCH_CY, az);
      flare.castShadow = true;
      root.add(flare);
    });

    // Lower matte-black SUV rocker sill cladding
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.105, 1.72), matCladding);
    rocker.position.set(side * 0.740, 0.268, -0.035);
    rocker.castShadow = true;
    root.add(rocker);

    // Chunky matte-black side body door protector molding strip
    const doorGuard = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.086, 1.54), matCladding);
    doorGuard.position.set(side * 0.756, 0.455, -0.035);
    doorGuard.castShadow = true;
    root.add(doorGuard);

    // Door shut hairline seams
    [0.64, -0.14, -0.96].forEach((sz, idx) => {
      const h = idx === 2 ? 0.50 : 0.60;
      const y = idx === 2 ? 0.71 : 0.65;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, h, 0.008), matTrimBlack);
      seam.position.set(side * 0.755, y, sz);
      root.add(seam);
    });

    // 4 Exterior Pull-Type Door Handles with recessed black handle cup
    [0.02, -0.78].forEach((hz) => {
      const hCup = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.040, 0.132), matTrimBlack);
      hCup.position.set(side * 0.754, 0.855, hz);
      root.add(hCup);
      const hGrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.118), matBody);
      hGrip.position.set(side * 0.770, 0.855, hz);
      root.add(hGrip);
    });

    // Side fender amber turn-signal repeater
    const rep = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.052), matAmberLens);
    rep.position.set(side * 0.756, 0.775, 0.76);
    root.add(rep);

    // Rounded Sculpted Wing Mirrors (on stalk at A-pillar corner!)
    const mirGroup = new THREE.Group();
    mirGroup.position.set(side * 0.712, 0.995, 0.54);
    root.add(mirGroup);
    const baseTri = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.082, 0.095), matTrimBlack);
    baseTri.position.set(0, 0.02, 0.01);
    mirGroup.add(baseTri);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.044), matTrimBlack);
    stalk.position.set(side * 0.045, 0.012, 0);
    stalk.rotation.z = side * 0.24;
    mirGroup.add(stalk);
    const cap = new THREE.Mesh(mirGeo, matBody);
    cap.position.set(side * 0.118, 0.048, -0.01);
    if (side < 0) cap.rotation.y = Math.PI;
    cap.castShadow = true;
    mirGroup.add(cap);
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.072), matChrome);
    mirrorGlass.rotation.y = Math.PI;
    mirrorGlass.position.set(side * 0.118, 0.048, -0.054);
    mirGroup.add(mirrorGlass);

    // Subtle matte-black roof rain drip channels
    const roofStrip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 1.58), matTrimBlack);
    roofStrip.position.set(side * 0.53, 1.552, -0.44);
    root.add(roofStrip);
  });

  // Fuel filler door on left rear quarter panel (+X)
  const fuelFlap = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.125, 0.145), matTrimBlack);
  fuelFlap.position.set(0.752, 0.76, -1.10);
  root.add(fuelFlap);
  const fuelCap = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.114, 0.134), matBody);
  fuelCap.position.set(0.753, 0.76, -1.10);
  root.add(fuelCap);

  // Iconic Front-Center Tall Black SUV Roof Radio Antenna
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.028, 12), matTrimBlack);
  antBase.position.set(0, 1.548, 0.22);
  root.add(antBase);
  const antMast = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.007, 0.30, 8), matTrimBlack);
  antMast.position.set(0, 1.675, 0.145);
  antMast.rotation.x = -0.48;
  root.add(antMast);

  // ==========================================================================
  // 8. ULTRA-DETAILED 14" DUAL-TONE ALLOY WHEELS + SCULPTED TIRES + BRAKE ROTORS
  // ==========================================================================
  function makeTireGeometry() {
    const halfW = 0.084;
    const rRim = 0.184;
    const rOut = TIRE_R;
    const pts = [
      new THREE.Vector2(rRim, -halfW * 0.86),
      new THREE.Vector2(rRim + 0.032, -halfW * 0.98),
      new THREE.Vector2(rOut - 0.028, -halfW),
      new THREE.Vector2(rOut - 0.006, -halfW * 0.84),
      new THREE.Vector2(rOut, -halfW * 0.55),
      new THREE.Vector2(rOut,  halfW * 0.55),
      new THREE.Vector2(rOut - 0.006,  halfW * 0.84),
      new THREE.Vector2(rOut - 0.028,  halfW),
      new THREE.Vector2(rRim + 0.032,  halfW * 0.98),
      new THREE.Vector2(rRim,  halfW * 0.86),
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }
  const sharedTireGeo = makeTireGeometry();

  const wheels = [];
  function createWheel(isRightSide) {
    const wg = new THREE.Group();
    const outDir = isRightSide ? -1 : 1;

    const tire = new THREE.Mesh(sharedTireGeo, matRubber);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wg.add(tire);

    [-1, 1].forEach((s) => {
      const sw = new THREE.Mesh(new THREE.RingGeometry(0.184, 0.264, 28), matSidewall);
      sw.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      sw.position.x = s * 0.083;
      wg.add(sw);
    });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.184, 0.145, 28), matRimBlack);
    barrel.rotation.z = Math.PI / 2;
    wg.add(barrel);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.180, 0.011, 10, 28), matRimAlloy);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = outDir * 0.072;
    wg.add(lip);

    // Metallic brake rotor & caliper behind spokes
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.018, 22), matRotor);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = outDir * 0.012;
    wg.add(rotor);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.085, 0.052), matCaliper);
    caliper.position.set(outDir * 0.016, 0.035, 0.092);
    wg.add(caliper);

    // 5 Dual-Tone Split V-Spokes
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spokeGroup = new THREE.Group();
      spokeGroup.rotation.x = ang;
      wg.add(spokeGroup);

      const blackSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.145, 0.044), matRimBlack);
      blackSpoke.position.set(outDir * 0.056, 0.092, 0);
      spokeGroup.add(blackSpoke);

      [-0.014, 0.014].forEach((sz) => {
        const silverFace = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.138, 0.015), matRimAlloy);
        silverFace.position.set(outDir * 0.068, 0.095, sz * 1.15);
        silverFace.rotation.x = sz > 0 ? -0.11 : 0.11;
        spokeGroup.add(silverFace);
      });
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.036, 18), matRimBlack);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = outDir * 0.058;
    wg.add(hub);
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), matChrome);
    centerCap.rotation.z = Math.PI / 2;
    centerCap.position.x = outDir * 0.075;
    wg.add(centerCap);
    for (let j = 0; j < 4; j++) {
      const la = (j / 4) * Math.PI * 2 + Math.PI / 4;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), matChrome);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(outDir * 0.072, Math.cos(la) * 0.038, Math.sin(la) * 0.038);
      wg.add(lug);
    }
    return wg;
  }

  [
    [ TRACK_X, TIRE_R, Z_FRONT, false],
    [-TRACK_X, TIRE_R, Z_FRONT, true],
    [ TRACK_X, TIRE_R, Z_REAR,  false],
    [-TRACK_X, TIRE_R, Z_REAR,  true],
  ].forEach(([wx, wy, wz, isRight]) => {
    const w = createWheel(isRight);
    w.position.set(wx, wy, wz);
    root.add(w);
    wheels.push(w);
  });

  // ==========================================================================
  // 9. OPTIONAL NIGHT HEADLIGHT BEAMS
  // ==========================================================================
  function makeBeamConeTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, "rgba(255, 245, 200, 0.55)");
    g.addColorStop(0.4, "rgba(255, 240, 190, 0.16)");
    g.addColorStop(1.0, "rgba(255, 240, 190, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const matBeam = new THREE.MeshBasicMaterial({
    map: makeBeamConeTexture(),
    transparent: true,
    opacity: lightsOn ? 0.58 : 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGroup = new THREE.Group();
  [-0.54, 0.54].forEach((bx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.2, 20, 1, true), matBeam);
    cone.rotation.x = -Math.PI / 2 - 0.10;
    cone.position.set(bx, 0.66, 2.82);
    beamGroup.add(cone);
  });
  beamGroup.visible = lightsOn;
  root.add(beamGroup);

  function setBodyColor(hex) {
    matBody.color.setHex(hex);
  }
  function setLightsOn(on) {
    matHeadlightBulb.emissiveIntensity = on ? 2.0 : 0.10;
    matDRL.emissiveIntensity = on ? 1.85 : 0.18;
    matTailRed.emissiveIntensity = on ? 1.15 : 0.12;
    matAmberLens.emissiveIntensity = on ? 0.55 : 0.08;
    matBeam.opacity = on ? 0.58 : 0.0;
    beamGroup.visible = on;
  }

  return { group: root, setBodyColor, setLightsOn, wheels };
}
