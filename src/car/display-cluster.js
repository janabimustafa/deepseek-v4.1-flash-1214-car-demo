import { W_CLUSTER, H_CLUSTER, T, MODE_ACCENTS, MODE_RANGES, rr, fillRR, strokeRR, font, txt, spaced, hazardIcon } from './display-theme.js';

function drawAsleep(ctx) {
  ctx.fillStyle = '#050607';
  ctx.fillRect(0, 0, W_CLUSTER, H_CLUSTER);
  ctx.save();
  ctx.strokeStyle = 'rgba(200,160,102,0.8)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cx = 512, cy = 186, s = 32;
  ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - s, cy - s * 0.5); ctx.lineTo(cx, cy + s * 0.95); ctx.lineTo(cx + s, cy - s * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 54, cy + 4); ctx.lineTo(cx + 54, cy + 4); ctx.stroke();
  ctx.restore();
  spaced(ctx, 'VESPER', W_CLUSTER / 2, 316, 5, { f: font(500, 13), color: 'rgba(239,232,218,0.55)', align: 'center' });
}

function drawRoadScene(ctx, st, accent, cx) {
  const roadTop = 122, roadBot = 334;
  const steer = Math.max(-1, Math.min(1, st.steer || 0));
  const skew = steer * 46;
  ctx.save();
  ctx.beginPath();
  ctx.rect(322, 86, 380, 252);
  ctx.clip();

  // horizon glow
  const rg = ctx.createLinearGradient(0, roadTop - 14, 0, roadBot);
  rg.addColorStop(0, 'rgba(239,232,218,0)');
  rg.addColorStop(0.22, 'rgba(239,232,218,0.035)');
  rg.addColorStop(1, 'rgba(239,232,218,0.085)');
  ctx.fillStyle = rg;
  ctx.fillRect(322, 86, 380, 252);
  ctx.strokeStyle = 'rgba(239,232,218,0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - 182, roadTop); ctx.lineTo(cx + 182, roadTop); ctx.stroke();

  // road body
  const xAt = (t) => cx + skew * (t * t) * 0.9;
  ctx.beginPath();
  ctx.moveTo(xAt(0) - 23, roadTop);
  ctx.lineTo(xAt(0) + 23, roadTop);
  ctx.lineTo(xAt(1) + 150, roadBot);
  ctx.lineTo(xAt(1) - 150, roadBot);
  ctx.closePath();
  const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadBot);
  roadGrad.addColorStop(0, 'rgba(239,232,218,0.035)');
  roadGrad.addColorStop(1, 'rgba(239,232,218,0.14)');
  ctx.fillStyle = roadGrad;
  ctx.fill();

  // edge lines
  ctx.strokeStyle = 'rgba(239,232,218,0.62)';
  ctx.lineWidth = 2.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(xAt(0) + s * 20 + s * 3, roadTop + 2);
    ctx.lineTo(xAt(1) + s * 144, roadBot);
    ctx.stroke();
  }
  // dashes
  ctx.strokeStyle = 'rgba(239,232,218,0.3)';
  ctx.lineWidth = 2.2;
  const phase = ((st.roadPhase || 0) % 1 + 1) % 1;
  for (let i = 0; i < 6; i++) {
    const t = ((i + phase) / 6);
    const t2 = Math.min(1, t + 0.05 + t * 0.045);
    const y1 = roadTop + 10 + (roadBot - roadTop - 10) * Math.pow(t, 1.75);
    const y2 = roadTop + 10 + (roadBot - roadTop - 10) * Math.pow(t2, 1.75);
    ctx.beginPath();
    ctx.moveTo(xAt(t), y1);
    ctx.lineTo(xAt(t2), y2);
    ctx.stroke();
  }
  // lead vehicle
  if (st.driveActive) {
    const lv = Math.max(0, Math.min(1, st.leadDist ?? 0.5));
    const ly = roadTop + 40 + lv * 88;
    const lw = 24 + lv * 26;
    const lx = xAt(0.25 + lv * 0.45);
    fillRR(ctx, lx - lw / 2, ly - lw * 0.27, lw, lw * 0.54, 5, 'rgba(239,232,218,0.16)');
    strokeRR(ctx, lx - lw / 2, ly - lw * 0.27, lw, lw * 0.54, 5, 'rgba(239,232,218,0.38)', 1.2);
    // brake glow
    fillRR(ctx, lx - lw * 0.36, ly + lw * 0.2, lw * 0.22, 3, 1.5, 'rgba(255,88,80,0.65)');
    fillRR(ctx, lx + lw * 0.14, ly + lw * 0.2, lw * 0.22, 3, 1.5, 'rgba(255,88,80,0.65)');
  }
  ctx.restore();

  // own car silhouette
  ctx.save();
  ctx.translate(cx + steer * 3, 306);
  ctx.shadowColor = accent;
  ctx.shadowBlur = 20;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-25, 18);
  ctx.quadraticCurveTo(-31, 2, -22, -10);
  ctx.quadraticCurveTo(-14, -22, 0, -24);
  ctx.quadraticCurveTo(14, -22, 22, -10);
  ctx.quadraticCurveTo(31, 2, 25, 18);
  ctx.quadraticCurveTo(18, 27, 0, 25);
  ctx.quadraticCurveTo(-18, 27, -25, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(7,8,10,0.9)';
  ctx.beginPath(); ctx.ellipse(0, -8, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 11, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCluster(ctx, st) {
  ctx.save();
  ctx.clearRect(0, 0, W_CLUSTER, H_CLUSTER);
  ctx.fillStyle = '#07080a';
  ctx.fillRect(0, 0, W_CLUSTER, H_CLUSTER);
  if (!st.power) {
    drawAsleep(ctx);
    ctx.restore();
    return;
  }
  const accent = MODE_ACCENTS[st.mode] || MODE_ACCENTS.Comfort;
  const speed = Math.round(st.speedKmh || 0);
  const blink = Math.floor(performance.now() / 380) % 2 === 0;
  const gear = st.gear || 'P';

  const bg = ctx.createRadialGradient(512, 190, 20, 512, 190, 640);
  bg.addColorStop(0, '#13171e');
  bg.addColorStop(0.55, '#0a0c10');
  bg.addColorStop(1, '#050607');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W_CLUSTER, H_CLUSTER);
  const sheen = ctx.createLinearGradient(0, 0, 0, 150);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W_CLUSTER, 150);

  ctx.strokeStyle = 'rgba(239,232,218,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12.5, 12.5, W_CLUSTER - 25, H_CLUSTER - 25);
  ctx.fillStyle = accent;
  ctx.fillRect(12, 12, 3, 46);

  // header
  txt(ctx, 'VESPER GT', 34, 46, { f: font(700, 15), color: T.ivory });
  spaced(ctx, (st.mode || 'Comfort').toUpperCase(), 152, 46, 3.2, { f: font(600, 12), color: accent });
  ctx.fillStyle = accent;
  ctx.fillRect(152, 54, 72, 2);
  txt(ctx, st.driveActive ? 'COASTAL ROUTE · SS1' : 'SHOWROOM · PARKED', 34, 72, { f: font(600, 11), color: 'rgba(239,232,218,0.42)' });

  // indicator lamps
  if (st.hazard && blink) {
    hazardIcon(ctx, 482, 44, 13, T.red);
    hazardIcon(ctx, 542, 44, 13, T.red);
  } else if (st.lights) {
    ctx.save();
    ctx.strokeStyle = T.green;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(500, 40); ctx.quadraticCurveTo(486, 46, 500, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(512, 38); ctx.lineTo(512, 54); ctx.stroke();
    ctx.restore();
  }

  // time + temp
  txt(ctx, st.time || '20:41', 966, 46, { f: font(600, 18), color: T.ivory, align: 'right' });
  txt(ctx, '14°C', 994, 46, { f: font(500, 14), color: T.dim, align: 'right' });

  // LEFT: speed
  spaced(ctx, 'SPEED', 40, 128, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.42)' });
  ctx.save();
  ctx.font = font(500, 162, T.serif);
  ctx.fillStyle = T.ivory;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(speed), 258, 264);
  ctx.restore();
  txt(ctx, 'km/h', 268, 260, { f: font(500, 17), color: T.dim });
  fillRR(ctx, 40, 288, 54, 46, 10, 'rgba(239,232,218,0.07)');
  strokeRR(ctx, 40, 288, 54, 46, 10, 'rgba(239,232,218,0.16)');
  txt(ctx, gear, 67, 323, { f: font(700, 26), color: accent, align: 'center' });
  txt(ctx, 'TRIP  128.4 km', 110, 306, { f: font(600, 12), color: T.dim });
  txt(ctx, 'ODO  2,481 km', 110, 327, { f: font(600, 12), color: 'rgba(239,232,218,0.4)' });

  // CENTRE: ADAS
  drawRoadScene(ctx, st, accent, 512);
  txt(ctx, st.driveActive ? 'LANE ASSIST · ACTIVE' : 'READY', 512, 362, { f: font(600, 11), color: st.driveActive ? accent : 'rgba(239,232,218,0.55)', align: 'center' });
  if (st.hazard) {
    fillRR(ctx, 356, 94, 312, 28, 14, 'rgba(255,88,80,0.16)');
    txt(ctx, 'HAZARD LIGHTS ACTIVE', 512, 113, { f: font(700, 11), color: T.red, align: 'center' });
  }

  // RIGHT: battery + range
  ctx.strokeStyle = 'rgba(239,232,218,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(714, 94); ctx.lineTo(714, 346); ctx.stroke();
  spaced(ctx, 'BATTERY', 738, 128, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.42)' });
  const pct = Math.round(st.batteryPct ?? 87);
  ctx.save();
  ctx.font = font(500, 80, T.serif);
  ctx.fillStyle = T.ivory;
  ctx.fillText(String(pct), 738, 208);
  ctx.restore();
  txt(ctx, '%', 838, 202, { f: font(500, 22), color: T.dim });
  strokeRR(ctx, 916, 164, 60, 30, 8, 'rgba(239,232,218,0.42)', 1.6);
  fillRR(ctx, 978, 172, 5, 14, 2, 'rgba(239,232,218,0.42)');
  fillRR(ctx, 922, 170, 44 * (pct / 100), 18, 4, accent);

  spaced(ctx, 'RANGE', 738, 252, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.42)' });
  ctx.save();
  ctx.font = font(500, 52, T.serif);
  ctx.fillStyle = T.ivory;
  ctx.fillText(String(st.rangeKm ?? 488), 738, 300);
  ctx.restore();
  txt(ctx, 'km', 880, 295, { f: font(500, 17), color: T.dim });
  txt(ctx, `${st.mode || 'Comfort'} · ${MODE_RANGES[st.mode] || ''}`, 992, 295, { f: font(600, 12), color: accent, align: 'right' });

  // POWER / REGEN bar
  const bx = 330, by = 374, bw = 364, bh = 5, mid = bx + bw / 2;
  fillRR(ctx, bx, by, bw, bh, 3, 'rgba(239,232,218,0.12)');
  ctx.fillStyle = 'rgba(239,232,218,0.45)';
  ctx.fillRect(mid - 0.5, by - 4, 1, 13);
  const pwr = Math.max(-1, Math.min(1, st.powerBar || 0));
  if (pwr >= 0) fillRR(ctx, mid, by, Math.max(1.5, pwr * (bw / 2 - 4)), bh, 3, accent);
  else fillRR(ctx, mid + pwr * (bw / 2 - 4), by, Math.max(1.5, -pwr * (bw / 2 - 4)), bh, 3, '#7fe3b4');
  txt(ctx, 'REGEN', bx, 396, { f: font(600, 9), color: 'rgba(239,232,218,0.4)' });
  txt(ctx, 'POWER', bx + bw, 396, { f: font(600, 9), color: 'rgba(239,232,218,0.4)', align: 'right' });

  // vignette
  const edge = ctx.createLinearGradient(0, 300, 0, H_CLUSTER);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 300, W_CLUSTER, 100);
  ctx.restore();
}
