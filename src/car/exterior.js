import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as BS from './bodyShape.js';

function makeCanvasTexture(w, h, draw) {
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

function drawSpacedText(ctx, text, cx, cy, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, cy);
    x += widths[i] + spacing;
  });
}

function makeWordmarkPlane(text, opts = {}) {
  const { width = 0.8, height = 0.09, color = '#d7d1c4', weight = 500, font = 'Arial', spacing = 26, canvasW = 1024, canvasH = 128 } = opts;
  const tex = makeCanvasTexture(canvasW, canvasH, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(h * 0.62)}px "${font}", "Helvetica Neue", Arial, sans-serif`;
    drawSpacedText(ctx, text, w / 2, h * 0.52, spacing);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.renderOrder = 6;
  return mesh;
}

function makeBrakeDiscTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 30, c, c, c);
    g.addColorStop(0, '#8e9297');
    g.addColorStop(0.55, '#70757a');
    g.addColorStop(0.86, '#5c6065');
    g.addColorStop(1, '#3c3f43');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,24,0.4)';
    ctx.lineWidth = 2;
    for (let r = 120; r < 240; r += 34) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let ring = 0; ring < 2; ring++) {
      const rr = 168 + ring * 46;
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * Math.PI * 2 + ring * 0.08;
        ctx.fillStyle = '#1b1d20';
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(30,32,35,0.5)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 150, c + Math.sin(a) * 150);
      ctx.lineTo(c + Math.cos(a + 0.2) * 245, c + Math.sin(a + 0.2) * 245);
      ctx.stroke();
    }
    const hub = ctx.createRadialGradient(c, c, 4, c, c, 86);
    hub.addColorStop(0, '#3a3c40');
    hub.addColorStop(1, '#191b1e');
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(c, c, 86, 0, Math.PI * 2);
    ctx.fill();
  });
}

function makeCenterCapTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const c = w / 2;
    ctx.fillStyle = '#0c0d0f';
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b98f55';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(c, c, c - 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e0b878';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(74, 88);
    ctx.lineTo(128, 176);
    ctx.lineTo(182, 88);
    ctx.stroke();
  });
}

function buildWheel(materials, { radius, width, rimRadius, sideSign }) {
  const root = new THREE.Group();
  const wheel = new THREE.Group();
  root.add(wheel);
  const spinner = new THREE.Group();
  wheel.add(spinner);
  const hw = width / 2;
  const outerLipX = hw - 0.018;

  // Tyre
  const prof2d = [
    [rimRadius - 0.006, -hw * 0.86],
    [rimRadius + 0.012, -hw * 0.97],
    [rimRadius + 0.042, -hw * 0.95],
    [radius - 0.05, -hw * 0.84],
    [radius - 0.018, -hw * 0.65],
    [radius - 0.004, -hw * 0.4],
    [radius, 0],
    [radius - 0.004, hw * 0.4],
    [radius - 0.018, hw * 0.65],
    [radius - 0.05, hw * 0.84],
    [rimRadius + 0.042, hw * 0.95],
    [rimRadius + 0.012, hw * 0.97],
    [rimRadius - 0.006, hw * 0.86],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tyreGeo = new THREE.LatheGeometry(prof2d, 64);
  tyreGeo.rotateZ(-Math.PI / 2);
  const tyre = new THREE.Mesh(tyreGeo, materials.rubber);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  spinner.add(tyre);

  // Sidewall detail rings
  const sideRingGeo = new THREE.TorusGeometry(rimRadius + 0.052, 0.0045, 6, 64);
  sideRingGeo.rotateY(Math.PI / 2);
  for (const sx of [1, -1]) {
    const ring = new THREE.Mesh(sideRingGeo, materials.rubberSide);
    ring.position.x = sx * hw * 0.915;
    spinner.add(ring);
  }

  // Barrel
  const barrelMat = materials.rimDark.clone();
  barrelMat.side = THREE.DoubleSide;
  const barrelGeo = new THREE.CylinderGeometry(rimRadius - 0.002, rimRadius - 0.002, width * 0.8, 48, 1, true);
  barrelGeo.rotateZ(-Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, barrelMat);
  barrel.position.x = -0.004;
  spinner.add(barrel);

  // Rim lips
  const lipGeo = new THREE.TorusGeometry(rimRadius - 0.002, 0.011, 10, 72);
  lipGeo.rotateY(Math.PI / 2);
  const lipOuter = new THREE.Mesh(lipGeo, materials.rimFace);
  lipOuter.position.x = outerLipX;
  spinner.add(lipOuter);
  const lipInner = new THREE.Mesh(lipGeo, materials.rimDark);
  lipInner.position.x = -outerLipX;
  spinner.add(lipInner);

  // Brake disc
  const discTex = makeBrakeDiscTexture();
  const discMat = new THREE.MeshStandardMaterial({ map: discTex, metalness: 0.82, roughness: 0.38, envMapIntensity: 0.95 });
  const discFace = new THREE.Mesh(new THREE.CircleGeometry(rimRadius * 0.74, 48), discMat);
  discFace.rotation.y = Math.PI / 2;
  discFace.position.x = outerLipX - 0.083;
  spinner.add(discFace);
  const discEdge = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius * 0.74, rimRadius * 0.74, 0.026, 48), materials.brakeDisc);
  discEdge.rotation.z = Math.PI / 2;
  discEdge.position.x = outerLipX - 0.096;
  spinner.add(discEdge);

  // Spokes — ten swept turbine blades
  const spokeShape = new THREE.Shape();
  const sb = [
    [-0.014, 0.045], [0.015, 0.045], [0.021, 0.125], [0.038, 0.2], [0.064, rimRadius + 0.004],
    [0.047, rimRadius + 0.004], [0.019, 0.205], [-0.004, 0.128],
  ];
  spokeShape.moveTo(sb[0][0], sb[0][1]);
  for (let i = 1; i < sb.length; i++) spokeShape.lineTo(sb[i][0], sb[i][1]);
  spokeShape.closePath();
  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 4,
  });
  spokeGeo.rotateY(Math.PI / 2);
  const spokeCount = 10;
  const instDummy = new THREE.Object3D();
  const spokes = new THREE.InstancedMesh(spokeGeo, materials.rimFace, spokeCount);
  for (let k = 0; k < spokeCount; k++) {
    instDummy.position.set(outerLipX - 0.034, 0, 0);
    instDummy.rotation.set((k / spokeCount) * Math.PI * 2, 0, 0);
    instDummy.updateMatrix();
    spokes.setMatrixAt(k, instDummy.matrix);
  }
  spokes.instanceMatrix.needsUpdate = true;
  spokes.castShadow = false;
  spokes.frustumCulled = false;
  spinner.add(spokes);
  // slim secondary spokes for richness
  const slimShape = new THREE.Shape();
  const ss = [[-0.006, 0.07], [0.004, 0.07], [0.013, 0.2], [0.027, rimRadius - 0.008], [0.018, rimRadius - 0.008], [0.002, 0.2]];
  slimShape.moveTo(ss[0][0], ss[0][1]);
  for (let i = 1; i < ss.length; i++) slimShape.lineTo(ss[i][0], ss[i][1]);
  slimShape.closePath();
  const slimGeo = new THREE.ExtrudeGeometry(slimShape, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1 });
  slimGeo.rotateY(Math.PI / 2);
  const slimSpokes = new THREE.InstancedMesh(slimGeo, materials.rimDark, spokeCount);
  for (let k = 0; k < spokeCount; k++) {
    instDummy.position.set(outerLipX - 0.03, 0, 0);
    instDummy.rotation.set(((k + 0.5) / spokeCount) * Math.PI * 2, 0, 0);
    instDummy.updateMatrix();
    slimSpokes.setMatrixAt(k, instDummy.matrix);
  }
  slimSpokes.instanceMatrix.needsUpdate = true;
  slimSpokes.frustumCulled = false;
  spinner.add(slimSpokes);

  // Hub + centre cap
  const hubGeo = new THREE.CylinderGeometry(0.082, 0.09, 0.05, 40);
  hubGeo.rotateZ(-Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, materials.rimDark);
  hub.position.x = outerLipX - 0.055;
  spinner.add(hub);
  const capTex = makeCenterCapTexture();
  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(0.052, 40),
    new THREE.MeshBasicMaterial({ map: capTex, toneMapped: true }),
  );
  cap.rotation.y = Math.PI / 2;
  cap.position.x = outerLipX - 0.026;
  spinner.add(cap);
  const boltGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.014, 6);
  boltGeo.rotateZ(Math.PI / 2);
  const bolts = new THREE.InstancedMesh(boltGeo, materials.chrome, 5);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    instDummy.position.set(outerLipX - 0.027, Math.sin(a) * 0.073, Math.cos(a) * 0.073);
    instDummy.rotation.set(0, 0, 0);
    instDummy.updateMatrix();
    bolts.setMatrixAt(k, instDummy.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  bolts.frustumCulled = false;
  spinner.add(bolts);

  // Brake caliper (static relative to wheel root)
  const calGroup = new THREE.Group();
  calGroup.rotation.x = 0.62;
  const caliperGeo = new RoundedBoxGeometry(0.07, 0.095, 0.18, 5, 0.032);
  const caliper = new THREE.Mesh(caliperGeo, materials.caliper);
  caliper.position.set(outerLipX - 0.108, 0.168, 0.0);
  caliper.castShadow = false;
  calGroup.add(caliper);
  const calAccent = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.022, 0.09, 3, 0.006), materials.darkMetal);
  calAccent.position.set(outerLipX - 0.07, 0.168, 0.0);
  calGroup.add(calAccent);
  wheel.add(calGroup);

  if (sideSign < 0) root.rotation.y = Math.PI;
  root.userData.spinner = spinner;
  root.userData.spinSign = sideSign < 0 ? 1 : -1;
  return root;
}

function buildMirror(materials) {
  const g = new THREE.Group();
  // built around +X (right side); caller mirrors for left
  const arm = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.024, 0.06, 4, 0.01), materials.carbon);
  arm.position.set(0.935, 0.905, -0.6);
  arm.rotation.z = 0.12;
  g.add(arm);
  const pod = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.078, 0.105, 6, 0.036), materials.paint);
  pod.position.set(1.03, 0.935, -0.595);
  pod.scale.set(1, 0.92, 1);
  pod.castShadow = true;
  g.add(pod);
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.175, 0.036, 0.115, 4, 0.015), materials.carbon);
  base.position.set(1.03, 0.9, -0.592);
  g.add(base);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.052, 0.006, 4, 0.01), materials.chrome);
  glass.position.set(1.03, 0.936, -0.539);
  g.add(glass);
  const ind = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.008, 0.01, 3, 0.004), materials.bronzeBright);
  ind.position.set(1.065, 0.91, -0.552);
  g.add(ind);
  return g;
}

function buildVStripe(materials, side) {
  const N = 28;
  const upper = [];
  const lower = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = side * (0.056 + t * 0.52);
    const y = 0.478 + 0.098 * t + 0.0045 * Math.sin(Math.PI * t);
    const w = 0.011 + 0.0105 * t;
    upper.push([x, y + w / 2]);
    lower.push([x, y - w / 2]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(upper[0][0], upper[0][1]);
  for (let i = 1; i < upper.length; i++) shape.lineTo(upper[i][0], upper[i][1]);
  for (let i = lower.length - 1; i >= 0; i--) shape.lineTo(lower[i][0], lower[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 2 });
  const mesh = new THREE.Mesh(geo, materials.drl);
  mesh.position.z = -2.423;
  return mesh;
}

function buildRearLightBar(materials) {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.019, 0.014, 4, 0.009), materials.tail);
  bar.position.set(0, 0.858, 2.412);
  g.add(bar);
  // tapered ends
  for (const sx of [-1, 1]) {
    const end = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.015, 0.012, 3, 0.007), materials.tail);
    end.position.set(sx * 0.635, 0.862, 2.398);
    end.rotation.y = sx * 0.55;
    g.add(end);
    const tip = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.014, 0.012, 3, 0.007), materials.tail);
    tip.position.set(sx * 0.722, 0.873, 2.36);
    tip.rotation.y = sx * 1.05;
    g.add(tip);
  }
  return g;
}

export function buildCar(materials) {
  const car = new THREE.Group();
  const carBody = new THREE.Group();
  car.add(carBody);

  const { zs, doorStartIdx, doorEndIdx } = BS.makeZStations();
  const zDoorF = zs[doorStartIdx];
  const zDoorR = zs[doorEndIdx];

  // ---------- Painted body shell ----------
  const bodyGeo = BS.buildBodyGeometry(zs, doorStartIdx, doorEndIdx);
  const bodyMesh = new THREE.Mesh(bodyGeo, materials.paint);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  carBody.add(bodyMesh);

  // ---------- Glass canopy ----------
  const borderEdge = (z) => Math.max(0.08, BS.prof.topGlassEdge(z) - 0.028);
  const topBorder = new THREE.Mesh(
    BS.buildTopPatchGeometry(-0.825, 1.725, borderEdge, 0.0032, 90, 30, 0),
    materials.glassBlack,
  );
  carBody.add(topBorder);
  const topGlass = new THREE.Mesh(
    BS.buildTopPatchGeometry(-0.802, 1.70, (z) => BS.prof.topGlassEdge(z), 0.0072, 100, 32),
    materials.glassTop,
  );
  topGlass.renderOrder = 4;
  carBody.add(topGlass);

  // ---------- Driver door (left side) ----------
  const door = new THREE.Group();
  door.position.copy(BS.HINGE);
  car.add(door);
  const doorSkin = new THREE.Mesh(BS.buildDoorSkinGeometry(zDoorF, zDoorR, 38), materials.paint);
  doorSkin.castShadow = true;
  doorSkin.receiveShadow = true;
  door.add(doorSkin);

  // side glass (front + rear quarter) plus seals and B-pillar
  const winZ0 = zDoorF + 0.07;
  const winZ1 = zDoorR - 0.055;
  const pillarZ0 = 0.305;
  const pillarZ1 = 0.36;
  const tMin = 0.026;
  const tMax = 0.5;
  const seal = (z0, z1, t0, t1) => {
    const m = new THREE.Mesh(BS.buildDoorRibbonGeometry(z0, z1, t0, t1, 0.0055), materials.glassBlack);
    door.add(m);
  };
  seal(winZ0 - 0.018, winZ1 + 0.018, tMin - 0.016, tMax + 0.01);
  seal(pillarZ0, pillarZ1, tMin, tMax + 0.01);
  const glassFront = new THREE.Mesh(BS.buildDoorGlassGeometry(winZ0, pillarZ0, tMin, tMax, 0.0105, 28, 12), materials.glassSide);
  glassFront.renderOrder = 4;
  door.add(glassFront);
  const glassRear = new THREE.Mesh(BS.buildDoorGlassGeometry(pillarZ1, winZ1, tMin + 0.015, tMax, 0.0105, 20, 12), materials.glassSide);
  glassRear.renderOrder = 4;
  door.add(glassRear);
  // black gloss B-pillar finisher
  const bPillar = new THREE.Mesh(BS.buildDoorRibbonGeometry(pillarZ0, pillarZ1, tMin - 0.002, tMax + 0.002, 0.0085), materials.glassBlack);
  door.add(bPillar);

  // ---------- Passenger-side glazing (fixed) ----------
  {
    const rz0 = -0.71, rz1 = 0.675;
    const rb0 = BS.buildTopRibbonGeometry(rz0 - 0.018, rz1 + 0.018, tMin - 0.016, tMax + 0.01, 1, 0.0055, 30, 10);
    const rb1 = BS.buildTopRibbonGeometry(pillarZ0, pillarZ1, tMin, tMax + 0.01, 1, 0.0055, 8, 10);
    carBody.add(new THREE.Mesh(rb0, materials.glassBlack));
    carBody.add(new THREE.Mesh(rb1, materials.glassBlack));
    const gfR = new THREE.Mesh(BS.buildTopRibbonGeometry(rz0, pillarZ0, tMin, tMax, 1, 0.0105, 26, 12), materials.glassSide);
    gfR.renderOrder = 4;
    const grR = new THREE.Mesh(BS.buildTopRibbonGeometry(pillarZ1, rz1, tMin + 0.015, tMax, 1, 0.0105, 20, 12), materials.glassSide);
    grR.renderOrder = 4;
    carBody.add(gfR, grR);
    const bpR = new THREE.Mesh(BS.buildTopRibbonGeometry(pillarZ0, pillarZ1, tMin - 0.002, tMax + 0.002, 1, 0.0085, 8, 10), materials.glassBlack);
    carBody.add(bpR);
  }

  // ---------- Panel gaps and shut lines ----------
  {
    const addSeam = (pts, radius = 0.0045) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const seam = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, pts.length * 3), radius, 5, false), materials.glossBlack);
      seam.castShadow = false;
      carBody.add(seam);
    };
    for (const side of [-1, 1]) {
      for (const ze of [zDoorF, zDoorR]) {
        const half = BS.halfRingAt(ze);
        const pts = [];
        for (let m = 8; m <= 20; m++) {
          const x = side * half[m][0], y = half[m][1];
          const out = new THREE.Vector3(x, y - 0.55, 0).normalize().multiplyScalar(0.008);
          pts.push(new THREE.Vector3(x + out.x, y + out.y, ze));
        }
        addSeam(pts);
      }
      const topPts = [];
      for (let i = 0; i <= 18; i++) {
        const z = zDoorF + ((zDoorR - zDoorF) * i) / 18;
        topPts.push(BS.topPoint(z, 0.5, side, 0.0105));
      }
      addSeam(topPts, 0.004);
      const hoodPts = [];
      for (let i = 0; i <= 16; i++) {
        const z = -2.14 + ((1.31) * i) / 16;
        hoodPts.push(BS.topPoint(z, 0.165, side, 0.008));
      }
      addSeam(hoodPts, 0.0042);
    }
  }

  // ---------- Mirrors ----------
  const mirrorR = buildMirror(materials);
  car.add(mirrorR);
  const mirrorL = buildMirror(materials);
  mirrorL.scale.x = -1;
  mirrorL.position.copy(BS.HINGE).multiplyScalar(-1);
  door.add(mirrorL);

  // ---------- Hood / nose details ----------
  // dark brow behind light blade
  const brow = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.135, 0.03, 5, 0.03), materials.glossBlack);
  brow.position.set(0, 0.535, -2.396);
  carBody.add(brow);
  carBody.add(buildVStripe(materials, 1));
  carBody.add(buildVStripe(materials, -1));
  // front indicators + additive light halos (bloomless glow)
  const makeGlowSprite = (color, sx, sy, opacity = 0.8) => {
    const tex = makeCanvasTexture(256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.42)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false });
    const s = new THREE.Sprite(m);
    s.scale.set(sx, sy, 1);
    return s;
  };
  const glowFrontL = makeGlowSprite(0xdcebff, 0.85, 0.42, 0.0);
  glowFrontL.position.set(-0.33, 0.527, -2.438);
  const glowFrontR = makeGlowSprite(0xdcebff, 0.85, 0.42, 0.0);
  glowFrontR.position.set(0.33, 0.527, -2.438);
  carBody.add(glowFrontL, glowFrontR);
  for (const sx of [-1, 1]) {
    const ind = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.016, 0.008, 3, 0.006), materials.indicator);
    ind.position.set(sx * 0.615, 0.588, -2.39);
    ind.rotation.z = sx * -0.3;
    carBody.add(ind);
  }

  // front badge
  const makeBadge = (scale = 1) => {
    const g = new THREE.Group();
    const armGeo = new RoundedBoxGeometry(0.011, 0.06, 0.008, 3, 0.004);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, materials.bronzeBright);
      arm.position.set(sx * 0.014, 0.002, 0);
      arm.rotation.z = sx * -0.5;
      g.add(arm);
    }
    const bar = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.006, 0.008, 3, 0.0025), materials.bronzeBright);
    bar.position.set(0, -0.015, 0.002);
    g.add(bar);
    g.scale.setScalar(scale);
    return g;
  };
  const frontBadge = makeBadge(1.0);
  frontBadge.position.set(0, 0.54, -2.418);
  carBody.add(frontBadge);

  // headlamp pods
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.056, 0.028, 4, 0.022), materials.lensDark);
    pod.position.set(sx * 0.475, 0.513, -2.408);
    pod.rotation.z = sx * 0.17;
    carBody.add(pod);
    for (const dx of [-0.036, 0.036]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 24), materials.headlamp);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx * (0.475 + dx), 0.513 + sx * 0 - 0.0, -2.422);
      lens.rotation.z = sx * 0.17;
      carBody.add(lens);
    }
  }

  // lower intake
  const intake = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.118, 0.035, 5, 0.045), materials.glossBlack);
  intake.position.set(0, 0.33, -2.402);
  carBody.add(intake);
  for (const x of [-0.3, 0, 0.3]) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.1, 0.03, 3, 0.006), materials.carbon);
    fin.position.set(x, 0.328, -2.417);
    carBody.add(fin);
  }
  // side corner air blades
  for (const sx of [-1, 1]) {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.135, 0.07, 4, 0.014), materials.carbon);
    blade.position.set(sx * 0.6, 0.335, -2.402);
    blade.rotation.y = sx * 0.35;
    carBody.add(blade);
    const accent = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.105, 0.02, 3, 0.005), materials.bronze);
    accent.position.set(sx * 0.585, 0.335, -2.43);
    accent.rotation.y = sx * 0.35;
    carBody.add(accent);
  }

  // front splitter
  const splitter = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.022, 0.16, 4, 0.012), materials.carbon);
  splitter.position.set(0, 0.192, -2.39);
  splitter.castShadow = true;
  carBody.add(splitter);
  for (const sx of [-1, 1]) {
    const endplate = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.075, 0.16, 3, 0.01), materials.carbon);
    endplate.position.set(sx * 0.795, 0.218, -2.375);
    carBody.add(endplate);
  }

  // ---------- Rear details ----------
  const rearPanel = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.1, 0.036, 5, 0.03), materials.glossBlack);
  rearPanel.position.set(0, 0.858, 2.394);
  carBody.add(rearPanel);
  carBody.add(buildRearLightBar(materials));
  const rearWord = makeWordmarkPlane('VESPER', { width: 0.8, height: 0.075, spacing: 36, color: '#dcd5c6' });
  rearWord.position.set(0, 0.782, 2.418);
  carBody.add(rearWord);
  const glowTail = makeGlowSprite(0xff2a1e, 2.3, 0.62, 0.0);
  glowTail.position.set(0, 0.858, 2.46);
  carBody.add(glowTail);
  for (const sx of [-1, 1]) {
    const ind = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.02, 0.012, 3, 0.008), materials.indicator);
    ind.position.set(sx * 0.56, 0.9, 2.395);
    carBody.add(ind);
  }

  // lower diffuser
  const diffuser = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.2, 0.09, 5, 0.04), materials.carbon);
  diffuser.position.set(0, 0.32, 2.385);
  carBody.add(diffuser);
  for (let k = -2; k <= 2; k++) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.165, 0.13, 3, 0.009), materials.glossBlack);
    fin.position.set(k * 0.24, 0.27, 2.447);
    carBody.add(fin);
  }
  for (const sx of [-1, 1]) {
    const refl = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.11, 0.018, 3, 0.008), materials.reflector);
    refl.position.set(sx * 0.635, 0.46, 2.401);
    carBody.add(refl);
    const rev = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.012, 0.012, 3, 0.005), materials.reverseLight);
    rev.position.set(sx * 0.47, 0.585, 2.407);
    carBody.add(rev);
  }

  // Active rear spoiler
  const spoiler = new THREE.Group();
  spoiler.position.set(0, 0.998, 2.16);
  const airfoilShape = new THREE.Shape();
  airfoilShape.moveTo(-0.075, 0.0);
  airfoilShape.quadraticCurveTo(-0.055, -0.016, 0.02, -0.012);
  airfoilShape.quadraticCurveTo(0.065, -0.008, 0.085, 0.006);
  airfoilShape.quadraticCurveTo(0.04, 0.004, 0.0, 0.012);
  airfoilShape.quadraticCurveTo(-0.04, 0.012, -0.075, 0.0);
  const wingGeo = new THREE.ExtrudeGeometry(airfoilShape, { depth: 1.42, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 });
  wingGeo.rotateY(Math.PI / 2);
  wingGeo.translate(-0.71, 0, 0.0);
  const wing = new THREE.Mesh(wingGeo, materials.carbon);
  wing.position.y = 0.03;
  wing.castShadow = true;
  spoiler.add(wing);
  for (const sx of [-1, 1]) {
    const endPlate = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.055, 0.15, 3, 0.008), materials.carbon);
    endPlate.position.set(sx * 0.712, 0.028, 0.0);
    spoiler.add(endPlate);
    const strut = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.085, 0.05, 3, 0.008), materials.darkMetal);
    strut.position.set(sx * 0.42, -0.035, 0.01);
    strut.rotation.x = -0.18;
    spoiler.add(strut);
  }
  carBody.add(spoiler);

  // shark fin antenna
  const finAnt = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.055, 0.16, 4, 0.02), materials.glossBlack);
  finAnt.position.set(0, 1.126, 0.96);
  finAnt.rotation.x = 0.22;
  carBody.add(finAnt);

  // ---------- Side details ----------
  for (const sx of [-1, 1]) {
    // sill blade
    const sill = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.075, 2.04, 4, 0.014), materials.carbon);
    sill.position.set(sx * 0.94, 0.19, 0.035);
    carBody.add(sill);
    // front fender vent
    const vent = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.25, 0.055, 4, 0.022), materials.glossBlack);
    vent.position.set(sx * 0.955, 0.56, -0.93);
    vent.rotation.z = sx * 0.13;
    carBody.add(vent);
    const ventAccent = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.16, 0.012, 3, 0.005), materials.bronze);
    ventAccent.position.set(sx * 0.971, 0.56, -0.93);
    ventAccent.rotation.z = sx * 0.13;
    carBody.add(ventAccent);
  }

  // door handle (left, moves with door)
  {
    const hz = 0.52;
    const hy = 0.795;
    const hx = BS.sampleHalfSide(hz, hy) - 0.008;
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.024, 0.18, 4, 0.011), materials.carbon);
    handle.position.set(hx, hy, hz).sub(BS.HINGE);
    door.add(handle);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.008, 0.13, 3, 0.004), materials.bronzeBright);
    grip.position.set(hx - 0.012, hy, hz).sub(BS.HINGE);
    door.add(grip);
  }
  // right door handle (static)
  {
    const hz = 0.52;
    const hy = 0.795;
    const hx = -BS.sampleHalfSide(hz, hy) + 0.008;
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.024, 0.18, 4, 0.011), materials.carbon);
    handle.position.set(hx, hy, hz);
    carBody.add(handle);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.008, 0.13, 3, 0.004), materials.bronzeBright);
    grip.position.set(hx + 0.012, hy, hz);
    carBody.add(grip);
  }
  // charge port, left rear quarter
  {
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.012, 32), materials.glossBlack);
    port.rotation.z = Math.PI / 2;
    port.position.set(-0.998, 0.79, 1.16);
    carBody.add(port);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.006, 8, 40), materials.bronze);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-1.006, 0.79, 1.16);
    carBody.add(ring);
    const led = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.008, 0.036, 2, 0.003), materials.bronzeBright);
    led.position.set(-1.011, 0.79, 1.16);
    carBody.add(led);
  }

  // ---------- Wheels ----------
  const wheels = [];
  const wheelDefs = [
    { z: BS.FRONT_AXLE_Z, x: BS.FRONT_WHEEL_X, y: BS.FRONT_WHEEL_Y, radius: BS.FRONT_TYRE_R, width: 0.275, rimRadius: 0.286, front: true, left: true },
    { z: BS.FRONT_AXLE_Z, x: BS.FRONT_WHEEL_X, y: BS.FRONT_WHEEL_Y, radius: BS.FRONT_TYRE_R, width: 0.275, rimRadius: 0.286, front: true, left: false },
    { z: BS.REAR_AXLE_Z, x: BS.REAR_WHEEL_X, y: BS.REAR_WHEEL_Y, radius: BS.REAR_TYRE_R, width: 0.32, rimRadius: 0.292, front: false, left: true },
    { z: BS.REAR_AXLE_Z, x: BS.REAR_WHEEL_X, y: BS.REAR_WHEEL_Y, radius: BS.REAR_TYRE_R, width: 0.32, rimRadius: 0.292, front: false, left: false },
  ];
  for (const def of wheelDefs) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(def.left ? -def.x : def.x, def.y, def.z);
    const wheelRoot = buildWheel(materials, { radius: def.radius, width: def.width, rimRadius: def.rimRadius, sideSign: def.left ? -1 : 1 });
    steerPivot.add(wheelRoot);
    car.add(steerPivot);
    const w = {
      pivot: steerPivot,
      root: wheelRoot,
      spinner: wheelRoot.userData.spinner,
      spinSign: wheelRoot.userData.spinSign,
      front: def.front,
      left: def.left,
    };
    wheels.push(w);
  }

  // subtle dark inner wheel-well liners (static)
  for (const sx of [-1, 1]) {
    for (const [z, y, r] of [[BS.FRONT_AXLE_Z, BS.FRONT_WHEEL_Y, BS.FRONT_ARCH_R], [BS.REAR_AXLE_Z, BS.REAR_WHEEL_Y, BS.REAR_ARCH_R]]) {
      const linerMat = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide });
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.015, r - 0.015, 0.3, 32, 1, true, 0, Math.PI), linerMat);
      liner.rotation.z = Math.PI / 2;
      liner.rotation.y = sx < 0 ? Math.PI : 0;
      liner.position.set(sx * 0.71, y, z);
      liner.scale.set(1, 0.42, 1);
      // simple dark liner half-disc tucked behind wheel
      const plate = new THREE.Mesh(new THREE.CircleGeometry(r - 0.02, 36), linerMat);
      plate.rotation.y = sx * Math.PI / 2;
      plate.position.set(sx * 0.665, y + 0.02, z);
      car.add(plate);
    }
  }

  return {
    car,
    carBody,
    bodyMesh,
    door,
    doorSkin,
    topGlass,
    glassFront,
    glassRear,
    mirrorL,
    mirrorR,
    wheels,
    spoiler,
    materials,
    glow: { frontL: glowFrontL, frontR: glowFrontR, tail: glowTail },
    zDoorF,
    zDoorR,
    dimensions: { zFront: BS.Z_FRONT, zRear: BS.Z_REAR },
  };
}
