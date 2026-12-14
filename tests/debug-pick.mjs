import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1400);
await page.locator('#deck [data-action="enter"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(1000);
const out = await page.evaluate(() => {
  const v = __vesper, T = v.THREE, cam = v.camera;
  const ray = new T.Raycaster();
  const project = (p) => { p.project(cam); return [(p.x*0.5+0.5)*innerWidth, (-p.y*0.5+0.5)*innerHeight]; };
  const screenPoint = (px, py) => { const cs=v.interior.controls.centerScreen; const u=px/1600, vv=1-py/1000; const p=new T.Vector3((u-0.5)*0.36,(vv-0.5)*0.225,0.004); cs.localToWorld(p); return { p, uv:[u,vv], xy: project(p.clone()) }; };
  const probe = (name, worldPoint) => {
    const xy = project(worldPoint.clone());
    ray.setFromCamera(new T.Vector2(xy[0]/innerWidth*2-1, -(xy[1]/innerHeight*2-1)), cam);
    const hits = ray.intersectObjects(v.interior.clickables, false).slice(0,5).map(h => ({ label: h.object.userData.label || (h.object.userData.isScreen?'SCREEN':h.object.userData.action||'?'), act: h.object.userData.action, dist: +h.distance.toFixed(3), uv: h.uv ? [+h.uv.x.toFixed(3), +h.uv.y.toFixed(3)] : null }));
    return { name, xy: xy.map(Math.round), hits };
  };
  const modeP = new T.Vector3(); v.interior.controls.modeKnob.getWorldPosition(modeP);
  const out = [];
  out.push(probe('modeKnob', modeP));
  out.push(probe('start', (()=>{const p=new T.Vector3();v.interior.controls.startGlow.getWorldPosition(p);return p;})()));
  for (const [label,px,py] of [['tempL+',518,504],['tempL-',274,504],['fan+',986,624],['fan-',742,624],['auto',864,600],['seat',396,560]]) {
    const sp = screenPoint(px,py); out.push(probe(label, sp.p));
  }
  return { out, hotspots: v.interior.displays.hitTestCenter(0.4,0.5, v.displayState) };
});
for (const o of out.out) console.log(JSON.stringify(o));
await browser.close();
