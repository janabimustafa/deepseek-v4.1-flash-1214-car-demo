import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs=[]; page.on('console', m => { if(m.type()==='error') logs.push(m.text()); }); page.on('pageerror', e=>logs.push('PE '+e.message));
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1400);
await page.locator('#deck [data-action="enter"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(1000);
console.log('element at 1029,513:', await page.evaluate(() => { const el=document.elementFromPoint(1029,513); return el ? (el.id||el.tagName+'.'+el.className) : null; }));
// direct click
await page.mouse.click(1029, 513);
await page.waitForTimeout(700);
console.log('after direct click mode=', await page.evaluate(() => __vesper.S.mode), 'hovered=', await page.evaluate(() => __vesper.runtime.hovered && (__vesper.runtime.hovered.userData.label||'?')));
// via hover then click
await page.mouse.move(900, 500); await page.waitForTimeout(300);
await page.mouse.move(1029, 513); await page.waitForTimeout(400);
console.log('hovered now=', await page.evaluate(() => __vesper.runtime.hovered && (__vesper.runtime.hovered.userData.label||'?')), 'tip=', await page.evaluate(()=>document.getElementById('tooltip').textContent));
await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(700);
console.log('after hover+manual click mode=', await page.evaluate(() => __vesper.S.mode));
if(logs.length) console.log('LOGS', logs.slice(0,5));
await browser.close();
