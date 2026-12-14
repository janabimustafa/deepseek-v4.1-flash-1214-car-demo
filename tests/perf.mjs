import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.text()); });
page.on('pageerror', e => logs.push('PAGEERROR '+e.message));
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1500);
const res = await page.evaluate(async () => {
  const v = window.__vesper;
  const info0 = { calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles, geos: v.renderer.info.memory.geometries, tex: v.renderer.info.memory.textures };
  let frames = 0; const t0 = performance.now();
  await new Promise(res => { function tick(){ frames++; if (performance.now() - t0 < 2500) requestAnimationFrame(tick); else res(); } requestAnimationFrame(tick); });
  const dt = performance.now() - t0;
  // mesh count breakdown
  let meshes = 0, trisEst = 0; const byGroup = {};
  v.scene.traverse(o => { if (o.isMesh) { meshes++; } });
  return { info0, fps: +(frames / (dt/1000)).toFixed(2), frames, dt: Math.round(dt), meshes, shadow: v.renderer.shadowMap.enabled };
});
console.log(JSON.stringify(res, null, 1));
if (logs.length) console.log('LOGS', logs.slice(0,5));
await browser.close();
