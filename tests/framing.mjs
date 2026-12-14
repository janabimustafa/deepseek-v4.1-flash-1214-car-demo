import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
for (const vp of [{name:'desktop', w:1440, h:900, touch:false}, {name:'mobile', w:390, h:844, touch:true}]) {
  const ctx = await browser.newContext({ viewport:{width:vp.w,height:vp.h}, deviceScaleFactor:1, hasTouch:vp.touch, isMobile:vp.touch });
  const page = await ctx.newPage();
  await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil:'load', timeout:120000 });
  await page.waitForFunction(() => window.__vesperReady, { timeout:120000 });
  await page.waitForTimeout(1600);
  await page.evaluate(() => { __vesper.S.turntable = false; });
  await page.waitForTimeout(400);
  const heroInfo = await page.evaluate(() => {
    const v=__vesper, T=v.THREE, cam=v.camera;
    const proj = (x,y,z) => { const p=new T.Vector3(x,y,z); v.car.car.localToWorld(p); p.project(cam); return [(p.x*0.5+0.5)*innerWidth, (-p.y*0.5+0.5)*innerHeight]; };
    let xs=[], ys=[]; for (const x of [-0.99,0,0.99]) for (const y of [0,0.6,1.305]) for (const z of [-2.45,0,2.5]) { const [px,py]=proj(x,y,z); xs.push(px); ys.push(py); }
    const hb = document.getElementById('hero').getBoundingClientRect();
    return { carBox:{x0:Math.round(Math.min(...xs)), x1:Math.round(Math.max(...xs)), y0:Math.round(Math.min(...ys)), y1:Math.round(Math.max(...ys))}, heroBox:{x0:Math.round(hb.left),x1:Math.round(hb.right),y0:Math.round(hb.top),y1:Math.round(hb.bottom)}, cam: cam.position.toArray().map(n=>+n.toFixed(1)), target: v.controls.target.toArray().map(n=>+n.toFixed(1)), fov:+cam.fov.toFixed(0) };
  });
  console.log(vp.name, 'showroom', JSON.stringify(heroInfo));
  await page.evaluate(() => __vesper.dispatch('enter'));
  await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout:30000 });
  await page.waitForTimeout(700);
  const cockpitInfo = await page.evaluate(() => {
    const v=__vesper, T=v.THREE, cam=v.camera;
    const projObj = (obj) => { const p=new T.Vector3(); obj.getWorldPosition(p); p.project(cam); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; };
    const cs = v.interior.controls.centerScreen;
    const uv = (u,vv) => { const p=new T.Vector3((u-0.5)*0.36,(vv-0.5)*0.225,0.004); cs.localToWorld(p); p.project(cam); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; };
    return { cam: cam.position.toArray().map(n=>+n.toFixed(2)), fov:+cam.fov.toFixed(0), start:projObj(v.interior.controls.startGlow), mode:projObj(v.interior.controls.modeKnob), hazard:projObj(v.interior.controls.hazardIcon), horn:projObj(v.interior.controls.hornPad), center:projObj(cs), screenTL:uv(0,1), screenBR:uv(1,0), tabMedia:uv(84/1600,1-355/1000), viewBtn:projObj(v.interior.controls.viewBtn) };
  });
  console.log(vp.name, 'cockpit', JSON.stringify(cockpitInfo));
  await ctx.close();
}
await browser.close();
