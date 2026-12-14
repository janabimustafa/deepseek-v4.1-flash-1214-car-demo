import { T, MODE_ACCENTS, MODE_RANGES, TRACKS, rr, fillRR, strokeRR, font, txt, spaced, arrowIcon, playIcon, seatIcon, fanIcon, navIcon, mediaIcon, controlsIcon, fmtTime } from './display-theme.js';

export const CONTENT = { ox: 172, oy: 108, ow: 1400, oh: 768 };

export function drawTopBar(ctx, st, accent) {
  txt(ctx, 'VESPER', 44, 51, { f: font(700, 23), color: T.ivory });
  ctx.fillStyle = T.brass;
  ctx.fillRect(152, 33, 1.5, 21);
  txt(ctx, 'GT', 166, 51, { f: font(600, 15), color: T.brass });
  txt(ctx, st.driveActive ? 'Coastal Route · SS1' : 'Turin Atelier', 236, 50, { f: font(500, 16), color: T.dim });
  txt(ctx, st.time || '20:41', 1418, 51, { f: font(600, 22), color: T.ivory, align: 'right' });
  txt(ctx, '14°C', 1460, 50, { f: font(500, 17), color: T.dim });
  strokeRR(ctx, 1520, 30, 44, 24, 6, 'rgba(239,232,218,0.4)', 1.5);
  fillRR(ctx, 1566, 36, 4, 12, 2, 'rgba(239,232,218,0.4)');
  fillRR(ctx, 1525, 35, 34 * ((st.batteryPct ?? 87) / 100), 14, 3, accent);
  ctx.strokeStyle = 'rgba(239,232,218,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(24, 84); ctx.lineTo(1576, 84); ctx.stroke();
}

export function drawTabs(ctx, st, accent) {
  const tabs = [
    { id: 'nav', label: 'NAV', icon: navIcon },
    { id: 'media', label: 'MEDIA', icon: mediaIcon },
    { id: 'climate', label: 'CLIMATE', icon: (c, x, y, s, col) => fanIcon(c, x, y, s, col, 0.3) },
    { id: 'vehicle', label: 'VEHICLE', icon: controlsIcon },
  ];
  tabs.forEach((t, i) => {
    const x = 24, y = 150 + i * 146, w = 118, h = 118;
    const active = st.tab === t.id;
    if (active) {
      fillRR(ctx, x, y, w, h, 20, 'rgba(239,232,218,0.08)');
      fillRR(ctx, x, y + 26, 3, h - 52, 2, accent);
      ctx.strokeStyle = 'rgba(239,232,218,0.1)';
      ctx.lineWidth = 1;
      rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 20);
      ctx.stroke();
    }
    const col = active ? T.ivory : 'rgba(239,232,218,0.45)';
    t.icon(ctx, x + w / 2, y + 42, 18, col);
    spaced(ctx, t.label, x + w / 2, y + 90, 2.2, { f: font(600, 11), color: col, align: 'center' });
  });
}

export function drawDock(ctx, st, accent) {
  const x = 24, y = 900, w = 1552, h = 78;
  fillRR(ctx, x, y, w, h, 22, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 22, 'rgba(239,232,218,0.1)');
  const div = (xx) => {
    ctx.strokeStyle = 'rgba(239,232,218,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xx, y + 20); ctx.lineTo(xx, y + h - 20); ctx.stroke();
  };
  // driver temperature
  spaced(ctx, 'DRIVER', 52, y + 31, 2, { f: font(600, 10), color: 'rgba(239,232,218,0.44)' });
  txt(ctx, '−', 56, y + 58, { f: font(500, 24), color: T.dim });
  txt(ctx, `${Number(st.tempL ?? 21.5).toFixed(1)}°`, 82, y + 59, { f: font(500, 28, T.serif), color: T.ivory });
  txt(ctx, '+', 176, y + 58, { f: font(500, 22), color: T.dim });
  div(214);
  // fan
  spaced(ctx, 'FAN', 232, y + 31, 2, { f: font(600, 10), color: 'rgba(239,232,218,0.44)' });
  txt(ctx, '−', 232, y + 58, { f: font(500, 24), color: T.dim });
  for (let i = 0; i < 5; i++) {
    fillRR(ctx, 260 + i * 13, y + 48 - i * 3, 7, 8 + i * 3, 3, i < (st.fan ?? 2) ? accent : 'rgba(239,232,218,0.16)');
  }
  txt(ctx, '+', 334, y + 58, { f: font(500, 22), color: T.dim });
  div(368);
  // seat
  spaced(ctx, 'SEAT', 386, y + 31, 2, { f: font(600, 10), color: 'rgba(239,232,218,0.44)' });
  seatIcon(ctx, 406, y + 54, 15, T.ivory, st.seatHeat ?? 0);
  div(462);
  // media mini
  const tr = TRACKS[(st.trackIndex || 0) % TRACKS.length];
  spaced(ctx, 'NOW PLAYING', 486, y + 31, 2, { f: font(600, 10), color: 'rgba(239,232,218,0.44)' });
  txt(ctx, `${tr.title} — ${tr.artist}`, 486, y + 58, { f: font(500, 20, T.serif), color: T.ivory });
  // transport
  ctx.save();
  ctx.fillStyle = T.dim;
  ctx.strokeStyle = T.dim;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  // prev
  ctx.beginPath(); ctx.moveTo(1285, y + 31); ctx.lineTo(1272, y + 39); ctx.lineTo(1285, y + 47); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1272, y + 31); ctx.lineTo(1272, y + 47); ctx.stroke();
  // next
  ctx.beginPath(); ctx.moveTo(1317, y + 31); ctx.lineTo(1330, y + 39); ctx.lineTo(1317, y + 47); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1330, y + 31); ctx.lineTo(1330, y + 47); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(1376, y + 39, 23, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  playIcon(ctx, 1377, y + 39, 14, T.ivory, !st.playing);
  for (let i = 0; i < 4; i++) fillRR(ctx, 1432 + i * 8, y + 52 - i * 5, 4, 8 + i * 5, 2, i < 3 ? 'rgba(239,232,218,0.55)' : 'rgba(239,232,218,0.18)');
  txt(ctx, 'Aurelia Radio', 1478, y + 45, { f: font(600, 12), color: T.dim });
  txt(ctx, 'Live', 1478, y + 62, { f: font(600, 12), color: accent });
}

export function drawNav(ctx, st, accent) {
  const { ox, oy, ow, oh } = CONTENT;
  const mapX = ox + 8, mapY = oy + 8, mapW = 860, mapH = oh - 16;
  ctx.save();
  rr(ctx, mapX, mapY, mapW, mapH, 26);
  ctx.clip();
  const mg = ctx.createLinearGradient(mapX, mapY, mapX + mapW, mapY + mapH);
  mg.addColorStop(0, '#161a20');
  mg.addColorStop(1, '#0a0d11');
  ctx.fillStyle = mg;
  ctx.fillRect(mapX, mapY, mapW, mapH);
  // sea
  ctx.fillStyle = '#0b1a24';
  ctx.beginPath();
  ctx.moveTo(mapX + 600, mapY + mapH);
  ctx.bezierCurveTo(mapX + 655, mapY + 535, mapX + 730, mapY + 390, mapX + mapW, mapY + 300);
  ctx.lineTo(mapX + mapW, mapY + mapH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(133,196,224,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mapX + 600, mapY + mapH);
  ctx.bezierCurveTo(mapX + 655, mapY + 535, mapX + 730, mapY + 390, mapX + mapW, mapY + 300);
  ctx.stroke();
  // city blocks
  let seed = 19;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 26; i++) {
    const bx = mapX + 40 + rnd() * (mapW - 280);
    const by = mapY + 50 + rnd() * (mapH - 190);
    const bw = 38 + rnd() * 108;
    const bh = 28 + rnd() * 74;
    if (bx > mapX + 560 && by > mapY + 310) continue;
    if (bx < mapX + 250 && by < mapY + 215) {
      fillRR(ctx, bx, by, bw, bh, 18, 'rgba(45,82,66,0.42)');
    } else {
      fillRR(ctx, bx, by, bw, bh, 9, 'rgba(239,232,218,0.032)');
      strokeRR(ctx, bx + 0.5, by + 0.5, bw, bh, 9, 'rgba(239,232,218,0.06)');
    }
  }
  // minor streets
  ctx.strokeStyle = 'rgba(239,232,218,0.07)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const yy = mapY + 78 + i * 86;
    ctx.beginPath();
    ctx.moveTo(mapX, yy);
    ctx.bezierCurveTo(mapX + 260, yy - 40 + (i % 3) * 22, mapX + 520, yy + 36, mapX + mapW, yy - 44);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const xx = mapX + 96 + i * 118;
    ctx.beginPath();
    ctx.moveTo(xx, mapY);
    ctx.bezierCurveTo(xx - 30, mapY + 220, xx + 34, mapY + 460, xx - 20, mapY + mapH);
    ctx.stroke();
  }
  // main road
  ctx.strokeStyle = 'rgba(239,232,218,0.16)';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mapX - 20, mapY + 572);
  ctx.bezierCurveTo(mapX + 180, mapY + 510, mapX + 270, mapY + 390, mapX + 440, mapY + 366);
  ctx.bezierCurveTo(mapX + 600, mapY + 344, mapX + 642, mapY + 196, mapX + 790, mapY + 152);
  ctx.stroke();
  // route
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(mapX + 196, mapY + 556);
  ctx.bezierCurveTo(mapX + 270, mapY + 498, mapX + 300, mapY + 420, mapX + 440, mapY + 386);
  ctx.bezierCurveTo(mapX + 592, mapY + 352, mapX + 650, mapY + 238, mapX + 760, mapY + 176);
  ctx.stroke();
  // start dot
  ctx.fillStyle = T.ivory;
  ctx.beginPath(); ctx.arc(mapX + 196, mapY + 556, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(mapX + 196, mapY + 556, 4.5, 0, Math.PI * 2); ctx.fill();
  // destination pin
  ctx.save();
  ctx.translate(mapX + 760, mapY + 176);
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(0, -14, 15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(0, 12); ctx.lineTo(6, -3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0b0c0f';
  ctx.beginPath(); ctx.arc(0, -14, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // labels
  txt(ctx, 'Portofino', mapX + 700, mapY + 128, { f: font(600, 16), color: T.ivory, align: 'center' });
  txt(ctx, 'Torino', mapX + 160, mapY + 602, { f: font(600, 16), color: T.dim, align: 'center' });
  txt(ctx, 'Ligurian Sea', mapX + 420, mapY + 520, { f: font(500, 19, T.serif), color: 'rgba(160,205,225,0.55)' });
  // water wave strokes
  ctx.strokeStyle = 'rgba(160,205,225,0.14)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    const wy = mapY + 450 + k * 52;
    const wx = mapX + 510 + k * 54;
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 26, wy - 8, wx + 54, wy);
    ctx.quadraticCurveTo(wx + 82, wy + 8, wx + 110, wy);
    ctx.stroke();
  }
  // current position chevron
  ctx.save();
  ctx.translate(mapX + 300, mapY + 440);
  ctx.rotate(2.5);
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(239,232,218,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  // compass
  ctx.save();
  ctx.translate(mapX + 58, mapY + 58);
  ctx.strokeStyle = 'rgba(239,232,218,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(5, 2); ctx.lineTo(0, -1); ctx.lineTo(-5, 2); ctx.closePath(); ctx.fill();
  txt(ctx, 'N', 0, -27, { f: font(700, 10), color: 'rgba(239,232,218,0.65)', align: 'center' });
  ctx.restore();
  // live traffic chip
  fillRR(ctx, mapX + 96, mapY + 34, 156, 42, 21, 'rgba(7,8,10,0.72)');
  txt(ctx, '● LIVE TRAFFIC', mapX + 174, mapY + 61, { f: font(600, 12), color: T.ivory, align: 'center' });
  // scale bar
  ctx.strokeStyle = 'rgba(239,232,218,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mapX + 40, mapY + mapH - 34); ctx.lineTo(mapX + 116, mapY + mapH - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mapX + 40, mapY + mapH - 40); ctx.lineTo(mapX + 40, mapY + mapH - 28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mapX + 116, mapY + mapH - 40); ctx.lineTo(mapX + 116, mapY + mapH - 28); ctx.stroke();
  txt(ctx, '10 km', mapX + 128, mapY + mapH - 29, { f: font(600, 11), color: 'rgba(239,232,218,0.5)' });
  ctx.restore();

  // right cards
  const rx = ox + 892, rw = 500;
  fillRR(ctx, rx, oy + 8, rw, 236, 26, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, rx + 0.5, oy + 8.5, rw - 1, 235, 26, 'rgba(239,232,218,0.1)');
  fillRR(ctx, rx + 32, oy + 40, 86, 86, 22, 'rgba(239,232,218,0.08)');
  arrowIcon(ctx, rx + 75, oy + 83, 'up', accent, 28);
  spaced(ctx, 'NEXT', rx + 148, oy + 60, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.45)' });
  txt(ctx, '400 m', rx + 146, oy + 104, { f: font(500, 46, T.serif), color: T.ivory });
  txt(ctx, 'Keep left onto Via del Mare', rx + 148, oy + 136, { f: font(500, 16), color: T.dim });
  ctx.strokeStyle = 'rgba(239,232,218,0.1)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx + 32, oy + 170); ctx.lineTo(rx + rw - 32, oy + 170); ctx.stroke();
  txt(ctx, 'Then', rx + 32, oy + 202, { f: font(500, 14), color: 'rgba(239,232,218,0.4)' });
  arrowIcon(ctx, rx + 102, oy + 211, 'right', 'rgba(239,232,218,0.65)', 12);
  txt(ctx, 'Coastal road · 14 km', rx + 126, oy + 208, { f: font(500, 15), color: T.ivory });

  // ETA
  fillRR(ctx, rx, oy + 262, rw, 206, 26, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, rx + 0.5, oy + 262.5, rw - 1, 205, 26, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'ARRIVAL', rx + 32, oy + 300, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.45)' });
  txt(ctx, '18:42', rx + 32, oy + 358, { f: font(500, 56, T.serif), color: T.ivory });
  txt(ctx, '24 min · 86 km', rx + 32, oy + 396, { f: font(500, 16), color: T.dim });
  txt(ctx, 'Portofino', rx + 32, oy + 436, { f: font(600, 16), color: accent });
  for (let i = 0; i < 6; i++) {
    const hh = 42 + i * 7 + (i === 2 ? 12 : 0);
    fillRR(ctx, rx + rw - 186 + i * 24, oy + 440 - hh, 14, hh, 7, i < 3 ? accent : 'rgba(239,232,218,0.14)');
  }

  // battery on arrival
  fillRR(ctx, rx, oy + 486, rw, 178, 26, 'rgba(18,20,24,0.94)');
  strokeRR(ctx, rx + 0.5, oy + 486.5, rw - 1, 177, 26, 'rgba(239,232,218,0.1)');
  spaced(ctx, 'BATTERY ON ARRIVAL', rx + 32, oy + 524, 2.4, { f: font(600, 11), color: 'rgba(239,232,218,0.45)' });
  txt(ctx, '61', rx + 32, oy + 596, { f: font(500, 62, T.serif), color: T.ivory });
  txt(ctx, '%', rx + 110, oy + 592, { f: font(500, 22), color: T.dim });
  txt(ctx, 'Enough for the return leg', rx + 32, oy + 634, { f: font(500, 15), color: T.dim });
  fillRR(ctx, rx + 252, oy + 566, 214, 8, 4, 'rgba(239,232,218,0.12)');
  fillRR(ctx, rx + 252, oy + 566, 214 * 0.61, 8, 4, accent);
  txt(ctx, '61%', rx + rw - 32, oy + 596, { f: font(600, 15), color: accent, align: 'right' });
}

const ART = [
  { c1: '#9a4325', c2: '#1d110c', accent: '#f1d6a4' },
  { c1: '#1c3c4c', c2: '#090f15', accent: '#e8d5ae' },
  { c1: '#4c3a5e', c2: '#110d17', accent: '#f0d8c2' },
];

function drawAlbumArt(ctx, x, y, size, idx) {
  const art = ART[Math.abs(idx) % ART.length];
  ctx.save();
  rr(ctx, x, y, size, size, 28);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + size, y + size);
  g.addColorStop(0, art.c1);
  g.addColorStop(1, art.c2);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, size, size);
  // moon / sun
  const sg = ctx.createRadialGradient(x + size * 0.64, y + size * 0.33, 8, x + size * 0.64, y + size * 0.33, size * 0.3);
  sg.addColorStop(0, 'rgba(250,230,196,0.95)');
  sg.addColorStop(0.45, 'rgba(240,205,160,0.55)');
  sg.addColorStop(1, 'rgba(240,200,150,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(x + size * 0.64, y + size * 0.33, size * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = art.accent;
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(x + size * 0.64, y + size * 0.33, size * 0.105, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // ridges
  ctx.fillStyle = 'rgba(8,9,12,0.52)';
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.62);
  ctx.bezierCurveTo(x + size * 0.2, y + size * 0.5, x + size * 0.34, y + size * 0.68, x + size * 0.52, y + size * 0.6);
  ctx.bezierCurveTo(x + size * 0.7, y + size * 0.52, x + size * 0.82, y + size * 0.64, x + size, y + size * 0.52);
  ctx.lineTo(x + size, y + size); ctx.lineTo(x, y + size); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(8,9,12,0.82)';
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.74);
  ctx.bezierCurveTo(x + size * 0.25, y + size * 0.62, x + size * 0.45, y + size * 0.82, x + size * 0.68, y + size * 0.72);
  ctx.bezierCurveTo(x + size * 0.82, y + size * 0.66, x + size * 0.9, y + size * 0.72, x + size, y + size * 0.68);
  ctx.lineTo(x + size, y + size); ctx.lineTo(x, y + size); ctx.closePath(); ctx.fill();
  // horizon arc
  ctx.strokeStyle = art.accent;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x + size * 0.64, y + size * 0.33, size * 0.3, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
  ctx.globalAlpha = 1;
  // grain dots
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 50; i++) {
    ctx.fillRect(x + ((i * 137) % size), y + ((i * 223) % (size * 0.55)), 2, 2);
  }
  // corner label
  spaced(ctx, 'VESPER SESSIONS', x + 36, y + 50, 3, { f: font(600, 12), color: 'rgba(239,232,218,0.72)' });
  txt(ctx, `No. 0${(idx % 3) + 1}`, x + size - 36, y + 52, { f: font(500, 18, T.serif), color: 'rgba(239,232,218,0.82)', align: 'right' });
  // bottom label
  txt(ctx, 'Recorded at the atelier', x + 36, y + size - 36, { f: font(500, 16, T.serif), color: 'rgba(239,232,218,0.62)' });
  ctx.restore();
}

export function drawMedia(ctx, st, accent) {
  const { ox, oy } = CONTENT;
  drawAlbumArt(ctx, ox + 8, oy + 8, 620, st.trackIndex || 0);
  const tr = TRACKS[(st.trackIndex || 0) % TRACKS.length];
  const rx = ox + 680, rw = 720;
  spaced(ctx, 'NOW PLAYING', rx, oy + 44, 3, { f: font(600, 12), color: accent });
  ctx.save();
  ctx.font = font(500, 84, T.serif);
  ctx.fillStyle = T.ivory;
  ctx.fillText(tr.title, rx, oy + 146);
  ctx.restore();
  txt(ctx, tr.artist, rx, oy + 200, { f: font(500, 28), color: T.ivory });
  txt(ctx, tr.album, rx, oy + 234, { f: font(500, 17), color: T.dim });
  // subtle waveform
  ctx.strokeStyle = 'rgba(239,232,218,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const h = 6 + Math.abs(Math.sin(i * 0.52 + 1.2) * Math.cos(i * 0.19)) * 26;
    const xx = rx + i * 12;
    ctx.beginPath(); ctx.moveTo(xx, oy + 292 - h / 2); ctx.lineTo(xx, oy + 292 + h / 2); ctx.stroke();
    if (i / 60 < (tr.progress || 0.34)) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.moveTo(xx, oy + 292 - h / 2); ctx.lineTo(xx, oy + 292 + h / 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(239,232,218,0.14)';
    }
  }
  const prog = tr.progress ?? 0.34;
  fillRR(ctx, rx, oy + 330, rw, 4, 2, 'rgba(239,232,218,0.14)');
  fillRR(ctx, rx, oy + 330, rw * prog, 4, 2, accent);
  ctx.fillStyle = T.ivory;
  ctx.beginPath(); ctx.arc(rx + rw * prog, oy + 332, 7, 0, Math.PI * 2); ctx.fill();
  txt(ctx, fmtTime(prog * tr.duration), rx, oy + 362, { f: font(600, 13), color: T.dim });
  txt(ctx, fmtTime(tr.duration), rx + rw, oy + 362, { f: font(600, 13), color: T.dim, align: 'right' });
  // transport
  const ty = oy + 452;
  ctx.save();
  ctx.fillStyle = T.dim; ctx.strokeStyle = T.dim; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // prev
  ctx.beginPath(); ctx.moveTo(rx + 40, ty - 17); ctx.lineTo(rx + 12, ty); ctx.lineTo(rx + 40, ty + 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx + 12, ty - 17); ctx.lineTo(rx + 12, ty + 17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx + 72, ty - 17); ctx.lineTo(rx + 44, ty); ctx.lineTo(rx + 72, ty + 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx + 44, ty - 17); ctx.lineTo(rx + 44, ty + 17); ctx.stroke();
  // next
  ctx.beginPath(); ctx.moveTo(rx + 260, ty - 17); ctx.lineTo(rx + 288, ty); ctx.lineTo(rx + 260, ty + 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx + 288, ty - 17); ctx.lineTo(rx + 288, ty + 17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx + 292, ty - 17); ctx.lineTo(rx + 320, ty); ctx.lineTo(rx + 292, ty + 17); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx + 320, ty - 17); ctx.lineTo(rx + 320, ty + 17); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(rx + 166, ty, 52, 0, Math.PI * 2); ctx.fill();
  playIcon(ctx, rx + 170, ty, 24, '#0a0b0d', !st.playing);
  txt(ctx, 'SHUFFLE  OFF', rx + rw - 110, ty + 5, { f: font(600, 11), color: 'rgba(239,232,218,0.42)' });
  // divider
  ctx.strokeStyle = 'rgba(239,232,218,0.1)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx, oy + 552); ctx.lineTo(rx + rw, oy + 552); ctx.stroke();
  const sources = ['Aurelia Radio', 'My Library', 'Bluetooth'];
  sources.forEach((s, i) => {
    const yy = oy + 592 + i * 44;
    if (i === 0) fillRR(ctx, rx - 16, yy - 28, rw + 32, 40, 12, 'rgba(239,232,218,0.06)');
    txt(ctx, s, rx + 4, yy, { f: i === 0 ? font(600, 18) : font(500, 18), color: i === 0 ? T.ivory : T.dim });
    if (i === 0) spaced(ctx, 'LIVE', rx + rw, yy, 2, { f: font(600, 11), color: accent, align: 'right' });
  });
  txt(ctx, 'Up next  ·  Glass Harbour — Sora Fields', rx, oy + 742, { f: font(500, 15), color: 'rgba(239,232,218,0.42)' });
}
