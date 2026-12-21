'use strict';
// node tools/views-duel220.cjs d2 [pc-prts]
// MAP-220 training views. Do not inject into the served game, edit the match
// clock, create actors, move the camera independently, or hide HUD elements.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion'].map(theme => device + '-' + theme));
assert(/^d[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/views-duel220.cjs d2 [pc-prts]');
const read = file => JSON.parse(fs.readFileSync(file));
const info = read(path.join(root, '.local/duel220', tag + '.json'));
assert(info.tag === tag && info.game === '.local/duel220/' + tag + '/game' && info.preview && !info.formalRelease);
const ctx = W.context(root, info);
const game = W.verifyGame(path.join(root, info.game), ctx, { full: true });
const manifest = read(path.join(game, 'assets-manifest.json'));
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://duel220.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
assert.equal(W.sha(JSON.stringify(map)), ctx.meta.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), ctx.meta.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/duel220', tag, 'views');
const harnessSHA256 = W.fileHash(__filename);

async function localAssets(page, report) {
  const top = { 'moba_single.html': 'text/html;charset=utf-8', 'editor-map.js': 'text/javascript', 'assets-manifest.json': 'application/json' };
  await page.route('**/*', async route => {
    try {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return await route.abort();
      const file = decodeURIComponent(url.pathname.slice(1)) || 'moba_single.html';
      const key = file.slice(7);
      const contentType = Object.hasOwn(top, file) ? top[file] :
        file.startsWith('assets/') && Object.hasOwn(manifest, key) && manifest[key].mime;
      if (!contentType) {
        if (file.startsWith('api/')) return await route.fulfill({ json: {} });
        if (file.startsWith('assets/')) report.errors.push('Missing ' + file);
        return await route.fulfill({ status: 404, body: '' });
      }
      const body = await fs.promises.readFile(path.join(game, file));
      if (file === 'assets/' + ctx.meta.runtime) report.actualRuntime = W.sha(body);
      await route.fulfill({ contentType, body });
    } catch (e) {
      if (!page.isClosed()) report.errors.push(e.message);
      await route.abort().catch(() => {});
    }
  });
}

async function enter(page, report) {
  // Use the same persisted theme choices as the MAP-216 view matrix. UI clicks
  // still choose the desktop controls, select the map, and start training.
  await page.addInitScript(theme => {
    localStorage.setItem('ark-ui-theme', theme);
    localStorage.setItem('ark-ui-theme23', theme);
  }, report.theme);
  const press = async selector => {
    const button = page.locator(selector);
    await button.waitFor({ state: 'visible', timeout: 20000 });
    if (report.mobile) await button.tap({ timeout: 20000 });
    else await button.click({ timeout: 20000 });
  };
  await page.goto(report.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__LOAD_UI?.failed || document.querySelector('[data-scheme-pick21="ark"]') ||
    (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  const scheme = '[data-scheme-pick21="ark"]';
  if (await page.locator(scheme).isVisible()) await press(scheme);
  await page.waitForFunction(() => window.__LOAD_UI?.failed || (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  const fail = await page.evaluate(() => window.__LOAD_UI?.failed && document.querySelector('#err')?.textContent);
  assert(!fail, fail);
  assert.equal(report.actualRuntime, report.runtimeSHA256);
  const card = '[data-map17="' + mapId + '"]';
  if (await page.locator(card).isVisible()) await press(card);
  assert.equal(await page.locator(card).getAttribute('aria-pressed'), 'true');
  report.menu = await page.evaluate(() => ({
    studio: window.__STUDIO157.state(), theme: window.__UI20.theme, classes: document.documentElement.className,
    mobile: document.documentElement.classList.contains('mobile149o'), profile: window.MAP_ART184.active,
    scene: window.__DUEL220?.art, selected: document.querySelector('[data-map17][aria-pressed="true"] b')?.textContent
  }));
  assert.equal(report.menu.studio.map, mapId);
  assert.equal(report.menu.studio.teamSize, 1);
  assert.equal(report.menu.studio.solids, map.solids23.length);
  assert.equal(report.menu.profile, art);
  assert.equal(report.menu.scene, art);
  assert.equal(report.menu.mobile, report.mobile);
  assert.equal(report.menu.theme, report.theme);
  await press('#trainingEntry176');
  await page.waitForFunction(() => window.__TRAINING176_UI?.state().active && !window.__LOAD_UI?.blocking &&
    !document.querySelector('#matchDeployment:not([hidden])') && !document.querySelector('#select')?.getClientRects().length,
  null, { timeout: 155000 });
  await press('#trainingMinions176');
  await page.waitForFunction(() => window.__TRAINING176_UI.state().training.controls.minions === true);
  await press('#trainingClose176');
  await page.waitForFunction(() => !window.__TRAINING176_UI.state().open && window.__V23.test.match().t > 1.3);
}

// Page-side inspection is read-only. The screenshots and projected positions
// are both retained for review, including the live training and touch controls.
function inspectView() {
  const m = window.__V23.test.match(), train = window.__TRAINING176_UI.state();
  const me = m.players.find(p => p.id === 'local23');
  const project = u => window.__COMBAT_POLISH200.screenPoint(u.x, u.z);
  const point = project(me);
  const visible = window.__EXPANSION.inspect().lan.snapshot.units;
  const minions = visible.filter(u => u.kind === 'minion' && u.alive && Math.hypot(u.x, u.z) < 15)
    .map(u => ({ id: u.id, team: u.team, x: u.x, z: u.z, screen: project(u) }));
  const bounds = {};
  for (const id of ['trainingPanel176', 'trainingMini176', 'trainingToggle176', 'exitMatchButton149x', 'map', 'select', 'matchDeployment']) {
    const el = document.getElementById(id);
    if (!el?.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
    const { x, y, width, height } = el.getBoundingClientRect();
    bounds[id] = { x, y, width, height };
  }
  const stack = document.elementsFromPoint(point.x, point.y).slice(0, 8).map(el => el.id || el.tagName);
  return { time: m.t, theme: window.__UI20.theme, map: m.map.id, profile: window.mapArt184(),
    training: train.active && train.offline, controls: train.training.controls, hidden: document.hidden,
    roster: m.players.map(u => ({ hero: u.hero, team: u.team, id: u.id })),
    towers: m.units.filter(u => u.kind === 'tower').map(u => ({ team: u.team, x: u.x, z: u.z })),
    hero: { id: me.id, key: me.hero, team: me.team, alive: me.alive, x: me.x, z: me.z, screen: point,
      inSnapshot: visible.some(u => u.id === me.id && u.alive) },
    viewport: { width: innerWidth, height: innerHeight }, bounds, stack, minions };
}

function checkView(view, theme, center) {
  assert(!view.hidden && view.training && view.controls.minions && !view.controls.ai);
  assert.equal(view.theme, theme);
  assert.equal(view.map, mapId);
  assert.equal(view.profile, art);
  assert.deepEqual(view.roster.map(p => p.team).sort(), ['A', 'E']);
  assert.equal(view.towers.length, 2);
  for (const { team, x, z } of view.towers) {
    const original = map['towers' + team][0];
    assert(Math.hypot(x - original.x, z - original.z) < .01);
  }
  const { hero, bounds, viewport: { width, height } } = view;
  assert(hero.alive && hero.inSnapshot && hero.team === 'A');
  assert(!bounds.trainingPanel176 && !bounds.select && !bounds.matchDeployment);
  const inside = p => p.x > 0 && p.x < width && p.y > 0 && p.y < height;
  assert(inside(hero.screen), 'Player outside viewport');
  for (const id of ['trainingMini176', 'trainingToggle176', 'exitMatchButton149x']) {
    const b = bounds[id];
    if (b) assert(hero.screen.x < b.x || hero.screen.x > b.x + b.width || hero.screen.y < b.y || hero.screen.y > b.y + b.height,
      'Player projection intersects ' + id);
  }
  if (center) {
    assert(Math.hypot(hero.x, hero.z) < 6);
    for (const team of ['A', 'E']) assert(view.minions.some(u => u.team === team && inside(u.screen)), 'Wave off-screen ' + team);
  } else assert(Math.hypot(hero.x - map.allyBase.x, hero.z - map.allyBase.z) < 30, 'Unexpected spawn');
}

async function runGroup(browser, name) {
  const [device, theme] = name.split('-'), mobile = device === 'mobile';
  const viewport = mobile ? { width: 920, height: 440 } : { width: 1440, height: 850 };
  const dir = path.join(output, name);
  fs.mkdirSync(dir, { recursive: true });
  const report = { schema: 1, previewId: 'MAP-220', tag, at: new Date().toISOString(), device, theme, mobile, viewport,
    browser: browser.version(), environment: 'Headless Edge with local assets. Mobile is a touch viewport emulation only.',
    url: origin + '/?map=' + mapId + '&mapArt184=' + art + '&mobile=' + Number(mobile) + '&expTest=1&fxAudit=30',
    method: 'Training UI and minion switch, wait for normal gate release, then moveCaster for the central view. No timer or wave edits.',
    harnessSHA256, fingerprint: ctx.fp, runtimeSHA256: ctx.fp.runtimeSHA256, mapArt: ctx.meta.mapArt,
    shots: [], errors: [], passed: false, visualReview: 'pending' };
  console.log('Starting', name);
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, serviceWorkers: 'block' });
  page.setDefaultTimeout(110000);
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID/i.test(m.text())) report.errors.push(m.text());
  });
  const capture = async (file, view) => {
    const bytes = await page.screenshot({ path: path.join(dir, file), timeout: 20000 });
    report.shots.push({ file, sha256: W.sha(bytes), view });
  };
  try {
    await localAssets(page, report);
    await enter(page, report);
    report.hardware = await page.evaluate(() => {
      for (const canvas of document.querySelectorAll('canvas')) {
        if (canvas.clientWidth < innerWidth * .72) continue;
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) continue;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return { renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
      }
    });
    const spawn = await page.evaluate(inspectView);
    await capture('01-spawn.png', spawn);
    checkView(spawn, theme, false);
    await page.waitForFunction(() => window.__V23.test.match().t > 5.5);
    // Offset the player slightly from the lane axis to leave both lines visible.
    await page.evaluate(() => { window.__FX30.moveCaster(-3, 3); });
    await page.waitForFunction(() => {
      const s = window.__EXPANSION.inspect().lan.snapshot;
      const p = window.__COMBAT_POLISH200.screenPoint(-3, 3);
      return Math.abs(p.x - innerWidth / 2) < 70 && Math.abs(p.y - innerHeight / 2) < 100 &&
        ['A', 'E'].every(team => s.units.some(u => u.alive && u.team === team && u.kind === 'minion' && Math.hypot(u.x, u.z) < 9));
    }, null, { timeout: 65000 });
    const center = await page.evaluate(inspectView);
    await capture('02-center.png', center);
    checkView(center, theme, true);
    assert.equal(spawn.hero.key, center.hero.key);
    assert(center.time > spawn.time);
    assert(report.hardware?.renderer && !/swiftshader|llvmpipe|software|microsoft basic render|\bwarp\b/i.test(report.hardware.renderer),
      'Hardware WebGL was not confirmed');
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } catch (e) {
    report.failure = e.stack;
    console.error(name, e.message);
    await capture('failure.png').catch(err => report.errors.push(err.message));
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(dir, 'browser.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(name, report.passed, dir);
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  try {
    for (const name of only ? [only] : groups) await runGroup(browser, name);
  } finally { await browser.close(); }
}
run().catch(e => { process.exitCode = 1; console.error(e); });
