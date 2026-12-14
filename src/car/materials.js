import * as THREE from 'three';

export const PAINTS = [
  {
    id: 'blu',
    name: 'Blu Abisso',
    hex: '#0e3a6b',
    metalness: 0.62,
    roughness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.45,
  },
  {
    id: 'nero',
    name: 'Nero Eclissi',
    hex: '#0d0e11',
    metalness: 0.68,
    roughness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.55,
  },
  {
    id: 'argento',
    name: 'Argento Lunare',
    hex: '#b8bdc4',
    metalness: 0.88,
    roughness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.3,
  },
  {
    id: 'bianco',
    name: 'Bianco Gesso',
    hex: '#eee9de',
    metalness: 0.2,
    roughness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    envMapIntensity: 1.05,
  },
];

export const MODE_THEMES = {
  Comfort: { accent: 0xd8b477, ambient: 0xffc98a, strip: '#e6c288', cluster: '#e9d9b8' },
  Sport: { accent: 0xff6a3d, ambient: 0xff5a36, strip: '#ff7448', cluster: '#ffd9c8' },
  Track: { accent: 0xff3344, ambient: 0xff2638, strip: '#ff4050', cluster: '#ffe3e0' },
  Range: { accent: 0x6fe3b0, ambient: 0x4fe0a2, strip: '#7ce7b8', cluster: '#d9f5e6' },
};


function makeWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#6b4528');
  g.addColorStop(0.5, '#55351d');
  g.addColorStop(1, '#694326');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 150; i++) {
    const y0 = rnd() * 512;
    ctx.strokeStyle = rnd() > 0.45 ? `rgba(36,20,9,${0.16 + rnd() * 0.34})` : `rgba(170,118,68,${0.1 + rnd() * 0.2})`;
    ctx.lineWidth = 0.6 + rnd() * 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    for (let x = 0; x <= 532; x += 38) {
      const y = y0 + Math.sin(x * 0.017 + i * 1.7) * (5 + rnd() * 8) + Math.sin(x * 0.05 + i) * 2;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let k = 0; k < 5; k++) {
    const cx = 40 + rnd() * 430, cy = 40 + rnd() * 430;
    for (let r = 3; r < 24; r += 4) {
      ctx.strokeStyle = `rgba(40,22,10,${0.28 - r * 0.008})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.8, r * 0.7, 0.3, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function createMaterials() {
  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(PAINTS[0].hex),
    metalness: PAINTS[0].metalness,
    roughness: PAINTS[0].roughness,
    clearcoat: PAINTS[0].clearcoat,
    clearcoatRoughness: PAINTS[0].clearcoatRoughness,
    envMapIntensity: PAINTS[0].envMapIntensity,
    side: THREE.FrontSide,
  });

  const carbon = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c0e,
    metalness: 0.45,
    roughness: 0.34,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
  });

  const glossBlack = new THREE.MeshPhysicalMaterial({
    color: 0x050608,
    metalness: 0.55,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.45,
  });

  const satinBlack = new THREE.MeshStandardMaterial({
    color: 0x0c0d0f,
    metalness: 0.25,
    roughness: 0.62,
    envMapIntensity: 0.8,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x0a0a0b,
    metalness: 0.0,
    roughness: 0.88,
    envMapIntensity: 0.45,
  });

  const rubberSide = new THREE.MeshStandardMaterial({
    color: 0x111214,
    metalness: 0.0,
    roughness: 0.78,
    envMapIntensity: 0.55,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xd9dde2,
    metalness: 1.0,
    roughness: 0.1,
    envMapIntensity: 1.5,
  });

  const bronze = new THREE.MeshStandardMaterial({
    color: 0xb48a52,
    metalness: 1.0,
    roughness: 0.3,
    envMapIntensity: 1.2,
  });

  const bronzeBright = new THREE.MeshStandardMaterial({
    color: 0xd8ae6a,
    metalness: 1.0,
    roughness: 0.2,
    envMapIntensity: 1.4,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x24262a,
    metalness: 0.9,
    roughness: 0.34,
    envMapIntensity: 1.0,
  });

  const rimFace = new THREE.MeshStandardMaterial({
    color: 0xb7bcc3,
    metalness: 1.0,
    roughness: 0.2,
    envMapIntensity: 1.25,
  });

  const rimDark = new THREE.MeshStandardMaterial({
    color: 0x2a2c31,
    metalness: 0.92,
    roughness: 0.3,
    envMapIntensity: 1.05,
  });

  const brakeDisc = new THREE.MeshStandardMaterial({
    color: 0x777b80,
    metalness: 0.9,
    roughness: 0.42,
    envMapIntensity: 0.9,
  });

  const caliper = new THREE.MeshPhysicalMaterial({
    color: 0xa3161b,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.15,
  });

  const glassTop = new THREE.MeshPhysicalMaterial({
    color: 0x0a131b,
    metalness: 0.0,
    roughness: 0.035,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 2.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const glassSide = new THREE.MeshPhysicalMaterial({
    color: 0x0a131b,
    metalness: 0.0,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.7,
    envMapIntensity: 2.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const glassBlack = new THREE.MeshPhysicalMaterial({
    color: 0x030405,
    metalness: 0.4,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.3,
  });

  const lensDark = new THREE.MeshPhysicalMaterial({
    color: 0x0a0c10,
    metalness: 0.55,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.5,
  });

  const drl = new THREE.MeshStandardMaterial({
    color: 0x252a31,
    emissive: new THREE.Color(0xdcebff),
    emissiveIntensity: 0.0,
    roughness: 0.35,
    metalness: 0.1,
    toneMapped: true,
  });

  const headlamp = new THREE.MeshStandardMaterial({
    color: 0x1d2128,
    emissive: new THREE.Color(0xeaf2ff),
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.2,
  });

  const tail = new THREE.MeshStandardMaterial({
    color: 0x3a0708,
    emissive: new THREE.Color(0xff1b1f),
    emissiveIntensity: 0.0,
    roughness: 0.3,
    metalness: 0.1,
  });

  const indicator = new THREE.MeshStandardMaterial({
    color: 0x3d2404,
    emissive: new THREE.Color(0xff9a1f),
    emissiveIntensity: 0.0,
    roughness: 0.3,
    metalness: 0.1,
  });

  const reverseLight = new THREE.MeshStandardMaterial({
    color: 0x2c2c2c,
    emissive: new THREE.Color(0xf2f5ff),
    emissiveIntensity: 0.0,
    roughness: 0.3,
    metalness: 0.1,
  });

  const reflector = new THREE.MeshStandardMaterial({
    color: 0x7a0a0b,
    metalness: 0.4,
    roughness: 0.3,
    emissive: 0x3a0405,
    emissiveIntensity: 0.35,
  });

  // Cabin materials — Sabbia theme
  const leatherSand = new THREE.MeshStandardMaterial({
    color: 0xbfa67f,
    metalness: 0.0,
    roughness: 0.64,
    envMapIntensity: 0.85,
  });
  const leatherSandDark = new THREE.MeshStandardMaterial({
    color: 0x8d7454,
    metalness: 0.0,
    roughness: 0.68,
    envMapIntensity: 0.8,
  });
  const leatherCharcoal = new THREE.MeshStandardMaterial({
    color: 0x2a2b2e,
    metalness: 0.0,
    roughness: 0.58,
    envMapIntensity: 0.75,
  });
  const alcantara = new THREE.MeshStandardMaterial({
    color: 0x24262a,
    metalness: 0.0,
    roughness: 0.94,
    envMapIntensity: 0.45,
  });
  const headliner = new THREE.MeshStandardMaterial({
    color: 0x28292c,
    metalness: 0.0,
    roughness: 0.95,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  const walnut = new THREE.MeshPhysicalMaterial({
    map: makeWoodTexture(),
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.48,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.85,
  });
  const carpet = new THREE.MeshStandardMaterial({
    color: 0x1e1e21,
    metalness: 0.0,
    roughness: 1.0,
    envMapIntensity: 0.3,
  });
  const interiorAlu = new THREE.MeshStandardMaterial({
    color: 0x34363a,
    metalness: 0.85,
    roughness: 0.36,
    envMapIntensity: 0.9,
  });
  const pianoBlack = new THREE.MeshPhysicalMaterial({
    color: 0x060708,
    metalness: 0.35,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.2,
  });
  const screenFrame = new THREE.MeshStandardMaterial({
    color: 0x040405,
    metalness: 0.4,
    roughness: 0.32,
  });
  const steeringLeather = new THREE.MeshStandardMaterial({
    color: 0x161718,
    metalness: 0.0,
    roughness: 0.62,
    envMapIntensity: 0.7,
  });
  const stitching = new THREE.MeshStandardMaterial({
    color: 0xc9a36a,
    metalness: 0.1,
    roughness: 0.6,
  });
  const ambient = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xe6c288).multiplyScalar(1.8),
    toneMapped: true,
  });
  const ambientSoft = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xe6c288).multiplyScalar(0.7),
    toneMapped: true,
    transparent: true,
    opacity: 0.6,
  });

  return {
    paint,
    carbon,
    glossBlack,
    satinBlack,
    rubber,
    rubberSide,
    chrome,
    bronze,
    bronzeBright,
    darkMetal,
    rimFace,
    rimDark,
    brakeDisc,
    caliper,
    glassTop,
    glassSide,
    glassBlack,
    lensDark,
    drl,
    headlamp,
    tail,
    indicator,
    reverseLight,
    reflector,
    leatherSand,
    leatherSandDark,
    leatherCharcoal,
    alcantara,
    headliner,
    walnut,
    carpet,
    interiorAlu,
    pianoBlack,
    screenFrame,
    steeringLeather,
    stitching,
    ambient,
    ambientSoft,
  };
}

export function applyPaint(materials, paintSpec) {
  const m = materials.paint;
  m.color.set(paintSpec.hex);
  m.metalness = paintSpec.metalness;
  m.roughness = paintSpec.roughness;
  m.clearcoat = paintSpec.clearcoat;
  m.clearcoatRoughness = paintSpec.clearcoatRoughness;
  m.envMapIntensity = paintSpec.envMapIntensity;
  m.needsUpdate = true;
}
