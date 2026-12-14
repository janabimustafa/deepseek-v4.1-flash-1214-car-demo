import * as THREE from 'three';
import { W_CLUSTER, H_CLUSTER, W_CENTER, H_CENTER, TRACKS } from './display-theme.js';
import { drawCluster } from './display-cluster.js';
import { drawCenter, hitCenter } from './display-center.js';

export const DEFAULT_DISPLAY_STATE = {
  power: true,
  mode: 'Comfort',
  speedKmh: 0,
  gear: 'P',
  batteryPct: 76,
  rangeKm: 488,
  driveActive: false,
  lights: true,
  hazard: false,
  tab: 'nav',
  playing: true,
  trackIndex: 0,
  tempL: 21.5,
  tempR: 20.0,
  fan: 2,
  seatHeat: 1,
  recirc: false,
  steer: 0,
  powerBar: 0,
  roadPhase: 0,
  leadDist: 0.5,
  throttle: 0,
  regen: 0,
  time: '20:41',
  tracks: TRACKS,
};

export function createDisplays() {
  const clusterCanvas = document.createElement('canvas');
  clusterCanvas.width = W_CLUSTER;
  clusterCanvas.height = H_CLUSTER;
  const clusterCtx = clusterCanvas.getContext('2d');

  const centerCanvas = document.createElement('canvas');
  centerCanvas.width = W_CENTER;
  centerCanvas.height = H_CENTER;
  const centerCtx = centerCanvas.getContext('2d');

  const clusterTexture = new THREE.CanvasTexture(clusterCanvas);
  clusterTexture.colorSpace = THREE.SRGBColorSpace;
  clusterTexture.anisotropy = 8;
  clusterTexture.generateMipmaps = true;

  const centerTexture = new THREE.CanvasTexture(centerCanvas);
  centerTexture.colorSpace = THREE.SRGBColorSpace;
  centerTexture.anisotropy = 8;
  centerTexture.generateMipmaps = true;

  let lastClusterDraw = 0;
  return {
    clusterCanvas,
    centerCanvas,
    clusterTexture,
    centerTexture,
    renderCluster(st, force = false) {
      const now = performance.now();
      if (!force && now - lastClusterDraw < 55) return false;
      lastClusterDraw = now;
      drawCluster(clusterCtx, { ...DEFAULT_DISPLAY_STATE, ...st });
      clusterTexture.needsUpdate = true;
      return true;
    },
    renderCenter(st) {
      drawCenter(centerCtx, { ...DEFAULT_DISPLAY_STATE, ...st });
      centerTexture.needsUpdate = true;
    },
    hitTestCenter(u, v, st) {
      return hitCenter(u, v, { ...DEFAULT_DISPLAY_STATE, ...st });
    },
    redrawAll(st) {
      drawCluster(clusterCtx, { ...DEFAULT_DISPLAY_STATE, ...st });
      clusterTexture.needsUpdate = true;
      drawCenter(centerCtx, { ...DEFAULT_DISPLAY_STATE, ...st });
      centerTexture.needsUpdate = true;
    },
  };
}
