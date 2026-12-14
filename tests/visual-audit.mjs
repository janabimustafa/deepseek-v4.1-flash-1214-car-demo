import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import { PNG } from 'pngjs';
import path from 'node:path';
import fs from 'node:fs';
const exe = chromiumExecutable();
const outDir = 'shots/audit'; fs.mkdirSync(outDir, { recursive: true });
const fileUrl = 'file://' + path.resolve('vesper-gt.html');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const logs = []; page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.text()); }); page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
const stats = (buf) => {
  const png = PNG.sync.read(buf); const { width:w, height:h, data } = png; let sum=[0,0,0]; const lums=[];
  for (let i=0;i<data.length;i+=16) { const r=data[i],g=data[i+1],b=data[i+2]; sum[0]+=r;sum[1]+=g;sum[2]+=b; lums.push(0.299*r+0.587*g+0.114*b); }
  lums.sort((a,b)=>a-b); const q=(f)=>Math.round(lums[Math.floor(f*(lums.length-1))]); const n=w*h/4;
  // 4x3 region mean hex
  const grid=[]; for(let ry=0;ry<3;ry++){ const row=[]; for(let rx=0;rx<4;rx++){ let s=[0,0,0],c=0; for(let y=Math.floor(ry*h/3);y<Math.floor((ry+1)*h/3);y+=8) for(let x=Math.floor(rx*w/4);x<Math.floor((rx+1)*w/4);x+=8){ const i=(y*w+x)*4; s[0]+=data[i];s[1]+=data[i+1];s[2]+=data[i+2];c++; } row.push('#'+s.map(v=>Math.round(v/c).toString(16).padStart(2,'0')).join('')); } grid.push(row); }
  return { size:[w,h], meanRGB: sum.map(v=>Math.round(v/n)), p10:q(.1), p50:q(.5), p90:q(.9), nearBlackPct: +(lums.filter(l=>l<14).length/lums.length*100).toFixed(1), nearWhitePct: +(lums.filter(l=>l>240).length/lums.length*100).toFixed(1), grid };
};
await page.goto(fileUrl, { waitUntil:'load', timeout:120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout:120000 });
await page.evaluate(() => { document.getElementById('boot').style.display='none'; });
await page.waitForTimeout(2000);
const report = { meta: await page.evaluate(() => ({ ready: window.__vesperReady, lowFx: __vesper.lowFx, quality: __vesper.quality, calls: __vesper.renderer.info.render.calls, tris: __vesper.renderer.info.render.triangles })) };
report.showroom = await page.evaluate(() => {
  const v=__vesper, T=v.THREE, cam=v.camera; v.S.turntable = false;
  const pos=v.car.bodyMesh.geometry.attributes.position; let xs=[],ys=[]; const p=new T.Vector3();
  for(let i=0;i<pos.count;i+=6){ p.set(pos.getX(i),pos.getY(i),pos.getZ(i)); v.car.car.localToWorld(p); p.project(cam); xs.push((p.x*0.5+0.5)*innerWidth); ys.push((-p.y*0.5+0.5)*innerHeight); }
  const r1=document.createRange(); r1.selectNodeContents(document.querySelector('.hero h1')); const rects=[...r1.getClientRects()].map(b=>({l:Math.round(b.left),r:Math.round(b.right),t:Math.round(b.top),b:Math.round(b.bottom)}));
  const hb=document.getElementById('hero').getBoundingClientRect(); const deck=document.getElementById('deck').getBoundingClientRect();
  const gs=(sel,prop)=>getComputedStyle(document.querySelector(sel))[prop];
  return { carBBox:[Math.round(Math.min(...xs)),Math.round(Math.min(...ys)),Math.round(Math.max(...xs)),Math.round(Math.max(...ys))], heroH1Rects:rects, heroBox:[Math.round(hb.left),Math.round(hb.top),Math.round(hb.right),Math.round(hb.bottom)], deckBox:[Math.round(deck.left),Math.round(deck.top),Math.round(deck.right),Math.round(deck.bottom)], fonts:{h1:gs('.hero h1','fontFamily'), h1Size:gs('.hero h1','fontSize'), h1Color:gs('.hero h1','color'), deckBtn:gs('.deck-btn','fontFamily')}, paints:[...document.querySelectorAll('#paintRail .swatch')].map(s=>({name:s.getAttribute('aria-label'), bg:getComputedStyle(s).backgroundColor, pressed:s.getAttribute('aria-pressed')})) };
});
report.showroomShot = stats(await page.screenshot({ path: outDir + '/showroom.png', timeout: 60000 }));
await page.evaluate(() => __vesper.dispatch('enter'));
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(1200);
report.cockpit = await page.evaluate(() => {
  const v=__vesper, T=v.THREE, cam=v.camera;
  const projObj=(obj)=>{const p=new T.Vector3();obj.getWorldPosition(p);p.project(cam);return [Math.round((p.x*0.5+0.5)*innerWidth),Math.round((-p.y*0.5+0.5)*innerHeight)];};
  const cs=v.interior.controls.centerScreen; const uv=(u,vv)=>{const p=new T.Vector3((u-0.5)*0.36,(vv-0.5)*0.225,0.004);cs.localToWorld(p);p.project(cam);return [Math.round((p.x*0.5+0.5)*innerWidth),Math.round((-p.y*0.5+0.5)*innerHeight)];};
  const inside=([x,y])=>x>=0&&x<=innerWidth&&y>=0&&y<=innerHeight;
  const ctrls={start:projObj(v.interior.controls.startGlow),mode:projObj(v.interior.controls.modeKnob),hazard:projObj(v.interior.controls.hazardIcon),lights:projObj(v.interior.controls.lightsIcon),horn:projObj(v.interior.controls.hornPad),view:projObj(v.interior.controls.viewBtn)};
  return { camera:v.camera.position.toArray().map(n=>+n.toFixed(2)), fov:+cam.fov.toFixed(0), controls:ctrls, controlsInView:Object.fromEntries(Object.entries(ctrls).map(([k,v])=>[k,inside(v)])), screenCorners:{tl:uv(0,1),br:uv(1,0)}, screenInView: inside(uv(0,1))&&inside(uv(1,0)), deckTop:Math.round(document.getElementById('deck').getBoundingClientRect().top), cardBox:(()=>{const b=document.getElementById('cockpitCard').getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)];})() };
});
report.cockpitShot = stats(await page.screenshot({ path: outDir + '/cockpit-nav.png', timeout: 60000 }));
// dump centre screen tabs as PNGs
for (const tab of ['nav','media','climate','vehicle']) {
  const dataUrl = await page.evaluate((tab) => { const v=__vesper; v.S.tab=tab; v.refreshDisplays(true); return v.interior.displays.centerCanvas.toDataURL('image/png'); }, tab);
  fs.writeFileSync(`${outDir}/screen-${tab}.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
}
// driving chase
await page.evaluate(() => __vesper.dispatch('drive'));
await page.waitForFunction(() => __vesper.S.phase === 'driving' && !__vesper.runtime.busy, { timeout: 20000 });
await page.waitForTimeout(600);
await page.locator('#deck [data-action="view"]').click();
await page.waitForTimeout(1400);
report.chase = await page.evaluate(() => ({ chase: __vesper.S.chase, fov: +__vesper.camera.fov.toFixed(0), hudBox:(()=>{const b=document.getElementById('hud').getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)];})() }));
report.chaseShot = stats(await page.screenshot({ path: outDir + '/drive-chase.png', timeout: 60000 }));
// about modal size
await page.keyboard.press('Escape');
await page.evaluate(() => { __vesper.dispatch('endDrive'); });
await page.waitForFunction(() => __vesper.S.phase === 'cockpit' && !__vesper.runtime.busy, { timeout: 20000 });
await page.waitForTimeout(600);
await page.evaluate(() => __vesper.dispatch('about'));
await page.waitForTimeout(700);
report.about = await page.evaluate(() => { const c=document.querySelector('#aboutModal .modal-card'); const b=c.getBoundingClientRect(); return { box:[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)], viewport:[innerWidth,innerHeight], scrollHeight:c.scrollHeight, clientHeight:c.clientHeight, rosterItems:document.querySelectorAll('.roster li').length }; });
report.aboutShot = stats(await page.screenshot({ path: outDir + '/about.png', timeout: 60000 }));
report.consoleErrors = logs.length; report.logs = logs.slice(0,3);
console.log(JSON.stringify(report, null, 1));
await browser.close();
