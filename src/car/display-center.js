import { W_CENTER, H_CENTER, T, MODE_ACCENTS, MODE_RANGES, rr, fillRR, strokeRR, font, txt, spaced, seatIcon, fanIcon } from './display-theme.js';
import { CONTENT, drawTopBar, drawTabs, drawDock, drawNav, drawMedia } from './display-panels.js';

function stepButton(ctx, x, y, r, label) {
  ctx.save();
  ctx.strokeStyle = 'rgba(239,232,218,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = T.ivory;
  ctx.font = font(400, 36);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 3);
  ctx.restore();
}

export function drawClimate(ctx, st, accent) {
  const { ox, oy, ow, oh } = CONTENT;
  const tempL = Number(st.tempL ?? 21.5).toFixed(1);
  const tempR = Number(st.tempR ?? 20.0).toFixed(1);
  const makeTempCard = (x, w, label, temp, side) => {
    fillRR(ctx, x, oy + 8, w, 560, 28, 'rgba(18,20,24,0.94)');
    strokeRR(ctx, x + 0.5, oy + 8.5, w - 1, 559, 28, 'rgba(239,232,218,0.1)');
    spaced(ctx, label, x + 36, oy + 58, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.48)' });
    ctx.fillStyle = accent;
    ctx.fillRect(x + 36, oy + 70, 40, 2.5);
    ctx.save();
    ctx.font = font(500, 152, T.serif);
    ctx.fillStyle = T.ivory;
    ctx.textAlign = 'center';
    ctx.fillText(temp + '°', x + w / 2, oy + 296);
    ctx.restore();
    txt(ctx, 'Cabin temperature', x + w / 2, oy + 368, { f: font(500, 14), color: 'rgba(239,232,218,0.42)', align: 'center' });
    stepButton(ctx, x + 94, oy + 396, 34, '−');
    stepButton(ctx, x + w - 94, oy + 396, 34, '+');
    // divider
    ctx.strokeStyle = 'rgba(239,232,218,0.1)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 36, oy + 458); ctx.lineTo(x + w - 36, oy + 458); ctx.stroke();
    seatIcon(ctx, x + w / 2 - 52, oy + 512, 22, T.ivory, st.seatHeat ?? 0);
    txt(ctx, 'Seat heat', x + w / 2 - 8, oy + 516, { f: font(500, 18), color: T.dim });
    txt(ctx, `${st.seatHeat ?? 0} / 3`, x + w - 36, oy + 516, { f: font(600, 16), color: accent, align: 'right' });
  };
  makeTempCard(ox + 8, 432, 'DRIVER', tempL, 'L');
  makeTempCard(ox + ow - 8 - 432, 432, 'PASSENGER', tempR, 'R');

  // centre cabin-air card
  const cx = ox + 466, cw = 452;
  fillRR(ctx, cx, oy + 8, cw, 560, 28, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, cx + 0.5, oy + 8.5, cw - 1, 559, 28, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'CABIN AIR', cx + 36, oy + 58, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.48)' });
  ctx.fillStyle = accent;
  ctx.fillRect(cx + 36, oy + 70, 40, 2.5);
  const fan = Math.max(0, Math.min(7, st.fan ?? 2));
  const fx = cx + cw / 2, fy = oy + 232;
  // ring
  ctx.strokeStyle = 'rgba(239,232,218,0.12)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(fx, fy, 112, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(fx, fy, 112, -Math.PI / 2, -Math.PI / 2 + (fan / 7) * Math.PI * 2); ctx.stroke();
  fanIcon(ctx, fx, fy, 58, T.ivory, 0.35);
  txt(ctx, `FAN  ${fan}`, fx, fy + 156, { f: font(600, 15), color: T.ivory, align: 'center' });
  // auto pill + steppers
  fillRR(ctx, fx - 68, oy + 492, 136, 48, 24, 'rgba(239,232,218,0.08)');
  strokeRR(ctx, fx - 68, oy + 492, 136, 48, 24, 'rgba(239,232,218,0.2)');
  txt(ctx, 'AUTO', fx, oy + 522, { f: font(700, 13), color: accent, align: 'center' });
  stepButton(ctx, fx - 156, oy + 516, 30, '−');
  stepButton(ctx, fx + 156, oy + 516, 30, '+');
  txt(ctx, 'Air quality  ·  Clean  ·  PM2.5  4 µg/m³', cx + cw / 2, oy + 606, { f: font(500, 15), color: 'rgba(239,232,218,0.42)', align: 'center' });

  // bottom chips
  const chips = [
    ['VENTILATION', 'Face + Feet'],
    ['RECIRCULATION', st.recirc ? 'On' : 'Auto'],
    ['AIR CONDITIONING', 'On'],
  ];
  chips.forEach(([k, v], i) => {
    const xx = ox + 8 + i * 470;
    fillRR(ctx, xx, oy + 590, 444, 108, 24, 'rgba(18,20,24,0.94)');
    strokeRR(ctx, xx + 0.5, oy + 590.5, 443, 107, 24, 'rgba(239,232,218,0.1)');
    spaced(ctx, k, xx + 30, oy + 634, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.45)' });
    txt(ctx, v, xx + 30, oy + 670, { f: font(500, 22, T.serif), color: T.ivory });
  });
}

export function drawVehicle(ctx, st, accent) {
  const { ox, oy, ow } = CONTENT;
  const tyres = [
    ['FRONT LEFT', '2.4', '21°C'],
    ['FRONT RIGHT', '2.4', '21°C'],
    ['REAR LEFT', '2.6', '23°C'],
    ['REAR RIGHT', '2.6', '23°C'],
  ];
  tyres.forEach(([label, val, temp], i) => {
    const x = ox + 8 + i * 356;
    fillRR(ctx, x, oy + 8, 332, 190, 26, 'rgba(18,20,24,0.94)');
    strokeRR(ctx, x + 0.5, oy + 8.5, 331, 189, 26, 'rgba(239,232,218,0.1)');
    spaced(ctx, label, x + 28, oy + 46, 2.5, { f: font(600, 11), color: 'rgba(239,232,218,0.45)' });
    ctx.save();
    ctx.font = font(500, 60, T.serif);
    ctx.fillStyle = T.ivory;
    ctx.fillText(val, x + 28, oy + 120);
    ctx.restore();
    txt(ctx, 'bar', x + 114, oy + 118, { f: font(500, 16), color: T.dim });
    txt(ctx, temp, x + 300, oy + 118, { f: font(500, 14), color: accent, align: 'right' });
    ctx.save();
    ctx.strokeStyle = 'rgba(239,232,218,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + 272, oy + 72, 11, 21, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 272, oy + 72, 5, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    txt(ctx, '● Optimal', x + 28, oy + 162, { f: font(600, 12), color: 'rgba(143,229,189,0.88)' });
  });

  // battery card
  const bx = ox + 8, by = oy + 220, bw = 540, bh = 490;
  fillRR(ctx, bx, by, bw, bh, 28, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 28, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'BATTERY', bx + 36, by + 54, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.48)' });
  const pct = Math.round(st.batteryPct ?? 87);
  const cx = bx + bw / 2, cy = by + 204, r = 108;
  ctx.strokeStyle = 'rgba(239,232,218,0.1)'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (pct / 100) * Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.font = font(500, 78, T.serif);
  ctx.fillStyle = T.ivory;
  ctx.textAlign = 'center';
  ctx.fillText(String(pct), cx, cy + 16);
  ctx.restore();
  txt(ctx, '%', cx, cy + 52, { f: font(600, 15), color: T.dim, align: 'center' });
  txt(ctx, '488 km', cx, by + 372, { f: font(500, 42, T.serif), color: T.ivory, align: 'center' });
  txt(ctx, 'Estimated range · 108 kWh', cx, by + 404, { f: font(500, 15), color: T.dim, align: 'center' });
  ctx.strokeStyle = 'rgba(239,232,218,0.1)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(bx + 36, by + 434); ctx.lineTo(bx + bw - 36, by + 434); ctx.stroke();
  txt(ctx, 'Consumption', bx + 36, by + 468, { f: font(500, 14), color: T.dim });
  txt(ctx, '17.8 kWh / 100 km', bx + bw - 36, by + 468, { f: font(600, 15), color: T.ivory, align: 'right' });

  // drive modes
  const dx = ox + 572, dy = by, dw = 816;
  fillRR(ctx, dx, dy, dw, 300, 28, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, dx + 0.5, dy + 0.5, dw - 1, 299, 28, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'DRIVE MODE', dx + 36, dy + 50, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.48)' });
  const modes = ['Comfort', 'Sport', 'Track', 'Range'];
  const subs = ['Long-legged', 'Sharper response', 'Full response', 'Stretched horizon'];
  modes.forEach((m, i) => {
    const mx = dx + 32 + (i % 2) * 382, my = dy + 76 + Math.floor(i / 2) * 102, mw = 366, mh = 86;
    const active = st.mode === m;
    const mc = MODE_ACCENTS[m];
    fillRR(ctx, mx, my, mw, mh, 20, active ? 'rgba(239,232,218,0.1)' : 'rgba(239,232,218,0.028)');
    strokeRR(ctx, mx + 0.5, my + 0.5, mw - 1, mh - 1, 20, active ? mc : 'rgba(239,232,218,0.1)', active ? 1.6 : 1);
    if (active) fillRR(ctx, mx + 18, my + 24, 3, mh - 48, 2, mc);
    txt(ctx, m, mx + 38, my + 44, { f: font(600, 21), color: active ? T.ivory : T.dim });
    txt(ctx, MODE_RANGES[m], mx + mw - 24, my + 44, { f: font(500, 15), color: active ? mc : 'rgba(239,232,218,0.35)', align: 'right' });
    txt(ctx, subs[i], mx + 38, my + 66, { f: font(500, 12), color: 'rgba(239,232,218,0.4)' });
  });

  // lights panel
  const lx = dx, ly = dy + 320, lw = dw, lh = 170;
  fillRR(ctx, lx, ly, lw, lh, 28, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, lx + 0.5, ly + 0.5, lw - 1, lh - 1, 28, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'EXTERIOR LIGHTS', lx + 36, ly + 48, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.48)' });
  const pillX = lx + 36, pillY = ly + 76, pillW = 154, pillH = 58;
  fillRR(ctx, pillX, pillY, pillW, pillH, 29, st.lights ? 'rgba(239,232,218,0.12)' : 'rgba(239,232,218,0.04)');
  strokeRR(ctx, pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1, 29, st.lights ? accent : 'rgba(239,232,218,0.18)', 1.4);
  ctx.fillStyle = st.lights ? accent : 'rgba(239,232,218,0.4)';
  ctx.beginPath(); ctx.arc(pillX + (st.lights ? 124 : 30), pillY + 29, 19, 0, Math.PI * 2); ctx.fill();
  txt(ctx, st.lights ? 'ON' : 'AUTO', pillX + (st.lights ? 66 : 94), pillY + 35, { f: font(600, 13), color: st.lights ? T.ivory : T.dim, align: 'center' });
  txt(ctx, 'Full signature headlamps and horizon tail light', lx + 222, ly + 100, { f: font(500, 16), color: T.dim });
  txt(ctx, 'Hazard lights flash both indicators', lx + 222, ly + 128, { f: font(500, 15), color: 'rgba(239,232,218,0.38)' });
  txt(ctx, 'TRIP  128.4 km', lx + lw - 36, ly + 100, { f: font(600, 15), color: T.ivory, align: 'right' });
  txt(ctx, 'ODO  2,481 km', lx + lw - 36, ly + 128, { f: font(500, 14), color: 'rgba(239,232,218,0.4)', align: 'right' });
}

export function getCenterHotspots(st) {
  const zones = [];
  ['nav', 'media', 'climate', 'vehicle'].forEach((id, i) => zones.push({ action: `tab:${id}`, rect: [24, 150 + i * 146, 118, 118] }));
  // dock
  zones.push({ action: 'tempL-', rect: [34, 914, 50, 64] });
  zones.push({ action: 'tempL+', rect: [152, 914, 50, 64] });
  zones.push({ action: 'fan-', rect: [218, 914, 42, 64] });
  zones.push({ action: 'fan+', rect: [322, 914, 46, 64] });
  zones.push({ action: 'seat', rect: [380, 914, 82, 64] });
  zones.push({ action: 'prev', rect: [1256, 910, 54, 70] });
  zones.push({ action: 'next', rect: [1308, 910, 46, 70] });
  zones.push({ action: 'play', rect: [1348, 908, 60, 72] });
  const { ox, oy, ow } = CONTENT;
  if (st.tab === 'media') {
    const rx = ox + 680, ty = oy + 452;
    zones.push({ action: 'play', rect: [rx + 106, ty - 62, 124, 124] });
    zones.push({ action: 'prev', rect: [rx - 6, ty - 46, 96, 92] });
    zones.push({ action: 'next', rect: [rx + 236, ty - 46, 96, 92] });
  }
  if (st.tab === 'climate') {
    zones.push({ action: 'tempL-', rect: [ox + 8 + 94 - 42, oy + 396 - 42, 84, 84] });
    zones.push({ action: 'tempL+', rect: [ox + 8 + 432 - 94 - 42, oy + 396 - 42, 84, 84] });
    zones.push({ action: 'tempR-', rect: [ox + ow - 8 - 432 + 94 - 42, oy + 396 - 42, 84, 84] });
    zones.push({ action: 'tempR+', rect: [ox + ow - 8 - 94 - 42, oy + 396 - 42, 84, 84] });
    const fx = ox + 466 + 452 / 2;
    zones.push({ action: 'fan-', rect: [fx - 156 - 40, oy + 516 - 40, 80, 80] });
    zones.push({ action: 'fan+', rect: [fx + 156 - 40, oy + 516 - 40, 80, 80] });
    zones.push({ action: 'auto', rect: [fx - 68, oy + 492, 136, 48] });
    zones.push({ action: 'seat', rect: [ox + 8 + 150, oy + 474, 136, 74] });
  }
  if (st.tab === 'vehicle') {
    const dx = ox + 572, dy = oy + 220;
    ['Comfort', 'Sport', 'Track', 'Range'].forEach((m, i) => {
      zones.push({ action: `mode:${m}`, rect: [dx + 32 + (i % 2) * 382, dy + 76 + Math.floor(i / 2) * 102, 366, 86] });
    });
    zones.push({ action: 'lights', rect: [dx + 36, dy + 320 + 76, 154, 58] });
    zones.push({ action: 'hazard', rect: [dx + 540, dy + 320 + 76, 240, 58] });
  }
  return zones;
}

export function hitCenter(u, v, st) {
  const px = u * W_CENTER;
  const py = (1 - v) * H_CENTER;
  const zones = getCenterHotspots(st);
  for (let i = zones.length - 1; i >= 0; i--) {
    const [x, y, w, h] = zones[i].rect;
    if (px >= x && px <= x + w && py >= y && py <= y + h) return zones[i].action;
  }
  return null;
}

export function drawCenter(ctx, st) {
  ctx.save();
  ctx.clearRect(0, 0, W_CENTER, H_CENTER);
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, W_CENTER, H_CENTER);
  bg.addColorStop(0, '#0c0e12');
  bg.addColorStop(0.55, '#080a0d');
  bg.addColorStop(1, '#050608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W_CENTER, H_CENTER);
  const accent = MODE_ACCENTS[st.mode] || MODE_ACCENTS.Comfort;
  if (!st.power) {
    // asleep glass
    const g = ctx.createRadialGradient(800, 440, 20, 800, 480, 700);
    g.addColorStop(0, 'rgba(255,255,255,0.045)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W_CENTER, H_CENTER);
    ctx.save();
    ctx.strokeStyle = 'rgba(200,160,102,0.55)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(800, 440, 54, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(776, 428); ctx.lineTo(800, 468); ctx.lineTo(824, 428); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(766, 474); ctx.lineTo(834, 474); ctx.stroke();
    ctx.restore();
    txt(ctx, 'VESPER', 800, 560, { f: font(600, 22), color: 'rgba(239,232,218,0.65)', align: 'center' });
    ctx.save();
    ctx.font = font(500, 26, T.serif);
    ctx.fillStyle = 'rgba(239,232,218,0.4)';
    ctx.font = 'italic ' + font(500, 26, T.serif);
    ctx.textAlign = 'center';
    ctx.fillText('Press Start. The car wakes.', 800, 606);
    ctx.restore();
    ctx.restore();
    return;
  }
  drawTopBar(ctx, st, accent);
  drawTabs(ctx, st, accent);
  // content
  ctx.save();
  ctx.beginPath();
  ctx.rect(CONTENT.ox - 8, 92, CONTENT.ow + 16, 796);
  ctx.clip();
  if (st.tab === 'nav') drawNav(ctx, st, accent);
  else if (st.tab === 'media') drawMedia(ctx, st, accent);
  else if (st.tab === 'climate') drawClimate(ctx, st, accent);
  else drawVehicle(ctx, st, accent);
  ctx.restore();
  drawDock(ctx, st, accent);
  // glass sheen
  const sheen = ctx.createLinearGradient(0, 0, 700, 500);
  sheen.addColorStop(0, 'rgba(255,255,255,0.035)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W_CENTER, H_CENTER);
  ctx.strokeStyle = 'rgba(239,232,218,0.12)';
  ctx.lineWidth = 2;
  rr(ctx, 1, 1, W_CENTER - 2, H_CENTER - 2, 0);
  ctx.stroke();
  ctx.restore();
}
