import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message + '\n' + e.stack));
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1600);
console.log('loaded', await page.evaluate(() => ({ lowFx: __vesper.lowFx, gpu: __vesper.gpuName.slice(0,60), phase: __vesper.S.phase })));
// Click hero CTA
await page.locator('#hero [data-action="enter"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(1200);
const info = await page.evaluate(() => {
  const v = __vesper; const T = v.THREE; const cam = v.camera;
  const proj = (obj) => { const p = new T.Vector3(); obj.getWorldPosition(p); p.project(cam); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight), +p.z.toFixed(3)]; };
  const cs = v.interior.controls.centerScreen;
  const uvPoint = (u, vv) => { const g = cs.geometry; const p = new T.Vector3((u-0.5)*0.36, (vv-0.5)*0.225, 0.004); cs.localToWorld(p); p.project(cam); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; };
  return {
    phase: v.S.phase, cam: v.camera.position.toArray().map(n=>+n.toFixed(3)), fov: +v.camera.fov.toFixed(1),
    controls: {
      start: proj(v.interior.controls.startGlow), mode: proj(v.interior.controls.modeKnob), hazard: proj(v.interior.controls.hazardIcon), lights: proj(v.interior.controls.lightsIcon),
      horn: proj(v.interior.controls.hornPad), view: proj(v.interior.controls.viewBtn), center: proj(cs),
      tabMedia: uvPoint(84/1600, 1-355/1000), tabClimate: uvPoint(84/1600, 1-501/1000), tabVehicle: uvPoint(84/1600, 1-647/1000), tabNav: uvPoint(84/1600, 1-209/1000),
    },
    door: +v.car.door.rotation.y.toFixed(2), doorOpen: v.S.doorOpen, calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles,
  };
});
console.log(JSON.stringify(info));
await page.screenshot({ path: 'shots/v1-cockpit.png', timeout: 60000 });
if (logs.length) console.log('LOGS:\n' + logs.join('\n'));
await browser.close();
