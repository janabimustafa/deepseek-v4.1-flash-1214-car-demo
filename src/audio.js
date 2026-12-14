// VESPER GT — synthesized audio (Web Audio, no assets)
export function createVesperAudio() {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  let ctx = null, master, comp, noiseBuf, muted = false, unlocked = false, started = false, scene = 'showroom';
  let room, pad, padG, drive, motor, motorF, whine, motorG, roadF, roadG, windF, windG, regen, regenG, hornG, hornA, hornB;
  const MODES = {
    comfort: { cut: 900,  lean: 0.9, whine: 0.25, regen: 0.8, road: 0.8, wave: 'sawtooth' },
    sport:   { cut: 1600, lean: 1.15, whine: 0.55, regen: 1.0, road: 1.0, wave: 'sawtooth' },
    track:   { cut: 2600, lean: 1.3, whine: 1.0, regen: 1.15, road: 1.2, wave: 'square' },
    range:   { cut: 520,  lean: 0.6, whine: 0.12, regen: 1.25, road: 0.6, wave: 'triangle' }
  };
  const now = () => ctx.currentTime;
  const gain = (v, dest) => { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; };
  const osc = (type, f, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(); return o; };
  const noiseSrc = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(0, Math.random() * 1.5); return s; };
  const filt = (type, f, q, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };

  function build() {
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.006; comp.release.value = 0.22;
    comp.connect(ctx.destination);
    master = gain(0, comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Showroom: low room tone + quiet pad
    room = gain(0, master);
    noiseSrc().connect(filt('lowpass', 190, 0.5, gain(0.55, room)));
    const padBus = gain(0.9, room);
    padG = gain(0.05, padBus);
    pad = [osc('sine', 55, padG), osc('sine', 82.6, padG), osc('triangle', 110.4, gain(0.4, padG))];

    // Drive voices (persistent)
    drive = gain(0, master);
    motorG = gain(0.0001, drive);
    motorF = filt('lowpass', 1100, 0.8, motorG);
    motor = osc('sawtooth', 40, motorF);
    osc('sine', 160, gain(0.2, motorG));
    roadG = gain(0.0001, drive); roadF = filt('bandpass', 320, 0.6, roadG);
    noiseSrc().connect(filt('lowpass', 900, 0.5, roadF));
    windG = gain(0.0001, drive); windF = filt('bandpass', 900, 0.9, windG);
    noiseSrc().connect(windF);
    regenG = gain(0.0001, drive); regen = osc('triangle', 300, regenG);

    // Horn
    hornG = gain(0, master);
    hornA = osc('sawtooth', 420, filt('lowpass', 1500, 0.7, hornG));
    hornB = osc('sawtooth', 520, filt('lowpass', 1500, 0.7, hornG));
  }

  async function unlock() {
    if (!AC) return;
    if (!ctx) build();
    try { if (ctx.state !== 'running') await ctx.resume(); } catch (e) {}
    if (!unlocked) { unlocked = true; applyScene(); master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.15); }
  }
  function ramp(p, v, t = 0.08) { try { p.setTargetAtTime(v, now(), t); } catch (e) {} }
  function blip(type, f0, f1, t, dur, vol, dest) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || master); o.start(t); o.stop(t + dur + 0.03);
  }
  function setMuted(b) { muted = !!b; if (ctx) ramp(master.gain, muted ? 0 : 0.9, 0.05); }
  function uiHover() { if (ctx) blip('sine', 1900, 1500, now(), 0.035, 0.05); }
  function uiClick() { if (ctx) { blip('triangle', 900, 520, now(), 0.05, 0.12); blip('sine', 2400, 1900, now(), 0.02, 0.05); } }
  function uiConfirm() { if (ctx) { const t = now(); blip('sine', 587.3, 587.3, t, 0.16, 0.11); blip('sine', 880, 880, t + 0.1, 0.24, 0.11); } }
  function chime(kind) {
    if (!ctx) return; const t = now();
    if (kind === 'welcome') { [440, 659.3, 880].forEach((f, i) => blip('sine', f, f, t + i * 0.11, 0.5, 0.1)); }
    else if (kind === 'sleep') { [659.3, 440, 329.6].forEach((f, i) => blip('sine', f, f * 0.98, t + i * 0.13, 0.5, 0.09)); }
    else { blip('square', 311, 311, t, 0.12, 0.06); blip('square', 311, 311, t + 0.18, 0.12, 0.06); }
  }
  function door(open) {
    if (!ctx) return; const t = now(), sv = gain(0.0001, master);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(open ? 170 : 230, t); o.frequency.linearRampToValueAtTime(open ? 260 : 150, t + 0.5);
    sv.gain.setValueAtTime(0.0001, t); sv.gain.exponentialRampToValueAtTime(0.07, t + 0.06); sv.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(filt('bandpass', 760, 2.2, sv)); o.start(t); o.stop(t + 0.6);
    const th = open ? 0.5 : 0.62;
    blip('sine', 95, 48, t + th, 0.16, 0.22);
    if (!open) blip('triangle', 1400, 900, t + th, 0.03, 0.04);
  }
  function horn(on) { if (ctx) ramp(hornG.gain, on ? 0.14 : 0.0001, on ? 0.02 : 0.06); }
  function applyScene() {
    if (!ctx) return;
    ramp(room.gain, scene === 'showroom' ? 0.8 : 0.1, 0.6);
    ramp(drive.gain, scene === 'drive' && started ? 0.8 : 0.0001, 0.4);
  }
  function setAmbient(s) { scene = s === 'drive' ? 'drive' : 'showroom'; if (scene === 'drive') started = true; applyScene(); }
  function start() { started = true; applyScene(); }
  function stop() { started = false; if (ctx) { ramp(drive.gain, 0.0001, 0.3); ramp(hornG.gain, 0.0001, 0.05); } }
  function setDriving(st = {}) {
    if (!ctx || !started) return;
    const m = MODES[String(st.mode || 'comfort').toLowerCase()] || MODES.comfort;
    const sp = Math.max(0, Math.min(320, +st.speedKmh || 0)), th = Math.max(0, Math.min(1, +st.throttle || 0)), rg = Math.max(0, Math.min(1, +st.regen || 0));
    const f = 34 + sp * 0.42 * m.lean + th * 28;
    ramp(motor.frequency, f, 0.05);
    if (motor.type !== m.wave) motor.type = m.wave;
    ramp(motorF.frequency, m.cut * (0.55 + sp / 260 + th * 0.5), 0.08);
    ramp(motorG.gain, 0.004 + (0.015 + Math.min(1, sp / 90) * 0.09 + th * 0.11) * m.whine, 0.07);
    ramp(windG.gain, 0.0001 + Math.min(1, sp / 150) * 0.14 * m.road, 0.1);
    ramp(roadG.gain, 0.0001 + Math.min(1, sp / 120) * 0.16 * m.road, 0.1);
    ramp(windF.frequency, 700 + sp * 6, 0.1);
    ramp(roadF.frequency, 220 + sp * 2.6, 0.1);
    ramp(regen.frequency, 65 + sp * 1.9 + th * 40, 0.06);
    ramp(regenG.gain, rg > 0.01 ? (0.05 + rg * 0.16) * m.regen : 0.0001, rg > 0.01 ? 0.07 : 0.18);
    ramp(drive.gain, st.active === false ? 0.0001 : 0.8, 0.35);
  }
  function dispose() {
    try { [motor, whine, regen, hornA, hornB, ...(pad || [])].forEach(o => o && o.stop()); if (ctx) ctx.close(); } catch (e) {}
    ctx = null; unlocked = false; started = false;
  }
  return { unlock, setMuted, uiHover, uiClick, uiConfirm, chime, door, start, stop, horn, setDriving, setAmbient, dispose };
}
