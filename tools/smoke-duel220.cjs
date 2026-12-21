'use strict';
// node tools/smoke-duel220.cjs d1
// Use the shipped menu and player-visible snapshot. No test mode, injected
// startup preferences, simulated match clock, or changes to the game runtime.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const tag = process.argv[2];
assert(/^d[1-9]\d*$/.test(tag), 'Usage: node tools/smoke-duel220.cjs d1');
const read = file => fs.readFileSync(path.join(root, file));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const info = JSON.parse(read('.local/duel220/' + tag + '.json'));
assert.equal(info.game, '.local/duel220/' + tag + '/game');
assert(info.tag === tag && info.preview && !info.formalRelease);
const out = path.join(root, 'reports/duel220', tag);
fs.mkdirSync(out, { recursive: true });
const game = path.join(root, info.game);
const origin = 'https://duel220.invalid';
const duel = 'prts-duel149h', sanctuary = 'sanctuary-forest-185';
const viewport = { width: 1920, height: 1080 };
const report = {
  task: 'MAP-220', tag, at: new Date().toISOString(), viewport,
  environment: 'Edge headless, intercepted local assets, normal desktop UI, sound muted',
  scope: 'Offline quick practice and first wave on the duel. Legacy duel and 5v5 selection only.',
  timing: 'Observed foreground requestAnimationFrame intervals, not GPU times or a performance guarantee.',
  harnessSHA256: sha(fs.readFileSync(__filename)), fingerprint: info.fingerprint,
  runtimeSHA256: info.fingerprint.runtimeSHA256, cases: [], passed: false
};
const save = () => fs.writeFileSync(path.join(out, 'smoke.json'), JSON.stringify(report, null, 2) + '\n');

function verify() {
  const source = read(info.source);
  assert.equal(sha(source), info.sourceSHA256);
  const meta = JSON.parse(source);
  assert.equal(meta.runtimeSHA256, report.runtimeSHA256);
  for (const [file, hash] of Object.entries(info.critical)) {
    assert.equal(sha(fs.readFileSync(path.join(game, file))), hash, file);
  }
  const bytes = fs.readFileSync(path.join(game, 'assets-manifest.json'));
  assert.equal(sha(bytes), info.fingerprint.manifestSHA256);
  report.mapArt = meta.mapArt;
  return { manifest: JSON.parse(bytes), runtime: 'assets/' + meta.runtime };
}

async function intercept(page, result, { manifest, runtime }) {
  const top = { 'moba_single.html': 'text/html;charset=utf-8', 'editor-map.js': 'text/javascript', 'assets-manifest.json': 'application/json' };
  await page.route('**/*', async route => {
    try {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return await route.abort();
      const file = decodeURIComponent(url.pathname.slice(1)) || 'moba_single.html';
      const key = file.slice(7);
      const type = Object.hasOwn(top, file) ? top[file] :
        file.startsWith('assets/') && Object.hasOwn(manifest, key) && manifest[key].mime;
      if (!type) {
        if (file.startsWith('assets/')) result.errors.push('Missing resource ' + file);
        return await route.fulfill({ json: {} });
      }
      const body = await fs.promises.readFile(path.join(game, file));
      if (file === runtime) result.servedSHA256 = sha(body);
      await route.fulfill({ contentType: type, body });
    } catch (error) {
      if (!page.isClosed()) result.errors.push(error.message);
      await route.abort().catch(() => {});
    }
  });
}

async function menu(page, result) {
  await page.goto(result.url, { waitUntil: 'domcontentloaded' });
  const pick = page.locator('[data-scheme-pick21="ark"]');
  await page.waitForFunction(() => window.__LOAD_UI?.failed || document.querySelector('[data-scheme-pick21="ark"]') ||
    (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  if (await pick.isVisible()) await pick.click();
  await page.waitForFunction(() => window.__LOAD_UI?.failed || (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  const fail = await page.evaluate(() => window.__LOAD_UI?.failed && document.querySelector('#err')?.textContent);
  assert(!fail, fail);
  assert.equal(result.servedSHA256, report.runtimeSHA256);
  await page.locator('#select .heroCard').first().waitFor({ state: 'visible' });
  const card = page.locator('[data-map17="' + result.map + '"]');
  await card.waitFor({ state: 'attached' });
  if (await card.isVisible()) await card.click();
  assert.equal(await card.getAttribute('aria-pressed'), 'true');
  result.card = await card.locator('b').textContent();
  await page.locator('#draftQuick149s').waitFor({ state: 'visible' });
  result.menu = await page.evaluate(() => {
    const d = window.__DUEL220, city = window.__LATERANO216, a = window.MAP_ART184;
    return { studio: window.__STUDIO157.state(), testMode: !!window.__V23.test || !!window.__EXPANSION.test,
      art: a.active, profiles: Object.keys(a.profiles), storageKey: a.storageKey,
      duel: d && { map: d.map, art: d.art, gameplay: d.gameplay, triangles: d.triangles, batches: d.batches,
        towers: d.towers, brushes: d.brushes, bases: d.bases, layoutChanged: d.layoutChanged },
      city: city && { map: city.map, profile: city.profile, active: city.active } };
  });
  const { studio, testMode, art, profiles, storageKey, duel: scene, city } = result.menu;
  assert(!testMode);
  assert.equal(studio.map, result.map);
  assert.equal(studio.teamSize, result.map === duel ? 1 : 5);
  assert.equal(art, result.art);
  if (result.map === duel) {
    assert.deepEqual(profiles.sort(), ['laterano216', 'legacy183']);
    assert.equal(storageKey, 'ark-duel-art220');
    assert.equal(studio.mode, 'duel');
    assert(!city);
    if (art === 'legacy183') {
      assert(!scene);
      assert.match(result.card, /机关直道/);
    } else {
      assert.match(result.card, /天律长廊/);
      assert(scene?.map === duel && scene.art === art && scene.layoutChanged === false);
      assert(scene.triangles > 0 && scene.batches > 0 && scene.gameplay.solids === studio.solids);
      assert.equal(scene.gameplay.lanes, 1);
      assert.equal(scene.towers.length, 2);
      assert.equal(scene.bases.length, 2);
      assert.equal(scene.brushes.length, 2);
    }
  } else {
    assert.equal(storageKey, 'ark-map-art184');
    assert(!scene && city?.active && city.map === sanctuary && city.profile === art);
  }
}

// Fog of war hides the enemy wave until it enters friendly vision.
function snapshot() {
  // __V23.state() also enumerates every historical operator model. On-demand
  // loading deliberately leaves most of these uninitialized in a real 1v1.
  const { map, lan } = window.__EXPANSION.inspect(), s = lan.snapshot;
  const local = lan.active && !lan.room && s.roster.some(u => u.id === 'local23');
  return { local, map, time: s.time, training: !!s.training176?.enabled,
    roster: s.roster.map(({ id, hero, team, bot }) => ({ id, hero, team, bot })),
    minions: s.units.filter(u => u.alive && u.kind === 'minion').map(({ id, team, x, z }) => ({ id, team, x, z })) };
}

async function match(page, result, shot) {
  const quick = page.locator('#draftQuick149s');
  assert.match(await quick.innerText(), /快速演习/);
  await quick.click();
  await page.waitForFunction(() => {
    const state = window.__EXPANSION?.ready && window.__EXPANSION.inspect().lan;
    return state?.active && state.snapshot?.time > 0.1 && !window.__LOAD_UI?.blocking &&
      !document.querySelector('#select')?.getClientRects().length &&
      !document.querySelector('#matchDeployment:not([hidden])') &&
      document.querySelector('#exitMatchButton149x')?.getClientRects().length;
  }, null, { timeout: 155000 });
  result.opening = await page.evaluate(snapshot);
  const { local, map, roster, training } = result.opening;
  assert(local && !training && map === duel);
  assert.equal(roster.length, 2);
  assert(roster.some(u => u.team === 'A' && u.id === 'local23' && !u.bot));
  assert(roster.some(u => u.team === 'E' && u.bot));
  result.hardware = await page.evaluate(() => {
    for (const canvas of [...document.querySelectorAll('canvas')].filter(c => c.clientWidth > innerWidth * .72)) {
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) continue;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
    }
  });
  await shot('match');
  await page.waitForFunction(() => window.__EXPANSION.inspect().lan.snapshot.units.some(u => u.kind === 'minion' && u.alive && u.team === 'A'), null, { timeout: 65000 });
  result.wave = await page.evaluate(snapshot);
  await shot('wave');
  const times = await page.evaluate(() => new Promise(resolve => {
    const dt = [];
    let first, last, hidden = false;
    function frame(t) {
      hidden ||= document.hidden;
      if (first === undefined) first = t;
      else dt.push(t - last);
      last = t;
      if (t - first < 5000) requestAnimationFrame(frame);
      else resolve({ hidden, dt });
    }
    requestAnimationFrame(frame);
  }));
  const sorted = [...times.dt].sort((a, b) => a - b);
  const n = sorted.length, avg = sorted.reduce((a, b) => a + b, 0) / n;
  result.frameSample = { ...times, frames: n, meanMs: avg, p95Ms: sorted[Math.ceil(.95 * n) - 1],
    peakMs: sorted.at(-1), over50ms: sorted.filter(v => v > 50).length };
  assert(!times.hidden && n > 0);
  result.progress = await page.evaluate(snapshot);
  assert(result.progress.time > result.wave.time);
  assert(result.wave.minions.some(a => a.team === 'A' && result.progress.minions.some(b => b.id === a.id && b.x + b.z > a.x + a.z + 1)),
    'No allied minion advanced up the lane');
  await page.waitForFunction(() => {
    const units = window.__EXPANSION.inspect().lan.snapshot.units;
    return ['A', 'E'].every(team => units.some(u => u.team === team && u.kind === 'minion' && u.alive));
  }, null, { timeout: 65000 });
  result.contact = await page.evaluate(snapshot);
  assert(result.contact.minions.some(u => u.team === 'E'));
  assert(result.hardware?.renderer && !/swiftshader|llvmpipe|software|microsoft basic render|\bwarp\b/i.test(result.hardware.renderer),
    'Hardware WebGL renderer was not confirmed');
  console.log('WebGL', result.hardware.renderer, 'frames', n, 'p95 ms', result.frameSample.p95Ms);
}

async function runCase(browser, assets, name, map, art) {
  const result = { name, map, art, url: origin + '/?map=' + map + '&mapArt184=' + art, errors: [], screenshots: {}, passed: false };
  report.cases.push(result);
  console.log(name, result.url);
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
  page.setDefaultTimeout(110000);
  page.on('pageerror', e => result.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID/i.test(m.text())) result.errors.push(m.text());
  });
  const shot = async label => {
    const file = name + '-' + label + '.png';
    result.screenshots[file] = sha(await page.screenshot({ path: path.join(out, file), timeout: 15000 }));
  };
  try {
    await intercept(page, result, assets);
    await menu(page, result);
    await shot('menu');
    if (map === duel && art === 'laterano216') await match(page, result, shot);
    assert.deepEqual(result.errors, []);
    result.passed = true;
  } catch (e) {
    result.failure = e.stack;
    result.urlAtFailure = page.url();
    await shot('error').catch(err => result.errors.push(err.message));
    console.error(name, e.message);
  } finally {
    save();
    await page.close();
  }
}

async function run() {
  const assets = verify();
  const browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  report.browser = browser.version();
  try {
    await runCase(browser, assets, 'duel', duel, 'laterano216');
    await runCase(browser, assets, 'legacy', duel, 'legacy183');
    await runCase(browser, assets, 'sanctuary', sanctuary, 'laterano216');
    report.passed = report.cases.every(c => c.passed);
    if (!report.passed) process.exitCode = 1;
  } finally { await browser.close(); }
}
run().catch(e => { report.failure = e.stack; report.passed = false; process.exitCode = 1; console.error(e); })
  .finally(() => { save(); console.log('MAP-220', tag, report.passed, out); });
