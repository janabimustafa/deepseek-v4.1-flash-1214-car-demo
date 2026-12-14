export const W_CLUSTER = 1024;
export const H_CLUSTER = 400;
export const W_CENTER = 1600;
export const H_CENTER = 1000;

export const T = {
  bg: '#07080a',
  glass: '#0c0e11',
  ivory: '#efe8da',
  dim: '#9c9589',
  faint: 'rgba(239,232,218,0.16)',
  hair: 'rgba(239,232,218,0.10)',
  brass: '#c8a066',
  brassHi: '#e7cb97',
  red: '#ff5850',
  green: '#8fe5bd',
  sans: '"Manrope", "Inter", "Helvetica Neue", Arial, sans-serif',
  serif: '"Cormorant Garamond", "Iowan Old Style", Georgia, serif',
};

export const MODE_ACCENTS = {
  Comfort: '#e7c38c',
  Sport: '#ff8a52',
  Track: '#ff5663',
  Range: '#84e6bb',
};

export const MODE_RANGES = { Comfort: '610 km', Sport: '510 km', Track: '300 km', Range: '640 km' };

export const TRACKS = [
  { title: 'Night Ferry', artist: 'The Quiet Hours', album: 'Nocturne · 2026', duration: 258, progress: 0.36 },
  { title: 'Glass Harbour', artist: 'Sora Fields', album: 'Low Tides · 2026', duration: 226, progress: 0.12 },
  { title: 'Silver Mile', artist: 'Luca Maren', album: 'After Hours · 2025', duration: 284, progress: 0.58 },
];

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRR(ctx, x, y, w, h, r, stroke, lw = 1) {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

export function font(weight, size, family = T.sans) {
  return `${weight} ${size}px ${family}`;
}

export function txt(ctx, str, x, y, opts = {}) {
  const { f = font(500, 20), color = T.ivory, align = 'left', baseline = 'alphabetic', alpha = 1 } = opts;
  ctx.save();
  ctx.font = f;
  ctx.fillStyle = color;
  ctx.globalAlpha *= alpha;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function spaced(ctx, str, x, y, spacing, opts = {}) {
  const { f = font(600, 12), color = 'rgba(239,232,218,0.5)', align = 'left', maxWidth = 0 } = opts;
  const chars = [...str];
  let scale = 1;
  ctx.save();
  ctx.font = f;
  let total = 0;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  if (maxWidth && total > maxWidth) {
    scale = maxWidth / total;
    spacing *= scale;
  }
  let cx = align === 'center' ? x - (total * scale) / 2 : align === 'right' ? x - total * scale : x;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = opts.baseline || 'alphabetic';
  ctx.translate(0, 0);
  chars.forEach((ch, i) => {
    ctx.save();
    if (scale !== 1) {
      ctx.translate(cx, y);
      ctx.scale(scale, 1);
      ctx.fillText(ch, 0, 0);
    } else {
      ctx.fillText(ch, cx, y);
    }
    ctx.restore();
    cx += widths[i] * scale + spacing;
  });
  ctx.restore();
  return total * scale;
}

export function arrowIcon(ctx, x, y, dir, color, size = 18) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dir === 'left') ctx.rotate(Math.PI);
  if (dir === 'up') ctx.rotate(-Math.PI / 2);
  if (dir === 'down') ctx.rotate(Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(-size * 0.55, 0);
  ctx.lineTo(size * 0.55, 0);
  ctx.moveTo(size * 0.12, -size * 0.45);
  ctx.lineTo(size * 0.58, 0);
  ctx.lineTo(size * 0.12, size * 0.45);
  ctx.stroke();
  ctx.restore();
}

export function hazardIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.95, y + size * 0.72);
  ctx.lineTo(x - size * 0.95, y + size * 0.72);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.3);
  ctx.lineTo(x, y + size * 0.16);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y + size * 0.44, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function playIcon(ctx, x, y, size, color, showPlay) {
  ctx.save();
  ctx.fillStyle = color;
  if (showPlay) {
    ctx.beginPath();
    ctx.moveTo(x - size * 0.42, y - size * 0.62);
    ctx.lineTo(x + size * 0.64, y);
    ctx.lineTo(x - size * 0.42, y + size * 0.62);
    ctx.closePath();
    ctx.fill();
  } else {
    fillRR(ctx, x - size * 0.52, y - size * 0.62, size * 0.34, size * 1.24, 3, color);
    fillRR(ctx, x + size * 0.2, y - size * 0.62, size * 0.34, size * 1.24, 3, color);
  }
  ctx.restore();
}

export function seatIcon(ctx, x, y, s, color, level = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.13);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, y - s * 0.95);
  ctx.lineTo(x - s * 0.42, y - s * 0.25);
  ctx.quadraticCurveTo(x - s * 0.48, y + s * 0.05, x - s * 0.15, y + s * 0.1);
  ctx.lineTo(x + s * 0.52, y + s * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.18, y + s * 0.44);
  ctx.lineTo(x + s * 0.28, y + s * 0.44);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < level ? 1 : 0.22;
    const yy = y - s * (0.58 - i * 0.36);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.62, yy);
    ctx.quadraticCurveTo(x + s * 0.86, yy + s * 0.14, x + s * 0.62, yy + s * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

export function fanIcon(ctx, x, y, s, color, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i / 3) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.16);
    ctx.bezierCurveTo(s * 0.46, -s * 0.4, s * 0.42, -s * 0.92, s * 0.06, -s * 0.9);
    ctx.bezierCurveTo(-s * 0.12, -s * 0.86, -s * 0.1, -s * 0.42, 0, -s * 0.16);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function navIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.13);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y - s * 0.8);
  ctx.lineTo(x + s * 0.75, y - s * 0.25);
  ctx.lineTo(x + s * 0.22, y + s * 0.05);
  ctx.lineTo(x, y + s * 0.8);
  ctx.lineTo(x - s * 0.22, y + s * 0.1);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 0.06, y - s * 0.18, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function mediaIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x - s * 0.3, y + s * 0.4, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + s * 0.4, y + s * 0.16, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.06, y + s * 0.4);
  ctx.lineTo(x - s * 0.06, y - s * 0.5);
  ctx.lineTo(x + s * 0.64, y - s * 0.74);
  ctx.lineTo(x + s * 0.64, y + s * 0.16);
  ctx.stroke();
  ctx.restore();
}

export function controlsIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.13);
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const yy = y - s * 0.55 + k * s * 0.55;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.75, yy);
    ctx.lineTo(x + s * 0.75, yy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + [-0.35, 0.38, -0.08][k] * s, yy, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
