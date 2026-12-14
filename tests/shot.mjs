import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';

const out = process.argv[2] || 'shots/hero.png';
const width = Number(process.argv[3] || 1440);
const height = Number(process.argv[4] || 900);
const evalJs = process.argv[5] || '';
const exe = chromiumExecutable();
const fileUrl = 'file://' + path.resolve('vesper-gt.html') + (process.env.QUERY ? '?' + process.env.QUERY : '');

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-gpu-sandbox',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type())) logs.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}\n${err.stack || ''}`));
await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesper && window.__vesper.scene, { timeout: 120000 }).catch(() => {});
await page.waitForTimeout(2500);
if (evalJs) {
  try {
    const res = await page.evaluate(evalJs);
    if (res !== undefined) console.log('EVAL:', JSON.stringify(res));
  } catch (e) {
    console.log('EVAL ERROR:', e.message);
  }
  await page.waitForTimeout(1800);
}
await page.screenshot({ path: out, timeout: 120000 });
console.log('saved', out);
if (logs.length) console.log(logs.join('\n'));
else console.log('no console errors');
await browser.close();
