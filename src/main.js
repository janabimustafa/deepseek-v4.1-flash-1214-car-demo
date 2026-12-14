import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials, PAINTS, MODE_THEMES, applyPaint } from './car/materials.js';
import { buildCar } from './car/exterior.js';
import { buildInterior } from './car/interior.js';
import { TRACKS } from './car/display-theme.js';
import { createStudioEnvironment, buildShowroom, setupShowroomLights } from './world.js';
import { createDriveWorld } from './driveworld.js';
import { createUI } from './ui.js';
import { VehicleDynamics } from './dynamics.js';
import { createVesperAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const EYE = new THREE.Vector3(-0.36, 1.08, 0.08);
const CAM_PRESETS = {
  hero: { pos: [-4.9, 1.68, -6.15], target: [1.08, 0.62, -0.86], label: 'Front three-quarter' },
  side: { pos: [-7.2, 1.45, 0.25], target: [0, 0.62, 0], label: 'Profile' },
  rear: { pos: [-4.5, 1.78, 5.9], target: [0, 0.62, 0.05], label: 'Rear three-quarter' },
  front: { pos: [-1.25, 1.28, -7.0], target: [0, 0.58, -0.15], label: 'Nose' },
};
function aspectNow() { return window.innerWidth / Math.max(1, window.innerHeight); }
function isPortraitFrame() { return aspectNow() < 0.82; }
function presetFor(name) {
  const portrait = isPortraitFrame();
  const a = aspectNow();
  if (name === 'hero') {
    if (portrait) return { pos: [-8.8, 2.9, -11.6], target: [0, -1.45, -0.2], fov: 38 };
    if (a >= 1.55) return { pos: [-4.9, 1.68, -6.15], target: [1.08, 0.62, -0.86], fov: 32 };
    const k = clamp(1.55 / a, 1.08, 1.25) + (a < 1.45 ? 0.05 : 0);
    const f = k * Math.pow(clamp(a / 1.6, 0.7, 1.0), 2);
    return { pos: [-4.9 * k, 0.62 + 1.06 * k, -6.15 * k], target: [1.08 * f, 0.62, -0.86 * f], fov: 32 };
  }
  const base = CAM_PRESETS[name] || CAM_PRESETS.hero;
  if (portrait) {
    return { pos: [base.pos[0] * 2.05, base.pos[1] + 0.75, base.pos[2] * 2.05], target: [base.target[0], base.target[1] - 0.5, base.target[2]], fov: 38 };
  }
  return { pos: base.pos.slice(), target: base.target.slice(), fov: 32 };
}
function cockpitConfig() {
  if (isPortraitFrame()) {
    return {
      eye: new THREE.Vector3(-0.15, 1.10, 0.56),
      parkTarget: new THREE.Vector3(0.0, 0.86, -0.55),
      driveTarget: new THREE.Vector3(-0.12, 0.98, -2.0),
      parkFov: 80, driveFov: 76,
    };
  }
  return {
    eye: new THREE.Vector3(-0.30, 1.08, 0.12),
    parkTarget: new THREE.Vector3(-0.27, 0.81, -0.50),
    driveTarget: new THREE.Vector3(-0.30, 0.985, -1.7),
    parkFov: 68, driveFov: 65,
  };
}
function chaseConfig() {
  if (isPortraitFrame()) return { pos: new THREE.Vector3(0, 3.25, 11.6), target: new THREE.Vector3(0, 0.8, -0.8), fov: 58 };
  return { pos: new THREE.Vector3(0, 2.2, 6.1), target: new THREE.Vector3(0, 0.82, -1.65), fov: 55 };
}
const MODE_LINES = { Comfort: 'Long-legged, near silent.', Sport: 'Sharper response, firmer body.', Track: 'Full response. Minimal interference.', Range: 'Gentle power, stretched horizon.' };
const MODES = ['Comfort', 'Sport', 'Track', 'Range'];

function showFatal(message) {
  const box = $('webglError');
  const boot = $('boot');
  if (message) $('webglErrorText').textContent = message;
  if (box) {
    box.hidden = false;
    const retry = box.querySelector('[data-action="reload"]');
    if (retry) retry.addEventListener('click', () => window.location.reload());
  }
  if (boot) boot.classList.add('is-done');
}

let ui = null;
let app = null;

function bootApp() {
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  } catch (e) { gl = null; }
  if (!gl) {
    showFatal('Your browser or device could not create a WebGL 2 context. Open this file in a current version of Chrome, Edge, Firefox or Safari with hardware acceleration enabled.');
    return;
  }

  let gpuName = '';
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
  } catch (e) {}
  const query = new URLSearchParams(location.search);
  const qualityParam = query.get('quality');
  const adaptiveOn = query.get('adaptive') !== '0';
  const lowFx = qualityParam === 'high' ? false : (qualityParam === 'low' || /swiftshader|llvmpipe|software/i.test(gpuName));
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setPixelRatio(lowFx ? 0.8 : Math.min(window.devicePixelRatio || 1, coarse ? 1.35 : 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !lowFx;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const SHOW_BG = new THREE.Color(0x070708);
  const SHOW_FOG = 0.018;
  scene.background = SHOW_BG.clone();
  scene.fog = new THREE.FogExp2(0x070708, SHOW_FOG);

  const hero0 = presetFor('hero');
  const camera = new THREE.PerspectiveCamera(hero0.fov, window.innerWidth / window.innerHeight, 0.08, 500);
  camera.position.set(...hero0.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...hero0.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = isPortraitFrame() ? 6 : 4.4;
  controls.maxDistance = isPortraitFrame() ? 30 : 10.5;
  controls.minPolarAngle = 0.7;
  controls.maxPolarAngle = 1.53;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.7;
  controls.update();

  // ---------- World ----------
  const envTexture = createStudioEnvironment(renderer);
  scene.environment = envTexture;
  scene.environmentIntensity = 0.95;
  const showroom = buildShowroom(scene, renderer);
  if (lowFx) {
    showroom.reflector.visible = false;
    showroom.overlay.material.opacity = 0.96;
    showroom.overlay.material.roughness = 0.48;
  }
  const showLights = setupShowroomLights(scene);
  if (lowFx) showLights.key.castShadow = false;
  const driveWorld = createDriveWorld(scene, renderer);
  const showLightBase = { hemi: showLights.hemi.intensity, key: showLights.key.intensity, rim: showLights.rim.intensity, warmKick: showLights.warmKick.intensity, fill: showLights.fill.intensity, frontWarm: showLights.frontWarm.intensity };
  function setShowroomLighting(on) {
    showLights.hemi.intensity = on ? showLightBase.hemi : 0;
    showLights.key.intensity = on ? showLightBase.key : 0;
    showLights.rim.intensity = on ? showLightBase.rim : 0;
    showLights.warmKick.intensity = on ? showLightBase.warmKick : 0;
    showLights.fill.intensity = on ? showLightBase.fill : 0;
    showLights.frontWarm.intensity = on ? showLightBase.frontWarm : 0;
  }

  // ---------- Car ----------
  const materials = createMaterials();
  const car = buildCar(materials);
  car.car.rotation.order = 'YXZ';
  scene.add(car.car);
  const interior = buildInterior(materials, car.door);
  car.car.add(interior.group);
  car.car.add(driveWorld.carShadow);
  driveWorld.carShadow.visible = false;

  // ---------- State ----------
  const S = {
    phase: 'showroom', power: true, lights: true, hazard: false, mode: 'Comfort',
    paints: PAINTS, paintIndex: 0, turntable: !prefersReducedMotion, doorOpen: false,
    driveActive: false, chase: false, muted: false,
    tab: 'nav', playing: true, trackIndex: 0, trackProgress: TRACKS[0].progress, tempL: 21.5, tempR: 20.0, fan: 2, seatHeat: 1, recirc: false,
    speedKmh: 0, gear: 'P', batteryPct: 76, rangeKm: 488, energyDist: 0, powerBar: 0, roadPhase: 0, leadDist: 0.5,
    activeView: 'hero', modal: null, lookYaw: 0, lookPitch: 0, clock: '',
    willTryDrive: false,
  };
  const runtime = {
    busy: false, doorAngle: 0, doorTarget: 0, camAnim: null, saveShowroom: null,
    turntableAngle: 0, wheelSpin: 0, steerAngle: 0, glassInside: 0,
    drlLevel: 0, tailLevel: 0, indLevel: 0, revLevel: 0, brakeLevel: 0, spoilerDeploy: 0,
    drag: null, hovered: null, hornStopAt: 0, hornOn: false,
    perfT0: 0, perfFrames: 0, perfAdjusted: lowFx || !adaptiveOn, perfPhase: null, contextLost: false,
  };

  const phys = new VehicleDynamics();
  phys.setMode(S.mode);
  const audio = createVesperAudio();
  let audioUnlocked = false;
  function ensureAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    audio.unlock().then(() => {
      audio.setMuted(S.muted);
      audio.setAmbient(S.phase === 'driving' ? 'drive' : 'showroom');
      if (S.phase === 'driving') { audio.start(); audio.setAmbient('drive'); }
    }).catch(() => {});
  }

  // ---------- Inputs ----------
  const keyHeld = new Set();
  const touchInputs = { throttle: false, brake: false, left: false, right: false, handbrake: false };
  function readDriveInput() {
    const k = keyHeld;
    const throttle = k.has('KeyW') || k.has('ArrowUp') || touchInputs.throttle ? 1 : 0;
    const brake = k.has('KeyS') || k.has('ArrowDown') || touchInputs.brake ? 1 : 0;
    const right = k.has('KeyD') || k.has('ArrowRight') || touchInputs.right ? 1 : 0;
    const left = k.has('KeyA') || k.has('ArrowLeft') || touchInputs.left ? 1 : 0;
    const steer = clamp(right - left, -1, 1);
    const handbrake = k.has('Space') || touchInputs.handbrake;
    return { throttle, brake, steer, handbrake };
  }
  function releaseAllInputs() {
    keyHeld.clear();
    Object.keys(touchInputs).forEach((k) => { touchInputs[k] = false; });
    if (runtime.hornOn) stopHorn();
  }

  // ---------- Displays ----------
  function displayState() {
    return {
      power: S.power, mode: S.mode, speedKmh: S.speedKmh, gear: S.gear, batteryPct: S.batteryPct, rangeKm: S.rangeKm,
      driveActive: S.phase === 'driving', lights: S.lights && S.power, hazard: S.hazard, tab: S.tab, playing: S.playing,
      trackIndex: S.trackIndex, trackProgress: S.trackProgress, tempL: S.tempL, tempR: S.tempR, fan: S.fan, seatHeat: S.seatHeat,
      recirc: S.recirc, steer: S.phase === 'driving' ? clamp(-phys.steerAngle / 0.25, -1, 1) : 0, powerBar: S.powerBar,
      roadPhase: S.roadPhase, leadDist: S.leadDist, throttle: phys.throttle || 0, regen: clamp(-S.powerBar, 0, 1), time: S.clock || '20:41',
    };
  }
  let centerSig = '';
  function centerSignature() {
    return [S.power, S.mode, S.tab, S.playing, S.trackIndex, Math.round(S.trackProgress * 120), S.tempL, S.tempR, S.fan, S.seatHeat, S.recirc, S.lights, S.hazard, S.phase === 'driving', S.batteryPct, S.rangeKm, S.clock].join('|');
  }
  function refreshDisplays(forceCenter = false, forceCluster = false) {
    const st = displayState();
    interior.displays.renderCluster(st, forceCluster);
    const sig = centerSignature();
    if (forceCenter || sig !== centerSig) {
      centerSig = sig;
      interior.displays.renderCenter(st);
    }
  }

  // ---------- Hover / picking ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const SCREEN_LABELS = {
    'tab:nav': 'Navigation', 'tab:media': 'Media', 'tab:climate': 'Climate', 'tab:vehicle': 'Vehicle',
    play: 'Play / pause', next: 'Next track', prev: 'Previous track', 'tempL-': 'Cooler · driver', 'tempL+': 'Warmer · driver',
    'tempR-': 'Cooler · passenger', 'tempR+': 'Warmer · passenger', 'fan-': 'Less fan', 'fan+': 'More fan', seat: 'Seat heat', auto: 'Auto climate', recirc: 'Recirculation',
  };
  function screenLabel(action) {
    if (!action) return 'Touchscreen';
    if (action.startsWith('mode:')) return `Select ${action.slice(5)}`;
    return SCREEN_LABELS[action] || 'Touchscreen';
  }
  function pickAt(clientX, clientY) {
    if (S.phase !== 'cockpit' && !(S.phase === 'driving' && !S.chase)) return null;
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interior.clickables, false);
    if (!hits.length) return null;
    const hit = hits[0];
    const obj = hit.object;
    if (obj.userData.isScreen) {
      const act = interior.displays.hitTestCenter(hit.uv.x, hit.uv.y, displayState());
      if (!act) return null;
      return { kind: 'screen', action: act, label: screenLabel(act), mesh: null };
    }
    return { kind: 'control', action: obj.userData.action, label: obj.userData.label || 'Control', mesh: obj, hold: !!obj.userData.hold };
  }
  function clearHover() {
    if (runtime.hovered) {
      runtime.hovered.scale.copy(runtime.hovered.userData.baseScale || new THREE.Vector3(1, 1, 1));
      runtime.hovered = null;
    }
    ui.tooltip(null);
  }
  function updateHover(e) {
    if (S.phase !== 'cockpit' && !(S.phase === 'driving' && !S.chase)) { clearHover(); return; }
    const hit = pickAt(e.clientX, e.clientY);
    if (!hit) {
      if (runtime.hovered) clearHover();
      ui.tooltip(null);
      canvas.style.cursor = 'grab';
      return;
    }
    canvas.style.cursor = 'pointer';
    ui.tooltip(hit.label, e.clientX, e.clientY);
    const mesh = hit.mesh;
    if (mesh && !mesh.isInstancedMesh) {
      if (runtime.hovered !== mesh) {
        if (runtime.hovered) clearHover();
        if (!mesh.userData.baseScale) mesh.userData.baseScale = mesh.scale.clone();
        mesh.scale.copy(mesh.userData.baseScale).multiplyScalar(1.12);
        runtime.hovered = mesh;
      }
    } else if (runtime.hovered) clearHover();
  }
  function handleCanvasClick(e) {
    const hit = pickAt(e.clientX, e.clientY);
    if (!hit) return;
    ensureAudio();
    dispatch(hit.action);
  }

  // ---------- Camera animations ----------
  function makeArcPoints(startPos, endPos, endY, fromAngle, toAngle, radius) {
    const d = toAngle - fromAngle;
    const pts = [];
    if (Math.abs(d) > 0.35) {
      for (const f of [0.3, 0.62]) {
        const a = fromAngle + d * f;
        pts.push(new THREE.Vector3(Math.sin(a) * radius, lerp(startPos.y, endY, f), Math.cos(a) * radius));
      }
    }
    return pts;
  }

  function goShowroomPreset(name, instant = false) {
    if (!CAM_PRESETS[name]) return;
    const preset = presetFor(name);
    const pos = new THREE.Vector3(...preset.pos);
    const target = new THREE.Vector3(...preset.target);
    S.activeView = name;
    clearHover();
    refreshUI();
    controls.minDistance = isPortraitFrame() ? 6 : 4.4;
    controls.maxDistance = isPortraitFrame() ? 30 : 10.5;
    if (instant || prefersReducedMotion) {
      runtime.camAnim = null;
      controls.enabled = true;
      camera.position.copy(pos);
      controls.target.copy(target);
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    controls.enabled = false;
    runtime.camAnim = {
      kind: 'preset', t: 0, dur: 1.2,
      fromPos: camera.position.clone(), toPos: pos, fromTarget: controls.target.clone(), toTarget: target,
      fromFov: camera.fov, toFov: preset.fov,
    };
  }
  function onPresetComplete(a) {
    controls.target.copy(a.toTarget);
    camera.position.copy(a.toPos);
    camera.fov = a.toFov;
    camera.updateProjectionMatrix();
    controls.enabled = true;
    controls.update();
    runtime.camAnim = null;
  }

  function startEnter() {
    if (S.phase !== 'showroom' || runtime.busy) return;
    runtime.saveShowroom = { pos: camera.position.clone(), target: controls.target.clone(), view: S.activeView };
    S.phase = 'entering';
    runtime.busy = true;
    S.activeView = null;
    controls.enabled = false;
    runtime.camAnim = null;
    clearHover();
    S.lookYaw = 0; S.lookPitch = 0;
    setDoor(true, false, false);
    car.car.updateMatrixWorld(true);
    const cfg = cockpitConfig();
    const eye = car.car.localToWorld(cfg.eye.clone());
    const p0 = camera.position.clone();
    const r0 = Math.hypot(p0.x, p0.z);
    const th0 = Math.atan2(p0.x, p0.z);
    const doorOut = car.car.localToWorld(new THREE.Vector3(-2.35, 1.14, 0.26));
    const doorNear = car.car.localToWorld(new THREE.Vector3(-1.3, 1.085, 0.12));
    const thDoor = Math.atan2(doorOut.x, doorOut.z);
    const arcR = Math.max(6.2, Math.min(Math.max(r0, 6.6), 8.2));
    const pts = [p0, ...makeArcPoints(p0, doorOut, 1.26, th0, thDoor, arcR), doorOut, doorNear, eye];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.35);
    const parkTarget = car.car.localToWorld(cfg.parkTarget.clone());
    const startTarget = controls.target.clone();
    const midTarget = car.car.localToWorld(new THREE.Vector3(-0.45, 0.84, -0.3));
    const targetCurve = new THREE.CatmullRomCurve3([startTarget, midTarget, parkTarget], false, 'centripetal', 0.5);
    runtime.camAnim = {
      kind: 'enter', t: 0, dur: prefersReducedMotion ? 0.75 : 2.35, curve, targetCurve,
      fromFov: camera.fov, toFov: cfg.parkFov, closed: false, parkTarget, eye,
    };
    audio.uiConfirm();
    refreshUI();
  }

  function startExit() {
    if (S.phase !== 'cockpit' || runtime.busy) return;
    S.phase = 'exiting';
    runtime.busy = true;
    setDoor(true, false, false);
    clearHover();
    car.car.updateMatrixWorld(true);
    const savedPreset = presetFor(runtime.saveShowroom && runtime.saveShowroom.view ? runtime.saveShowroom.view : 'hero');
    const saved = runtime.saveShowroom || { pos: new THREE.Vector3(...savedPreset.pos), target: new THREE.Vector3(...savedPreset.target), view: 'hero' };
    const cfg = cockpitConfig();
    const eye = car.car.localToWorld(cfg.eye.clone());
    const doorNear = car.car.localToWorld(new THREE.Vector3(-1.3, 1.085, 0.12));
    const doorOut = car.car.localToWorld(new THREE.Vector3(-2.35, 1.14, 0.26));
    const pEnd = saved.pos.clone();
    const thDoor = Math.atan2(doorOut.x, doorOut.z);
    const thEnd = Math.atan2(pEnd.x, pEnd.z);
    const rEnd = Math.hypot(pEnd.x, pEnd.z);
    const arcR = Math.max(6.2, Math.min(Math.max(rEnd, 6.6), 8.2));
    const pts = [camera.position.clone(), doorNear, doorOut, ...makeArcPoints(doorOut, pEnd, pEnd.y, thDoor, thEnd, arcR), pEnd];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.35);
    const parkTarget = car.car.localToWorld(cfg.parkTarget.clone());
    const targetCurve = new THREE.CatmullRomCurve3([parkTarget, car.car.localToWorld(new THREE.Vector3(-0.45, 0.84, -0.3)), saved.target.clone()], false, 'centripetal', 0.5);
    const endPreset = presetFor(saved.view || 'hero');
    runtime.camAnim = {
      kind: 'exit', t: 0, dur: prefersReducedMotion ? 0.75 : 2.2, curve, targetCurve,
      fromFov: camera.fov, toFov: endPreset.fov, closed: false, endPos: pEnd, endTarget: saved.target.clone(), endView: saved.view,
    };
    audio.uiConfirm();
    refreshUI();
  }

  function finishEnter() {
    runtime.camAnim = null;
    runtime.busy = false;
    S.phase = 'cockpit';
    S.activeView = null;
    S.lookYaw = 0; S.lookPitch = 0;
    setDoor(false, true, false);
    const cfg = cockpitConfig();
    camera.near = 0.035;
    camera.fov = cfg.parkFov;
    camera.updateProjectionMatrix();
    controls.enabled = false;
    refreshUI();
    refreshDisplays(true, true);
    canvas.style.cursor = 'grab';
  }

  function finishExit(a) {
    runtime.camAnim = null;
    runtime.busy = false;
    S.phase = 'showroom';
    S.activeView = a.endView || null;
    setDoor(false, true, false);
    camera.near = 0.08;
    camera.fov = a.toFov || 32;
    camera.position.copy(a.endPos);
    controls.target.copy(a.endTarget);
    controls.minDistance = isPortraitFrame() ? 6 : 4.4;
    controls.maxDistance = isPortraitFrame() ? 30 : 10.5;
    camera.updateProjectionMatrix();
    controls.enabled = true;
    controls.update();
    S.lookYaw = 0; S.lookPitch = 0;
    runtime.saveShowroom = null;
    refreshUI();
    refreshDisplays(true, true);
    canvas.style.cursor = 'grab';
  }

  function updateCameraAnim(dt) {
    const a = runtime.camAnim;
    if (!a) return;
    a.t = Math.min(1, a.t + dt / a.dur);
    const e = easeInOutCubic(a.t);
    if (a.kind === 'preset') {
      camera.position.lerpVectors(a.fromPos, a.toPos, e);
      controls.target.lerpVectors(a.fromTarget, a.toTarget, e);
      camera.lookAt(controls.target);
      camera.fov = lerp(a.fromFov, a.toFov, e);
      camera.updateProjectionMatrix();
      if (a.t >= 1) onPresetComplete(a);
      return;
    }
    if (a.kind === 'enter') {
      const u = Math.min(0.9999, easeInOutCubic(Math.min(1, a.t * 1.003)));
      camera.position.copy(a.curve.getPointAt(u));
      const tv = Math.min(0.9999, smoothstep(0.0, 0.92, a.t));
      const tg = a.targetCurve.getPointAt(tv);
      camera.lookAt(tg);
      camera.fov = lerp(a.fromFov, a.toFov, smoothstep(0.15, 1, a.t));
      camera.near = 0.035;
      camera.updateProjectionMatrix();
      if (!a.closed && a.t > 0.79) { a.closed = true; setDoor(false, false, false); }
      if (a.t >= 1) finishEnter();
      return;
    }
    if (a.kind === 'exit') {
      camera.position.copy(a.curve.getPointAt(Math.min(0.9999, e)));
      camera.lookAt(a.targetCurve.getPointAt(Math.min(0.9999, smoothstep(0.0, 0.95, a.t))));
      camera.fov = lerp(a.fromFov, a.toFov, smoothstep(0.0, 0.9, a.t));
      camera.updateProjectionMatrix();
      if (!a.closed && a.t > 0.82) { a.closed = true; setDoor(false, false, false); }
      if (a.t >= 1) finishExit(a);
    }
  }

  // ---------- Door ----------
  function setDoor(open, silent = false, updateUi = true) {
    const next = !!open;
    if (S.doorOpen === next) return;
    S.doorOpen = next;
    runtime.doorTarget = next ? 1 : 0;
    if (!silent) audio.door(next);
    if (updateUi) refreshUI();
  }

  // ---------- Driving helpers ----------
  const chaseTarget = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const fadeEl = $('fade');
  function fade(on) { if (fadeEl) fadeEl.classList.toggle('is-on', !!on); }

  function applyWorldMode(mode) {
    if (mode === 'drive') {
      driveWorld.group.visible = true;
      driveWorld.carShadow.visible = true;
      showroom.group.visible = false;
      setShowroomLighting(false);
      scene.environment = driveWorld.env;
      scene.environmentIntensity = 0.92;
      scene.fog = new THREE.FogExp2(driveWorld.fogColor.getHex(), 0.0036);
      scene.background = new THREE.Color(0x0a1326);
    } else {
      driveWorld.group.visible = false;
      driveWorld.carShadow.visible = false;
      showroom.group.visible = true;
      setShowroomLighting(true);
      scene.environment = envTexture;
      scene.environmentIntensity = 0.95;
      scene.fog = new THREE.FogExp2(0x070708, SHOW_FOG);
      scene.background = SHOW_BG.clone();
    }
  }

  function startDrive() {
    if (S.phase !== 'cockpit' || runtime.busy) return;
    if (!S.power) {
      audio.chime('warning');
      toast('Press Start first');
      pulseStart();
      return;
    }
    runtime.busy = true;
    S.willTryDrive = true;
    fade(true);
    setTimeout(() => {
      if (S.phase !== 'cockpit') { runtime.busy = false; fade(false); return; }
      if (S.doorOpen) { S.doorOpen = false; runtime.doorTarget = 0; runtime.doorAngle = 0; }
      car.door.rotation.y = 0;
      phys.reset();
      phys.setMode(S.mode);
      S.energyDist = 0; S.rangeKm = 488; S.batteryPct = 76; S.speedKmh = 0; S.gear = 'D'; S.powerBar = 0;
      S.lookYaw = 0; S.lookPitch = 0; S.chase = false; S.tab = 'nav'; S.roadPhase = 0; S.leadDist = 0.5;
      S.phase = 'driving'; S.driveActive = true;
      runtime.busy = false;
      runtime.wheelSpin = 0; runtime.steerAngle = 0;
      applyWorldMode('drive');
      ensureAudio();
      audio.setAmbient('drive');
      audio.start();
      fade(false);
      refreshUI();
      refreshDisplays(true, true);
      canvas.style.cursor = 'grab';
      toast(`Drive · ${S.mode}`);
    }, 260);
  }

  function endDrive() {
    if (S.phase !== 'driving' || runtime.busy) return;
    runtime.busy = true;
    fade(true);
    stopHorn();
    releaseAllInputs();
    setTimeout(() => {
      S.phase = 'cockpit';
      S.driveActive = false; S.chase = false; S.speedKmh = 0; S.gear = 'P'; S.powerBar = 0;
      S.lookYaw = 0; S.lookPitch = 0; S.tab = 'nav';
      runtime.turntableAngle = 0;
      runtime.wheelSpin = 0; runtime.steerAngle = 0;
      car.car.position.set(0, 0, 0);
      car.car.rotation.set(0, 0, 0);
      phys.reset();
      applyWorldMode('showroom');
      audio.stop();
      audio.setAmbient('showroom');
      runtime.busy = false;
      fade(false);
      refreshUI();
      refreshDisplays(true, true);
      canvas.style.cursor = 'grab';
      toast('Parked · back in the atelier');
    }, 260);
  }

  // ---------- State actions ----------
  function refreshUI() { ui.update(S); }
  function toast(text, ms) { ui.toast(text, ms); }

  function setPower(on) {
    if (S.phase === 'entering' || S.phase === 'exiting') return;
    if (S.phase === 'driving') { toast('End drive to power off'); return; }
    S.power = !!on;
    if (!S.power) S.hazard = false;
    ensureAudio();
    audio.chime(S.power ? 'welcome' : 'sleep');
    applyModeLook();
    refreshUI();
    refreshDisplays(true, true);
    toast(S.power ? 'The car wakes' : 'It sleeps');
  }

  function pulseStart() {
    const el = interior.controls.startGlow;
    if (!el) return;
    el.userData.pulseAt = performance.now();
  }

  function setMode(mode) {
    const m = MODES.find((x) => x.toLowerCase() === String(mode || '').toLowerCase());
    if (!m) return;
    if (S.mode === m) return;
    S.mode = m;
    phys.setMode(m);
    ensureAudio();
    audio.uiConfirm();
    applyModeLook();
    refreshUI();
    refreshDisplays(true, false);
    toast(`${m} · ${MODE_LINES[m]}`);
  }

  function cycleMode() {
    const i = MODES.indexOf(S.mode);
    setMode(MODES[(i + 1) % MODES.length]);
  }

  function toggleLights() {
    if (S.phase === 'entering' || S.phase === 'exiting') return;
    if (!S.power) { toast('Wake the car first'); audio.chime('warning'); return; }
    S.lights = !S.lights;
    ensureAudio();
    audio.uiClick();
    refreshUI();
    refreshDisplays(true, false);
    toast(S.lights ? 'Lights on · full signature' : 'Lights off');
  }

  function toggleHazard() {
    if (S.phase === 'entering' || S.phase === 'exiting') return;
    S.hazard = !S.hazard;
    ensureAudio();
    audio.uiClick();
    refreshUI();
    refreshDisplays(true, false);
    toast(S.hazard ? 'Hazard lights on' : 'Hazard lights off');
  }

  function toggleDoor() {
    if (S.phase === 'entering' || S.phase === 'exiting' || runtime.busy) return;
    if (S.phase === 'driving') { toast('End drive first'); return; }
    ensureAudio();
    audio.uiClick();
    setDoor(!S.doorOpen);
    toast(S.doorOpen ? 'Door open' : 'Door closed');
  }

  function setPaint(id) {
    if (S.phase === 'driving' || runtime.busy) return;
    let idx = S.paintIndex;
    if (id) idx = S.paints.findIndex((p) => p.id === id);
    else idx = (S.paintIndex + 1) % S.paints.length;
    if (idx < 0) return;
    S.paintIndex = idx;
    applyPaint(materials, S.paints[idx]);
    ensureAudio();
    audio.uiClick();
    refreshUI();
    toast(S.paints[idx].name);
  }

  function toggleTurntable() {
    if (S.phase !== 'showroom' || runtime.busy) return;
    S.turntable = !S.turntable;
    ensureAudio();
    audio.uiClick();
    refreshUI();
    toast(S.turntable ? 'Turntable turning' : 'Turntable still');
  }

  function toggleView() {
    if (S.phase !== 'driving') { return; }
    S.chase = !S.chase;
    S.lookYaw = 0; S.lookPitch = 0;
    clearHover();
    ensureAudio();
    audio.uiClick();
    if (S.chase) {
      car.car.updateMatrixWorld(true);
      const cc = chaseConfig();
      camera.position.copy(car.car.localToWorld(cc.pos.clone()));
      chaseTarget.copy(car.car.localToWorld(cc.target.clone()));
      camera.lookAt(chaseTarget);
      camera.fov = cc.fov;
      camera.updateProjectionMatrix();
      canvas.style.cursor = 'default';
    } else {
      canvas.style.cursor = 'grab';
    }
    refreshUI();
    toast(S.chase ? 'Chase view' : 'Cockpit view');
  }

  function resetLook() {
    if (S.phase === 'showroom') { goShowroomPreset('hero'); return; }
    if (S.phase === 'driving' && S.chase) { toggleView(); return; }
    S.lookYaw = 0; S.lookPitch = 0;
    toast('View centred');
  }

  function startHorn() {
    if (S.phase === 'entering' || S.phase === 'exiting') return;
    ensureAudio();
    runtime.hornOn = true;
    runtime.hornStopAt = 0;
    audio.horn(true);
  }
  function stopHorn() {
    if (!runtime.hornOn) return;
    runtime.hornOn = false;
    runtime.hornStopAt = 0;
    audio.horn(false);
  }
  function hornTap() {
    startHorn();
    runtime.hornStopAt = performance.now() + 300;
  }

  function handleScreenAction(action) {
    if (!S.power) { toast('Press Start to wake the screen'); return; }
    ensureAudio();
    audio.uiClick();
    if (action.startsWith('tab:')) { S.tab = action.slice(4); refreshDisplays(true); return; }
    if (action === 'play') { S.playing = !S.playing; audio.uiClick(); refreshDisplays(true); return; }
    if (action === 'next' || action === 'prev') {
      const dir = action === 'next' ? 1 : -1;
      S.trackIndex = (S.trackIndex + dir + TRACKS.length) % TRACKS.length;
      S.trackProgress = 0; S.playing = true;
      refreshDisplays(true);
      return;
    }
    if (action === 'tempL-' || action === 'tempL+') { S.tempL = clamp(+(S.tempL + (action.endsWith('+') ? 0.5 : -0.5)).toFixed(1), 16, 27); refreshDisplays(true); return; }
    if (action === 'tempR-' || action === 'tempR+') { S.tempR = clamp(+(S.tempR + (action.endsWith('+') ? 0.5 : -0.5)).toFixed(1), 16, 27); refreshDisplays(true); return; }
    if (action === 'fan-' || action === 'fan+') { S.fan = clamp(S.fan + (action.endsWith('+') ? 1 : -1), 0, 7); refreshDisplays(true); toast(`Fan · ${S.fan === 0 ? 'Off' : 'Level ' + S.fan}`, 1100); return; }
    if (action === 'seat') { S.seatHeat = (S.seatHeat + 1) % 4; refreshDisplays(true); toast(`Seat heat · ${S.seatHeat === 0 ? 'Off' : S.seatHeat + ' of 3'}`, 1200); return; }
    if (action === 'auto') { S.fan = 2; S.tempL = 21.5; S.tempR = 20.0; refreshDisplays(true); toast('Climate · Auto', 1100); return; }
    if (action === 'recirc') { S.recirc = !S.recirc; refreshDisplays(true); return; }
  }

  function dispatch(action) {
    if (!action) return;
    if (action === 'reload') { window.location.reload(); return; }
    if (S.modal) {
      if (action === 'closeModal' || action === 'help' || action === 'about') {
        S.modal = null; audio.uiClick(); ensureAudio(); refreshUI();
      }
      return;
    }
    if (runtime.busy) return;
    if (action === 'help') { ensureAudio(); if (runtime.hornOn) stopHorn(); audio.uiClick(); S.modal = 'help'; refreshUI(); return; }
    if (action === 'about') { ensureAudio(); if (runtime.hornOn) stopHorn(); audio.uiClick(); S.modal = 'about'; refreshUI(); return; }
    if (action === 'mute') {
      S.muted = !S.muted; ensureAudio(); audio.setMuted(S.muted); audio.uiClick(); refreshUI(); toast(S.muted ? 'Sound off' : 'Sound on', 1200); return;
    }
    if (action === 'enter') {
      if (S.phase === 'showroom') startEnter();
      else if (S.phase === 'cockpit') startExit();
      else if (S.phase === 'driving') toast('End drive first');
      return;
    }
    if (action === 'exit') { if (S.phase === 'cockpit') startExit(); return; }
    if (action === 'drive') { startDrive(); return; }
    if (action === 'endDrive') { endDrive(); return; }
    if (action === 'power') { ensureAudio(); setPower(!S.power); return; }
    if (action === 'mode') { ensureAudio(); cycleMode(); return; }
    if (action.startsWith('mode:')) { ensureAudio(); setMode(action.slice(5)); return; }
    if (action === 'lights') { toggleLights(); return; }
    if (action === 'hazard') { toggleHazard(); return; }
    if (action === 'door') { toggleDoor(); return; }
    if (action === 'hornTap' || action === 'horn') { hornTap(); return; }
    if (action === 'view') { toggleView(); return; }
    if (action === 'paint') { setPaint(null); return; }
    if (action.startsWith('paint:')) { setPaint(action.slice(6)); return; }
    if (action === 'turntable') { toggleTurntable(); return; }
    if (action === 'reset') { resetLook(); return; }
    if (action.startsWith('view:')) { if (S.phase === 'showroom') { ensureAudio(); audio.uiClick(); goShowroomPreset(action.slice(5)); } return; }
    // touchscreen actions
    if (['tab:nav', 'tab:media', 'tab:climate', 'tab:vehicle', 'play', 'next', 'prev', 'tempL-', 'tempL+', 'tempR-', 'tempR+', 'fan-', 'fan+', 'seat', 'auto', 'recirc'].includes(action)) {
      handleScreenAction(action); return;
    }
  }

  // ---------- UI wiring ----------
  ui = createUI({
    onAction: (action) => { ensureAudio(); dispatch(action); },
    onHover: () => { if (audioUnlocked) audio.uiHover(); },
    onHold: (name, on) => { if (name === 'horn') { if (on) startHorn(); else stopHorn(); } },
    onDriveHold: (name, on) => {
      if (name in touchInputs) touchInputs[name] = !!on;
    },
  });

  // ---------- Events ----------
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(lowFx ? 0.8 : Math.min(window.devicePixelRatio || 1, coarse ? 1.35 : 1.7));
    renderer.setSize(w, h, false);
    controls.minDistance = isPortraitFrame() ? 6 : 4.4;
    controls.maxDistance = isPortraitFrame() ? 30 : 10.5;
    if (S.phase === 'showroom' && S.activeView && !runtime.camAnim && !runtime.drag) goShowroomPreset(S.activeView, true);
  });

  controls.addEventListener('start', () => {
    if (S.phase === 'showroom' && !runtime.camAnim && S.activeView) {
      S.activeView = null;
      refreshUI();
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (S.modal || runtime.busy) return;
    ensureAudio();
    if (S.phase === 'showroom') {
      runtime.drag = { phase: 'showroom', sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (S.phase === 'cockpit' || (S.phase === 'driving' && !S.chase)) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      runtime.drag = { phase: S.phase, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, id: e.pointerId };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      canvas.style.cursor = 'grabbing';
      ui.tooltip(null);
      e.preventDefault();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = runtime.drag;
    if (d) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) d.moved = true;
      if (d.phase !== 'showroom') {
        const sens = 0.0031;
        const yawLim = d.phase === 'driving' ? 1.08 : 1.4;
        const pMin = d.phase === 'driving' ? -0.48 : -0.64;
        const pMax = 0.42;
        S.lookYaw = clamp(S.lookYaw - dx * sens, -yawLim, yawLim);
        S.lookPitch = clamp(S.lookPitch - dy * sens, pMin, pMax);
      }
      return;
    }
    if (!runtime.busy) updateHover(e);
  });
  const endCanvasPointer = (e) => {
    const d = runtime.drag;
    if (!d) return;
    runtime.drag = null;
    const tot = Math.hypot(e.clientX - d.sx, e.clientY - d.sy);
    const dtMs = performance.now() - d.t;
    if (d.id != null) { try { canvas.releasePointerCapture(d.id); } catch (err) {} }
    if (!d.moved && tot < 6 && dtMs < 500) {
      if (d.phase === 'showroom') {
        // clicking empty showroom space simply ends the drag
      } else handleCanvasClick(e);
    }
    if (S.phase === 'showroom') canvas.style.cursor = 'grab';
    else if (S.phase === 'driving' && S.chase) canvas.style.cursor = 'default';
    else canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', (e) => { runtime.drag = null; });
  canvas.addEventListener('pointerleave', () => { if (!runtime.drag) { clearHover(); if (S.phase === 'cockpit' || (S.phase === 'driving' && !S.chase)) canvas.style.cursor = 'grab'; } });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    ensureAudio();
    if (e.code === 'Escape') {
      if (S.modal) { S.modal = null; refreshUI(); e.preventDefault(); }
      if (runtime.hornOn) stopHorn();
      return;
    }
    if (S.modal) {
      if (e.code === 'Tab') {
        const modalEl = S.modal === 'help' ? $('helpModal') : $('aboutModal');
        const target = modalEl && modalEl.querySelector('.modal-close');
        if (target) { e.preventDefault(); target.focus(); }
      }
      return;
    }
    const isDriveKey = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code);
    if (S.phase === 'driving' && isDriveKey) {
      if (e.code === 'Space') e.preventDefault();
      keyHeld.add(e.code);
      if (isDriveKey) return;
    }
    if (e.repeat) return;
    if (S.phase === 'cockpit' && S.power) {
      if (/^Digit[1-4]$/.test(e.code)) {
        const tabs = ['nav', 'media', 'climate', 'vehicle'];
        handleScreenAction('tab:' + tabs[Number(e.code.slice(5)) - 1]);
        toast('Screen · ' + tabs[Number(e.code.slice(5)) - 1].replace(/^./, (c) => c.toUpperCase()), 1100);
        return;
      }
      if (e.code === 'Space' && S.tab === 'media') { e.preventDefault(); handleScreenAction('play'); return; }
    }
    if (e.code === 'KeyE') { e.preventDefault(); dispatch('enter'); return; }
    if (e.code === 'KeyP') { dispatch('power'); return; }
    if (e.code === 'KeyG') { if (S.phase === 'cockpit') dispatch('drive'); else if (S.phase === 'driving') dispatch('endDrive'); return; }
    if (e.code === 'KeyM') { dispatch('mode:' + MODES[(MODES.indexOf(S.mode) + 1) % MODES.length]); return; }
    if (e.code === 'KeyL') { dispatch('lights'); return; }
    if (e.code === 'KeyH') {
      if (S.phase === 'driving') { if (!e.repeat) startHorn(); }
      else dispatch('hazard');
      return;
    }
    if (e.code === 'KeyV') { dispatch('view'); return; }
    if (e.code === 'KeyC') { dispatch('reset'); return; }
    if (e.code === 'KeyT') { dispatch('turntable'); return; }
    if (/^Digit[1-4]$/.test(e.code) && S.phase === 'showroom' && !runtime.busy) {
      goShowroomPreset(['hero', 'side', 'rear', 'front'][Number(e.code.slice(5)) - 1]);
      return;
    }
  });
  window.addEventListener('keyup', (e) => {
    keyHeld.delete(e.code);
    if (e.code === 'KeyH' && S.phase === 'driving') stopHorn();
  });
  window.addEventListener('blur', releaseAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllInputs();
    lastTime = performance.now();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    runtime.contextLost = true;
    stopHorn();
    if (ui) ui.showError('The graphics context was lost. Your browser should restore it shortly; if not, press Try again to reload the showroom.');
  });
  canvas.addEventListener('webglcontextrestored', () => { window.location.reload(); });
  canvas.addEventListener('wheel', () => { clearHover(); }, { passive: true });

  // ---------- Visual state helpers ----------
  function applyModeLook() {
    const theme = MODE_THEMES[S.mode] || MODE_THEMES.Comfort;
    materials.ambient.color.set(theme.strip).multiplyScalar(S.power ? 2.0 : 0.1);
    materials.ambientSoft.color.set(theme.strip).multiplyScalar(S.power ? 0.8 : 0.05);
    interior.lights.cabinLight.color.set(theme.ambient);
    interior.lights.dashLight.color.set(theme.ambient);
    refreshDisplays(true, false);
  }

  function updateDoor(dt) {
    runtime.doorAngle += (runtime.doorTarget - runtime.doorAngle) * Math.min(1, dt * 4.6);
    if (Math.abs(runtime.doorTarget - runtime.doorAngle) < 0.002) runtime.doorAngle = runtime.doorTarget;
    car.door.rotation.y = -runtime.doorAngle * 1.17;
  }

  function updateCarVisuals(dt, time) {
    const lightsOn = S.power && S.lights;
    const blink = Math.floor(time * 2.35) % 2 === 0;
    const wantDrl = lightsOn ? 1 : 0;
    const driving = S.phase === 'driving';
    const braking = driving && phys.brake > 0.08;
    const tailBase = lightsOn ? (braking ? 5.2 : 2.25) : 0;
    runtime.drlLevel += ((wantDrl) - runtime.drlLevel) * Math.min(1, dt * 8);
    runtime.tailLevel += ((tailBase) - runtime.tailLevel) * Math.min(1, dt * 12);
    runtime.indLevel += ((S.hazard && blink ? 3.4 : 0) - runtime.indLevel) * Math.min(1, dt * 18);
    runtime.revLevel += (((driving && S.gear === 'R') ? 2.8 : 0) - runtime.revLevel) * Math.min(1, dt * 10);
    materials.drl.emissiveIntensity = 3.6 * runtime.drlLevel;
    materials.headlamp.emissiveIntensity = 2.8 * runtime.drlLevel;
    materials.tail.emissiveIntensity = runtime.tailLevel;
    materials.indicator.emissiveIntensity = runtime.indLevel;
    materials.reverseLight.emissiveIntensity = runtime.revLevel;
    car.glow.frontL.material.opacity = 0.55 * runtime.drlLevel;
    car.glow.frontR.material.opacity = 0.55 * runtime.drlLevel;
    car.glow.tail.material.opacity = 0.5 * Math.min(1, runtime.tailLevel / 3);
    // interior ambient power state
    interior.lights.cabinLight.intensity = S.power ? 3.2 : 0.55;
    interior.lights.dashLight.intensity = S.power ? 1.6 : 0.25;
    interior.lights.floorLight.intensity = S.power ? 0.9 : 0.15;
    // active rear spoiler
    const wantSpoiler = driving ? ((S.mode === 'Sport' || S.mode === 'Track' || S.speedKmh > 80) ? 1 : 0) : (S.phase === 'showroom' && S.mode === 'Track' ? 0.3 : 0.0);
    runtime.spoilerDeploy += (wantSpoiler - runtime.spoilerDeploy) * Math.min(1, dt * 2.7);
    car.spoiler.position.y = 0.998 + 0.085 * runtime.spoilerDeploy;
    car.spoiler.position.z = 2.16 + 0.02 * runtime.spoilerDeploy;
    car.spoiler.rotation.x = -0.15 * runtime.spoilerDeploy;
    // steering wheel + front wheels + wheel spin
    const steerTarget = driving ? -phys.steerAngle * 2.6 : 0;
    interior.controls.steer.rotation.z += (steerTarget - interior.controls.steer.rotation.z) * Math.min(1, dt * 12);
    for (const w of car.wheels) {
      if (w.front) w.pivot.rotation.y = -phys.steerAngle * (driving ? 1 : 0);
      w.spinner.rotation.x = w.spinSign * runtime.wheelSpin;
    }
    // start button pulse when locked
    const sg = interior.controls.startGlow;
    if (sg && sg.userData.pulseAt) {
      const k = (performance.now() - sg.userData.pulseAt) / 700;
      if (k >= 1) { sg.userData.pulseAt = 0; sg.scale.setScalar(1); }
      else sg.scale.setScalar(1 + Math.sin(k * Math.PI * 3) * 0.18);
    }
  }

  function updateGlass(dt) {
    let target = 0;
    if (S.phase === 'cockpit' || (S.phase === 'driving' && !S.chase)) target = 1;
    else if (S.phase === 'entering' && runtime.camAnim) target = smoothstep(0.42, 0.78, runtime.camAnim.t);
    else if (S.phase === 'exiting' && runtime.camAnim) target = 1 - smoothstep(0.15, 0.55, runtime.camAnim.t);
    else if (S.phase === 'driving' && S.chase) target = 0;
    runtime.glassInside += (target - runtime.glassInside) * Math.min(1, dt * 5.5);
    materials.glassTop.opacity = lerp(0.72, 0.08, runtime.glassInside);
    materials.glassSide.opacity = lerp(0.70, 0.07, runtime.glassInside);
  }

  function updateCamera(dt, time) {
    if (runtime.camAnim) { updateCameraAnim(dt); return; }
    if (S.phase === 'showroom') {
      camera.near = 0.08;
      controls.update();
      return;
    }
    if (S.phase === 'cockpit' || S.phase === 'driving') {
      car.car.updateMatrixWorld(true);
      const driving = S.phase === 'driving';
      if (driving && S.chase) {
        const cc = chaseConfig();
        const desired = car.car.localToWorld(tmpV.copy(cc.pos)).clone();
        const target = car.car.localToWorld(tmpV.copy(cc.target)).clone();
        const sp = clamp(S.speedKmh / 250, 0, 1);
        const k = 1 - Math.exp(-dt * 4.6);
        camera.position.lerp(desired, k);
        chaseTarget.lerp(target, 1 - Math.exp(-dt * 7));
        if (!prefersReducedMotion) {
          camera.position.y += Math.sin(time * 7.3) * 0.004 * sp;
          camera.position.x += Math.cos(time * 5.1) * 0.002 * sp;
        }
        camera.lookAt(chaseTarget);
        const wantFov = cc.fov + sp * 7;
        if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
        camera.near = 0.08;
        return;
      }
      // cockpit camera
      if (driving && !runtime.drag) {
        // gently recentre the view while driving
        const decay = Math.exp(-dt * 0.9);
        S.lookYaw *= decay; S.lookPitch *= decay;
      }
      const cfg = cockpitConfig();
      const eye = car.car.localToWorld(tmpV.copy(cfg.eye));
      const bob = prefersReducedMotion ? 0 : (driving ? Math.sin(time * 9) * 0.0018 * clamp(S.speedKmh / 200, 0, 1) : Math.sin(time * 0.7) * 0.0012);
      camera.position.copy(eye);
      camera.position.y += bob;
      const lookTarget = driving ? cfg.driveTarget : cfg.parkTarget;
      const basePitch = Math.atan2(lookTarget.y - cfg.eye.y, Math.max(0.1, cfg.eye.z - lookTarget.z));
      const fovBase = driving ? cfg.driveFov : cfg.parkFov;
      const sp = clamp(S.speedKmh / 250, 0, 1);
      const wantFov = fovBase + (driving ? sp * 7 : 0);
      tmpE.set(basePitch + S.lookPitch, S.lookYaw, 0, 'YXZ');
      tmpQ.setFromEuler(tmpE);
      camera.quaternion.copy(car.car.quaternion).multiply(tmpQ);
      if (Math.abs(camera.fov - wantFov) > 0.03) {
        camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 4);
        camera.updateProjectionMatrix();
      }
      camera.near = 0.03;
      return;
    }
    // entering / exiting without active anim fallback
    camera.near = 0.035;
  }

  function updateDrivingState(dt, time) {
    if (S.phase === 'driving' && !runtime.busy && !S.modal) {
      const inp = readDriveInput();
      phys.step(inp, dt);
      const sn = phys.snapshot();
      runtime.wheelSpin = sn.wheelSpin;
      runtime.steerAngle = sn.steerAngle;
      car.car.position.set(sn.x, 0, sn.z);
      const roll = prefersReducedMotion ? 0 : clamp(sn.lateralG * 0.014, -0.032, 0.032);
      const pitch = prefersReducedMotion ? 0 : clamp(sn.longitudinalG * 0.007, -0.022, 0.022);
      car.car.rotation.set(pitch, sn.yaw, roll);
      S.speedKmh = Math.abs(sn.speed) * 3.6;
      S.gear = sn.speed < -0.15 ? 'R' : 'D';
      S.energyDist += Math.abs(sn.speed) * dt;
      S.rangeKm = Math.max(0, Math.round(488 - S.energyDist / 140));
      S.batteryPct = Math.max(5, Math.round(76 - S.energyDist / 700));
      const coasting = inp.throttle < 0.02 && inp.brake < 0.02 && Math.abs(sn.speed) > 1.5;
      S.powerBar = clamp(sn.throttle * (0.35 + 0.65 * Math.min(1, 1 - Math.pow(clamp(sn.speed / 69.4, 0, 1), 1.35))) - sn.brake * 0.95 - (coasting ? 0.16 : 0), -1, 1);
      S.roadPhase = (S.roadPhase + Math.abs(sn.speed) * dt * 0.022) % 1;
      S.leadDist = 0.42 + 0.2 * Math.sin(time * 0.23) + 0.06 * Math.sin(time * 0.57);
      driveWorld.update(dt, time, sn.x, sn.z, sn.yaw, S.speedKmh);
      if (S.chase) camera.near = 0.08;
      if (audioUnlocked && !runtime.hornOn) {
        audio.setDriving({ active: true, speedKmh: S.speedKmh, throttle: sn.throttle, regen: clamp(-S.powerBar, 0, 1), mode: S.mode });
      }
      // HUD
      const bar = Math.abs(S.powerBar);
      const barKind = S.powerBar < -0.02 ? 'regen' : 'power';
      const barLabel = S.powerBar > 0.02 ? 'POWER' : S.powerBar < -0.02 ? 'REGEN' : 'READY';
      let stateLabel = 'Ready';
      if (sn.speed < -0.15) stateLabel = 'Reversing';
      else if (Math.abs(sn.speed) < 0.2) stateLabel = 'Ready';
      else if (sn.brake > 0.1) stateLabel = 'Braking';
      else if (sn.throttle > 0.05) stateLabel = 'Accelerating';
      else stateLabel = 'Coasting';
      ui.updateDriving({ speed: Math.round(S.speedKmh), gear: S.gear, mode: S.mode, state: stateLabel, range: `${S.rangeKm} km · ${S.batteryPct}%`, bar, barKind, barLabel });
    } else if (S.phase !== 'driving') {
      S.speedKmh = 0; S.powerBar = 0;
      if (S.phase === 'cockpit') S.gear = 'P';
    }
  }

  function updateAudioIdle() {
    if (!audioUnlocked) return;
    if (S.phase === 'driving' && (S.modal || runtime.busy)) {
      audio.setDriving({ active: false, speedKmh: 0, throttle: 0, regen: 0, mode: S.mode });
    }
  }

  // ---------- Boot sequence ----------
  ui.setBoot('Preparing the showroom', 26);
  applyPaint(materials, S.paints[S.paintIndex]);
  S.clock = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  phys.setMode(S.mode);
  applyModeLook();
  goShowroomPreset('hero', true);
  refreshUI();
  refreshDisplays(true, true);
  canvas.style.cursor = 'grab';
  ui.setBoot('Waking the lights', 72);
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('500 40px "Cormorant Garamond"'),
      document.fonts.load('italic 500 40px "Cormorant Garamond"'),
      document.fonts.load('600 20px "Manrope"'),
    ]).then(() => { centerSig = ''; refreshDisplays(true, true); }).catch(() => {});
  }
  setTimeout(() => {
    ui.setBoot('Ready', 100);
    setTimeout(() => ui.setBoot(null, null, true), 260);
  }, 380);

  // ---------- Main loop ----------
  let lastTime = performance.now();
  let lastProgressAt = 0;
  let started = false;
  function frame(now) {
    const rawDt = Math.max(0.0001, (now - lastTime) / 1000);
    const dt = Math.min(lowFx ? 0.4 : 0.05, rawDt);
    const cameraDt = Math.min(0.4, rawDt);
    lastTime = now;
    const time = now / 1000;
    try {
      const paused = !!S.modal;
      // turntable
      if (S.phase === 'showroom' && S.turntable && !paused) runtime.turntableAngle += dt * 0.1;
      if (S.phase !== 'driving') {
        car.car.position.set(0, 0, 0);
        if (S.phase !== 'showroom') {
          car.car.rotation.x += (0 - car.car.rotation.x) * Math.min(1, dt * 6);
          car.car.rotation.z += (0 - car.car.rotation.z) * Math.min(1, dt * 6);
        }
        car.car.rotation.y = runtime.turntableAngle + (S.phase === 'showroom' ? 0 : S.lookYaw * 0);
      }
      updateDoor(dt);
      updateDrivingState(dt, time);
      updateCarVisuals(dt, time);
      updateGlass(dt);
      if (S.phase === 'showroom' || S.phase === 'entering' || S.phase === 'exiting' || S.phase === 'cockpit') {
        driveWorld.group.visible = false;
      }
      // playback progress on centre screen
      if (!paused && S.playing && S.phase !== 'entering' && S.phase !== 'exiting') {
        S.trackProgress += dt / (TRACKS[S.trackIndex].duration || 240);
        if (S.trackProgress >= 1) { S.trackProgress = 0; S.trackIndex = (S.trackIndex + 1) % TRACKS.length; }
        if (S.tab === 'media' && now - lastProgressAt > 550) { lastProgressAt = now; refreshDisplays(false, false); }
      }
      const newClock = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      if (newClock !== S.clock) { S.clock = newClock; centerSig = ''; }
      if (runtime.hornStopAt && now >= runtime.hornStopAt) stopHorn();
      showroom.update(time, camera);
      updateCamera(cameraDt, time);
      updateAudioIdle();
      // exposure by state
      const expTarget = S.phase === 'cockpit' || S.phase === 'entering' || S.phase === 'exiting' ? 1.02 : 1.13;
      if (Math.abs(renderer.toneMappingExposure - expTarget) > 0.002) {
        renderer.toneMappingExposure += (expTarget - renderer.toneMappingExposure) * Math.min(1, dt * 3);
      }
      refreshDisplays(false, false);
      if (!runtime.contextLost) renderer.render(scene, camera);
      // adaptive quality: sample frame rate per interactive phase; if the device cannot hold a usable rate, drop reflections and shadows once
      if (!runtime.perfAdjusted && !paused && (S.phase === 'showroom' || S.phase === 'cockpit' || S.phase === 'driving')) {
        if (runtime.perfPhase !== S.phase) { runtime.perfPhase = S.phase; runtime.perfT0 = now; runtime.perfFrames = 0; }
        runtime.perfFrames++;
        const elapsed = now - runtime.perfT0;
        if (elapsed > 3200) {
          const fps = runtime.perfFrames / (elapsed / 1000);
          if (fps < 24) {
            runtime.perfAdjusted = true;
            showroom.reflector.visible = false;
            showroom.overlay.material.opacity = 0.95;
            showroom.overlay.material.roughness = 0.46;
            renderer.shadowMap.enabled = false;
            showLights.key.castShadow = false;
            renderer.setPixelRatio(1);
            renderer.setSize(window.innerWidth, window.innerHeight, false);
            if (window.__vesper) window.__vesper.quality = 'adaptive';
          } else {
            runtime.perfT0 = now;
            runtime.perfFrames = 0;
          }
        }
      }
    } catch (err) {
      console.error('Vesper frame error:', err);
      if (!started) {
        started = true;
        showFatal('Something went wrong while starting the 3D showroom. Reloading may help.');
        return;
      }
      requestAnimationFrame(frame);
      return;
    }
    started = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  app = {
    scene, camera, renderer, car, interior, materials, showLights, driveWorld, showroom, controls, envTexture,
    S, phys, runtime, audio, ui, dispatch, cameraPresets: CAM_PRESETS, lowFx, gpuName, quality: lowFx ? 'low' : 'high',
    startEnter, startExit, startDrive, endDrive, goShowroomPreset, refreshDisplays, refreshUI,
    get displayState() { return displayState(); },
    THREE,
  };
  window.__vesper = app;
  window.__vesperReady = true;
}

try {
  bootApp();
} catch (err) {
  console.error('Vesper failed to start:', err);
  showFatal('The 3D showroom could not start: ' + (err && err.message ? err.message : 'unknown error'));
}
