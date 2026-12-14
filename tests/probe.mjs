import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import { PNG } from 'pngjs';
import path from 'node:path';

const exe = chromiumExecutable();
const fileUrl = 'file://' + path.resolve('vesper-gt.html');
const browser = await chromium.launch({
  executablePath: exe, headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.text()); });
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesper, { timeout: 60000 });
await page.waitForTimeout(1500);

const variants = [
  { name: 'baseline', js: `v.direct(); v.showroom.group.visible=true;` },
  { name: 'noGlow', js: `v.showroom.group.getObjectByName('glow').visible=false;` },
  { name: 'noPortal', js: `v.showroom.group.getObjectByName('portal').visible=false;` },
  { name: 'noFloorGlow', js: `v.showroom.group.getObjectByName('floorGlow').visible=false;` },
  { name: 'noReflector', js: `v.showroom.group.getObjectByName('reflector').visible=false;` },
  { name: 'noOverlay', js: `v.showroom.group.getObjectByName('overlay').visible=false;` },
  { name: 'noHdrBlades', js: `v.showroom.group.children.forEach(c=>{ if(c.isMesh && c.material && c.material.color && c.material.color.r>5) c.visible=false; });` },
  { name: 'noDustBlob', js: `['dust','blob','floorGlow','word'].forEach(n=>{const o=v.showroom.group.getObjectByName(n); if(o)o.visible=false;});` },
  { name: 'noReflNoGlow', js: `['glow','portal','floorGlow','reflector','word'].forEach(n=>{const o=v.showroom.group.getObjectByName(n); if(o)o.visible=false;});` },
];
await page.evaluate(() => { document.getElementById('boot').style.display = 'none'; window.__vesper.direct(); window.__vesper.controls.enabled = false; window.__vesper.car.car.rotation.y = 0; window.__vesper.setAngle = () => {}; });
for (const v of variants) {
  await page.evaluate((js) => { const v = window.__vesper; new Function('v', js)(v); }, v.js);
  await page.waitForTimeout(700);
  const buf = await page.screenshot({ timeout: 60000 });
  const png = PNG.sync.read(buf);
  const { width: w, height: h, data } = png;
  let sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) { sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; }
  const n = w * h;
  // center car region luma average (x 22%-75%, y 28%-76%)
  let cs = 0, cc = 0;
  for (let y = Math.floor(h * 0.28); y < h * 0.76; y += 3) for (let x = Math.floor(w * 0.2); x < w * 0.78; x += 3) { const i = (y * w + x) << 2; cs += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; cc++; }
  console.log(v.name.padEnd(14), 'mean rgb', sum.map((s) => (s / n).toFixed(1)).join(','), 'center luma', (cs / cc).toFixed(1));
}
if (logs.length) console.log('LOGS:\n' + logs.slice(0, 10).join('\n'));
await browser.close();
