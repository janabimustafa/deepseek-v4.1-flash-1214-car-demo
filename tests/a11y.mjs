import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const fileUrl = 'file://' + path.resolve('vesper-gt.html');
function lum(rgb) { const a = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
function contrast(fg, bg) { const l1 = lum(fg), l2 = lum(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
function rgbaOver(rgba, bg) { const m = rgba.match(/rgba?\(([^)]+)\)/); if (!m) return bg; const p = m[1].split(',').map(Number); const a = p.length > 3 ? p[3] : 1; return [p[0] * a + bg[0] * (1 - a), p[1] * a + bg[1] * (1 - a), p[2] * a + bg[2] * (1 - a)]; }

const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
await page.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1600);
const report = {};
report.static = await page.evaluate(() => {
  const visible = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && b.width > 1 && b.height > 1; };
  const name = (el) => (el.getAttribute('aria-label') || el.innerText || el.textContent || el.getAttribute('title') || '').trim();
  const btns = [...document.querySelectorAll('button, [role="button"]')].filter(visible);
  const unnamed = btns.filter((b) => !name(b)).map((b) => b.outerHTML.slice(0, 80));
  const small = btns.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((b) => `${name(b).slice(0,24)}:${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`);
  const deck = [...document.querySelectorAll('#deck button')].filter(visible);
  return {
    title: document.title, lang: document.documentElement.lang,
    h1: [...document.querySelectorAll('h1')].map(h => h.innerText.replace(/\s+/g,' ').trim()),
    headings: [...document.querySelectorAll('h1,h2,h3')].filter(visible).map(h => h.tagName + ':' + h.innerText.replace(/\s+/g,' ').trim().slice(0, 40)),
    canvasLabel: document.getElementById('scene').getAttribute('aria-label'),
    liveRegions: [...document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')].map(e => e.id || e.className || e.tagName),
    totalButtons: btns.length, unnamed,
    smallTargets: small,
    deckButtons: deck.map(b => ({ text: name(b).slice(0,28), pressed: b.getAttribute('aria-pressed'), h: Math.round(b.getBoundingClientRect().height) })),
    mutePressed: document.getElementById('muteBtn').getAttribute('aria-pressed'),
    roleToolbar: document.getElementById('deck').getAttribute('role'),
    modalHidden: { help: document.getElementById('helpModal').hidden, about: document.getElementById('aboutModal').hidden },
  };
});
report.contrast = {
  inkOnBg: +contrast(rgbaOver('rgb(238,232,220)', [7,7,8]), [7,7,8]).toFixed(2),
  softOnPanel: +contrast(rgbaOver('rgba(238,232,220,0.72)', [13,14,16]), [13,14,16]).toFixed(2),
  mutedOnPanel: +contrast(rgbaOver('rgba(238,232,220,0.52)', [13,14,16]), [13,14,16]).toFixed(2),
  brassHiOnPanel: +contrast(rgbaOver('rgb(232,205,155)', [13,14,16]), [13,14,16]).toFixed(2),
  primaryBtn: +contrast([24,19,12], [212,170,112]).toFixed(2),
  textFaintOnBg: +contrast(rgbaOver('rgba(238,232,220,0.54)', [10,11,13]), [10,11,13]).toFixed(2),
};
// focus ring check & enter via keyboard
await page.keyboard.press('Tab');
report.firstTabFocus = await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return { tag: a.tagName, label: a.getAttribute('aria-label') || a.innerText.trim().slice(0,30), outline: s.outlineStyle + ' ' + s.outlineWidth }; });
// deck accessible names after entering
await page.evaluate(() => __vesper.dispatch('enter'));
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(700);
report.cockpit = await page.evaluate(() => {
  const visible = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && b.width > 1 && b.height > 1; };
  const name = (el) => (el.getAttribute('aria-label') || el.innerText || el.textContent || '').trim();
  const btns = [...document.querySelectorAll('button')].filter(visible);
  return { unnamed: btns.filter(b => !name(b)).length, total: btns.length, small: btns.filter(b => { const r=b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(b => name(b).slice(0,20)+':'+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)), speaker: true };
});
// reduced motion context
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
const p2 = await ctx2.newPage();
await p2.goto(fileUrl, { waitUntil: 'load', timeout: 120000 });
await p2.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await p2.waitForTimeout(1200);
report.reducedMotion = await p2.evaluate(async () => {
  const v = __vesper; const turntable = v.S.turntable;
  v.dispatch('enter');
  await new Promise(r => setTimeout(r, 1200));
  const dur = v.runtime.camAnim ? v.runtime.camAnim.dur : null;
  const animCount = document.getAnimations ? document.getAnimations().filter(a => a.playState === 'running').length : 0;
  return { turntableOffByDefault: turntable === false, enterDuration: dur, cssRunningAnimations: animCount };
});
await ctx2.close();
report.consoleErrors = logs.length; report.logs = logs.slice(0, 3);
console.log(JSON.stringify(report, null, 1));
await browser.close();
