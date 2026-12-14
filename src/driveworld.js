import * as THREE from 'three';
import { createDriveEnvironment } from './world.js';

const ROAD_CX = -2.05;
const ROAD_W = 10.2;
const ROAD_LEN = 600;
const TILE_LEN = 24;
const LAMP_SPAN = 36 * 6;

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.aniso || 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

function makeRoadTexture() {
  const t = canvasTex(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#1a1c21';
    ctx.fillRect(0, 0, w, h);
    // asphalt grain
    let seed = 113;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 5200; i++) {
      const g = 24 + Math.floor(rnd() * 30);
      ctx.fillStyle = `rgba(${g},${g + 1},${g + 3},${0.22 + rnd() * 0.3})`;
      const s = 1 + Math.floor(rnd() * 2.2);
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
    // tyre wear bands in each lane
    const band = (x, ww) => {
      const g = ctx.createLinearGradient(x - ww, 0, x + ww, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(6,7,9,0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - ww, 0, ww * 2, h);
    };
    band(170, 44); band(342, 44); // right lane (world +x) is u ~0.6-0.8? bands on both lanes
    band(72, 36); band(210, 36);
    // edge lines at local x = +-4.1
    const pxPerM = w / ROAD_W;
    const edgeL = (ROAD_W / 2 - 4.1) * pxPerM;
    const edgeR = (ROAD_W / 2 + 4.1) * pxPerM;
    ctx.fillStyle = 'rgba(238,233,220,0.86)';
    ctx.fillRect(edgeL - 3, 0, 6, h);
    ctx.fillRect(edgeR - 3, 0, 6, h);
    // centre dashes: 3 m on, 9 m off, 2 per 24 m tile
    const dashH = (3 / TILE_LEN) * h;
    ctx.fillStyle = 'rgba(240,234,220,0.82)';
    ctx.fillRect(w / 2 - 3.2, 0, 6.4, dashH);
    ctx.fillRect(w / 2 - 3.2, h / 2, 6.4, dashH);
    // subtle cracks
    ctx.strokeStyle = 'rgba(8,9,12,0.32)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      let x = rnd() * w, y = rnd() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 46; y += rnd() * 26; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }, { repeat: [1, ROAD_LEN / TILE_LEN] });
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeOceanTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#071827');
    g.addColorStop(0.5, '#0d2b43');
    g.addColorStop(1, '#164160');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    let seed = 31;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(${170 + Math.floor(rnd() * 50)},${200 + Math.floor(rnd() * 35)},225,${0.05 + rnd() * 0.18})`;
      ctx.lineWidth = 1 + rnd() * 2.4;
      const x = rnd() * w, y = rnd() * h, len = 14 + rnd() * 54;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * 0.5, y + 2, x + len, y); ctx.stroke();
    }
  }, { repeat: [3, 14] });
}

function makeGlowTexture(inner, mid, outer) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.35, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeSkyTexture() {
  return canvasTex(64, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#050d20');
    g.addColorStop(0.25, '#0c1c40');
    g.addColorStop(0.4, '#233868');
    g.addColorStop(0.47, '#5b5d90');
    g.addColorStop(0.5, '#c47e86');
    g.addColorStop(0.515, '#f2a267');
    g.addColorStop(0.535, '#b36a58');
    g.addColorStop(0.56, '#3a2f45');
    g.addColorStop(0.62, '#121a2a');
    g.addColorStop(1.0, '#05080f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // horizon haze
    const hz = ctx.createLinearGradient(0, h * 0.46, 0, h * 0.56);
    hz.addColorStop(0, 'rgba(255,180,120,0)');
    hz.addColorStop(0.5, 'rgba(255,196,140,0.45)');
    hz.addColorStop(1, 'rgba(255,160,100,0)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, h * 0.46, w, h * 0.1);
  });
}

function makeRidgeGeometry(baseX, z0, z1, steps, baseH, amp, freq, phase) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= steps; i++) {
    const z = z0 + ((z1 - z0) * i) / steps;
    const h = baseH + Math.sin(i * freq + phase) * amp + Math.sin(i * freq * 2.3 + phase * 1.7) * amp * 0.42 + Math.sin(i * freq * 4.7) * amp * 0.16;
    pos.push(baseX, -1.5, z);
    pos.push(baseX + Math.sin(i * 0.6 + phase) * 4.5, Math.max(1, h), z);
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
    idx.push(a, c, d, a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createDriveWorld(scene, renderer) {
  const group = new THREE.Group();
  group.name = 'driveWorld';
  group.visible = false;
  scene.add(group);

  const env = createDriveEnvironment(renderer);
  const glowTex = makeGlowTexture('rgba(255,214,160,0.95)', 'rgba(255,170,96,0.34)', 'rgba(255,150,80,0)');
  const poolTex = makeGlowTexture('rgba(255,196,130,0.5)', 'rgba(255,170,100,0.18)', 'rgba(255,160,90,0)');

  // sky
  const skyTex = makeSkyTexture();
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 28), skyMat);
  sky.renderOrder = -20;
  group.add(sky);

  // stars
  {
    const N = 420;
    const pos = new Float32Array(N * 3);
    let seed = 77;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const az = rnd() * Math.PI * 2;
      const el = 0.12 + rnd() * 1.25;
      const r = 360;
      pos[i * 3] = Math.cos(az) * Math.cos(el) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const stars = new THREE.Points(g, m);
    stars.renderOrder = -19;
    group.add(stars);
  }

  // ground
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x10151d, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.35 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 760), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-20, -0.035, 0);
  ground.receiveShadow = true;
  group.add(ground);

  // ocean on the left
  const oceanTex = makeOceanTexture();
  const oceanMat = new THREE.MeshStandardMaterial({ map: oceanTex, color: 0x9cc0e0, roughness: 0.24, metalness: 0.55, envMapIntensity: 1.2 });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(300, 760), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-158, -1.15, 0);
  group.add(ocean);

  // road
  const roadTex = makeRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.76, metalness: 0.06, envMapIntensity: 0.45 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_LEN), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(ROAD_CX, 0.0, -180);
  road.receiveShadow = true;
  group.add(road);
  // soft shoulders
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.3 });
  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(1.3, ROAD_LEN), shoulderMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(ROAD_CX + sx * (ROAD_W / 2 + 0.62), -0.012, -180);
    group.add(shoulder);
  }

  // guardrails
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa1aa, metalness: 0.92, roughness: 0.32, envMapIntensity: 1.2 });
  const rails = [];
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, ROAD_LEN), railMat);
    const x = sx < 0 ? ROAD_CX - 4.45 : ROAD_CX + 4.45;
    rail.position.set(x, 0.62, -180);
    group.add(rail);
    rails.push(rail);
  }
  // guardrail posts (instanced, wrapped in z)
  const postCount = 40;
  const postGeo = new THREE.BoxGeometry(0.075, 0.72, 0.075);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x30343b, metalness: 0.8, roughness: 0.45, envMapIntensity: 0.8 });
  const postMesh = new THREE.InstancedMesh(postGeo, postMat, postCount);
  postMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  group.add(postMesh);

  // distant headlands on the right
  const backdrop = new THREE.Group();
  group.add(backdrop);
  const hillMatNear = new THREE.MeshStandardMaterial({ color: 0x111824, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.35, side: THREE.DoubleSide });
  const hillMatFar = new THREE.MeshStandardMaterial({ color: 0x182134, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.35, side: THREE.DoubleSide });
  const ridgeNear = new THREE.Mesh(makeRidgeGeometry(34, -380, 110, 34, 7.5, 5.2, 0.72, 0.4), hillMatNear);
  const ridgeFar = new THREE.Mesh(makeRidgeGeometry(86, -420, 130, 30, 20, 10.5, 0.52, 1.6), hillMatFar);
  backdrop.add(ridgeNear, ridgeFar);
  // cliff base / sea wall along the right edge
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x0f1520, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.3 });
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 620), cliffMat);
  cliff.position.set(11.5, 0.65, -170);
  backdrop.add(cliff);

  // distant city lights on the hills
  {
    const N = 240;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    let seed = 521;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      pos[i * 3] = 46 + rnd() * 96;
      pos[i * 3 + 1] = 2 + rnd() * 24;
      pos[i * 3 + 2] = -380 + rnd() * 470;
      const warm = rnd();
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.62 + warm * 0.26;
      col[i * 3 + 2] = 0.3 + warm * 0.32;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: 1.1, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const lights = new THREE.Points(g, m);
    backdrop.add(lights);
  }
  // a soft low sun / afterglow behind the headland (far ahead-left)
  const horizonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb27c, transparent: true, opacity: 0.52, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  horizonGlow.position.set(-36, 8, -360);
  horizonGlow.scale.set(118, 42, 1);
  backdrop.add(horizonGlow);

  // street lamps
  const lamps = [];
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false, fog: false });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.85, roughness: 0.4, envMapIntensity: 0.9 });
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1; // +1 = right side, -1 = left side
    const g = new THREE.Group();
    const poleX = side > 0 ? ROAD_CX + 5.55 : ROAD_CX - 5.55;
    const armEndX = side > 0 ? ROAD_CX + 3.0 : ROAD_CX - 3.0;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 8.4, 10), poleMat);
    pole.position.set(poleX, 4.2, 0);
    g.add(pole);
    const armLen = Math.abs(armEndX - poleX);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.075, 0.075), poleMat);
    arm.position.set((poleX + armEndX) / 2, 8.36, 0);
    g.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.085, 0.2), lampHeadMat);
    head.position.set(armEndX, 8.3, 0);
    g.add(head);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd4a0, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    glow.position.set(armEndX, 8.22, 0.05);
    glow.scale.set(5.2, 5.2, 1);
    g.add(glow);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 18), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(armEndX - side * 0.4, 0.025, 0);
    g.add(pool);
    group.add(g);
    lamps.push({ group: g, base: i * 36, side });
  }

  // lights
  const hemi = new THREE.HemisphereLight(0x7d94c9, 0x1b1822, 1.25);
  group.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb27a, 2.4);
  sun.position.set(-18, 9, -60);
  sun.target.position.set(0, 0.5, 0);
  group.add(sun, sun.target);
  const cool = new THREE.DirectionalLight(0x7aa2ff, 1.05);
  cool.position.set(8, 20, 28);
  cool.target.position.set(0, 0.5, 0);
  group.add(cool, cool.target);

  // ground contact shadow under the car (parented externally)
  const contactTex = makeGlowTexture('rgba(0,0,0,0.9)', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)');
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.8, depthWrite: false });
  const carShadow = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 3.8), contactMat);
  carShadow.rotation.x = -Math.PI / 2;
  carShadow.position.set(0, 0.03, 0.05);
  carShadow.renderOrder = 3;
  carShadow.visible = false;

  const fogColor = new THREE.Color(0x27324d);
  const wrap = (v, span) => ((v % span) + span) % span;

  return {
    group,
    env,
    carShadow,
    fogColor,
    update(dt, time, x, z, yaw, speedKmh) {
      // world follows the car; road stays fixed in x, scrolls in z via texture
      group.position.x = 0;
      sky.position.set(x, 0, z);
      ground.position.set(x * 0.4 - 20, -0.035, z - 150);
      ocean.position.set(-158, -1.15, z - 150);
      road.position.set(ROAD_CX, 0, z - 160);
      roadTex.offset.y = wrap(-z / TILE_LEN, 1);
      oceanTex.offset.x = (time * 0.006) % 1;
      oceanTex.offset.y = (-z / 80) % 1;
      for (const r of rails) r.position.z = z - 160;
      // posts
      let k = 0;
      for (let s = 0; s < 2; s++) {
        const px = s === 0 ? ROAD_CX + 4.48 : ROAD_CX - 4.48;
        for (let i = 0; i < postCount / 2; i++) {
          const base = i * 8;
          const rel = -wrap(z - base + 40, 160) + 40; // ahead negative, behind positive
          dummy.position.set(px, 0.34, z + rel);
          dummy.updateMatrix();
          postMesh.setMatrixAt(k++, dummy.matrix);
        }
      }
      postMesh.instanceMatrix.needsUpdate = true;

      // lamps wrap around the car
      for (const l of lamps) {
        const rel = -wrap(z - l.base + 150, LAMP_SPAN) + 150; // [-186, +30)
        l.group.position.set(0, 0, z + rel);
      }
      backdrop.position.set(0, 0, z);

      // drive lights follow the car
      sun.position.set(x - 16, 10, z - 55);
      sun.target.position.set(x, 0.4, z - 4);
      cool.position.set(x + 8, 20, z + 26);
      cool.target.position.set(x, 0.5, z - 2);
      sky.position.set(x, -2, z);
    },
  };
}
