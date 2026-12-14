import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/* ---------------- Procedural studio environment (PMREM) ---------------- */

export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x020203);
  const disposables = [];
  const panel = (w, h, rgb, pos, rot = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide });
    mat.toneMapped = false;
    const geo = new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    env.add(m);
    disposables.push(geo, mat);
  };
  const orb = (r, rgb, pos) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) });
    mat.toneMapped = false;
    const geo = new THREE.SphereGeometry(r, 24, 16);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    env.add(m);
    disposables.push(geo, mat);
  };

  // Overhead softbox array — long clean highlights along hood and roof
  panel(13, 2.2, [12, 11.2, 9.8], [0, 8.5, -1], [Math.PI / 2, 0, 0]);
  panel(11, 0.5, [20, 18.5, 16], [-2.6, 8.2, 0], [Math.PI / 2, 0, 0]);
  panel(11, 0.5, [16, 15.5, 14.5], [2.9, 8.2, 0.5], [Math.PI / 2, 0, 0]);
  panel(0.32, 14, [26, 23, 19], [-4.4, 8.0, 0.5], [Math.PI / 2, 0, 0]);
  panel(0.3, 12, [12, 14, 18], [4.7, 8.1, -1], [Math.PI / 2, 0, 0]);

  // Side softboxes
  panel(6.5, 3.0, [5.8, 5.1, 4.2], [-9.5, 3.2, -1.5], [0, Math.PI / 2, 0]);
  panel(5.0, 2.2, [2.8, 3.7, 5.2], [9.8, 3.0, 2.4], [0, -Math.PI / 2, 0]);
  panel(4.6, 1.2, [9.0, 8.0, 6.4], [0, 2.5, -10.2], [0, 0, 0]);
  panel(3.6, 1.4, [3.4, 3.0, 2.5], [0, 2.2, 10.4], [0, Math.PI, 0]);

  // crisp specular hotspots
  orb(0.55, [45, 38, 28], [-6.5, 4.2, -5.5]);
  orb(0.38, [20, 26, 38], [6.5, 3.8, 5.5]);
  orb(0.26, [24, 20, 15], [-7.5, 1.2, 4.0]);

  // warm horizon band and dark floor
  const ringTex = canvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#020203');
    g.addColorStop(0.35, '#07070a');
    g.addColorStop(0.52, '#3a2b1c');
    g.addColorStop(0.56, '#d7a86a');
    g.addColorStop(0.6, '#5a3c22');
    g.addColorStop(0.72, '#100d0a');
    g.addColorStop(1.0, '#050505');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const ringGeo = new THREE.CylinderGeometry(16, 16, 9, 48, 1, true);
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, side: THREE.BackSide, color: new THREE.Color().setRGB(1.8, 1.8, 1.8) });
  ringMat.toneMapped = false;
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 2.6;
  env.add(ring);
  disposables.push(ringGeo, ringMat, ringTex);

  const floorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.03, 0.028, 0.025) });
  const floorGeo = new THREE.CircleGeometry(18, 40);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  env.add(floor);
  disposables.push(floorGeo, floorMat);

  const rt = pmrem.fromScene(env, 0.025, 0.1, 100);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return rt.texture;
}

/* ---------------- Drive environment (blue hour coast) ---------------- */

export function createDriveEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x02040a);
  const disposables = [];
  const panel = (w, h, rgb, pos, rot = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide });
    mat.toneMapped = false;
    const geo = new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    env.add(m);
    disposables.push(geo, mat);
  };
  // dusk sky gradient dome approximated with strips
  const skyTex = canvasTex(64, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#030712');
    g.addColorStop(0.3, '#0b1c3d');
    g.addColorStop(0.47, '#3a3d66');
    g.addColorStop(0.53, '#e28a55');
    g.addColorStop(0.56, '#7a3e2e');
    g.addColorStop(0.65, '#0b0e16');
    g.addColorStop(1, '#030405');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const domeGeo = new THREE.SphereGeometry(20, 48, 24);
  const domeMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, color: new THREE.Color().setRGB(2.4, 2.4, 2.4) });
  domeMat.toneMapped = false;
  env.add(new THREE.Mesh(domeGeo, domeMat));
  disposables.push(domeGeo, domeMat, skyTex);
  // low sunset glow ahead and warm street lights
  panel(12, 1.4, [16, 7.5, 3.2], [0, 2.2, -16], [0, 0, 0]);
  panel(8, 1.0, [12, 6.2, 3.4], [10, 3.2, 6], [0, -Math.PI / 2, 0]);
  panel(4, 6, [2.4, 3.8, 7.6], [0, 11, 2], [Math.PI / 2, 0, 0]);
  const lit = (rgb, pos, r = 0.3) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb) });
    mat.toneMapped = false;
    const geo = new THREE.SphereGeometry(r, 16, 12);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    env.add(m);
    disposables.push(geo, mat);
  };
  lit([28, 20, 10], [-8, 5, -6]);
  lit([24, 22, 18], [7, 5, -4]);
  lit([18, 18, 26], [0, 14, -10]);

  const rt = pmrem.fromScene(env, 0.03, 0.1, 100);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return rt.texture;
}

/* ---------------- Showroom ---------------- */

function makeWordmarkTexture() {
  return canvasTex(2048, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#d9c8aa';
    ctx.font = '500 150px "Helvetica Neue", Arial, sans-serif';
    const text = 'VESPER';
    const spacing = 86;
    const chars = [...text];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let x = (w - total) / 2;
    ctx.textBaseline = 'middle';
    chars.forEach((c, i) => { ctx.fillText(c, x, h * 0.54); x += widths[i] + spacing; });
  });
}

function makeFloorTexture() {
  return canvasTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7);
    g.addColorStop(0, '#343130');
    g.addColorStop(0.35, '#242221');
    g.addColorStop(0.7, '#181716');
    g.addColorStop(1, '#0c0c0c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // subtle stone mottling
    let seed = 17;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = rnd() * 26 + 4;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,240,220,0.018)' : 'rgba(0,0,0,0.05)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // fine grooves
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    for (let r = 90; r < 520; r += 48) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function makeGlowTexture(inner = 'rgba(255,220,170,0.9)', outer = 'rgba(255,200,140,0)') {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.32)'));
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeContactShadowTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.92)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.8, 'rgba(0,0,0,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, 0.5);
    ctx.translate(-w / 2, -h / 2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  });
}

export function buildShowroom(scene, renderer) {
  const group = new THREE.Group();
  group.name = 'showroom';
  scene.add(group);

  const heroDir = new THREE.Vector2(5.0, 6.3).normalize();
  const bgAngle = Math.atan2(heroDir.x, heroDir.y);
  const bgPos = (r) => new THREE.Vector3(Math.sin(bgAngle) * r, 0, Math.cos(bgAngle) * r);

  // --- walls: cylindrical room with warm gradient
  const wallCylGeo = new THREE.CylinderGeometry(17, 17, 11, 96, 1, true);
  const wallTex = canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#040405');
    g.addColorStop(0.45, '#09090b');
    g.addColorStop(0.72, '#151310');
    g.addColorStop(0.9, '#1d1915');
    g.addColorStop(1, '#0a0908');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // faint vertical rhythm
    for (let i = 0; i < 96; i++) {
      const x = (i / 96) * w;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.022)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, 0, 2, h);
    }
  });
  const wallMat = new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide, fog: true });
  const wall = new THREE.Mesh(wallCylGeo, wallMat);
  wall.position.y = 5.0;
  wall.name = 'wall';
  group.add(wall);

  // ceiling disc
  const ceilMat = new THREE.MeshBasicMaterial({ color: 0x040405 });
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(17.2, 64), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 10.45;
  ceil.name = 'ceil';
  group.add(ceil);

  // --- portal / halo monolith behind the car
  const portal = new THREE.Group();
  const pp = bgPos(11.2);
  portal.position.set(pp.x, 3.8, pp.z);
  portal.name = 'portal';
  portal.rotation.y = bgAngle;
  const portalDiscTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.52, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#1d1712');
    g.addColorStop(0.45, '#0f0d0b');
    g.addColorStop(1, '#070707');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(4.35, 96), new THREE.MeshBasicMaterial({ map: portalDiscTex }));
  portalDisc.position.z = -0.12;
  portal.add(portalDisc);
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.075, 12, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.7, 1.25, 0.78) }));
  portal.add(portalRing);
  const portalRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.025, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 0.38, 0.25) }));
  portal.add(portalRing2);
  group.add(portal);

  // warm backlight glow on the wall around portal
  const glowTex = makeGlowTexture('rgba(255,186,112,0.55)');
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 });
  const glow = new THREE.Sprite(glowMat);
  const gp = bgPos(12.1);
  glow.position.set(gp.x, 4.2, gp.z);
  glow.scale.set(16, 12, 1);
  glow.name = 'glow';
  group.add(glow);

  // VESPER wordmark high on the wall above the portal
  const wordTex = makeWordmarkTexture();
  const wordMat = new THREE.MeshBasicMaterial({ map: wordTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.82, fog: false });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.92), wordMat);
  const wp = bgPos(15.7);
  word.position.set(wp.x, 8.1, wp.z);
  word.rotation.y = bgAngle + Math.PI;
  word.name = 'word';
  group.add(word);

  // --- vertical bronze fins flanking the portal
  const finMat = new THREE.MeshStandardMaterial({ color: 0x35291c, metalness: 0.72, roughness: 0.4, envMapIntensity: 0.7 });
  const finGeo = new THREE.BoxGeometry(0.075, 7.6, 0.32);
  {
    const fins = new THREE.InstancedMesh(finGeo, finMat, 30);
    const d = new THREE.Object3D();
    let idx = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const a = bgAngle + side * (0.33 + i * 0.05);
        const r = 15.6;
        d.position.set(Math.sin(a) * r, 3.8, Math.cos(a) * r);
        d.rotation.set(0, a, 0);
        d.updateMatrix();
        fins.setMatrixAt(idx++, d.matrix);
      }
    }
    fins.instanceMatrix.needsUpdate = true;
    fins.frustumCulled = false;
    group.add(fins);
  }

  // --- perimeter columns and arch ribs for 360-degree richness
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x14110e, metalness: 0.55, roughness: 0.55, envMapIntensity: 0.5 });
  const ribGeo = new THREE.BoxGeometry(0.55, 10.4, 0.9);
  {
    const ribs = new THREE.InstancedMesh(ribGeo, ribMat, 12);
    const slitGeo = new THREE.BoxGeometry(0.03, 4.6, 0.03);
    const slitMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.4, 0.95, 0.55) });
    const slits = new THREE.InstancedMesh(slitGeo, slitMat, 12);
    const d = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const a = bgAngle + Math.PI * 0.35 + (i / 12) * Math.PI * 1.55;
      const r = 15.9;
      d.position.set(Math.sin(a) * r, 5.1, Math.cos(a) * r);
      d.rotation.set(0, a, 0);
      d.updateMatrix();
      ribs.setMatrixAt(i, d.matrix);
      const ra = a + 0.035;
      d.position.set(Math.sin(ra) * 15.45, 2.8, Math.cos(ra) * 15.45);
      d.rotation.set(0, 0, 0);
      d.updateMatrix();
      slits.setMatrixAt(i, d.matrix);
    }
    ribs.instanceMatrix.needsUpdate = true;
    slits.instanceMatrix.needsUpdate = true;
    ribs.frustumCulled = false;
    slits.frustumCulled = false;
    group.add(ribs, slits);
  }

  // --- ceiling light blades
  const bladeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(7.5, 6.8, 5.8) });
  const bladeGeo = new THREE.BoxGeometry(0.12, 0.04, 12);
  for (const x of [-3.4, 0, 3.4]) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(x, 9.9, -0.5);
    group.add(blade);
  }
  const crossGeo = new THREE.BoxGeometry(10, 0.04, 0.1);
  for (const z of [-4.6, 4.6]) {
    const blade = new THREE.Mesh(crossGeo, bladeMat);
    blade.position.set(0, 9.7, z);
    group.add(blade);
  }

  // --- reflective floor
  const reflector = new Reflector(new THREE.PlaneGeometry(34, 34), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x8a8682,
    multisample: 4,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.0;
  reflector.name = 'reflector';
  group.add(reflector);

  const floorTex = makeFloorTexture();
  const overlayMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0x9c968e,
    roughness: 0.36,
    metalness: 0.42,
    transparent: true,
    opacity: 0.6,
    envMapIntensity: 0.55,
    depthWrite: false,
  });
  const overlay = new THREE.Mesh(new THREE.CircleGeometry(15.2, 96), overlayMat);
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.y = 0.002;
  overlay.receiveShadow = true;
  overlay.renderOrder = 1;
  overlay.name = 'overlay';
  group.add(overlay);

  // --- flush turntable rings
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.6, 1.95, 1.2) });
  const outerGlow = new THREE.Mesh(new THREE.RingGeometry(3.34, 3.375, 128), ringMat);
  outerGlow.rotation.x = -Math.PI / 2;
  outerGlow.position.y = 0.006;
  outerGlow.userData.tag = 'ring';
  group.add(outerGlow);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb58a51, metalness: 1, roughness: 0.28, envMapIntensity: 1.1 });
  for (const [r0, r1] of [[3.46, 3.5], [3.52, 3.535], [4.5, 4.52]]) {
    const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 128), brassMat);
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.007;
    r.receiveShadow = true;
    r.userData.tag = 'ring';
    group.add(r);
  }
  const darkInlay = new THREE.Mesh(new THREE.RingGeometry(2.72, 2.745, 128), new THREE.MeshBasicMaterial({ color: 0x181614 }));
  darkInlay.rotation.x = -Math.PI / 2;
  darkInlay.position.y = 0.007;
  group.add(darkInlay);

  // glowing wedges around turntable edge
  for (let k = 0; k < 4; k++) {
    const a = bgAngle + Math.PI / 4 + k * Math.PI / 2;
    const marker = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.63, 16, 1, a - 0.09, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.8, 1.3, 0.75) }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.008;
    group.add(marker);
  }

  // --- contact shadow blobs
  const contactTex = makeContactShadowTexture();
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.82 });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 3.7), contactMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, 0.012, 0.05);
  blob.renderOrder = 2;
  blob.name = 'blob';
  group.add(blob);

  // --- drifting dust motes
  const dustCount = 120;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffdfb6,
    size: 0.025,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.name = 'dust';
  group.add(dust);

  // --- floor-level environment glow (adds warm tails under the car)
  const floorGlowMat = new THREE.MeshBasicMaterial({ map: makeGlowTexture('rgba(255,180,105,0.2)'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(15, 9), floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(bgPos(1).x * 1.5, 0.016, bgPos(1).z * 1.5);
  floorGlow.renderOrder = 2;
  floorGlow.name = 'floorGlow';
  group.add(floorGlow);

  const bgColor = new THREE.Color(0x070708);

  return {
    group,
    reflector,
    overlay,
    dust,
    portal,
    bgColor,
    heroDir,
    update(t, camera) {
      dust.rotation.y = t * 0.008;
      const p = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        p.array[i * 3 + 1] += Math.sin(t * 0.25 + i * 1.7) * 0.0006;
      }
      p.needsUpdate = true;
      // parallax the wordmark very slightly? keep steady.
    },
  };
}

/* ---------------- Lights ---------------- */

export function setupShowroomLights(scene) {
  const lights = {};
  const hemi = new THREE.HemisphereLight(0x9aa8c4, 0x20170f, 0.42);
  scene.add(hemi);
  lights.hemi = hemi;

  const key = new THREE.DirectionalLight(0xfff0dc, 3.0);
  key.position.set(-4.8, 8.4, -5.4);
  key.target.position.set(0, 0.5, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5.2;
  key.shadow.camera.right = 5.2;
  key.shadow.camera.top = 5.2;
  key.shadow.camera.bottom = -5.2;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 22;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 3;
  scene.add(key, key.target);
  lights.key = key;

  const rim = new THREE.SpotLight(0xb9d0ff, 520, 34, 0.62, 0.85, 2);
  rim.position.set(5.6, 6.0, 5.6);
  rim.target.position.set(0, 0.6, 0.1);
  scene.add(rim, rim.target);
  lights.rim = rim;

  const warmKick = new THREE.SpotLight(0xffc38b, 330, 26, 0.55, 0.9, 2);
  warmKick.position.set(6.4, 2.8, -3.2);
  warmKick.target.position.set(0, 0.55, 0);
  scene.add(warmKick, warmKick.target);
  lights.warmKick = warmKick;

  const fill = new THREE.DirectionalLight(0x9fb9ff, 0.55);
  fill.position.set(4.5, 3.2, -6.2);
  fill.target.position.set(0, 0.5, 0);
  scene.add(fill, fill.target);
  lights.fill = fill;

  const frontWarm = new THREE.PointLight(0xffb46e, 26, 12, 2);
  frontWarm.position.set(-2.5, 0.5, -4.6);
  scene.add(frontWarm);
  lights.frontWarm = frontWarm;

  return lights;
}
