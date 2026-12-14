import * as THREE from 'three';

export const Z_FRONT = -2.4;
export const Z_REAR = 2.4;
export const SILL_Y = 0.175;
export const FRONT_AXLE_Z = -1.44;
export const REAR_AXLE_Z = 1.52;
export const FRONT_WHEEL_Y = 0.368;
export const REAR_WHEEL_Y = 0.378;
export const FRONT_WHEEL_X = 0.84;
export const REAR_WHEEL_X = 0.835;
export const FRONT_TYRE_R = 0.368;
export const REAR_TYRE_R = 0.378;
export const FRONT_ARCH_R = 0.42;
export const REAR_ARCH_R = 0.435;

export const DOOR_FRONT_Z = -0.78;
export const DOOR_REAR_Z = 0.72;
export const HINGE = new THREE.Vector3(-0.972, 0.58, DOOR_FRONT_Z);

function pchip(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const n = xs.length;
  const h = new Array(n - 1);
  const d = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    d[i] = (ys[i + 1] - ys[i]) / h[i];
  }
  const m = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return function evalAt(x) {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const t = (x - xs[i]) / h[i];
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return h00 * ys[i] + h10 * h[i] * m[i] + h01 * ys[i + 1] + h11 * h[i] * m[i + 1];
  };
}

export const prof = {
  wMid: pchip([
    [-2.4, 0.66], [-2.3, 0.78], [-2.15, 0.875], [-1.9, 0.945], [-1.65, 0.975],
    [-1.44, 0.99], [-1.15, 0.965], [-0.85, 0.95], [-0.4, 0.955], [0.1, 0.965],
    [0.6, 0.985], [1.1, 0.992], [1.52, 0.99], [1.85, 0.982], [2.1, 0.95],
    [2.28, 0.875], [2.4, 0.70],
  ]),
  wTop: pchip([
    [-2.4, 0.54], [-2.3, 0.675], [-2.15, 0.775], [-1.9, 0.835], [-1.65, 0.87],
    [-1.44, 0.89], [-1.1, 0.878], [-0.8, 0.862], [-0.4, 0.856], [0.1, 0.86],
    [0.6, 0.875], [1.1, 0.9], [1.52, 0.915], [1.85, 0.895], [2.1, 0.855],
    [2.28, 0.78], [2.4, 0.6],
  ]),
  yShoulder: pchip([
    [-2.4, 0.535], [-2.3, 0.6], [-2.15, 0.665], [-1.9, 0.735], [-1.65, 0.788],
    [-1.44, 0.83], [-1.1, 0.862], [-0.8, 0.886], [-0.4, 0.895], [0.1, 0.9],
    [0.6, 0.912], [1.1, 0.936], [1.52, 0.955], [1.85, 0.941], [2.1, 0.925],
    [2.28, 0.905], [2.4, 0.862],
  ]),
  yTop: pchip([
    [-2.4, 0.585], [-2.3, 0.622], [-2.15, 0.662], [-1.9, 0.702], [-1.65, 0.733],
    [-1.44, 0.755], [-1.1, 0.812], [-0.86, 0.874], [-0.8, 0.896], [-0.72, 0.955],
    [-0.52, 1.075], [-0.28, 1.205], [-0.08, 1.272], [0.1, 1.305], [0.32, 1.298],
    [0.55, 1.255], [0.8, 1.175], [1.1, 1.085], [1.4, 1.02], [1.7, 0.986],
    [2.0, 0.985], [2.22, 0.994], [2.33, 0.978], [2.4, 0.905],
  ]),
  topGlassEdge: pchip([
    [-0.82, 0.3], [-0.7, 0.4], [-0.5, 0.46], [-0.1, 0.5], [0.4, 0.54],
    [0.8, 0.54], [1.1, 0.54], [1.45, 0.58], [1.72, 0.65],
  ]),
};

function wheelArch(z, zAxle, centreY, radius) {
  const dz = Math.abs(z - zAxle);
  const halfSpan = Math.sqrt(Math.max(0, radius * radius - (centreY - SILL_Y) ** 2));
  if (dz >= halfSpan) return 0;
  return centreY + Math.sqrt(radius * radius - dz * dz);
}

export function archY(z) {
  return Math.max(
    SILL_Y,
    wheelArch(z, FRONT_AXLE_Z, FRONT_WHEEL_Y, FRONT_ARCH_R),
    wheelArch(z, REAR_AXLE_Z, REAR_WHEEL_Y, REAR_ARCH_R),
  );
}

export function floorY(z) {
  const rearLift = Math.max(0, (z - 1.85) / 0.55) * 0.06;
  const frontLift = Math.max(0, (-z - 2.15) / 0.25) * 0.035;
  return 0.168 + rearLift + frontLift;
}

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

export const HALF_COUNT = 25;
export const RING_COUNT = 48;
export const IDX_DOOR_LOW = 8;
export const IDX_DOOR_TOP = 20; // top arc t = 0.5
export const LEFT_DOOR_START = RING_COUNT - IDX_DOOR_TOP; // 28
export const LEFT_DOOR_END = RING_COUNT - IDX_DOOR_LOW; // 40

export function topArc(z, t) {
  const wTop = prof.wTop(z);
  const yS = prof.yShoulder(z);
  const yT = prof.yTop(z);
  const h = Math.max(0, yT - yS);
  const p0 = [wTop, yS];
  const p1 = [wTop, yS + h * 0.5];
  const p2 = [wTop * 0.62, yT];
  const p3 = [0, yT];
  return cubic(p0, p1, p2, p3, Math.min(1, Math.max(0, t)));
}

export function halfRingAt(z) {
  const wMid = prof.wMid(z);
  const wTop = prof.wTop(z);
  const wLow = wMid - 0.032;
  const yS = prof.yShoulder(z);
  const yT = prof.yTop(z);
  const yF = floorY(z);
  const yA = Math.max(yF, archY(z));
  const yMid = yA + 0.48 * Math.max(0, yS - yA);

  const half = [];
  half.push([0, yF]);
  half.push([0.29, yF]);
  half.push([0.58, yF]);

  // bottom curve into wheel-well / sill
  const b0 = [0.58, yF];
  const b1 = [0.68, yF];
  const b2 = [0.66, yA];
  const b3 = [wLow, yA];
  for (const t of [0.2, 0.4, 0.6, 0.8, 1.0]) half.push(cubic(b0, b1, b2, b3, t));

  // lower side into widest point
  const B = half[7];
  const W = [wMid, yMid];
  const l1 = [wLow + 0.012, yA + 0.35 * (yMid - yA)];
  const l2 = [wMid, yA + 0.65 * (yMid - yA)];
  for (const t of [0.25, 0.5, 0.75, 1.0]) half.push(cubic(B, l1, l2, W, t));

  // upper side into shoulder
  const S = [wTop, yS];
  const u1 = [wMid - 0.1 * (wMid - wTop), yMid + 0.38 * (yS - yMid)];
  const u2 = [wTop + 0.008, yMid + 0.82 * (yS - yMid)];
  for (const t of [0.2, 0.4, 0.6, 0.8, 1.0]) half.push(cubic(W, u1, u2, S, t));

  // canopy / top arc
  const h = Math.max(0, yT - yS);
  const p0 = [wTop, yS];
  const p1 = [wTop, yS + h * 0.5];
  const p2 = [wTop * 0.62, yT];
  const p3 = [0, yT];
  for (const t of [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0]) half.push(cubic(p0, p1, p2, p3, t));
  return half;
}

export function ringAt(z) {
  const half = halfRingAt(z);
  const ring = half.map(([x, y]) => [x, y]);
  for (let i = HALF_COUNT - 2; i >= 1; i--) ring.push([-half[i][0], half[i][1]]);
  return ring;
}

export function topPoint(z, t, side, offset = 0) {
  t = Math.min(1, Math.max(0, t));
  const [x, y] = topArc(z, t);
  const base = new THREE.Vector3(side * x, y, z);
  if (offset === 0) return base;
  const e = 1e-3;
  const [xt, yt] = topArc(z, Math.min(1, t + e));
  const [xb, yb] = topArc(z, Math.max(0, t - e));
  const pt = new THREE.Vector3(side * xt, yt, z);
  const pb = new THREE.Vector3(side * xb, yb, z);
  const [xz, yz] = topArc(Math.min(Z_REAR, z + e), t);
  const [xzb, yzb] = topArc(Math.max(Z_FRONT, z - e), t);
  const pz = new THREE.Vector3(side * xz, yz, Math.min(Z_REAR, z + e));
  const pzb = new THREE.Vector3(side * xzb, yzb, Math.max(Z_FRONT, z - e));
  const dt = pt.clone().sub(pb);
  const dz = pz.clone().sub(pzb);
  const n = new THREE.Vector3().crossVectors(dt, dz);
  if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
  n.normalize().multiplyScalar(side);
  return base.addScaledVector(n, offset);
}

export function makeZStations() {
  const arr = [];
  const step = 0.025;
  const n = Math.round((Z_REAR - Z_FRONT) / step);
  for (let i = 0; i <= n; i++) arr.push(Z_FRONT + i * step);
  const nearest = (target) => {
    let best = 0;
    let bd = Infinity;
    arr.forEach((z, i) => {
      const d = Math.abs(z - target);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  return {
    zs: arr,
    doorStartIdx: nearest(DOOR_FRONT_Z),
    doorEndIdx: nearest(DOOR_REAR_Z),
  };
}

export function buildBodyGeometry(zs, doorStartIdx, doorEndIdx) {
  const pos = [];
  const idx = [];
  const K = RING_COUNT;
  const stations = zs.length;
  for (let i = 0; i < stations; i++) {
    const ring = ringAt(zs[i]);
    for (let j = 0; j < K; j++) pos.push(ring[j][0], ring[j][1], zs[i]);
  }
  for (let i = 0; i < stations - 1; i++) {
    for (let j = 0; j < K; j++) {
      const jn = (j + 1) % K;
      if (i >= doorStartIdx && i < doorEndIdx && j >= LEFT_DOOR_START && j < LEFT_DOOR_END) continue;
      const a = i * K + j;
      const b = i * K + jn;
      const c = (i + 1) * K + jn;
      const d = (i + 1) * K + j;
      idx.push(a, b, c, a, c, d);
    }
  }
  // separate end caps (hard edge)
  for (const cap of ['front', 'rear']) {
    const i = cap === 'front' ? 0 : stations - 1;
    const z = zs[i];
    const base = pos.length / 3;
    const yF = floorY(z);
    const yT = prof.yTop(z);
    pos.push(0, (yF + yT) / 2, z);
    for (let j = 0; j < K; j++) {
      const src = (i * K + j) * 3;
      pos.push(pos[src], pos[src + 1], pos[src + 2]);
    }
    for (let j = 0; j < K; j++) {
      const a = base + 1 + j;
      const b = base + 1 + ((j + 1) % K);
      if (cap === 'front') idx.push(base, b, a);
      else idx.push(base, a, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function gridGeometry(rows, cols, fn, flip = false) {
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = fn(i / (rows - 1), j / (cols - 1));
      pos.push(p.x, p.y, p.z);
      uvs.push(j / (cols - 1), i / (rows - 1));
    }
  }
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = i * cols + j + 1;
      const c = (i + 1) * cols + j + 1;
      const d = (i + 1) * cols + j;
      if (flip) idx.push(a, c, b, a, d, c);
      else idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildTopPatchGeometry(z0, z1, edgeFn, offset, rows = 80, cols = 28, expandZ = 0) {
  const zA = z0 - expandZ;
  const zB = z1 + expandZ;
  return gridGeometry(rows, cols, (v, u) => {
    const z = zA + (zB - zA) * v;
    const a = u * 2 - 1;
    const edge = Math.min(0.94, Math.max(0.05, edgeFn(z)));
    const t = edge + (1 - edge) * Math.abs(a);
    const side = a < 0 ? -1 : 1;
    const p = topPoint(z, t, side, offset);
    if (Math.abs(a) < 1e-6) { p.x = 0; }
    return p;
  });
}

export function buildTopRibbonGeometry(z0, z1, t0, t1, side, offset, rows = 34, cols = 10) {
  return gridGeometry(rows, cols, (v, u) => {
    const z = z0 + (z1 - z0) * v;
    const t = t0 + (t1 - t0) * u;
    const edgeTaper = 1;
    return topPoint(z, t * edgeTaper, side, offset);
  });
}

export function buildDoorSkinGeometry(zStart, zEnd, subStations = 34) {
  const mStart = IDX_DOOR_LOW;
  const mEnd = IDX_DOOR_TOP;
  const cols = mEnd - mStart + 1;
  const rows = subStations + 1;
  const grid = [];
  for (let i = 0; i < rows; i++) {
    const z = zStart + (zEnd - zStart) * (i / subStations);
    const half = halfRingAt(z);
    const col = [];
    for (let m = mStart; m <= mEnd; m++) {
      const x = -half[m][0];
      const y = half[m][1];
      const out = new THREE.Vector3(x, y - 0.55, 0).normalize().multiplyScalar(0.0065);
      col.push(new THREE.Vector3(x + out.x, y + out.y, z).sub(HINGE));
    }
    grid.push(col);
  }
  const pos = [];
  const idx = [];
  for (let i = 0; i < rows; i++) for (let m = 0; m < cols; m++) pos.push(grid[i][m].x, grid[i][m].y, grid[i][m].z);
  for (let i = 0; i < rows - 1; i++) {
    for (let m = 0; m < cols - 1; m++) {
      const a = i * cols + m;
      const b = (i + 1) * cols + m;
      const c = (i + 1) * cols + m + 1;
      const d = i * cols + m + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildDoorGlassGeometry(zStart, zEnd, t0, t1, offset = 0.011, rows = 24, cols = 10) {
  const g = buildTopRibbonGeometry(zStart, zEnd, t0, t1, -1, offset, rows, cols);
  g.translate(-HINGE.x, -HINGE.y, -HINGE.z);
  return g;
}

export function buildDoorRibbonGeometry(z0, z1, t0, t1, offset = 0.007) {
  const g = buildTopRibbonGeometry(z0, z1, t0, t1, -1, offset, 24, 10);
  g.translate(-HINGE.x, -HINGE.y, -HINGE.z);
  return g;
}

export function doorPointToLocal(z, y, x) {
  // for attaching side details near the door skin; finds x on the door's exterior at given z,y via closest ring side point
  return new THREE.Vector3(x, y, z).sub(HINGE);
}

export function sampleHalfSide(z, y) {
  // returns approximate exterior x on the left door side at a given height (clamped)
  const half = halfRingAt(z);
  let best = null;
  let bd = Infinity;
  for (let m = IDX_DOOR_LOW; m <= IDX_DOOR_TOP - 1; m++) {
    const a = half[m];
    const b = half[m + 1];
    if ((y >= a[1] && y <= b[1]) || (y <= a[1] && y >= b[1])) {
      const tt = Math.abs(b[1] - a[1]) < 1e-6 ? 0 : (y - a[1]) / (b[1] - a[1]);
      best = -(a[0] + (b[0] - a[0]) * tt);
      break;
    }
    const d = Math.min(Math.abs(a[1] - y), Math.abs(b[1] - y));
    if (d < bd) { bd = d; best = -a[0]; }
  }
  return best ?? -0.95;
}
