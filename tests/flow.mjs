import { chromium } from 'playwright-core';
import { chromiumExecutable } from './browser.mjs';
import path from 'node:path';
const exe = chromiumExecutable();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox','--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
const results = [];
const check = (name, ok, extra='') => { results.push({name, ok, extra}); console.log((ok?'PASS':'FAIL')+' '+name+(extra?' — '+extra:'')); };
const state = () => page.evaluate(() => { const v = __vesper; return { phase: v.S.phase, power: v.S.power, lights: v.S.lights, hazard: v.S.hazard, mode: v.S.mode, paint: v.S.paintIndex, door: v.S.doorOpen, chase: v.S.chase, speed: +v.S.speedKmh.toFixed(1), gear: v.S.gear, tab: v.S.tab, x: +v.phys.x.toFixed(2), z: +v.phys.z.toFixed(2), yaw: +v.phys.yaw.toFixed(3), rangeKm: v.S.rangeKm, busy: v.runtime.busy, modal: v.S.modal }; });

await page.goto('file://' + path.resolve('vesper-gt.html'), { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__vesperReady, { timeout: 120000 });
await page.waitForTimeout(1400);
let st = await state();
check('loaded showroom', st.phase === 'showroom' && st.power === true, JSON.stringify(st));
check('no fatal error overlay', await page.evaluate(() => document.getElementById('webglError').hidden));
const bootDone = await page.evaluate(() => document.getElementById('boot').classList.contains('is-done'));
check('boot overlay dismissed', bootDone);
const heroVisible = await page.locator('#hero').evaluate(el => getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0');
check('hero visible', heroVisible);

// paint via swatch
await page.locator('#paintRail [data-action="paint:nero"]').click();
await page.waitForTimeout(300);
check('paint swatch changes paint', (await page.evaluate(() => __vesper.S.paintIndex)) === 1);
// turntable toggle via deck
await page.locator('#deck [data-action="turntable"]').click();
await page.waitForTimeout(250);
check('turntable toggles off', (await page.evaluate(() => __vesper.S.turntable)) === false);
await page.locator('#deck [data-action="turntable"]').click();
// door via deck
await page.locator('#deck [data-action="door"]').click();
const doorOpened = await page.waitForFunction(() => __vesper.S.doorOpen && __vesper.car.door.rotation.y < -0.2, { timeout: 10000 }).then(() => true).catch(() => false);
check('door opens in showroom', doorOpened);
await page.locator('#deck [data-action="door"]').click();
await page.waitForFunction(() => !__vesper.S.doorOpen, { timeout: 8000 }).catch(() => {});
// help modal
await page.locator('#topbar [data-action="help"]').click();
await page.waitForTimeout(250);
check('help modal opens', await page.locator('#helpModal').evaluate(el => !el.hidden));
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
check('help modal closes with Escape', await page.locator('#helpModal').evaluate(el => el.hidden));
// view preset side
await page.locator('#viewRail [data-action="view:side"]').click();
await page.waitForFunction(() => !__vesper.runtime.camAnim && __vesper.S.activeView === 'side', { timeout: 20000 });
check('view preset side completes', true);
// enter
await page.locator('#deck [data-action="enter"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit', { timeout: 30000 });
await page.waitForTimeout(700);
st = await state();
check('step inside reaches cockpit', st.phase === 'cockpit' && !st.door, JSON.stringify(st));
const camInfo = await page.evaluate(() => { const v=__vesper, c=v.camera, T=v.THREE; const p = v.car.car.worldToLocal(c.position.clone()); return { local: p.toArray().map(n=>+n.toFixed(2)), fov: +c.fov.toFixed(1), near: c.near }; });
check('camera at driver eye', Math.abs(camInfo.local[0]+0.30) < 0.03 && Math.abs(camInfo.local[1]-1.08) < 0.03 && Math.abs(camInfo.local[2]-0.12) < 0.03 && camInfo.fov > 60 && camInfo.fov < 72, JSON.stringify(camInfo));

// 3D click: hazard icon via projected coords
const proj = async (name) => page.evaluate((name) => { const v=__vesper, T=v.THREE; const obj = { start: v.interior.controls.startGlow, mode: v.interior.controls.modeKnob, hazard: v.interior.controls.hazardIcon, lights: v.interior.controls.lightsIcon, horn: v.interior.controls.hornPad, view: v.interior.controls.viewBtn }[name]; const p=new T.Vector3(); obj.getWorldPosition(p); p.project(v.camera); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; }, name);
let pt = await proj('hazard');
await page.mouse.click(pt[0], pt[1]);
await page.waitForTimeout(300);
check('3D hazard switch click', (await page.evaluate(() => __vesper.S.hazard)) === true, JSON.stringify(pt));
pt = await proj('hazard');
await page.mouse.click(pt[0], pt[1]);
// 3D start button power off then on
pt = await proj('start');
await page.mouse.click(pt[0], pt[1]);
await page.waitForTimeout(350);
check('3D start button powers off', (await page.evaluate(() => __vesper.S.power)) === false, JSON.stringify(pt));
pt = await proj('start');
await page.mouse.click(pt[0], pt[1]);
await page.waitForTimeout(350);
check('3D start button powers on', (await page.evaluate(() => __vesper.S.power)) === true);

// 3D screen tab: compute MEDIA tab uv world -> click
const screenPt = async (px, py) => page.evaluate(([px,py]) => { const v=__vesper, T=v.THREE; const cs=v.interior.controls.centerScreen; const u=px/1600, vv=1-py/1000; const p=new T.Vector3((u-0.5)*0.36,(vv-0.5)*0.225,0.004); cs.localToWorld(p); p.project(v.camera); return [Math.round((p.x*0.5+0.5)*innerWidth), Math.round((-p.y*0.5+0.5)*innerHeight)]; }, [px,py]);
let spt = await screenPt(84, 355);
await page.mouse.click(spt[0], spt[1]);
await page.waitForTimeout(450);
st = await state();
check('3D touchscreen tab MEDIA', st.tab === 'media', JSON.stringify({ spt, tab: st.tab }));

// mode via deck
await page.locator('#deck [data-action="mode:Sport"]').click();
await page.waitForTimeout(300);
check('mode changes to Sport', (await page.evaluate(() => __vesper.S.mode)) === 'Sport');
// lights toggle
await page.locator('#deck [data-action="lights"]').click();
await page.waitForTimeout(250);
check('lights toggle off', (await page.evaluate(() => __vesper.S.lights)) === false);
await page.locator('#deck [data-action="lights"]').click();

// start drive
await page.locator('#deck [data-action="drive"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'driving', { timeout: 20000 });
await page.waitForTimeout(400);
st = await state();
check('drive starts', st.phase === 'driving' && st.gear === 'D', JSON.stringify(st));
// throttle
await page.keyboard.down('KeyW');
const accelerated = await page.waitForFunction(() => __vesper.S.speedKmh > 20 && __vesper.phys.z < -1, { timeout: 25000 }).then(() => true).catch(() => false);
const s1 = await state();
check('throttle accelerates', accelerated && s1.speed > 20 && s1.z < -1, JSON.stringify({speed:s1.speed, z:s1.z, x:s1.x}));
// steer left
await page.keyboard.down('KeyA');
const yawTarget = s1.yaw + 0.02;
await page.waitForFunction((yt) => __vesper.phys.yaw > yt && Math.abs(__vesper.interior.controls.steer.rotation.z) > 0.05, { timeout: 20000 }, yawTarget).catch(() => {});
const s2 = await state();
await page.keyboard.up('KeyA');
check('steer left changes yaw', s2.yaw > s1.yaw + 0.01, JSON.stringify({yaw1:s1.yaw, yaw2:s2.yaw, x:s2.x}));
check('steering wheel turned', await page.evaluate(() => Math.abs(__vesper.interior.controls.steer.rotation.z) > 0.02));
// release throttle and brake
await page.keyboard.up('KeyW');
await page.keyboard.down('KeyS');
const brakeTarget = Math.max(4, s2.speed - 5);
await page.waitForFunction((bt) => __vesper.S.speedKmh < bt || __vesper.S.gear === 'R', { timeout: 20000 }, brakeTarget).catch(() => {});
const s3 = await state();
check('braking slows car', s3.speed < s2.speed - 5 || s3.gear === 'R', JSON.stringify({v0:s2.speed, v1:s3.speed}));
const reversed = await page.waitForFunction(() => __vesper.S.gear === 'R' && __vesper.S.speedKmh > 0.5, { timeout: 30000 }).then(() => true).catch(() => false);
const s4 = await state();
await page.keyboard.up('KeyS');
check('brake at rest reverses', reversed && s4.gear === 'R', JSON.stringify({gear:s4.gear, speed:s4.speed, z:s4.z}));
// view toggle
await page.locator('#deck [data-action="view"]').click();
await page.waitForTimeout(900);
check('chase view toggles', (await page.evaluate(() => __vesper.S.chase)) === true);
await page.screenshot({ path: 'shots/v1-drive-chase.png', timeout: 60000 });
await page.locator('#deck [data-action="view"]').click();
await page.waitForTimeout(500);
// horn via H hold
await page.keyboard.down('KeyH');
await page.waitForTimeout(400);
check('horn key held', (await page.evaluate(() => __vesper.runtime.hornOn)) === true);
await page.keyboard.up('KeyH');
await page.waitForTimeout(200);
// end drive
await page.locator('#deck [data-action="endDrive"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'cockpit' && !__vesper.runtime.busy, { timeout: 20000 });
await page.waitForTimeout(700);
st = await state();
check('end drive returns to cockpit', st.phase === 'cockpit' && st.gear === 'P', JSON.stringify(st));
// step out
await page.locator('#deck [data-action="exit"]').click();
await page.waitForFunction(() => __vesper.S.phase === 'showroom', { timeout: 30000 });
await page.waitForTimeout(600);
st = await state();
check('step out returns to showroom', st.phase === 'showroom' && !st.door, JSON.stringify(st));
const camAfter = await page.evaluate(() => ({ fov: +__vesper.camera.fov.toFixed(1), enabled: __vesper.controls.enabled, view: __vesper.S.activeView }));
check('showroom camera restored', camAfter.enabled && Math.abs(camAfter.fov - 32) < 0.5, JSON.stringify(camAfter));
check('no console errors', logs.length === 0, logs.slice(0, 4).join(' | '));
const failed = results.filter(r => !r.ok);
console.log(`SUMMARY ${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log('FAILED: ' + failed.map(f => f.name).join(', '));
if (logs.length) console.log('LOGS:\n' + logs.slice(0, 12).join('\n'));
await browser.close();
process.exit(failed.length ? 1 : 0);
