'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');

const [source, origin, label, device='desktop'] = process.argv.slice(2);
assert(source && origin && ['before', 'after'].includes(label) && ['desktop','mobile'].includes(device),
  'Usage: node test-fxpos002-hex-turn.cjs <frozen source.json> <local URL> before|after [desktop|mobile]');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const meta = JSON.parse(fs.readFileSync(source, 'utf8'));
const game = path.resolve(meta.game);
const { Match } = require(path.join(game, 'lan-core.cjs'));
const config = require(path.join(game, 'lan-config.json'));
const build = path.basename(source).match(/-(b\d+)-source\.json$/)?.[1];
assert(build, 'Expected a frozen build number in the source receipt name');
const out = 'reports/fx-pos-002/hex/' + (label === 'after' ? 'after-' + build : 'before') +
  (device === 'mobile' ? '-mobile' : '');
fs.mkdirSync(out, {recursive: true});

// Read the displayed material rotation. Independently project the previous
// and current world positions to CSS pixels, as seen by the same camera.
function sampleFrame(shot, step) {
  const previous = sampledPositions.get(shot) || {x: shot.x, y: 3, z: shot.z};
  const y = shot.sprite?.position.y ?? 3;
  const box = fxCanvas.getBoundingClientRect();
  function screen(x, y, z) {
    const p = new THREE.Vector3(x, y, z).project(camera);
    return {x: box.left + (.5 + p.x * .5) * box.width, y: box.top + (.5 - p.y * .5) * box.height};
  }
  const from = screen(previous.x, previous.y, previous.z);
  const to = screen(shot.px, y, shot.pz);
  const dx = to.x - from.x, dy = from.y - to.y;
  const nativeAngle = shot.sprite?.material.rotation;
  const tangent = Math.hypot(dx, dy) > 1e-5 ? Math.atan2(dy, dx) : null;
  sampledFrames.push({
    id: shot.id, card: shot.cardId, age: shot.age, step, toX: shot.tx, toZ: shot.tz,
    x: shot.px, y, z: shot.pz, from, to, native: !!shot.native,
    angle: nativeAngle ?? null, tangent,
    errorDeg: tangent !== null && Number.isFinite(nativeAngle)
      ? Math.abs(Math.atan2(Math.sin(tangent-nativeAngle), Math.cos(tangent-nativeAngle))) * 180 / Math.PI : null
  });
  sampledPositions.set(shot, {x: shot.px, y, z: shot.pz});
}

const report = {
  task: 'FX-POS-002-R3', source, runtimeSHA256: meta.runtimeSHA256, label,
  environment: (device === 'desktop' ? 'Desktop Edge at 1152x768' : 'Edge with an emulated landscape touch device at 900x450, DPR 2, not physical Android') +
    ', SwiftShader software WebGL. Natural Match shot keeps original flight; controlled turn scenarios use 3s for sampling.',
  passed: false
};
function insertOnce(text, marker, before) {
  assert.equal(text.split(marker).length, 2, marker);
  return text.replace(marker, () => before + marker);
}
const shotCards = Object.keys(require('../art-source/hex006/vfx-spec.json').projectiles);

function naturalAttack(ox, oz) {
  const match = new Match(config, [
    {id:'qaA',hero:'typhon',team:'A'}, {id:'qaE',hero:'chen',team:'E'}
  ], {fillAI:false,mode:'hex',hex206:true,seed:'FX-POS-002'});
  match.t = 30;
  match.wave = 1e8;
  const caster = match.players.find(u => u.id === 'qaA');
  const target = match.players.find(u => u.id === 'qaE');
  Object.assign(caster, {x:ox,z:oz,connected:true,bot:false,cd:0});
  Object.assign(target, {x:ox+10,z:oz,connected:true,bot:false,cd:0});
  assert(match.hexGrant206(caster, 'EP04'));
  const initial = match.snapshot('A');
  assert(match.intent(caster.id, {type:'attack',target199:target.id,p:{x:target.x,z:target.z}}));
  let release, moving, impact, shot;
  for (let i=0; i<65 && !impact; i++) {
    match.tick(.025);
    const snap = match.snapshot('A');
    if (!release) {
      shot = snap.events.find(e => e.kind === 'projectile' && e.from === caster.id);
      if (shot) release = snap;
    } else {
      if (!moving && target.z - oz >= .29) moving = snap;
      if (snap.events.some(e => e.kind === 'projectileHit' && e.to === target.id)) impact = snap;
    }
    if (release && !impact) target.z += .15;
  }
  assert(shot && moving && impact);
  return {initial,shot,release,moving,impact};
}

async function run() {
  const m = new Match(config, [
    {id:'qaA',hero:'typhon',team:'A'},{id:'qaE',hero:'chen',team:'E'}
  ], {fillAI:false,hex206:true});
  const snapshot = m.snapshot('A');
  const owner = snapshot.units.find(u => u.id === 'qaA');
  // Handheld starts with its camera at the fountain. Keep that camera and
  // locate the test in its visible area, instead of measuring off screen.
  const ox = device === 'mobile' ? Math.round(owner.x) : 0;
  const oz = device === 'mobile' ? Math.round(owner.z) : 0;
  Object.assign(owner, {x:ox, z:oz, hex206:{selected:['EP04'], round:1, offer:null}});
  const target = {...owner, id:'qaE', team:'E', hero:'chen', x:ox+6, z:oz, visible:true, alive:true};
  snapshot.units = [...snapshot.units.filter(u => u.id !== 'qaE'), target];
  snapshot.events = [];
  const browser = await chromium.launch({channel:'msedge', headless:true,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page = await browser.newPage(device === 'desktop' ? {viewport:{width:1152,height:768}} : {
      viewport:{width:900,height:450},deviceScaleFactor:2,isMobile:true,hasTouch:true,
      userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Mobile Safari/537.36'
    });
    await page.addInitScript(() => {
      localStorage.setItem('ark-scheme-chosen','1');
      localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));
    });
    await page.route('**/' + meta.runtime, async route => {
      const response = await route.fetch();
      let text = await response.text();
      assert.equal(W.sha(text), meta.runtimeSHA256);
      text = insertOnce(text, ' function spawnShot(e){const def=spec.projectiles[e.cardId];',
        ' const sampledFrames=[],sampledPositions=new WeakMap(),removed=[];\n' + sampleFrame.toString() + '\n');
      text = insertOnce(text, 'if(s.native){s.native.state.update(step);', 'sampleFrame(s,step);');
      text = insertOnce(text, 'const shot=SHOTS[i];if(shot.sprite)', 'removed.push({id:SHOTS[i].id,age:SHOTS[i].age,stack:Error().stack.slice(0,1100)});');
      text = insertOnce(text, 'window.__HEX206_RENDER=Object.freeze(', 'window.readShotFrames002=()=>sampledFrames;window.readShotCanvas002=()=>({width:fxCanvas.width,height:fxCanvas.height,rect:fxCanvas.getBoundingClientRect().toJSON(),dpr:window.devicePixelRatio,touchPoints:navigator.maxTouchPoints});window.readShotState002=()=>({active:LAN.active,last:LAN.lastEvent,cards:SHOTS.map(s=>s.cardId),rendered:diagnostics.shots,time:LAN.snapshot?.time,removed:removed.slice(-3),frames:sampledFrames.slice(0,2)});');
      report.probedSHA256 = W.sha(text);
      await route.fulfill({response, body:text});
    });
    const sync = () => page.evaluate(s => {
      window.fxposSnapshot002 = s;
      __COMBAT5.test.setNet(s);
    }, snapshot);
    await page.goto(origin + '/moba_single.html?expTest=1&fxTest=1', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking && window.__COMBAT5?.test && window.__HEX206_RENDER, null, {timeout:120000});
    assert(await page.evaluate(() => __HEX206_RENDER.preload()), 'Missing Hex models');
    await page.evaluate(() => { document.getElementById('select').style.display='none'; });
    await sync();
    const natural = naturalAttack(ox, oz);
    report.natural = await page.evaluate(async ({initial,shot,release,moving,impact}) => {
      const id = shot.shotId || shot.id;
      async function waitUntil(fn) {
        const end = performance.now() + 12000;
        while (performance.now() < end) {
          const result = fn();
          if (result) return result;
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
        throw Error('Timed out waiting for a natural shot frame ' + JSON.stringify(readShotState002()));
      }
      __COMBAT5.test.setNet(initial);
      for (let i=0; i<12; i++) await new Promise(resolve => requestAnimationFrame(resolve));
      __COMBAT5.test.setNet(release);
      const first = await waitUntil(() => readShotFrames002().find(f => f.id === id && f.tangent !== null));
      __COMBAT5.test.setNet(moving);
      const turn = await waitUntil(() => readShotFrames002().find(f => f.id === id && f.toZ > shot.targetZ && f.tangent !== null));
      __COMBAT5.test.setNet(impact);
      const hit = impact.events.find(e=>e.kind==='projectileHit' && e.to===shot.to);
      return {from:shot.from,to:shot.to,flight:shot.flight,first,turn,hit:{x:hit.x,z:hit.z}};
    }, natural);
    assert(report.natural.flight > 0 && report.natural.flight < .3);
    assert(report.natural.hit.z > report.natural.turn.toZ);
    if (label === 'after') assert(report.natural.turn.errorDeg < .01 && report.natural.first.errorDeg < .01);
    await sync();
    // The isolated room has no network sender. Replay unchanged snapshots
    // while sampling so the normal client watchdog sees a live connection.
    await page.evaluate(() => {
      window.setInterval(() => __COMBAT5.test.setNet(window.fxposSnapshot002), 250);
    });
    let nextId = 100;
    function shot(cardId) {
      return {id:++nextId, time:snapshot.time, type:'hex206', kind:'projectile', cardId,
        from:owner.id, to:target.id, x:ox, z:oz, targetX:target.x, targetZ:target.z, flight:3};
    }
    async function wait(id, age, z) {
      try {
        await page.waitForFunction(([id, age, z]) =>
          readShotFrames002().some(s => s.id === id && s.age >= age && Math.abs(s.toZ-z) < 1e-5),
          [id, age, oz + z], {timeout:15000});
      } catch (e) {
        const tail = await page.evaluate(id => readShotFrames002().filter(s=>s.id===id).slice(-1), id);
        throw Error('Shot did not reach expected sample ' + JSON.stringify({id,age,z:oz+z,tail}), {cause:e});
      }
    }

    snapshot.time = .1;
    snapshot.events = [shot('EP04')];
    const arrowId = nextId;
    await sync();
    await wait(arrowId, .5, 0);
    snapshot.time = .2;
    target.z = oz + 5;
    snapshot.events = [];
    await sync();
    await wait(arrowId, .52, 5);
    await page.screenshot({path:out + '/turn.png',timeout:20000});
    report.canvas = await page.evaluate(() => readShotCanvas002());
    report.onScreenSample = await page.evaluate(id => readShotFrames002().filter(f=>f.id===id).at(-1).to, arrowId);
    const point = report.onScreenSample;
    assert(point.x >= 0 && point.x < report.canvas.rect.width && point.y >= 0 && point.y < report.canvas.rect.height,
      'Arrow off screen: ' + JSON.stringify(point));
    if (device === 'mobile') {
      assert(report.canvas.dpr > 1 && report.canvas.touchPoints > 0);
      assert(report.canvas.rect.width > report.canvas.rect.height && report.canvas.width > 0);
    }
    // Mirror the second flight to catch a reversed native texture or an
    // angle in world X/Z that just happens to work in one direction.
    snapshot.time = .3;
    Object.assign(target, {x:ox-6,z:oz});
    snapshot.events = shotCards.map(shot);
    const mirroredId = snapshot.events.find(e => e.cardId === 'P03').id;
    await sync();
    await wait(mirroredId, .2, 0);
    snapshot.time = .4;
    target.z = oz - 5;
    snapshot.events = [];
    await sync();
    await wait(mirroredId, .65, -5);

    // A zero-displacement event is possible with stacked targets.
    snapshot.time = .5;
    Object.assign(target, {x:ox,z:oz});
    snapshot.events = [shot('EP04')];
    const stationary = nextId;
    await sync();
    await wait(stationary, .1, 0);
    await page.waitForFunction(() => __HEX206_RENDER.inspect().liveShots === 0, null, {timeout:60000});
    const frames = await page.evaluate(() => readShotFrames002());
    fs.writeFileSync(out + '/frames.json', JSON.stringify(frames) + '\n');

    const sample = (id, suffix = '') => {
      const trace = frames.filter(f => f.id === id && (suffix !== 'turn' || Math.abs(f.toZ - oz) === 5));
      assert(trace.length, 'No samples for ' + id);
      return trace;
    };
    report.directional = [arrowId, mirroredId].map(id => {
      const relevant = sample(id).filter(f => f.age > .001 && (Math.abs(f.toZ - oz) === 5 || f.toZ === oz && f.toX !== ox));
      const changed = sample(id, 'turn').find(f => f.tangent !== null);
      const moving = relevant.filter(f => f.tangent !== null);
      assert(changed && moving.length >= 3);
      const initial = moving[0];
      return {card:initial.card, frames:moving.length, maxErrorDeg:Math.max(...moving.map(f=>f.errorDeg)),
        initialAngle:initial.angle, turnAngle:changed.angle,
        changeDeg:Math.atan2(Math.sin(changed.angle-initial.angle),Math.cos(changed.angle-initial.angle))*180/Math.PI};
    });
    for (const d of report.directional) {
      if (label === 'after') { assert(d.maxErrorDeg < .01, JSON.stringify(d)); assert(Math.abs(d.changeDeg) > 10); }
      else assert(d.maxErrorDeg > 10 && Math.abs(d.changeDeg) < .0001, JSON.stringify(d));
    }
    const controls = {};
    for (const card of shotCards.filter(card => !['EP04','P03'].includes(card))) {
      const rows = frames.filter(f=>f.card===card);
      assert(rows.length >= 2 && rows.some(f=>f.toZ===oz-5), card);
      if (card === 'P01') assert(rows.every(f=>f.native && f.angle === null), card);
      else if (['P04','P05','P06'].includes(card)) {
        assert(rows.slice(1).every((f,i)=>Math.abs((f.angle - rows[i].angle) - 9*f.step) < 1e-6), card);
      } else {
        assert(rows.every(f=>f.angle === rows[0].angle), card);
        if (card === 'EP03') assert(rows.every(f=>f.x===f.toX && f.z===f.toZ && Math.abs(f.y - (16 - 14*Math.min(1,f.age/3))) < 1e-5));
        if (card === 'EP05') assert(rows.every(f=>Math.abs(f.y - (3 + 4*Math.sin(Math.PI*Math.min(1,f.age/3)))) < 1e-5));
      }
      controls[card] = rows.length;
    }
    report.controls = controls;
    const still = sample(stationary);
    assert(still.every(f => f.tangent === null && Number.isFinite(f.angle) && f.angle === still[0].angle));
    report.stationaryFrames = still.length;
    report.cleanup = await page.evaluate(() => ({shots:__HEX206_RENDER.inspect().liveShots,errors:__HEX206_RENDER.inspect().errors}));
    assert.equal(report.cleanup.shots, 0);
    assert.deepEqual(report.cleanup.errors, []);
    report.sha256 = {screenshot:W.fileHash(out + '/turn.png'),frames:W.fileHash(out + '/frames.json')};
    report.passed = true;
  } finally { await browser.close(); }
}
run().catch(e => { report.error = String(e.stack); process.exitCode = 1; })
  .finally(() => {
    fs.writeFileSync(out + '/report.json', JSON.stringify(report,null,2) + '\n');
    console.log(report);
  });
