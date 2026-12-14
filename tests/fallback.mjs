import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const fileUrl = 'file://' + path.resolve('vesper-gt.html');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
// 1) no WebGL2 available
{
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
  const logs = []; page.on('pageerror', e => logs.push(e.message));
  await page.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { if (String(type).toLowerCase().startsWith('webgl')) return null; return orig.call(this, type, ...args); }; });
  await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(1200);
  const info = await page.evaluate(() => ({ errVisible: !document.getElementById('webglError').hidden, text: document.getElementById('webglErrorText').textContent, bootDone: document.getElementById('boot').classList.contains('is-done'), retry: !!document.querySelector('#webglError [data-action="reload"]'), scene: window.__vesperReady || false }));
  console.log('NO_WEBGL', JSON.stringify(info), logs.length ? 'pageerrors:' + logs.length : '');
  await page.close();
}
// 2) context loss on a running app
{
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
  const logs = []; page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PE ' + e.message));
  await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
  await page.waitForTimeout(1400);
  const lost = await page.evaluate(() => { const v = window.__vesper; const gl = v.renderer.getContext(); const ext = gl.getExtension('WEBGL_lose_context'); if (!ext) return { supported: false }; ext.loseContext(); return { supported: true }; });
  await page.waitForTimeout(1100);
  const info = await page.evaluate(() => ({ errVisible: !document.getElementById('webglError').hidden, text: document.getElementById('webglErrorText').textContent.slice(0, 70), contextLost: window.__vesper.runtime.contextLost }));
  console.log('CONTEXT_LOSS', JSON.stringify(lost), JSON.stringify(info), 'errors:' + logs.length);
  await page.close();
}
await browser.close();
