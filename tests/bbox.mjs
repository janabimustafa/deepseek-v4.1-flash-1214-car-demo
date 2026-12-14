import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
for (const [w,h] of [[800,600],[900,700],[768,1024],[1024,600],[1920,1080]]) {
  const page = await browser.newPage({ viewport:{width:w,height:h}, deviceScaleFactor:1 });
  await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil:'load', timeout:120000 });
  await page.waitForFunction(() => window.__vesperReady, { timeout:120000 });
  await page.waitForTimeout(1300);
  const info = await page.evaluate(() => {
    const v=__vesper, T=v.THREE, cam=v.camera; v.S.turntable=false;
    const pos = v.car.bodyMesh.geometry.attributes.position; let xs=[], ys=[];
    const p = new T.Vector3();
    for (let i=0;i<pos.count;i+=3) { p.set(pos.getX(i), pos.getY(i), pos.getZ(i)); v.car.car.localToWorld(p); p.project(cam); xs.push((p.x*0.5+0.5)*innerWidth); ys.push((-p.y*0.5+0.5)*innerHeight); }
    const rg=document.createRange(); rg.selectNodeContents(document.querySelector('.hero h1')); const rects=[...rg.getClientRects()].map(b=>[Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.bottom)]);
    const sub=document.querySelector('.hero-sub').getBoundingClientRect();
    return { bodyBBox:[Math.round(Math.min(...xs)), Math.round(Math.max(...xs)), Math.round(Math.min(...ys)), Math.round(Math.max(...ys))], h1: rects[rects.length-1], subRight: Math.round(sub.right), viewRail:[...document.querySelectorAll('#viewRail, #paintRail')].map(el=>{const b=el.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)];}) };
  });
  console.log(w+'x'+h, JSON.stringify(info));
  await page.close();
}
await browser.close();
