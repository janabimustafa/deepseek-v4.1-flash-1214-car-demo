import fs from 'node:fs';
import { PNG } from 'pngjs';
const file = process.argv[2] || 'shots/hero.png';
const W = Number(process.argv[3] || 120);
const mode = process.argv[4] || 'lum';
const png = PNG.sync.read(fs.readFileSync(file));
const H = Math.max(1, Math.round(W * (png.height / png.width) * 0.48));
const chars = ' .,:;+*#%@';
let out = '';
for (let y = 0; y < H; y++) {
  let row = '';
  for (let x = 0; x < W; x++) {
    let r=0,g=0,b=0,n=0;
    const x0=Math.floor(x*png.width/W), x1=Math.ceil((x+1)*png.width/W);
    const y0=Math.floor(y*png.height/H), y1=Math.ceil((y+1)*png.height/H);
    for (let yy=y0; yy<y1; yy++) for (let xx=x0; xx<x1; xx++) { const i=(yy*png.width+xx)<<2; r+=png.data[i]; g+=png.data[i+1]; b+=png.data[i+2]; n++; }
    r/=n; g/=n; b/=n;
    let lum = (0.299*r+0.587*g+0.114*b)/255;
    if (mode === 'edge') {
      const lumAt = (xx,yy)=>{ xx=Math.max(0,Math.min(png.width-1,xx)); yy=Math.max(0,Math.min(png.height-1,yy)); const i=(yy*png.width+xx)<<2; return (0.299*png.data[i]+0.587*png.data[i+1]+0.114*png.data[i+2])/255; };
      const gx = lumAt(x1,y0) - lumAt(x0,y0), gy = lumAt(x0,y1) - lumAt(x0,y0);
      lum = Math.min(1, Math.hypot(gx,gy)*2.6);
    }
    const idx = Math.min(chars.length-1, Math.max(0, Math.round(Math.pow(lum, 0.62) * (chars.length-1))));
    row += chars[idx];
  }
  out += row + '\n';
}
console.log(out);
