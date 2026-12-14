const DEG = Math.PI / 180;
const G = 9.81;
const WHEELBASE = 2.96;
const WHEEL_RADIUS = 0.37;
const STEP = 1 / 120;
const MAX_DT = 0.1;
const REVERSE_MAX = 28 / 3.6;

const MODES = {
  Comfort: { vmax: 220 / 3.6, accel: 8.2, power: 1.4, brake: 10.2, regen: 0.8, grip: 0.85, handbrake: 12, reverseAccel: 3.2, steerRate: 2.2, steerReturn: 3.5 },
  Sport:   { vmax: 250 / 3.6, accel: 11.0, power: 1.35, brake: 10.8, regen: 0.8, grip: 1.0, handbrake: 14, reverseAccel: 3.2, steerRate: 2.6, steerReturn: 4.0 },
  Track:   { vmax: 250 / 3.6, accel: 13.0, power: 1.3, brake: 11.6, regen: 0.8, grip: 1.1, handbrake: 15, reverseAccel: 3.2, steerRate: 3.2, steerReturn: 4.5 },
  Range:   { vmax: 160 / 3.6, accel: 4.6, power: 1.6, brake: 9.5, regen: 1.5, grip: 0.75, handbrake: 12, reverseAccel: 2.4, steerRate: 1.8, steerReturn: 3.0 },
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export class VehicleDynamics {
  constructor() {
    this.mode = 'Comfort';
    this.reset();
  }

  reset() {
    this.x = 0;
    this.z = 0;
    this.yaw = 0;
    this.speed = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.throttle = 0;
    this.brake = 0;
    this.lateralG = 0;
    this.longitudinalG = 0;
    this._acc = 0;
  }

  setMode(mode) {
    if (typeof mode === 'string') {
      const key = Object.keys(MODES).find((m) => m.toLowerCase() === mode.toLowerCase());
      if (key) this.mode = key;
    }
    return this.mode;
  }

  _maxSteer() {
    const frac = clamp(Math.abs(this.speed) / (250 / 3.6), 0, 1);
    return (32 - (32 - 4.5) * frac) * DEG;
  }

  _substep(th, br, hb, steerInput, dt) {
    const p = MODES[this.mode];
    const v0 = this.speed;

    const maxSteer = this._maxSteer();
    const targetSteer = clamp(steerInput, -1, 1) * maxSteer;
    const returning = Math.abs(targetSteer) < Math.abs(this.steerAngle) || targetSteer * this.steerAngle < 0;
    const rate = returning ? p.steerReturn : p.steerRate;
    const dSteer = targetSteer - this.steerAngle;
    const maxD = rate * dt;
    this.steerAngle += clamp(dSteer, -maxD, maxD);

    let acc = 0;
    if (hb > 0) {
      if (v0 > 0) acc = -p.handbrake * hb;
      else if (v0 < 0) acc = p.handbrake * hb;
    } else if (br > 0) {
      if (v0 > 0.001) acc = -p.brake * br;
      else if (th === 0) {
        const ratio = clamp(-v0 / REVERSE_MAX, 0, 1);
        acc = -p.reverseAccel * br * (1 - ratio);
        if (-v0 >= REVERSE_MAX) acc = 0;
      }
    } else if (th > 0) {
      const taper = Math.max(0, 1 - Math.pow(clamp(v0 / p.vmax, 0, 1), p.power));
      acc = p.accel * th * taper;
      if (acc > p.brake) acc = p.brake;
      if (this.mode === 'Range') acc *= 0.85 + 0.15 * clamp(v0 / 5, 0, 1);
    } else if (v0 !== 0) {
      acc = v0 > 0 ? -p.regen : p.regen;
    }

    let v = v0 + acc * dt;
    if (v0 >= 0 && v < 0 && !(br > 0 && hb === 0 && th === 0 && v0 <= 0.001)) v = 0;
    if (v0 < 0 && v > 0 && th > 0 && br === 0 && hb === 0) v = 0;
    if (v > p.vmax) v = p.vmax;
    if (v < -REVERSE_MAX) v = -REVERSE_MAX;
    if (v !== 0 && Math.abs(v) < 1e-4 && th === 0 && br === 0 && hb === 0) v = 0;

    let yawRate = 0;
    if (Math.abs(v) > 1e-4) {
      yawRate = -(v * Math.tan(this.steerAngle)) / WHEELBASE;
      if (Math.abs(v) > 0.5) {
        const maxYaw = (p.grip * G) / Math.abs(v);
        yawRate = clamp(yawRate, -maxYaw, maxYaw);
      }
    }

    this.speed = v;
    this.yaw += yawRate * dt;
    if (this.yaw > Math.PI) this.yaw -= 2 * Math.PI;
    else if (this.yaw < -Math.PI) this.yaw += 2 * Math.PI;

    const vMid = 0.5 * (v0 + v);
    this.x += -Math.sin(this.yaw) * vMid * dt;
    this.z += -Math.cos(this.yaw) * vMid * dt;
    this.wheelSpin += (vMid / WHEEL_RADIUS) * dt;

    const longG = (v - v0) / dt / G;
    this.longitudinalG += (longG - this.longitudinalG) * Math.min(1, dt * 20);
    const latG = (-v * yawRate) / G;
    this.lateralG += (latG - this.lateralG) * Math.min(1, dt * 20);
  }

  step(input, dt) {
    const inp = input || {};
    const th = clamp(num(inp.throttle), 0, 1);
    const br = clamp(num(inp.brake), 0, 1);
    const hb = inp.handbrake ? 1 : 0;
    const steer = clamp(num(inp.steer), -1, 1);
    let remaining = clamp(num(dt), 0, MAX_DT);
    this.throttle = th;
    this.brake = br;
    this._acc += remaining;
    while (this._acc >= STEP - 1e-9) {
      this._substep(th, br, hb, steer, STEP);
      this._acc -= STEP;
    }
    if (this._acc < 0) this._acc = 0;
  }

  snapshot() {
    return {
      x: this.x, z: this.z, yaw: this.yaw, speed: this.speed,
      steerAngle: this.steerAngle, wheelSpin: this.wheelSpin,
      throttle: this.throttle, brake: this.brake, mode: this.mode,
      lateralG: this.lateralG, longitudinalG: this.longitudinalG,
    };
  }
}
