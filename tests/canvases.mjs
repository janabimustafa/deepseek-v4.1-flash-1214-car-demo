import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
import fs from 'node:fs';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (m.type()==='error') logs.push(m.text()); });
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1800);
const saves = await page.evaluate(async () => {
  const v = __vesper, d = v.interior.displays;
  await document.fonts.ready;
  const out = {};
  const dump = (name) => { out[name] = { cluster: d.clusterCanvas.toDataURL('image/png'), center: d.centerCanvas.toDataURL('image/png') }; };
  const set = (extra) => Object.assign(v.S, extra);
  set({ tab: 'nav', phase: 'cockpit', driveActive: false, mode: 'Comfort', clock: '20:41', trackProgress: 0.36 }); v.refreshDisplays(true, true); dump('nav');
  set({ tab: 'media' }); v.refreshDisplays(true, true); dump('media');
  set({ tab: 'climate' }); v.refreshDisplays(true, true); dump('climate');
  set({ tab: 'vehicle' }); v.refreshDisplays(true, true); dump('vehicle');
  set({ tab: 'nav', phase: 'driving', driveActive: true, mode: 'Sport', speedKmh: 128, gear: 'D', powerBar: 0.62, steer: -0.3, roadPhase: 0.4, hazard: false }); v.phys.steerAngle = 0.08; v.refreshDisplays(true, true); dump('driving-sport');
  set({ power: false }); v.refreshDisplays(true, true); dump('asleep');
  return out;
});
const outDir = 'shots/displays'; fs.mkdirSync(outDir, { recursive: true });
for (const [name, imgs] of Object.entries(saves)) {
  for (const k of ['cluster','center']) fs.writeFileSync(`${outDir}/${name}-${k}.png`, Buffer.from(imgs[k].split(',')[1], 'base64'));
}
console.log('saved', Object.keys(saves).length, 'states'); if (logs.length) console.log(logs.slice(0,5));
await browser.close();
