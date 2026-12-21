'use strict';
// node tools/test-hall223-match.cjs u8 [pc-prts]
// UI-223 / D3-derived training views. Do not inject into the served game, edit the match
// clock, create actors, move the camera independently, or hide HUD elements.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion', 'sanctum'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-hall223-match.cjs u8 [pc-prts]');
const read = file => JSON.parse(fs.readFileSync(file));
const info = read(path.join(root, '.local/ui221', tag + '.json'));
assert(info.tag === tag && info.game === '.local/ui221/' + tag + '/game' && info.preview && !info.formalRelease);
const ctx = W.context(root, info);
const game = path.join(root, info.game);
assert.equal(ctx.meta.game,info.game);
assert.equal(W.fileHash(path.join(root, info.source)),info.sourceSHA256);
assert.equal(W.fileHash(path.join(root, info.inventory)),info.inventorySHA256);
for (const f of ['moba_single.html','assets-manifest.json','lan-config.json','assets/'+ctx.meta.runtime,'assets/'+ctx.meta.bootstrap]) {
  assert.equal(W.fileHash(path.join(game,f)),ctx.inventory.files[f].sha256,f);
}
const manifest = read(path.join(game, 'assets-manifest.json'));
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://ui221.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'match');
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
      if (file === 'moba_single.html') report.actualHTML = W.sha(body);
      await route.fulfill({ contentType, body });
    } catch (e) {
      if (!page.isClosed()) report.errors.push(e.message);
      await route.abort().catch(() => {});
    }
  });
}

async function enter(page, report, capture) {
  // Use the same persisted theme choices as the MAP-216 view matrix. UI clicks
  // still choose the desktop controls, select the map, and start training.
  await page.addInitScript(theme => {
    localStorage.setItem('ark-ui-theme', theme);
    localStorage.setItem('ark-ui-theme223', theme);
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
  assert.equal(report.actualHTML, report.htmlSHA256);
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
  assert(report.menu.classes.split(/\s+/).includes('ui221'));
  await press('#trainingEntry176');
  await page.waitForFunction(() => window.__TRAINING176_UI?.state().active && !window.__LOAD_UI?.blocking &&
    !document.querySelector('#matchDeployment:not([hidden])') && !document.querySelector('#select')?.getClientRects().length,
  null, { timeout: 155000 });
  await press('#trainingMinions176');
  await page.waitForFunction(() => window.__TRAINING176_UI.state().training.controls.minions === true);
  await capture('00-training.png', await panelBounds(page,['#trainingPanel176','#trainingClose176','#trainingMinions176']));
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


// Visible rectangles check real control sizes and center hit tests. Screenshots
// still need human inspection for text, styling and projected-world occlusion.
async function panelBounds(page, selectors) {
  const rects = await page.evaluate(selectors => selectors.map(selector => {
    const el = document.querySelector(selector);
    if (!el?.getClientRects().length) return {selector,visible:false};
    const {x,y,width,height} = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const center = document.elementFromPoint(x+width/2,y+height/2);
    return {selector,x,y,width,height,visible:style.visibility==='visible' && style.opacity!=='0' && width>0 && height>0,
      inside:x>=-1 && y>=-1 && x+width<=innerWidth+1 && y+height<=innerHeight+1,
      hit:!!center && el.contains(center),font:style.fontSize};
  }),selectors);
  for (const r of rects) assert(r.visible && r.inside,'Invisible or offscreen '+JSON.stringify(r));
  return rects;
}

async function inspectHUD(page, mobile) {
  const controls = mobile ? [
    '#mobileSkill0','#mobileSkill1','#mobileSkill2','#mobileAttack149o',
    '#mobileShop149o','#mobileMenu149o','#mobileMinimap149o','#mobileStick149o'
  ] : ['#tacticalTop .tacticalTools button[data-tool="shop"]','#prtsReport','#prtsMore summary',
    '#combatDock .skillAction','#combatDock .auxSlot button'];
  controls.push('#matchSummary');
  const rects=await panelBounds(page,[...controls,'#dockAvatar','#dockName','#dockLevel','#dockHpFill']);
  for (const rect of rects.slice(0,controls.length)) assert(rect.hit,'Covered HUD control '+rect.selector);
  const info=await page.evaluate(mobile => {
    const text = selector=>document.querySelector(selector)?.textContent.trim();
    const slots = [...document.querySelectorAll(mobile?'#mobileControls149o .mobileSkill149o':'#combatDock .skillSlot')]
      .filter(el=>el.getClientRects().length).map(el=>{
        const key = el.querySelector(mobile?'.mobileLabel149o':'kbd');
        const img = el.querySelector('img');
        return {key:key?.textContent.trim(),loaded:!!img?.naturalWidth};
      });
    return {name:text('#dockName'),level:text('#dockLevel'),hp:text('#dockHp'),slots,
      accent:getComputedStyle(document.documentElement).getPropertyValue('--u-accent').trim()};
  },mobile);
  assert(info.name && info.level && info.hp && info.accent);
  assert(info.slots.length>=3 && info.slots.every(s=>s.key&&s.loaded),'Missing skill icons or bindings');
  return {rects,...info};
}

async function testPanels(page, report, capture) {
  const mobile=report.mobile;
  const click=async selector=>{
    const el=page.locator(selector);
    await el.waitFor({state:'visible',timeout:10000});
    if(mobile) await el.tap({timeout:10000}); else await el.click({timeout:10000});
  };
  const wait=async (selector,visible=true)=>page.locator(selector).waitFor({state:visible?'visible':'hidden',timeout:10000});
  const key=code=>page.keyboard.press(code);
  const paths=report.panels={};
  if(mobile) await click('#matchSummary'); else await key('Tab');
  await wait('#matchBoard');
  await wait('#scoreRows [data-score-id156="local23"]');
  paths.score={input:mobile?'tap-summary':'Tab',rows:await page.locator('#scoreRows [data-score-id156]').count(),
    subtitle:await page.locator('#scoreSubtitle').textContent(),
    bounds:await panelBounds(page,['#matchBoard','#scoreClose','#scoreRows'])};
  await capture('03-score.png',paths.score);
  assert.equal(await page.locator('#scoreClose .shortcut221').isVisible(),!mobile);
  assert.equal(paths.score.rows,2);
  if(mobile) await click('#scoreClose'); else await key('Tab');
  await wait('#matchBoard',false);
  paths.score.closed=true;

  if(mobile) await click('#mobileShop149o'); else await key('b');
  await wait('#shop.open .storeClose');
  const card='#shop .storeGrid .storeCard';
  await wait(card+':first-child');
  const count=await page.locator(card).count();
  assert(count>0);
  const item=await page.locator(card+' b').first().textContent();
  paths.shop={input:mobile?'tap-shop':'B',count,item,
    bounds:await panelBounds(page,['#shop','.storeTabs .storeClose','#shopSearch160','#storeDetail'])};
  await capture('04-shop.png',paths.shop);
  assert.equal(await page.locator('#shop .storeClose .shortcut221').isVisible(),!mobile);
  await click('#shopSearch160');
  await page.locator('#shopSearch160').fill(item);
  await page.waitForFunction(({item,card})=>document.querySelector('#shopSearch160')?.value===item &&
    [...document.querySelectorAll(card+' b')].some(el=>el.textContent===item),{item,card},{timeout:8000});
  paths.shop.filtered=await page.locator(card).count();
  assert(paths.shop.filtered>0 && (count===1 || paths.shop.filtered<count));
  const target=page.locator(card).filter({has:page.getByText(item,{exact:true})}).first();
  const selectedID=await target.getAttribute('data-item');
  if(mobile) await target.tap({timeout:10000}); else await target.click({timeout:10000});
  await page.waitForFunction(id=>document.querySelector('#shop .storeCard.selected')?.dataset.item===id,selectedID,{timeout:8000});
  assert((await page.locator('#storeDetail').innerText()).includes(item));
  await capture('05-shop-item.png',{item,selectedID,filtered:paths.shop.filtered});
  await page.locator('#shopSearch160').fill('');
  await click('#shop .storeClose');
  await wait('#shop.open',false);
  paths.shop.closed=true;

  if(mobile) {
    await click('#mobileMenu149o');
    await wait('#mobileMore149o');
    await click('#mobileMore149o [data-mobile-action=settings]');
  } else {
    await click('#prtsMore summary');
    await click('#prtsMore .settingsToggle21');
  }
  await wait('#settings21 .st21x');
  const general='#settings21 [data-tab21=general]';
  await click(general);
  await wait('#settings21General');
  paths.settings={input:mobile?'touch-menu':'terminal-menu',
    bounds:await panelBounds(page,['#settings21 .st21box','#settings21 .st21x',general])};
  await capture('06-settings.png',paths.settings);
  if(!mobile) {
    await click('#settings21 [data-tab21=keys]');
    await wait('#settings21 [data-tab21=keys].on');
    await capture('07-keybinds.png',{input:'keys-tab'});
    await click(general);
    await key('Escape');
  } else await click('#settings21 .st21x');
  await wait('#settings21',false);
  paths.settings.closed=true;
  assert(await page.evaluate(()=>window.__TRAINING176_UI.state().active));
  await wait(mobile?'#mobileAttack149o':'#combatDock .dockSkills');
}

async function runGroup(browser, name) {
  const [device, theme] = name.split('-'), mobile = device === 'mobile';
  const viewport = mobile ? { width: 920, height: 440 } : { width: 1440, height: 850 };
  const dir = path.join(output, name);
  fs.mkdirSync(dir, { recursive: true });
  const report = { schema: 1, previewId: 'UI-223', tag, at: new Date().toISOString(), device, theme, mobile, viewport,
    browser: browser.version(), environment: 'Headless Edge with local assets. Mobile is a touch viewport emulation only.',
    url: origin + '/?map=' + mapId + '&mapArt184=' + art + '&mobile=' + Number(mobile) + '&expTest=1&fxAudit=30',
    method: 'Training UI and minion switch, wait for normal gate release, then moveCaster for the central view. No timer or wave edits.',
    harnessSHA256, htmlSHA256:ctx.inventory.files['moba_single.html'].sha256, fingerprint: ctx.fp, runtimeSHA256: ctx.fp.runtimeSHA256, mapArt: ctx.meta.mapArt,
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
    await enter(page, report, capture);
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
    await page.waitForFunction(()=>document.getElementById('hallTrack223').paused&&window.__PRESENTATION.music().playing,null,{timeout:12000});
    report.gameplayMusic=await page.evaluate(()=>({main:window.__PRESENTATION.hall(),game:window.__PRESENTATION.music()}));
    assert(report.gameplayMusic.game.playing&&!report.gameplayMusic.main.playing);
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
    report.hud = await inspectHUD(page, mobile);
    await testPanels(page, report, capture);
    // Separate simulation fixture for the final-report UI only. No outcome is
    // injected in the gameplay, input and panel checks above.
    const winner=mobile?'E':'A';
    report.resultFixture={method:'Training Match.result only',winner};
    await page.evaluate(winner=>{window.__V23.test.match().result=winner},winner);
    await page.waitForFunction(()=>document.querySelector('#matchBoard:not([hidden])')?.dataset.outcome221,null,{timeout:12000});
    report.resultFixture.outcome=await page.locator('#matchBoard').getAttribute('data-outcome221');
    await capture('08-result.png',report.resultFixture);
    assert.equal(report.resultFixture.outcome,winner==='A'?'胜利':'失败');
    if (mobile) await page.locator('#scoreClose').tap(); else await page.keyboard.press('Tab');
    await page.locator('#matchBoard').waitFor({state:'hidden',timeout:6500});
    report.resultFixture.closed=true;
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
    const queue = only ? [only] : groups.slice();
    // Keep input and storage isolated in one browser context per viewport.
    // Limited concurrency avoids six simultaneous asset loads on one machine.
    const concurrency = Number(process.env.UI221_JOBS || '2');
    assert(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 6);
    await Promise.all(Array.from({length:Math.min(queue.length,concurrency)},async () => {
      while (queue.length) await runGroup(browser,queue.shift());
    }));
  } finally { await browser.close(); }
}
run().catch(e => { process.exitCode = 1; console.error(e); });
