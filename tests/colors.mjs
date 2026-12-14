import fs from 'node:fs';
import { PNG } from 'pngjs';
const file = process.argv[2] || 'shots/hero.png';
const W = Number(process.argv[3] || 100);
const png = PNG.sync.read(fs.readFileSync(file));
const H = Math.max(1, Math.round(W * (png.height / png.width) * 0.5));
const classify = (r,g,b) => {
  const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (0.299*r+0.587*g+0.114*b)/255, sat = mx===0?0:(mx-mn)/mx;
  if (l < 0.045) return ' ';
  if (l < 0.11) return '.';
  if (sat < 0.16) return l < 0.24 ? ':' : l < 0.42 ? 'o' : l < 0.64 ? 'O' : l < 0.82 ? '#' : '@';
  if (r > g*1.15 && r > b*1.35) { // red/orange
    if (g > r*0.55) return l > 0.45 ? 'Y' : 'y'; // warm gold / orange
    return l > 0.38 ? 'R' : 'r';
  }
  if (g > r*1.15 && g > b*1.05) return l > 0.42 ? 'G' : 'g';
  if (b > r*1.12) { // blue
    if (g > r*1.12) return l > 0.5 ? 'C' : 'c'; // cyan/steel
    return l > 0.45 ? 'B' : 'b';
  }
  if (r > b*1.1) return l > 0.45 ? 'S' : 's'; // warm neutral / sand
  return l > 0.5 ? 'W' : 'w';
};
let out = '';
for (let y = 0; y < H; y++) {
  let row = '';
  for (let x = 0; x < W; x++) {
    let r=0,g=0,b=0,n=0;
    const x0=Math.floor(x*png.width/W), x1=Math.ceil((x+1)*png.width/W);
    const y0=Math.floor(y*png.height/H), y1=Math.ceil((y+1)*png.height/H);
    for (let yy=y0; yy<y1; yy++) for (let xx=x0; xx<x1; xx++) { const i=(yy*png.width+xx)<<2; r+=png.data[i]; g+=png.data[i+1]; b+=png.data[i+2]; n++; }
    row += classify(r/n, g/n, b/n);
  }
  out += row + '\n';
}
console.log(out);
