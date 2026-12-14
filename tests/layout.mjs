import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const fileUrl = 'file://' + path.resolve('vesper-gt.html');
const viewports = [ {name:'desktop-1440', w:1440, h:900}, {name:'laptop-1280', w:1280, h:720}, {name:'tablet-820', w:820, h:1180}, {name:'phone-390', w:390, h:844, touch:true}, {name:'phone-landscape', w:844, h:390, touch:true} ];
const overlap = (a,b) => a && b && !(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1);
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1, hasTouch: !!vp.touch, isMobile: !!vp.touch });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.text()); });
  page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
  await page.waitForTimeout(1700);
  const inspect = async (label) => {
    const r = await page.evaluate(() => {
      const vw = innerWidth, vh = innerHeight;
      const box = (el) => { if (!el) return null; const s = getComputedStyle(el); if (s.visibility==='hidden' || s.display==='none' || +s.opacity === 0) return null; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return null; return { left: Math.round(b.left), top: Math.round(b.top), right: Math.round(b.right), bottom: Math.round(b.bottom), width: Math.round(b.width), height: Math.round(b.height) }; };
      const sel = { brand: '.topbar .brand', chapter: '.topbar .chapter', actions: '.topbar .top-actions', hero: '#hero', paint: '#paintRail', view: '#viewRail', deck: '#deck', cockpit: '#cockpitCard', hud: '#hud', drivePad: '#drivePad', hint: '#hint', heroCta: '.hero-cta' };
      const boxes = {}; for (const [k,q] of Object.entries(sel)) boxes[k] = box(document.querySelector(q));
      const smallBtns = [];
      document.querySelectorAll('.deck-btn, .btn, .icon-btn, .view-chip, .mode-btn, .pad-btn, .swatch, .modal-close').forEach(el => {
        const s = getComputedStyle(el); if (s.display==='none'||s.visibility==='hidden'||+s.opacity===0) return; const b = el.getBoundingClientRect(); if (b.width<2||b.height<2) return;
        if (b.height < 44 && !el.classList.contains('swatch') && !el.classList.contains('view-chip') && !el.classList.contains('mode-btn')) smallBtns.push((el.dataset.action||el.className)+':'+Math.round(b.height));
      });
      return { vw, vh, boxes, smallBtns, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, phase: __vesper.S.phase, deckScroll: (()=>{const d=document.querySelector('#deck'); return {sw:d.scrollWidth, cw:d.clientWidth};})() };
    });
    const B = r.boxes; const issues = [];
    for (const [k,b] of Object.entries(B)) if (b && (b.left < -1 || b.top < -1 || b.right > r.vw+1 || b.bottom > r.vh+1)) issues.push(`${k} out of viewport ${JSON.stringify(b)}`);
    const pairs = [['brand','chapter'],['brand','actions'],['chapter','actions'],['hero','paint'],['hero','view'],['hero','deck'],['hero','brand'],['deck','paint'],['deck','cockpit'],['deck','hud'],['deck','drivePad'],['cockpit','hud'],['cockpit','drivePad'],['hud','drivePad'],['hero','topbar'],['cockpit','brand'],['hud','actions'],['paint','view'],['view','brand'],['view','hero'],['view','actions'],['view','chapter'],['paint','actions']];
    for (const [a,b] of pairs) if (overlap(B[a],B[b])) issues.push(`overlap ${a}×${b}: ${JSON.stringify(B[a])} / ${JSON.stringify(B[b])}`);
    if (r.smallBtns.length) issues.push('small targets: ' + r.smallBtns.join(', '));
    console.log(`[${vp.name}][${label}] ${issues.length? 'ISSUES':'OK'}${issues.length? ' -> '+issues.join(' || '):''}`);
    console.log('   boxes', JSON.stringify(Object.fromEntries(Object.entries(B).filter(([,v])=>v))));
  };
  await inspect('showroom');
  // cockpit
  await page.evaluate(() => __vesper.dispatch('enter'));
  await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
  await page.waitForTimeout(1600);
  await inspect('cockpit');
  // driving
  await page.evaluate(() => __vesper.dispatch('drive'));
  await page.waitForFunction(() => __vesper.S.phase === 'driving' && !__vesper.runtime.busy, { timeout: 20000 });
  await page.waitForTimeout(1800);
  await inspect('driving');
  if (logs.length) console.log('   LOGS:', logs.slice(0,3).join(' | '));
  await ctx.close();
}
await browser.close();
