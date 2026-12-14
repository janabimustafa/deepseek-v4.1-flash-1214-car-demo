import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1400);
const res = await page.evaluate(async () => {
  const v = __vesper, T = v.THREE, r = v.renderer, gl = r.getContext();
  window.requestAnimationFrame = () => 0;
  await new Promise(r => setTimeout(r, 900));
  v.camera.position.set(...v.cameraPresets.hero.pos); v.controls.target.set(...v.cameraPresets.hero.target); v.controls.update();
  v.camera.updateMatrixWorld(true);
  v.car.car.rotation.y = 0; v.car.car.updateMatrixWorld(true);
  const out = {};
  for (let i = 0; i < v.S.paints.length; i++) {
    const p = v.S.paints[i]; const m = v.materials.paint;
    m.color.set(p.hex); m.metalness = p.metalness; m.roughness = p.roughness; m.envMapIntensity = p.envMapIntensity; m.needsUpdate = true;
    v.showroom.group.visible = true; v.scene.environment = v.envTexture;
    r.render(v.scene, v.camera);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
    // car centre region, y measured from bottom in readPixels: screen y 30%-75% => from bottom 25%-70%
    let sum=[0,0,0], n=0, hi=0;
    for (let y=Math.floor(h*0.25); y<h*0.72; y+=2) for (let x=Math.floor(w*0.22); x<w*0.72; x+=2) { const k=(y*w+x)*4; sum[0]+=px[k]; sum[1]+=px[k+1]; sum[2]+=px[k+2]; n++; const l=0.299*px[k]+0.587*px[k+1]+0.114*px[k+2]; if (l>170) hi++; }
    out[p.id] = { mean: sum.map(s=>Math.round(s/n)), brightFrac: +(hi/n).toFixed(3) };
  }
  return out;
});
console.log(JSON.stringify(res));
await browser.close();
