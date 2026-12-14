import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as BS from './bodyShape.js';

export function rbox(parent, mat, w, h, d, r, x, y, z, opts = {}) {
  const geo = new RoundedBoxGeometry(w, h, d, opts.seg || 5, Math.min(r, w / 2, h / 2, d / 2));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rz) mesh.rotation.z = opts.rz;
  mesh.castShadow = opts.cast ?? false;
  mesh.receiveShadow = opts.receive ?? true;
  if (parent) parent.add(mesh);
  return mesh;
}

export function alignBoxY(mesh, from, to, depth = 0.07, width = 0.07) {
  const dir = to.clone().sub(from);
  const len = dir.length();
  mesh.scale.y = len;
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function makeCanvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function flatLabel(text, width, height, opts = {}) {
  const { color = 'rgba(239,232,218,0.72)', size = 44, weight = 600, spacing = 8, font = 'Arial' } = opts;
  const tex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "${font}", Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
    let x = (w - total) / 2;
    chars.forEach((ch, i) => { ctx.fillText(ch, x, h * 0.54); x += widths[i] + spacing; });
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 5;
  return mesh;
}

function iconTexture(draw) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    draw(ctx, w, h);
    ctx.restore();
  });
}

export function flatIcon(kind, size) {
  const draws = {
    power(ctx) {
      ctx.strokeStyle = '#f2eadc';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 12, 62, -Math.PI * 0.3, Math.PI * 1.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(0, 0); ctx.stroke();
    },
    hazard(ctx) {
      ctx.strokeStyle = '#ff5a4f';
      ctx.lineWidth = 16;
      ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(72, 56); ctx.lineTo(-72, 56); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#ff5a4f';
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(13, 20); ctx.lineTo(-13, 20); ctx.closePath(); ctx.fill();
    },
    lights(ctx) {
      ctx.strokeStyle = '#f2eadc';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-46, -40); ctx.quadraticCurveTo(-94, 0, -46, 40); ctx.stroke();
      ctx.beginPath(); ctx.arc(18, 0, 46, -Math.PI * 0.32, Math.PI * 0.32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(38, -38); ctx.lineTo(76, -58); ctx.moveTo(52, 0); ctx.lineTo(94, 0); ctx.moveTo(38, 38); ctx.lineTo(76, 58); ctx.stroke();
    },
    view(ctx) {
      ctx.strokeStyle = '#f2eadc';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-68, 20); ctx.quadraticCurveTo(0, -62, 68, 20); ctx.quadraticCurveTo(0, 74, -68, 20); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 14, 22, 0, Math.PI * 2); ctx.fillStyle = '#f2eadc'; ctx.fill();
    },
  };
  const tex = iconTexture(draws[kind] || draws.power);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 5;
  return mesh;
}

function makeSpeakerTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 8, c, c, c);
    g.addColorStop(0, '#3b3631');
    g.addColorStop(0.55, '#211f1d');
    g.addColorStop(1, '#0c0d0f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c, c, c, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,160,102,0.28)';
    ctx.lineWidth = 2;
    for (let r = 26; r < 122; r += 13) {
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
    }
    const hub = ctx.createRadialGradient(c - 10, c - 10, 2, c, c, 28);
    hub.addColorStop(0, '#c8a066');
    hub.addColorStop(0.5, '#6e5534');
    hub.addColorStop(1, '#1a1612');
    ctx.fillStyle = hub;
    ctx.beginPath(); ctx.arc(c, c, 24, 0, Math.PI * 2); ctx.fill();
  });
}

/* ---------------- Seats ---------------- */

export function buildSeat(materials, x, z, rear = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (!rear) {
    // cushion
    rbox(g, materials.leatherSand, 0.46, 0.115, 0.50, 0.05, 0, 0.455, -0.06, { rx: -0.05 });
    rbox(g, materials.alcantara, 0.30, 0.035, 0.42, 0.03, 0, 0.516, -0.055, { rx: -0.05 });
    rbox(g, materials.leatherSand, 0.085, 0.14, 0.47, 0.04, -0.195, 0.50, -0.055, { rz: -0.12 });
    rbox(g, materials.leatherSand, 0.085, 0.14, 0.47, 0.04, 0.195, 0.50, -0.055, { rz: 0.12 });
    rbox(g, materials.leatherSand, 0.39, 0.085, 0.11, 0.04, 0, 0.50, -0.30, { rx: 0.2 });
    // piping along cushion insert
    rbox(g, materials.stitching, 0.006, 0.008, 0.40, 0.003, -0.152, 0.535, -0.055, { seg: 2 });
    rbox(g, materials.stitching, 0.006, 0.008, 0.40, 0.003, 0.152, 0.535, -0.055, { seg: 2 });
    // backrest
    const back = new THREE.Group();
    back.position.set(0, 0.50, 0.225);
    back.rotation.x = 0.26;
    g.add(back);
    rbox(back, materials.leatherCharcoal, 0.47, 0.53, 0.10, 0.045, 0, 0.27, -0.015);
    rbox(back, materials.leatherSand, 0.49, 0.55, 0.075, 0.05, 0, 0.27, 0.035);
    rbox(back, materials.alcantara, 0.28, 0.42, 0.035, 0.028, 0, 0.27, 0.078);
    rbox(back, materials.leatherSand, 0.085, 0.45, 0.155, 0.04, -0.19, 0.255, 0.06, { rz: -0.13 });
    rbox(back, materials.leatherSand, 0.085, 0.45, 0.155, 0.04, 0.19, 0.255, 0.06, { rz: 0.13 });
    rbox(back, materials.leatherSand, 0.115, 0.17, 0.17, 0.045, -0.172, 0.485, 0.065, { rz: -0.18 });
    rbox(back, materials.leatherSand, 0.115, 0.17, 0.17, 0.045, 0.172, 0.485, 0.065, { rz: 0.18 });
    rbox(back, materials.stitching, 0.006, 0.38, 0.009, 0.003, -0.145, 0.27, 0.097, { seg: 2 });
    rbox(back, materials.stitching, 0.006, 0.38, 0.009, 0.003, 0.145, 0.27, 0.097, { seg: 2 });
    // headrest
    rbox(back, materials.leatherSand, 0.27, 0.18, 0.115, 0.05, 0, 0.625, 0.015);
    rbox(back, materials.alcantara, 0.125, 0.14, 0.035, 0.02, 0, 0.625, 0.07);
    rbox(back, materials.stitching, 0.006, 0.12, 0.008, 0.003, -0.072, 0.625, 0.08, { seg: 2 });
    rbox(back, materials.stitching, 0.006, 0.12, 0.008, 0.003, 0.072, 0.625, 0.08, { seg: 2 });
    // shell (rear-facing, glossy carbon)
    rbox(back, materials.carbon, 0.44, 0.60, 0.035, 0.04, 0, 0.29, -0.072);
  } else {
    rbox(g, materials.leatherSand, 0.40, 0.105, 0.42, 0.05, 0, 0.365, -0.04, { rx: -0.05 });
    rbox(g, materials.alcantara, 0.24, 0.03, 0.34, 0.025, 0, 0.412, -0.04, { rx: -0.05 });
    rbox(g, materials.leatherSand, 0.07, 0.12, 0.38, 0.035, -0.17, 0.40, -0.04, { rz: -0.12 });
    rbox(g, materials.leatherSand, 0.07, 0.12, 0.38, 0.035, 0.17, 0.40, -0.04, { rz: 0.12 });
    const back = new THREE.Group();
    back.position.set(0, 0.39, 0.17);
    back.rotation.x = 0.36;
    g.add(back);
    rbox(back, materials.leatherSand, 0.41, 0.43, 0.095, 0.045, 0, 0.22, 0);
    rbox(back, materials.alcantara, 0.24, 0.32, 0.032, 0.025, 0, 0.22, 0.052);
    rbox(back, materials.leatherSand, 0.07, 0.36, 0.14, 0.035, -0.17, 0.21, 0.035, { rz: -0.14 });
    rbox(back, materials.leatherSand, 0.07, 0.36, 0.14, 0.035, 0.17, 0.21, 0.035, { rz: 0.14 });
    rbox(back, materials.leatherSand, 0.22, 0.13, 0.09, 0.04, 0, 0.50, 0.015);
    rbox(back, materials.stitching, 0.005, 0.30, 0.008, 0.003, -0.128, 0.22, 0.068, { seg: 2 });
    rbox(back, materials.stitching, 0.005, 0.30, 0.008, 0.003, 0.128, 0.22, 0.068, { seg: 2 });
  }
  return g;
}

/* ---------------- Door cards ---------------- */

export function buildDoorCard(materials, side) {
  const sx = side < 0 ? -1 : 1;
  const g = new THREE.Group();
  // main inner door panel
  rbox(g, materials.alcantara, 0.06, 0.54, 1.24, 0.055, sx * 0.868, 0.60, -0.02);
  rbox(g, materials.leatherCharcoal, 0.085, 0.085, 1.20, 0.04, sx * 0.86, 0.855, -0.02);
  // ambient strip under top roll
  rbox(g, materials.ambient, 0.008, 0.008, 1.0, 0.003, sx * 0.816, 0.808, 0.0, { seg: 2 });
  // armrest
  rbox(g, materials.leatherSand, 0.10, 0.075, 0.78, 0.035, sx * 0.80, 0.655, 0.03);
  rbox(g, materials.walnut, 0.07, 0.02, 0.70, 0.01, sx * 0.795, 0.70, 0.02);
  rbox(g, materials.stitching, 0.008, 0.006, 0.68, 0.003, sx * 0.757, 0.66, 0.03, { seg: 2 });
  // recessed release handle + bronze lever
  rbox(g, materials.pianoBlack, 0.024, 0.07, 0.17, 0.03, sx * 0.834, 0.745, -0.17);
  const release = rbox(g, materials.bronzeBright, 0.03, 0.038, 0.10, 0.014, sx * 0.803, 0.75, -0.17, { seg: 4 });
  release.userData.action = 'door';
  release.userData.label = 'Driver door';
  // speaker
  const spMat = new THREE.MeshStandardMaterial({ map: makeSpeakerTexture(), metalness: 0.55, roughness: 0.42, envMapIntensity: 0.85 });
  const sp = new THREE.Mesh(new THREE.CircleGeometry(0.055, 40), spMat);
  sp.position.set(sx * 0.835, 0.47, -0.55);
  sp.rotation.y = sx * Math.PI / 2;
  g.add(sp);
  const spRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 8, 40), materials.bronze);
  spRing.position.set(sx * 0.827, 0.47, -0.55);
  spRing.rotation.y = Math.PI / 2;
  g.add(spRing);
  // window switches
  rbox(g, materials.bronze, 0.022, 0.014, 0.055, 0.006, sx * 0.775, 0.737, 0.09, { seg: 3 });
  rbox(g, materials.bronze, 0.022, 0.014, 0.055, 0.006, sx * 0.775, 0.737, 0.165, { seg: 3 });
  // seat memory buttons
  for (let i = 0; i < 3; i++) rbox(g, materials.interiorAlu, 0.018, 0.022, 0.045, 0.006, sx * 0.833, 0.59, 0.27 + i * 0.06, { seg: 3 });
  // leather pull loop
  rbox(g, materials.leatherSand, 0.05, 0.16, 0.035, 0.016, sx * 0.805, 0.59, -0.46);
  return g;
}

/* ---------------- Dashboard, console, floor, canopy ---------------- */

export function buildCabinShell(materials) {
  const g = new THREE.Group();

  // floor and tunnel
  rbox(g, materials.carpet, 1.64, 0.045, 2.05, 0.02, 0, 0.172, 0.24, { seg: 3 });
  rbox(g, materials.carpet, 0.36, 0.30, 1.9, 0.045, 0, 0.33, 0.2, { seg: 4 });
  // floor mats with subtle borders
  for (const sx of [-1, 1]) {
    rbox(g, materials.alcantara, 0.44, 0.012, 0.62, 0.01, sx * 0.36, 0.198, 0.02, { seg: 3 });
    rbox(g, materials.stitching, 0.006, 0.014, 0.56, 0.002, sx * 0.36 - 0.2, 0.202, 0.02, { seg: 2 });
    rbox(g, materials.stitching, 0.006, 0.014, 0.56, 0.002, sx * 0.36 + 0.2, 0.202, 0.02, { seg: 2 });
  }
  // front firewall and rear bulkhead
  rbox(g, materials.alcantara, 1.56, 0.54, 0.07, 0.03, 0, 0.45, -0.795);
  rbox(g, materials.alcantara, 1.56, 0.64, 0.075, 0.035, 0, 0.69, 1.115);
  rbox(g, materials.glossBlack, 1.36, 0.035, 0.44, 0.018, 0, 0.945, 1.30);
  // rear parcel shelf trim
  rbox(g, materials.leatherCharcoal, 1.30, 0.05, 0.14, 0.02, 0, 0.94, 1.11);

  // ----- Dashboard Horizon wing -----
  rbox(g, materials.leatherCharcoal, 1.72, 0.17, 0.42, 0.07, 0, 0.80, -0.635, { seg: 6 });
  rbox(g, materials.alcantara, 1.70, 0.04, 0.34, 0.03, 0, 0.892, -0.64, { seg: 5 });
  rbox(g, materials.walnut, 1.50, 0.058, 0.03, 0.014, 0, 0.782, -0.414, { seg: 4 });
  rbox(g, materials.bronzeBright, 1.56, 0.007, 0.014, 0.003, 0, 0.822, -0.407, { seg: 2 });
  rbox(g, materials.ambient, 1.42, 0.008, 0.008, 0.003, 0, 0.722, -0.432, { seg: 2 });
  // soft lower dash roll into footwell
  rbox(g, materials.leatherCharcoal, 1.60, 0.10, 0.30, 0.04, 0, 0.68, -0.57, { rx: 0.25 });
  // vents: thin dark slots on passenger side
  for (const vx of [0.34, 0.65]) {
    rbox(g, materials.pianoBlack, 0.17, 0.018, 0.012, 0.008, vx, 0.843, -0.415, { seg: 3 });
    rbox(g, materials.bronze, 0.055, 0.008, 0.016, 0.004, vx, 0.843, -0.409, { seg: 2 });
  }
  // centre vents below screen
  for (const vx of [-0.09, 0.09]) {
    rbox(g, materials.pianoBlack, 0.11, 0.02, 0.014, 0.009, vx, 0.746, -0.442, { seg: 3 });
  }
  // driver-side vent left of cluster
  rbox(g, materials.pianoBlack, 0.15, 0.06, 0.016, 0.012, -0.755, 0.845, -0.432, { seg: 3 });
  rbox(g, materials.bronze, 0.012, 0.06, 0.02, 0.004, -0.72, 0.845, -0.428, { seg: 2 });
  // head-up display recess
  rbox(g, materials.pianoBlack, 0.34, 0.012, 0.15, 0.006, -0.36, 0.915, -0.74, { seg: 3 });

  // ----- Centre console -----
  rbox(g, materials.leatherCharcoal, 0.28, 0.27, 0.98, 0.055, 0, 0.50, 0.05, { seg: 6 });
  rbox(g, materials.walnut, 0.235, 0.018, 0.86, 0.012, 0, 0.642, 0.09, { seg: 4 });
  rbox(g, materials.leatherSand, 0.05, 0.10, 0.86, 0.025, -0.142, 0.59, 0.05, { seg: 4 });
  rbox(g, materials.leatherSand, 0.05, 0.10, 0.86, 0.025, 0.142, 0.59, 0.05, { seg: 4 });
  // piano black switch panel
  rbox(g, materials.pianoBlack, 0.23, 0.014, 0.30, 0.018, 0, 0.66, -0.29, { seg: 4 });
  rbox(g, materials.bronzeBright, 0.215, 0.004, 0.006, 0.002, 0, 0.669, -0.437, { seg: 2 });
  // armrest
  rbox(g, materials.leatherSand, 0.24, 0.06, 0.38, 0.03, 0, 0.678, 0.24, { seg: 5 });
  rbox(g, materials.stitching, 0.235, 0.006, 0.005, 0.002, 0, 0.709, 0.14, { seg: 2 });
  rbox(g, materials.stitching, 0.235, 0.006, 0.005, 0.002, 0, 0.709, 0.34, { seg: 2 });
  // cupholders on walnut top
  for (const cx of [-0.055, 0.055]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 28), materials.pianoBlack);
    cup.position.set(cx, 0.655, 0.075);
    g.add(cup);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0045, 6, 30), materials.bronze);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.662, 0.075);
    g.add(ring);
  }
  // console storage lid seam
  rbox(g, materials.pianoBlack, 0.235, 0.006, 0.002, 0.001, 0, 0.708, -0.025, { seg: 2 });

  // ----- Pedals -----
  const pedalMat = materials.darkMetal;
  const pedals = [
    [-0.58, 0.29, -0.63, 0.075, 0.15],
    [-0.27, 0.295, -0.705, 0.075, 0.12],
    [-0.14, 0.265, -0.67, 0.055, 0.21],
  ];
  pedals.forEach(([px, py, pz, pw, ph]) => {
    const p = rbox(g, pedalMat, pw, ph, 0.022, 0.01, px, py, pz, { rx: -0.42, seg: 4 });
    for (let k = -1; k <= 1; k++) {
      rbox(g, materials.rubber, pw * 0.74, 0.012, 0.008, 0.004, px + k * 0.005, py + 0.01, pz + 0.014, { rx: -0.42, seg: 2 });
    }
    return p;
  });

  // ----- Headliner and pillars -----
  const bandL = new THREE.Mesh(BS.buildTopRibbonGeometry(-0.62, 1.08, 0.10, 0.66, -1, -0.036, 26, 8), materials.headliner);
  const bandR = new THREE.Mesh(BS.buildTopRibbonGeometry(-0.62, 1.08, 0.10, 0.66, 1, -0.036, 26, 8), materials.headliner);
  g.add(bandL, bandR);
  const frontHeader = new THREE.Mesh(BS.buildTopPatchGeometry(-0.63, -0.51, () => 0.66, -0.038, 8, 20), materials.headliner);
  const rearHeader = new THREE.Mesh(BS.buildTopPatchGeometry(0.95, 1.09, () => 0.66, -0.038, 8, 20), materials.headliner);
  g.add(frontHeader, rearHeader);
  // A-pillars
  for (const sx of [-1, 1]) {
    const geoA = new RoundedBoxGeometry(0.075, 1, 0.085, 5, 0.03);
    const aPillar = new THREE.Mesh(geoA, materials.headliner);
    alignBoxY(aPillar, new THREE.Vector3(sx * 0.77, 0.895, -0.79), new THREE.Vector3(sx * 0.805, 1.03, -0.52));
    g.add(aPillar);
    // sun visor
    const visor = rbox(g, materials.headliner, 0.32, 0.024, 0.14, 0.02, sx * 0.33, 1.062, -0.475, { rx: 0.32, seg: 4 });
    visor.castShadow = false;
  }
  // B-pillar interior trim where side glass meets roof (near z = .335)
  for (const sx of [-1, 1]) {
    const bPillar = rbox(g, materials.headliner, 0.045, 0.40, 0.07, 0.02, sx * 0.805, 0.93, 0.335, { rz: sx * 0.24, seg: 4 });
    bPillar.castShadow = false;
  }
  // rear-view mirror
  const mirrorHousing = rbox(g, materials.pianoBlack, 0.25, 0.072, 0.036, 0.028, 0, 1.005, -0.46, { rx: -0.12, seg: 5 });
  rbox(g, materials.chrome, 0.215, 0.052, 0.008, 0.012, 0, 1.004, -0.44, { rx: -0.12, seg: 4 });
  rbox(g, materials.pianoBlack, 0.035, 0.10, 0.03, 0.012, 0, 1.06, -0.49, { rx: 0.25, seg: 3 });

  return g;
}
