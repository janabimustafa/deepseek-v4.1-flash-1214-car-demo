import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as BS from './bodyShape.js';
import { createDisplays } from './displays.js';
import { rbox, flatLabel, flatIcon, makeCanvasTexture, buildSeat, buildDoorCard, buildCabinShell } from './interior-parts.js';

function setAction(mesh, action, label, extra = {}) {
  mesh.userData.action = action;
  mesh.userData.label = label;
  Object.assign(mesh.userData, extra);
  return mesh;
}

function makePassengerTexture() {
  return makeCanvasTexture(640, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0e1116');
    g.addColorStop(1, '#060708');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#efe8da';
    ctx.font = '600 28px "Manrope", Arial, sans-serif';
    ctx.fillText('V E S P E R', 36, 58);
    ctx.fillStyle = '#c8a066';
    ctx.fillRect(36, 76, 46, 3);
    ctx.fillStyle = '#efe8da';
    ctx.font = '500 54px Georgia, serif';
    ctx.fillText('Night Ferry', 36, 144);
    ctx.fillStyle = '#9c9589';
    ctx.font = '500 24px "Manrope", Arial, sans-serif';
    ctx.fillText('The Quiet Hours  ·  4:18', 36, 186);
    ctx.fillStyle = '#e7c38c';
    ctx.fillRect(36, 214, 250, 3);
    ctx.fillStyle = 'rgba(239,232,218,0.16)';
    ctx.fillRect(286, 214, 318, 3);
  });
}

export function buildInterior(materials, doorGroup) {
  const group = new THREE.Group();
  group.name = 'interior';
  const displays = createDisplays();
  const clickables = [];
  const controls = {};

  // Cabin shell, seats, door cards
  group.add(buildCabinShell(materials));
  group.add(buildSeat(materials, -0.36, 0.10, false));
  group.add(buildSeat(materials, 0.36, 0.10, false));
  group.add(buildSeat(materials, -0.31, 0.90, true));
  group.add(buildSeat(materials, 0.31, 0.90, true));

  const doorCardL = buildDoorCard(materials, -1);
  doorCardL.position.copy(BS.HINGE).multiplyScalar(-1);
  doorGroup.add(doorCardL);
  const doorCardR = buildDoorCard(materials, 1);
  group.add(doorCardR);
  doorCardL.traverse((o) => { if (o.isMesh && o.userData.action) clickables.push(o); });

  // ---------------- Displays ----------------
  const screenMat = new THREE.MeshBasicMaterial({ map: displays.clusterTexture, toneMapped: false, color: 0xffffff });
  const centerMat = new THREE.MeshBasicMaterial({ map: displays.centerTexture, toneMapped: false, color: 0xffffff });

  const cluster = new THREE.Group();
  cluster.position.set(-0.36, 0.905, -0.56);
  cluster.rotation.x = -0.21;
  const clusterBezel = rbox(cluster, materials.screenFrame, 0.392, 0.167, 0.014, 0.022, 0, 0, -0.009, { seg: 5 });
  clusterBezel.castShadow = false;
  const clusterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.145), screenMat);
  clusterScreen.position.z = 0.002;
  clusterScreen.renderOrder = 8;
  cluster.add(clusterScreen);
  group.add(cluster);
  // cluster brow
  rbox(group, materials.alcantara, 0.42, 0.03, 0.14, 0.02, -0.36, 0.976, -0.585, { rx: 0.16, seg: 4 });

  const center = new THREE.Group();
  center.position.set(0.06, 0.875, -0.47);
  center.rotation.order = 'YXZ';
  center.rotation.y = -0.17;
  center.rotation.x = -0.25;
  const centerBack = rbox(center, materials.bronze, 0.398, 0.262, 0.014, 0.036, 0, 0, -0.026, { seg: 5 });
  const centerBezel = rbox(center, materials.screenFrame, 0.378, 0.243, 0.018, 0.028, 0, 0, -0.012, { seg: 5 });
  const centerScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.225), centerMat);
  centerScreen.position.z = 0.004;
  centerScreen.renderOrder = 8;
  centerScreen.userData.isScreen = true;
  center.add(centerScreen);
  group.add(center);
  clickables.push(centerScreen);
  controls.centerScreen = centerScreen;

  // passenger display strip
  const paxTex = makePassengerTexture();
  const paxGroup = new THREE.Group();
  paxGroup.position.set(0.47, 0.848, -0.452);
  paxGroup.rotation.order = 'YXZ';
  paxGroup.rotation.y = -0.22;
  paxGroup.rotation.x = -0.16;
  rbox(paxGroup, materials.screenFrame, 0.232, 0.1, 0.012, 0.018, 0, 0, -0.006, { seg: 4 });
  const paxScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.216, 0.0864), new THREE.MeshBasicMaterial({ map: paxTex, toneMapped: false }));
  paxScreen.position.z = 0.003;
  paxGroup.add(paxScreen);
  group.add(paxGroup);

  // ---------------- Steering wheel ----------------
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(-0.36, 0.86, -0.30);
  steeringPivot.rotation.x = -0.43;
  group.add(steeringPivot);
  const steer = new THREE.Group();
  steeringPivot.add(steer);
  controls.steer = steer;

  // flat-bottom rim
  const rimPts = [];
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    let x = Math.cos(a) * 0.178;
    let y = Math.sin(a) * 0.178;
    if (y < -0.128) y = -0.128 - (i % 2) * 0.0005;
    rimPts.push(new THREE.Vector3(x, y, 0));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true, 'centripetal');
  const rim = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 96, 0.0185, 12, true), materials.steeringLeather);
  rim.castShadow = true;
  steer.add(rim);
  // top marker
  const marker = rbox(steer, materials.bronzeBright, 0.026, 0.011, 0.015, 0.005, 0, 0.177, 0.013, { seg: 4 });
  // hub + horn pad
  rbox(steer, materials.steeringLeather, 0.118, 0.09, 0.048, 0.036, 0, -0.004, 0.006, { seg: 6 });
  const hornPad = rbox(steer, materials.leatherCharcoal, 0.088, 0.064, 0.018, 0.03, 0, -0.002, 0.036, { seg: 5 });
  setAction(hornPad, 'horn', 'Horn', { hold: true });
  clickables.push(hornPad);
  controls.hornPad = hornPad;
  // V badge on hub
  const badgeGeo = new RoundedBoxGeometry(0.0065, 0.036, 0.005, 2, 0.0025);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(badgeGeo, materials.bronzeBright);
    arm.position.set(sx * 0.011, 0.002, 0.046);
    arm.rotation.z = -sx * 0.5;
    steer.add(arm);
  }
  // spokes
  for (const sx of [-1, 1]) {
    const spoke = rbox(steer, materials.darkMetal, 0.10, 0.046, 0.026, 0.018, sx * 0.108, -0.02, 0.0, { rz: -sx * 0.18, seg: 5 });
    rbox(steer, materials.bronze, 0.058, 0.011, 0.006, 0.003, sx * 0.108, -0.024, 0.014, { rz: -sx * 0.18, seg: 2 });
    const paddle = rbox(steer, materials.interiorAlu, 0.052, 0.10, 0.014, 0.008, sx * 0.165, -0.006, -0.052, { rz: -sx * 0.1, seg: 3 });
    paddle.castShadow = false;
  }
  rbox(steer, materials.darkMetal, 0.044, 0.092, 0.026, 0.018, 0, -0.092, 0.0, { seg: 5 });
  // view button on right spoke
  const viewBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.012, 24), materials.bronzeBright);
  viewBtn.rotation.x = Math.PI / 2;
  viewBtn.position.set(0.112, -0.022, 0.022);
  setAction(viewBtn, 'view', 'Change view');
  steer.add(viewBtn);
  clickables.push(viewBtn);
  controls.viewBtn = viewBtn;

  // column + stalks (do not spin)
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.27, 24), materials.steeringLeather);
  column.rotation.x = Math.PI / 2;
  column.position.set(0, -0.012, -0.165);
  steeringPivot.add(column);
  for (const sx of [-1, 1]) {
    rbox(steeringPivot, materials.pianoBlack, 0.115, 0.022, 0.024, 0.01, sx * 0.105, -0.036, -0.10, { rz: -sx * 0.12, seg: 4 });
    rbox(steeringPivot, materials.bronze, 0.012, 0.02, 0.024, 0.006, sx * 0.162, -0.044, -0.10, { seg: 3 });
  }

  // ---------------- Console switchgear ----------------
  const panelY = 0.668;
  // START button
  const startRing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.025, 0.012, 36), materials.bronzeBright);
  startRing.position.set(-0.055, panelY + 0.006, -0.39);
  setAction(startRing, 'power', 'Start / Power off');
  group.add(startRing);
  clickables.push(startRing);
  const startCore = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.016, 32), materials.pianoBlack);
  startCore.position.set(-0.055, panelY + 0.009, -0.39);
  setAction(startCore, 'power', 'Start / Power off');
  group.add(startCore);
  clickables.push(startCore);
  const startIcon = flatIcon('power', 0.026);
  startIcon.position.set(-0.055, panelY + 0.019, -0.39);
  startIcon.userData.action = 'power';
  startIcon.userData.label = 'Start / Power off';
  group.add(startIcon);
  clickables.push(startIcon);
  controls.startGlow = startIcon;
  const lblStart = flatLabel('START · STOP', 0.076, 0.019, { size: 42, spacing: 4 });
  lblStart.position.set(-0.055, panelY + 0.004, -0.332);
  group.add(lblStart);

  // DRIVE MODE rotary
  const modeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.01, 36), materials.bronze);
  modeBase.position.set(0.055, panelY + 0.005, -0.39);
  setAction(modeBase, 'mode', 'Drive mode');
  group.add(modeBase);
  clickables.push(modeBase);
  const modeKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0255, 0.024, 32), materials.interiorAlu);
  modeKnob.position.set(0.055, panelY + 0.018, -0.39);
  setAction(modeKnob, 'mode', 'Drive mode');
  group.add(modeKnob);
  clickables.push(modeKnob);
  controls.modeKnob = modeKnob;
  {
    const knGeo = new THREE.BoxGeometry(0.004, 0.022, 0.004);
    const knurls = new THREE.InstancedMesh(knGeo, materials.bronzeBright, 12);
    const kd = new THREE.Object3D();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      kd.position.set(0.055 + Math.cos(a) * 0.0255, panelY + 0.018, -0.39 + Math.sin(a) * 0.0255);
      kd.rotation.set(0, -a, 0);
      kd.updateMatrix();
      knurls.setMatrixAt(k, kd.matrix);
    }
    knurls.instanceMatrix.needsUpdate = true;
    knurls.userData.action = 'mode';
    knurls.userData.label = 'Drive mode';
    knurls.frustumCulled = false;
    group.add(knurls);
    clickables.push(knurls);
  }
  const modeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.004, 24), materials.pianoBlack);
  modeCap.position.set(0.055, panelY + 0.032, -0.39);
  modeCap.userData.action = 'mode';
  modeCap.userData.label = 'Drive mode';
  group.add(modeCap);
  clickables.push(modeCap);
  const modeMark = rbox(group, materials.bronzeBright, 0.004, 0.004, 0.013, 0.0015, 0.055, panelY + 0.035, -0.385, { seg: 2 });
  modeMark.userData.action = 'mode';
  clickables.push(modeMark);
  controls.modeMark = modeMark;
  const lblMode = flatLabel('DRIVE MODE', 0.076, 0.019, { size: 42, spacing: 4 });
  lblMode.position.set(0.055, panelY + 0.004, -0.332);
  group.add(lblMode);

  // toggle buttons
  const makeToggle = (x, z, action, icon, labelText) => {
    const base = rbox(group, materials.pianoBlack, 0.052, 0.014, 0.044, 0.011, x, panelY + 0.008, z, { seg: 4 });
    setAction(base, action, labelText);
    clickables.push(base);
    const ico = flatIcon(icon, 0.034);
    ico.position.set(x, panelY + 0.018, z);
    ico.userData.action = action;
    ico.userData.label = labelText;
    group.add(ico);
    clickables.push(ico);
    const lbl = flatLabel(labelText.toUpperCase(), 0.064, 0.017, { size: 42, spacing: 3 });
    lbl.position.set(x, panelY + 0.004, z + 0.05);
    group.add(lbl);
    return { base, ico };
  };
  const hazardBtn = makeToggle(-0.055, -0.278, 'hazard', 'hazard', 'Hazard');
  const lightsBtn = makeToggle(0.055, -0.278, 'lights', 'lights', 'Lights');
  controls.hazardIcon = hazardBtn.ico;
  controls.lightsIcon = lightsBtn.ico;

  // ---------------- Interior lighting ----------------
  const cabinLight = new THREE.PointLight(0xffe1c0, 3.2, 5.5, 2);
  cabinLight.position.set(-0.05, 1.2, -0.08);
  group.add(cabinLight);
  const dashLight = new THREE.PointLight(0xffcf9e, 1.6, 2.8, 2);
  dashLight.position.set(-0.1, 0.74, -0.30);
  group.add(dashLight);
  const floorLight = new THREE.PointLight(0xffd9b6, 0.9, 2.4, 2);
  floorLight.position.set(-0.22, 0.36, 0.22);
  group.add(floorLight);

  return {
    group,
    displays,
    clickables,
    controls,
    rim,
    steeringPivot,
    centerScreen,
    lights: { cabinLight, dashLight, floorLight },
    doorCardL,
  };
}
