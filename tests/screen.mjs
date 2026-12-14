import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
const results = [];
const check = (name, ok, extra='') => { results.push({name, ok}); console.log((ok?'PASS':'FAIL')+' '+name+(extra?' — '+extra:'')); };
const st = () => page.evaluate(() => { const v=__vesper, S=v.S; return { phase:S.phase, power:S.power, mode:S.mode, tab:S.tab, tempL:S.tempL, tempR:S.tempR, fan:S.fan, seat:S.seatHeat, playing:S.playing, track:S.trackIndex, lights:S.lights, door:S.doorOpen, lookYaw:+S.lookYaw.toFixed(3), lookPitch:+S.lookPitch.toFixed(3) }; });
await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1500);
const fonts = await page.evaluate(async () => { await document.fonts.ready; return { manrope: document.fonts.check('600 16px Manrope'), cormorant: document.fonts.check('500 24px "Cormorant Garamond"'), italic: document.fonts.check('italic 500 24px "Cormorant Garamond"') }; });
check('embedded fonts loaded', fonts.manrope && fonts.cormorant && fonts.italic, JSON.stringify(fonts));
await page.locator('#deck [data-action="enter"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(1000);
const projObj = (name) => page.evaluate((name) => { const v=__vesper, T=v.THREE; let obj; if (name==='start') obj=v.interior.controls.startGlow; else if (name==='mode') obj=v.interior.controls.modeKnob; else if (name==='horn') obj=v.interior.controls.hornPad; else if (name==='hazard') obj=v.interior.controls.hazardIcon; else if (name==='door') obj=v.interior.clickables.find(o=>o.userData.action==='door'); const p=new T.Vector3(); obj.getWorldPosition(p); p.project(v.camera); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; }, name);
// hover tooltip
let pt = await projObj('start');
await page.mouse.move(pt[0]-40, pt[1]-40); await page.mouse.move(pt[0], pt[1]); await page.waitForTimeout(900);
const tip = await page.evaluate(() => ({ text: document.getElementById('tooltip').textContent, on: document.getElementById('tooltip').classList.contains('is-on'), cursor: document.getElementById('scene').style.cursor }));
check('3D hover tooltip on Start', tip.on && /Start/i.test(tip.text) && tip.cursor === 'pointer', JSON.stringify(tip));
// 3D mode knob click -> Sport
pt = await projObj('mode');
await page.mouse.click(pt[0], pt[1]); await page.waitForTimeout(500);
let s = await st();
check('3D mode rotary changes mode', s.mode === 'Sport', JSON.stringify({mode:s.mode, pt}));
// drag look
await page.mouse.move(620, 300); await page.mouse.down(); await page.mouse.move(760, 345, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700);
s = await st();
check('cockpit drag look turns view', s.lookYaw < -0.15, JSON.stringify({yaw:s.lookYaw, pitch:s.lookPitch}));
await page.keyboard.press('KeyC'); await page.waitForTimeout(500);
s = await st();
check('C recentres cockpit view', Math.abs(s.lookYaw) < 0.02 && Math.abs(s.lookPitch) < 0.02, JSON.stringify({yaw:s.lookYaw, pitch:s.lookPitch}));
// screen pt helper
const screenPt = (px, py) => page.evaluate(([px,py]) => { const v=__vesper, T=v.THREE; const cs=v.interior.controls.centerScreen; const u=px/1600, vv=1-py/1000; const p=new T.Vector3((u-0.5)*0.36,(vv-0.5)*0.225,0.004); cs.localToWorld(p); p.project(v.camera); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; }, [px,py]);
const clickScreen = async (px, py) => { const p = await screenPt(px,py); await page.mouse.click(p[0],p[1]); await page.waitForTimeout(450); };
await clickScreen(84, 501);
s = await st(); check('touchscreen CLIMATE tab', s.tab === 'climate', JSON.stringify({tab:s.tab}));
await clickScreen(518, 504); // driver temp +
await clickScreen(986, 624); // fan +
await clickScreen(398, 619); // driver seat heat
s = await st(); check('climate controls update state', s.tempL === 22.0 && s.fan === 3 && s.seat === 2, JSON.stringify({tempL:s.tempL, fan:s.fan, seat:s.seat}));
await clickScreen(864, 624); // AUTO pill
s = await st(); check('auto resets climate, keeps seat heat', s.tempL === 21.5 && s.tempR === 20 && s.fan === 2 && s.seat === 2, JSON.stringify({tempL:s.tempL, tempR:s.tempR, fan:s.fan, seat:s.seat}));
await clickScreen(84, 647);
s = await st(); check('touchscreen VEHICLE tab', s.tab === 'vehicle');
await clickScreen(1341, 549); // mode Range
s = await st(); check('vehicle screen selects Range', s.mode === 'Range', JSON.stringify({mode:s.mode}));
await clickScreen(857, 753); // lights toggle
s = await st(); check('vehicle screen toggles lights', s.lights === false);
await clickScreen(857, 753); // lights back on
await clickScreen(84, 355); // MEDIA
s = await st(); check('touchscreen MEDIA tab', s.tab === 'media');
const beforeTrack = s.track; const beforePlaying = s.playing;
await clickScreen(1018, 560); // play/pause
s = await st(); check('media play/pause', s.playing === !beforePlaying, JSON.stringify({playing:s.playing}));
await clickScreen(1136, 560); // next
s = await st(); check('media next track', s.track === (beforeTrack + 1) % 3 && s.playing === true, JSON.stringify({track:s.track, playing:s.playing}));
await clickScreen(1380, 939); // dock play
s = await st(); check('dock play/pause', s.playing === false);
// keyboard digits in cockpit
await page.keyboard.press('Digit4'); await page.waitForTimeout(400);
s = await st(); check('keyboard 1–4 switches screen tab', s.tab === 'vehicle', JSON.stringify({tab:s.tab}));
await page.keyboard.press('Digit1'); await page.waitForTimeout(300);
// 3D horn tap via dispatch + projected click
pt = await projObj('horn');
await page.mouse.click(pt[0], pt[1]);
const honked = await page.evaluate(() => __vesper.runtime.hornOn || __vesper.runtime.hornStopAt > 0);
check('3D horn pad triggers horn', honked, JSON.stringify({pt}));
await page.waitForTimeout(900);
check('horn stops automatically', (await page.evaluate(() => __vesper.runtime.hornOn)) === false);
// screen hidden when powered off
await page.keyboard.press('KeyP'); await page.waitForTimeout(500);
const asleep = await page.evaluate(() => { const v=__vesper; const c=v.interior.displays.centerCanvas.getContext('2d').getImageData(700,400,200,150).data; let s=0; for(let i=0;i<c.length;i+=4) s+=c[i]+c[i+1]+c[i+2]; return { power:v.S.power, centerMean:+(s/(c.length/4*3)).toFixed(1) }; });
check('power off sleeps displays', asleep.power === false && asleep.centerMean < 45, JSON.stringify(asleep));
await page.keyboard.press('KeyP'); await page.waitForTimeout(400);
check('power back on', (await page.evaluate(() => __vesper.S.power)) === true);
check('no console errors', logs.length === 0, logs.slice(0,4).join(' | '));
const failed = results.filter(r => !r.ok);
console.log(`SUMMARY ${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log('FAILED: ' + failed.map(f => f.name).join(', '));
if (logs.length) console.log('LOGS:\n' + logs.slice(0, 10).join('\n'));
await browser.close();
process.exit(failed.length ? 1 : 0);
