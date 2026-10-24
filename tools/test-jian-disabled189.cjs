'use strict';
// Actual installed core/embedded core and LAN request boundaries. No foreground UI.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const os = require('node:os'), assert = require('node:assert/strict'), { spawn } = require('node:child_process');
const U = require('./jian186-patch-utils.cjs'), patch = require('./disable-jian189.cjs');
const root = path.resolve(__dirname, '..'), game = path.join(root, 'game');
const cfg = JSON.parse(fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8'));
const core = fs.readFileSync(path.join(game, 'lan-core.cjs'), 'utf8');
const server = fs.readFileSync(path.join(game, 'lan-server.cjs'), 'utf8');
const html = fs.readFileSync(path.join(game, 'moba_single.html'), 'utf8'), linked = U.linkedRuntime(html);
const bytes = fs.readFileSync(path.join(game, 'assets', linked)), runtime = bytes.toString('utf8');
const checks = [], http = [];
const check = (name, fn) => { fn(); checks.push({ name, passed: true }); };
function coreContext(text) {
  const c = { module: { exports: {} }, console, require, Buffer, performance, process };
  vm.runInNewContext(text + '\nthis.pool189=AI_POOL167;', c);
  return { api: c.module.exports, pool: c.pool189 };
}
function embedded() {
  const start = runtime.indexOf('const CORE23=(()=>{'), finish = runtime.indexOf('return module.exports;})();', start);
  assert(start >= 0 && finish > start);
  const c = { console, require, Buffer, performance, process };
  vm.runInNewContext(runtime.slice(start, finish) + 'return {api:module.exports,pool:AI_POOL167};})();this.core189=CORE23;', c);
  return c.core189;
}
function registration() {
  const a = runtime.indexOf('/* JIAN186_CLIENT */'), b = runtime.indexOf('/* JIAN186_CLIENT_END */', a);
  const c = { HEROES: {}, AVATARS: {}, ATTACK_ANIM_END: 1, ATTACK_TIME_SCALE: 1 };
  vm.runInNewContext(runtime.slice(a, b), c); return c.HEROES.jian;
}
function fnSlice(s, name) {
  const begin = s.indexOf('function ' + name + '('); assert(begin >= 0);
  let quote = null, escaped = false, depth = 0;
  for (let i = s.indexOf('){', begin) + 1; i < s.length; i++) {
    const ch = s[i];
    if (quote) { if (escaped) escaped = false; else if (ch === '\\') escaped = true; else if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++; else if (ch === '}' && !--depth) return s.slice(begin, i + 1);
  }
  throw Error('Function end not found: ' + name);
}
check('Patch is byte-idempotent for config, core, server and current runtime', () => {
  assert.equal(patch.buildConfig(fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8')), fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8'));
  assert.equal(patch.buildCore(core), core); assert.equal(patch.buildServer(server), server); assert.equal(patch.buildRuntime(runtime), runtime);
});
check('Client registration and host config keep Jian content but explicitly disable selection', () => {
  const h = registration();
  for (const item of [cfg.heroes.jian, h]) {
    assert.equal(item.disabled, true); assert.equal(item.previewOnly, true); assert.equal(item.excludeFromAIPool, true);
    assert.equal(item.skills.length, 3); assert(item.skills[1].desc.includes('突进'));
  }
  assert.equal(h.battleModel, 'jian186'); assert.equal(h.walkModel, 'jian186Walk');
});
check('URL/direct selection of Jian falls back through the real base selectHero guard', () => {
  const c = { window: {}, LAN: { active: true }, selHeroKey: 'jian', tacticalNotice() {} };
  vm.runInNewContext(fnSlice(runtime, 'selectHero') + '\nselectHero("jian");', c);
  assert.equal(c.selHeroKey, 'ulpian');
});
check('Saved/stale Jian selection cannot start an offline, training or draft match', () => {
  const c = { window: {}, LAN: { active: false }, selHeroKey: 'jian', tacticalNotice() {} };
  vm.runInNewContext(fnSlice(runtime, 'startLocal23') + '\nthis.result=startLocal23({});', c);
  assert.equal(c.result, false);
  vm.runInNewContext('this.result=startLocal23({training176:true});', c); assert.equal(c.result, false);
  vm.runInNewContext('this.result=startLocal23({draft149s:true});', c); assert.equal(c.result, false);
});
check('Main selection and room dropdown exclude Jian before creating selectable entries', () => {
  const c = { HEROES: { jian: cfg.heroes.jian, ulpian: cfg.heroes.ulpian }, roomTaken8: () => false };
  vm.runInNewContext(fnSlice(runtime, 'roomHeroOptions') + '\nthis.options=roomHeroOptions("jian","A",null);', c);
  assert(!c.options.includes('value="jian"')); assert(c.options.includes('value="ulpian"'));
  assert(fnSlice(runtime, 'buildSelectPanel').includes('if(k==="jian")continue;'));
});
check('Offline config exports availability metadata rather than silently stripping it', () => {
  const begin = runtime.indexOf('heroes:Object.fromEntries(Object.entries(HEROES).map('), end = runtime.indexOf(',items:', begin);
  const expr = runtime.slice(begin + 'heroes:'.length, end), c = { HEROES: { jian: registration(), ulpian: cfg.heroes.ulpian } };
  vm.runInNewContext('this.exported=' + expr + ';', c);
  assert.equal(c.exported.jian.disabled, true); assert.equal(c.exported.jian.previewOnly, true); assert.equal(c.exported.jian.excludeFromAIPool, true);
});
for (const [kind, c] of [['server', coreContext(core)], ['embedded client', embedded()]]) {
  check(kind + ' core rejects Jian seats and excludes object/array random and AI pools', () => {
    for (const heroes of [cfg.heroes, Object.keys(cfg.heroes)]) {
      assert(!c.pool.eligible(heroes).includes('jian'));
      assert(!c.api.TheresisTrial.humanPool(heroes, []).includes('jian'));
    }
    assert.throws(() => c.api.validateRoster(cfg, [{ id: 'a', hero: 'jian', team: 'A' }]), /禁用|可用干员/);
    assert.throws(() => new c.api.Match(cfg, [{ id: 'a', hero: 'jian', team: 'A' }], { fillAI: false }), /禁用|可用干员/);
    const m = new c.api.Match(cfg, [{ id: 'a', hero: 'chen', team: 'A' }], { fillAI: true });
    assert.equal(m.players.length, 10); assert(!m.players.some(p => p.hero === 'jian'));
    assert.equal(typeof m.wangSkill167, 'function'); assert.equal(typeof m.theresisSkill, 'function');
  });
}
check('Wang189 native and board source blocks remain intact after the availability patch', () => {
  for (const name of ['native', 'board']) assert(runtime.includes(fs.readFileSync(path.join(root, 'art-source/wang189/' + name + '.js'), 'utf8').trim()));
  assert(runtime.includes('/* THERESIS_TRIAL_CLIENT_BEGIN */')); assert(runtime.includes('/* THERESIS_TRIAL_BOOT_BEGIN */'));
});
check('Content-addressed runtime, UTF-8 manifest size and HTML link agree', () => {
  assert.equal(linked, 'runtime-05-' + U.sha256(bytes).slice(0, 20) + '.js');
  assert.equal(JSON.parse(fs.readFileSync(path.join(game, 'assets-manifest.json')))[linked].bytes, bytes.length);
});

async function main() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ark-jian-disabled189-'));
  const locations = { ARK_LAN_LOG: path.join(temp, 'logs/server.log'), ARK_BALANCE_SETTINGS_DIR: path.join(temp, 'balance'), ARK_MAP_STUDIO_DIR: path.join(temp, 'maps'), ARK_UI_SETTINGS_DIR: path.join(temp, 'ui'), ARK_REPLAY_DIR: path.join(temp, 'replays') };
  for (const [key, value] of Object.entries(locations)) fs.mkdirSync(key === 'ARK_LAN_LOG' ? path.dirname(value) : value, { recursive: true });
  const child = spawn(process.execPath, [path.join(root, 'tools/test-theresis-lan.cjs'), '--worker', '--port', '0', '--managed-host'],
    { cwd: root, env: { ...process.env, ...locations, LOCALAPPDATA: path.join(temp, 'local-appdata'), ARK_OPEN_BROWSER: '0' }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '', errors = '', closed = false;
  child.on('close', () => { closed = true; }); child.stderr.on('data', b => { errors += b; });
  try {
    const address = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Server startup timeout ' + errors)), 20000);
      child.on('error', reject); child.on('exit', code => { clearTimeout(timer); reject(Error('Server exit ' + code + ' ' + errors)); });
      child.stdout.on('data', b => { output += b; const m = output.match(/THERESIS_LAN_READY (\{[^\n]+\})/); if (m) { clearTimeout(timer); resolve(JSON.parse(m[1])); } });
    });
    const base = 'http://127.0.0.1:' + address.port;
    async function api(action, body, token, expected = 200) {
      const response = await fetch(base + '/api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
      const value = await response.json(); http.push({ action, status: response.status, ...(value.error ? { error: value.error } : {}) });
      assert.equal(response.status, expected, action + ': ' + (value.error || '')); return value;
    }
    const bad = await api('create', { hero: 'jian', mapId: 'prts-duel149h' }, null, 400); assert.match(bad.error, /禁用/);
    const host = await api('create', { hero: 'chen', mapId: 'prts-duel149h', fillAI: false, bpEnabled: true });
    const join = await api('join', { code: host.room.code, team: 'E', hero: 'jian' }, null, 400); assert.match(join.error, /禁用/);
    const ready = await api('ready', { hero: 'jian', ready: true }, host.token, 400); assert.match(ready.error, /禁用/);
    checks.push({ name: 'Real HTTP create, join and ready cannot bypass the Jian ban', passed: true });
    const guest = await api('join', { code: host.room.code, team: 'E', hero: 'surtr' });
    await api('ready', { ready: true }, host.token); await api('ready', { ready: true }, guest.token);
    const started = await api('start', {}, host.token), draft = started.room.draft149s;
    assert(draft.systemBans149x.includes('jian')); assert(!draft.available.includes('jian'));
    const seat = draft.turn.seatId === host.id ? host : guest;
    const chosen = await api('draft149s', { type: 'choose', draftId: draft.id, revision: draft.revision, hero: 'jian' }, seat.token, 400); assert.match(chosen.error, /禁用/);
    checks.push({ name: 'Real BP system ban and direct draft choice both reject Jian', passed: true });
    const report = { passed: true, runtime: linked, runtimeSHA256: U.sha256(bytes), bytes: bytes.length, tests: checks.length, checks, http };
    const dest = path.join(root, 'reports/jian-disabled189.json'); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ passed: true, tests: checks.length, httpRequests: http.length, runtimeSHA256: report.runtimeSHA256, report: dest }));
  } finally {
    if (!closed) child.kill();
    if (!closed) await new Promise(resolve => { child.once('close', resolve); setTimeout(resolve, 5000); });
    assert(closed, 'Test LAN process must exit');
    assert.equal(path.dirname(path.resolve(temp)), path.resolve(os.tmpdir())); assert(path.basename(temp).startsWith('ark-jian-disabled189-'));
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
