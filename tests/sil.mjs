import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
import fs from 'node:fs';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 520 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1300);
await page.evaluate(() => {
  const v = __vesper, T = v.THREE;
  document.getElementById('boot').style.display = 'none';
  document.getElementById('ui').style.display = 'none';
  v.showroom.group.visible = false;
  v.driveWorld.group.visible = false;
  v.scene.background.set(0x000000);
  v.scene.fog = null;
  v.S.turntable = false;
  v.controls.enabled = false;
  v.scene.overrideMaterial = new T.MeshBasicMaterial({ color: 0xe8e2d6 });
  window.__sil = (pos, tgt, fov=20) => { v.camera.fov = fov; v.camera.near = 0.1; v.camera.far = 200; v.camera.position.set(...pos); v.camera.lookAt(...tgt); v.camera.updateProjectionMatrix(); v.runtime.camAnim = null; v.startEnter = ()=>{}; v.startExit=()=>{}; v._freeze = true; };
  // stop main loop from overriding camera: set a flag via freeze hack: cancel future controls updates by overriding updateCamera? simplest: monkey-patch camera update by stopping loop not possible. Replace controls.update? We'll intercept requestAnimationFrame? Instead set v.S.phase='cockpit' and move car? Hmm.
});
// We'll use a trick: pause the main loop by overriding requestAnimationFrame? Instead evaluate render directly after stopping loop via a flag not present.
// Use dispatch? Let's just override window.requestAnimationFrame to no-op, wait one frame, then set camera and call renderer.render manually.
await page.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
await page.waitForTimeout(1200);
const views = [
  ['side', [-12, 0.72, 0.0], [0, 0.70, 0.0], 20],
  ['front', [0, 0.75, -12], [0, 0.7, 0], 20],
  ['rear', [0, 0.75, 12], [0, 0.7, 0], 20],
  ['top', [0, 14, 0.01], [0, 0, 0], 22],
  ['threeq', [-5.2, 1.6, -6.2], [0, 0.62, 0], 32],
];
for (const [name, pos, tgt, fov] of views) {
  await page.evaluate(([pos, tgt, fov]) => {
    const v = __vesper;
    v.camera.fov = fov; v.camera.near = 0.08; v.camera.far = 200;
    v.camera.position.set(...pos); v.camera.lookAt(...tgt); v.camera.updateProjectionMatrix();
    v.camera.updateMatrixWorld(true);
    v.renderer.render(v.scene, v.camera);
  }, [pos, tgt, fov]);
  await page.screenshot({ path: `shots/sil-${name}.png`, timeout: 60000 });
  console.log('saved', name);
}
await browser.close();
