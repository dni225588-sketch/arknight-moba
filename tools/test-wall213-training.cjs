'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('./browser-dependencies.cjs');

const root = path.resolve(__dirname, '..');
const phase = process.argv[2];
const location = process.argv[3] || 'central';
assert(['before', 'after'].includes(phase) && ['central', 'reported'].includes(location),
  'Usage: node tools/test-wall213-training.cjs before|after [central|reported] [game-directory report-directory]');
const game = path.resolve(root, process.argv[4] || `.local/${phase === 'before' ? 'release212' : 'wall213'}/game`);
const dir = process.argv[5] ? path.resolve(root,process.argv[5]) :
  path.join(root, 'reports', 'wall213', 'browser', ...(location === 'reported' ? ['reported'] : []), phase);
const fixture = location === 'central' ? {wall:'sr-wall-046',start:{x:-11,z:-30},target:{x:-4,z:-30}} :
  {wall:'sr-wall-039',start:{x:-45,z:-2},target:{x:-38,z:-2}};
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const source = fs.readFileSync(path.join(game, 'moba_single.html'), 'utf8');
const runtime = source.match(/data-runtime-05="([^"]+)"/)[1];
const viewport = {width: 1280, height: 800};
const report = {
  phase, game: path.relative(root, game), runtime, runtimeSHA256: sha(fs.readFileSync(path.join(game, runtime))),
  coreSHA256: sha(fs.readFileSync(path.join(game, 'lan-core.cjs'))), renderer: 'Headless desktop Edge / SwiftShader',
  viewport, scenario: '圣堂遗迹 · 5V5 扩展版 / 离线训练营 / 伊内丝 E',
  setup: 'Training menu, E learned with one starting point; test fixture positions Ines beside the real map wall.',
  input: 'Keyboard E, pointer aim / left click; keyboard A to retreat.', screenshots: [], pageErrors: []
};
fs.mkdirSync(dir, {recursive: true});
const types = {html:'text/html', js:'text/javascript', json:'application/json', css:'text/css', png:'image/png', webp:'image/webp', svg:'image/svg+xml', wav:'audio/wav', ogg:'audio/ogg', jpg:'image/jpeg'};
const server = http.createServer((req, res) => {
  const name = path.resolve(game, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!name.startsWith(game + path.sep) || !fs.statSync(name, {throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.writeHead(200, {'content-type': types[path.extname(name).slice(1)] || 'application/octet-stream'});
  fs.createReadStream(name).on('error', () => res.destroy()).pipe(res);
});

// Run in the game page. The input handler, navigator, map and simulation stay original.
function setup({wall, start, target}) {
  const test = window.__V23.test, m = test.match(), p = m.players.find(u => u.id === 'local23');
  if (m.map.id !== 'sanctuary-forest-185' || p.hero !== 'ines') throw Error('Incorrect map or operator');
  if (!m.nav.walkClear24(start.x, start.z) || m.nav.walkClear24(target.x, target.z)) throw Error('Wall fixture changed');
  const polygon = m.map.walls23.find(w => w.id === wall).points;
  let inside = false;
  for (let i=0, j=polygon.length-1; i<polygon.length; j=i++) {
    const a=polygon[i], b=polygon[j];
    if ((a.z>target.z)!==(b.z>target.z) && target.x<(b.x-a.x)*(target.z-a.z)/(b.z-a.z)+a.x) inside=!inside;
  }
  if (!inside) throw Error('Aim point no longer falls inside the rendered wall polygon');
  // Skip deployment's fountain hold; align the local view as well as the authority.
  m.t = Math.max(m.t, 31);
  if (!p.skillLv[1] && !m.intent(p.id, {type:'learn', i:1})) throw Error('Failed to learn E');
  Object.assign(p, start, {input:{x:0,z:0}, path:null, dest:null, goal:null, target:null});
  window.__FX30.moveCaster(start.x, start.z);
  const state = () => ({x:p.x, z:p.z, clear:m.nav.walkClear24(p.x,p.z), t:m.t});
  const casts = [], movement = [];
  const original = m.intent;
  m.intent = function(id, c) {
    const before = state(), ok = original.apply(this, arguments);
    if (id === p.id && c.type === 'skill') casts.push({slot:c.i, point:{...c.p}, accepted:!!ok, before, after:state()});
    if (id === p.id && c.type === 'move' && (c.x || c.z)) movement.push({x:c.x,z:c.z});
    return ok;
  };
  window.wall213 = {state, start, target, casts, movement};
  test.sync();
  document.activeElement?.blur();
  return {wall, start, target, inside, map:m.map.id, hero:p.hero, ranks:p.skillLv.slice()};
}

async function main() {
  let browser, page;
  const stage = title => {report.stage = title; console.log(phase, title);};
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({channel:'msedge', headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
    page = await browser.newPage({viewport, deviceScaleFactor:1, serviceWorkers:'block'});
    page.on('pageerror', e => report.pageErrors.push(String(e)));
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => {localStorage.setItem('ark-scheme-chosen','1');});
    const host = 'http://127.0.0.1:' + server.address().port;
    stage('loading client');
    const served = page.waitForResponse(r => new URL(r.url()).pathname === '/' + runtime, {timeout:120000});
    await page.goto(host + '/moba_single.html?expTest=1&fxAudit=30', {waitUntil:'domcontentloaded',timeout:100000});
    assert.equal(sha(await (await served).body()), report.runtimeSHA256);
    await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking && document.querySelector('#trainingEntry176'), null, {timeout:120000});
    await page.evaluate(() => window.__SCHEME21.set('ark'));
    stage('selecting Ines in training');
    await page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^伊内丝$/})}).click();
    await page.locator('#trainingEntry176').click();
    await page.waitForFunction(() => window.__TRAINING176_UI?.state().active && !window.__LOAD_UI?.blocking &&
      (!document.querySelector('#matchDeployment') || document.querySelector('#matchDeployment').hidden), null, {timeout:150000});
    await page.locator('#trainingClose176').click();
    stage('locating wall');
    report.fixture = await page.evaluate(setup, fixture);
    // Teleport only the fixture start, then allow the normal camera to settle.
    await page.waitForFunction(() => {
      const {x,z} = window.wall213.start, q = window.__COMBAT_POLISH200.screenPoint(x,z);
      return Math.abs(q.x-innerWidth/2)<50 && Math.abs(q.y-innerHeight/2)<95;
    }, null, {timeout:45000});
    const shot = async name => {
      const file = name + '.png';
      const data = await page.screenshot({path:path.join(dir,file),timeout:40000});
      report.screenshots.push({file, sha256:sha(data)});
    };
    await shot('01-start');
    stage('casting E');
    const aim = await page.evaluate(() => {
      const {x,z} = window.wall213.target;
      return window.__COMBAT_POLISH200.screenPoint(x,z);
    });
    report.aim = aim;
    await page.mouse.move(aim.x, aim.y);
    await page.keyboard.press('e');
    if (!await page.evaluate(() => window.wall213.casts.length)) await page.mouse.click(aim.x,aim.y);
    await page.waitForFunction(() => window.wall213.casts.length, null, {timeout:12000});
    report.cast = await page.evaluate(() => window.wall213.casts[0]);
    assert.equal(report.cast.slot, 1);
    assert.equal(report.cast.accepted, true);
    assert(Math.hypot(report.cast.point.x-fixture.target.x,report.cast.point.z-fixture.target.z)<1, JSON.stringify(report.cast));
    assert.equal(report.cast.after.clear, phase === 'after', JSON.stringify(report.cast));
    await shot('02-after-dash');
    stage('walking after the cast');
    await page.keyboard.down('a');
    try { await page.waitForFunction(() => window.wall213.movement.length>0, null, {timeout:8000});
      // Use game time since software-rendered frames may arrive slowly.
      const until = await page.evaluate(() => window.wall213.state().t + .6);
      await page.waitForFunction(t => window.wall213.state().t>=t,until,{timeout:20000});
    } finally {await page.keyboard.up('a');}
    report.retreat = await page.evaluate(() => ({end:window.wall213.state(), inputs:window.wall213.movement.length, direction:window.wall213.movement[0]}));
    const end = report.retreat.end, hit = report.cast.after;
    report.retreat.distance = Math.hypot(end.x-hit.x,end.z-hit.z);
    if (phase === 'after') {
      assert(end.clear,JSON.stringify(end));
      assert(report.retreat.distance>1,JSON.stringify(report.retreat));
    } else {
      assert.equal(end.clear,false,'Released actor unexpectedly left the obstacle');
      assert.equal(report.retreat.distance,0,'Control must reproduce the stuck movement');
    }
    await shot('03-after-retreat');
    report.passed = true;
  } catch(e) {
    report.passed = false;
    report.error = String(e.stack || e);
    if(page) {
      report.debug = await page.evaluate(() => ({url:location.href,training:window.__TRAINING176_UI?.state().active, state:window.wall213?.state(), casts:window.wall213?.casts})).catch(()=>null);
      await page.screenshot({path:path.join(dir,'failure.png'),timeout:15000}).catch(()=>{});
    }
    throw e;
  } finally {
    fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(report,null,2)+'\n');
    await browser?.close();
    server.close();
  }
}
main().then(()=>console.log(phase, 'PASS',JSON.stringify(report.cast),JSON.stringify(report.retreat))).catch(e=>{console.error(e.message);process.exitCode=1;});

