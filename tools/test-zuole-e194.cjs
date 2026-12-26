'use strict';
// Source mode builds an in-memory candidate. --installed never installs an adapter.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const U = require('./jian186-patch-utils.cjs');
const A = require('./add-theresis.cjs');
const P = require('../art-source/zuole-e194/patch.js');
const ROOT = path.resolve(__dirname, '..');
const arg = name => process.argv.find(x => x.startsWith('--' + name + '='))?.slice(name.length + 3);
const installed = process.argv.includes('--installed');
assert(!(installed && process.argv.includes('--candidate')), 'Choose installed or candidate, never both');
const game = path.resolve(arg('game') || path.join(ROOT, 'game'));
const read = name => fs.readFileSync(path.join(game, name), 'utf8');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const runtime = U.linkedRuntime(read('moba_single.html'));
const files = ['moba_single.html', 'lan-config.json', 'lan-core.cjs', 'lan-server.cjs', 'assets-manifest.json', 'assets/' + runtime];
const hashes = () => Object.fromEntries(files.map(name => [name, sha(fs.readFileSync(path.join(game, name)))]));
const before = hashes();
if (arg('expected-sha')) assert.equal(before['assets/' + runtime], arg('expected-sha'), 'Runtime must be the declared input');
const input = { core: read('lan-core.cjs'), runtime: read('assets/' + runtime), config: read('lan-config.json') };
const source = installed ? input : {
  core: P.patchCore(input.core), runtime: P.patchRuntime(input.runtime), config: P.patchConfig(input.config)
};
const config = JSON.parse(source.config);
const checks = [];
const observations = [];
const copy = x => JSON.parse(JSON.stringify(x));
const near = (a, b, label = '') => assert(Math.abs(a - b) < 1e-6, `${label}: ${a} != ${b}`);
const test = (name, fn) => { const evidence = fn(); checks.push({ name, passed: true, evidence }); console.log('PASS ' + name); };

function load(text, embedded = false) {
  if (embedded) { const r = A.browserCoreRange(text); text = text.slice(r.bodyStart, r.bodyEnd); }
  const module = { exports: {} };
  const result = new Function('module', 'exports', 'console', 'require', text + ';return module.exports;')(module, module.exports, console, require);
  assert.equal(typeof result.Match, 'function');
  return result;
}
const engines = { server: load(source.core), CORE23: load(source.runtime, true) };

function make(Core, shieldMultiplier = 1) {
  const cfg = copy(config);
  if (shieldMultiplier !== 1) {
    cfg.balance149k ||= { version: 1, heroes: {} }; cfg.balance149k.heroes ||= {}; cfg.balance149k.heroes.zuole ||= {};
    const skills = cfg.balance149k.heroes.zuole.skills ||= [{}, {}, {}];
    skills[1] = { ...skills[1], shield: shieldMultiplier };
  }
  const m = new Core.Match(cfg, [
    { id: 'p', team: 'A', hero: 'zuole', bot: false },
    { id: 'u', team: 'E', hero: 'chen', bot: false }
  ], { fillAI: false });
  m.t = 20; m.wave = 1e8; m.ai = () => {};
  m.nav = new Core.Navigator([], 84); m.clearLine23 = () => true;
  const [p, u] = m.players;
  m.units = [p, u];
  for (const x of m.units) {
    x.x = x === p ? 0 : 30; x.z = 0; x.bot = false; x.level = 18;
    x.points = 18; x.skillLv = [0, 0, 0]; x.skillCd = [0, 0, 0];
    x.items = []; x.buffs = {}; x.input = { x: 0, z: 0 }; x.inputTime = m.t;
    x.target = null; x.cd = 999; x.attackUntil = 0;
    m.stats(x); x.hp = x.maxHp; x.mp = x.maxMp;
  }
  return { m, p, u };
}
function learn(s, rank) {
  for (let n = 0; n < rank; n++) assert(s.m.intent(s.p.id, { type: 'learn', i: 1 }), 'Real E learn intent ' + (n + 1));
  assert.equal(s.p.skillLv[1], rank);
  s.m.stats(s.p); s.p.hp = s.p.maxHp; s.p.mp = s.p.maxMp;
}
function cast(Core, rank = 5, options = {}) {
  const s = make(Core, options.shieldMultiplier ?? 1);
  learn(s, rank);
  if (options.hpFraction != null) s.p.hp = s.p.maxHp * options.hpFraction;
  const beforeCast = { hp: s.p.hp, mp: s.p.mp, ad: s.p.ad, haste: s.p.haste || 0, t: s.m.t };
  assert(s.m.intent(s.p.id, { type: 'skill', i: 1, p: { x: s.p.x, z: s.p.z } }), 'Real E cast intent');
  return { ...s, beforeCast };
}
function step(m, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += .05) m.tick(Math.min(.05, seconds - elapsed));
}
function snapshot(m, id) { const s = m.snapshot('A'); return s.units.find(x => x.id === id); }

test('Adapter exports the five requested shield ratios and is pure/idempotent on all three actual inputs', () => {
  assert.deepEqual(P.RATIOS, [.3, .3375, .375, .4125, .45]);
  for (const [key, fn] of [['core', P.patchCore], ['runtime', P.patchRuntime], ['config', P.patchConfig]]) {
    const proof = s => key === 'config' ? require('./presentation-expectations197.cjs').terminalLF(s,fn(s)) : fn(s);
    assert.equal(proof(source[key]), source[key], key + ' adapter must be idempotent');
    if (installed) assert.equal(proof(input[key]), input[key], 'Installed mode must reject missing/stale ' + key + ' bytes');
  }
  if (typeof P.assets === 'function') assert.deepEqual(P.assets(), []);
  const a = A.browserCoreRange(source.runtime);
  const embedded = source.runtime.slice(a.bodyStart, a.bodyEnd), oldRange = A.browserCoreRange(input.runtime);
  const embeddedInput = input.runtime.slice(oldRange.bodyStart, oldRange.bodyEnd);
  assert.equal(sha(embedded.replace(P.NEXT, P.OLD)), sha(embeddedInput.replace(P.NEXT, P.OLD)), 'Embedded rules change is limited to the existing E shield grant');
  assert.equal(source.core.replace(P.NEXT, P.OLD), input.core.replace(P.NEXT, P.OLD), 'Rules change is limited to the existing E shield grant');
  assert.throws(() => P.patchCore(input.core.replace(P.OLD, 'this.shield23(p,p,p.maxHp*.91,8,1);this.stats(p);').replace(P.NEXT, 'this.shield23(p,p,p.maxHp*.91,8,1);this.stats(p);')), 'Unknown shield formula cannot silently pass');
  assert.throws(() => P.patchCore(source.core + '\n' + P.NEXT), 'Duplicate new anchors must be rejected');
  return { installed, productionWritten: false, inputs: files.length };
});

test('Only Zuole E growth metadata and description fields change; maps, items and all other heroes/settings are intact', () => {
  const old = JSON.parse(input.config), actual = copy(config);
  actual.heroes.zuole.desc[2] = old.heroes.zuole.desc[2];
  actual.heroes.zuole.skills[1].desc = old.heroes.zuole.skills[1].desc;
  actual.heroes.zuole.mechanicsE154 = old.heroes.zuole.mechanicsE154;
  assert.deepEqual(actual, old);
  const oldMechanics = old.heroes.zuole.mechanicsE154, actualMechanics = copy(config.heroes.zuole.mechanicsE154);
  actualMechanics.shieldRatio = oldMechanics.shieldRatio;
  if (Object.hasOwn(oldMechanics, 'shieldRatios')) actualMechanics.shieldRatios = oldMechanics.shieldRatios;
  else delete actualMechanics.shieldRatios;
  assert.deepEqual(actualMechanics, oldMechanics, 'Duration, HP cost, AD multiplier and target count metadata stay unchanged');
  assert.equal(config.heroes.zuole.mechanicsE154.shieldRatio, .3);
  assert.deepEqual(config.heroes.zuole.mechanicsE154.shieldRatios, P.RATIOS);
  const description = P.description;
  assert.equal(typeof description, 'string');
  for (const text of [config.heroes.zuole.desc[2], config.heroes.zuole.skills[1].desc]) {
    assert.equal(text, description);
    for (const value of ['30', '33.75', '37.5', '41.25', '45']) assert(text.includes(value), 'Every live E tooltip must expose rank ' + value);
    assert(!text.includes('90%'), 'Current E tooltip cannot retain old 90%');
  }
  assert(source.runtime.includes(description), 'Client has the actual new tooltip');
  assert.equal(config.heroes.zuole.skills[1].mana, 60);
  assert.equal(config.heroes.zuole.skills[1].cd, 21);
  return { heroes: Object.keys(config.heroes).length, onlyPaths: ['heroes.zuole.desc[2]', 'heroes.zuole.skills[1].desc', 'heroes.zuole.mechanicsE154.shieldRatio', 'heroes.zuole.mechanicsE154.shieldRatios'], description };
});

test('Actual client adapter updates the live hero tooltip and offline expansion configuration without changing other content', () => {
  const old = JSON.parse(input.config), HEROES = copy(old.heroes), window = { __EXPANSION: { config: () => copy(old) } };
  new Function('HEROES', 'window', P.block())(HEROES, window);
  assert.equal(HEROES.zuole.desc[2], 'E ' + P.description);
  assert.equal(HEROES.zuole.skills[1].desc, P.description);
  assert.deepEqual(HEROES.zuole.mechanicsE154.shieldRatios, P.RATIOS);
  const offline = window.__EXPANSION.config();
  assert.deepEqual(offline, config, 'Offline mode receives the same authoritative rank metadata and descriptions');
  for (const hero of Object.keys(old.heroes).filter(h => h !== 'zuole')) assert.deepEqual(HEROES[hero], old.heroes[hero]);
  return { heroTooltipUpdated: true, offlineConfigMatches: true, otherHeroCount: Object.keys(old.heroes).length - 1 };
});

for (let rank = 1; rank <= 5; rank++) test('Rank ' + rank + ' real learn/cast grants exactly cast-time maxHP × ratio in server and CORE23', () => {
  const rows = [];
  for (const [engine, Core] of Object.entries(engines)) {
    const { m, p, beforeCast } = cast(Core, rank), ratio = P.RATIOS[rank - 1];
    near(p.shield, p.maxHp * ratio, 'Actual ordinary shield');
    near(p.hp, beforeCast.hp * .5, '50% current HP cost');
    near(beforeCast.mp - p.mp, 60, 'Mana cost');
    near(p.skillCd[1], 21 * (1 - .05 * (rank - 1)) * 100 / (100 + beforeCast.haste), 'Existing cooldown progression');
    near(p.buffs.shield.t, 8, 'Ordinary shield duration');
    near(p.buffs.zuole1.t, 8, 'E buff duration');
    near(p.buffs.zuole1.duration, 8); assert.equal(p.buffs.zuole1.slot, 1);
    near(p.ad, beforeCast.ad * 2.4, 'Original 240% AD');
    const value = p.shield; m.stats(p); m.stats(p); near(p.shield, value, 'Stats cannot grant again');
    near(snapshot(m, p.id).shield, value, 'Real snapshot ordinary shield');
    const row = { engine, rank, maxHp: p.maxHp, ratio, shield: p.shield, hpCost: beforeCast.hp - p.hp,
      manaCost: beforeCast.mp - p.mp, cooldown: p.skillCd[1], buffSeconds: p.buffs.zuole1.t, ad: p.ad };
    rows.push(row); observations.push(row);
  }
  assert.deepEqual({ ...rows[0], engine: null }, { ...rows[1], engine: null });
  return rows;
});

test('The original 50% cost uses current injured HP, while shields still use maximum HP', () => {
  return Object.entries(engines).map(([engine, Core]) => {
    const { p, beforeCast } = cast(Core, 3, { hpFraction: .8 });
    near(p.hp, p.maxHp * .4); near(p.hp, beforeCast.hp * .5);
    near(p.shield, p.maxHp * .375);
    return { engine, maxHp: p.maxHp, hpBefore: beforeCast.hp, hpAfter: p.hp, shield: p.shield };
  });
});

test('An actual 100 true-damage hit consumes only the shield, then a real breaking hit preserves the E buff/AD', () => {
  const rows = [];
  for (const [engine, Core] of Object.entries(engines)) for (const rank of [1, 5]) {
    const { m, p, u, beforeCast } = cast(Core, rank), hp = p.hp, shield = p.shield;
    m.damage(u, p, 100, false, true, null, true);
    near(p.shield, shield - 100); near(p.hp, hp); near(snapshot(m, p.id).shield, shield - 100);
    const remainder = p.shield, breakingDamage = Math.ceil(remainder) + 100;
    m.damage(u, p, breakingDamage, false, true, null, true);
    near(p.shield, 0); assert(p.alive); assert(p.hp < hp);
    assert(p.buffs.zuole1?.t > 0, 'Breaking the ordinary shield must not cancel original E enhancement');
    m.stats(p); near(p.ad, beforeCast.ad * 2.4); near(snapshot(m, p.id).shield, 0);
    rows.push({ engine, rank, firstHit: 100, absorbedFirst: shield - remainder, breakingDamage,
      afterShield: p.shield, hpAfter: p.hp, buffAfterBreak: p.buffs.zuole1.t, adAfterBreak: p.ad });
  }
  return rows;
});

test('E buff and ordinary shield remain before the eight-second boundary and expire at the original boundary', () => {
  return Object.entries(engines).map(([engine, Core]) => {
    const { m, p, beforeCast } = cast(Core, 5), initial = p.shield;
    step(m, 7.95); assert(p.buffs.zuole1?.t > 0); assert(p.buffs.shield?.t > 0); near(p.shield, initial);
    step(m, .1); assert(!p.buffs.zuole1); assert(!p.buffs.shield); near(p.shield, 0);
    m.stats(p); near(p.ad, beforeCast.ad); near(snapshot(m, p.id).shield, 0);
    return { engine, beforeBoundary: 7.95, afterBoundary: m.t - beforeCast.t, expiredShield: p.shield, restoredAD: p.ad };
  });
});

test('The existing E shield tuning multiplier applies exactly once, not once in the adapter and again in shield23', () => {
  return Object.entries(engines).map(([engine, Core]) => {
    const { p } = cast(Core, 5, { shieldMultiplier: 1.25 });
    near(p.shield, p.maxHp * .45 * 1.25);
    assert(Math.abs(p.shield - p.maxHp * .45 * 1.25 * 1.25) > 1);
    return { engine, multiplier: 1.25, shield: p.shield, expected: p.maxHp * .45 * 1.25 };
  });
});

test('Real progression still rejects unlearned E, insufficient mana and a sixth rank without spending HP', () => {
  for (const Core of Object.values(engines)) {
    const s = make(Core), { m, p } = s, hp = p.hp, mp = p.mp;
    assert.equal(m.intent(p.id, { type: 'skill', i: 1, p }), false); near(p.hp, hp); near(p.mp, mp); near(p.shield || 0, 0);
    learn(s, 1); p.mp = 59.999;
    assert.equal(m.intent(p.id, { type: 'skill', i: 1, p }), false); near(p.hp, hp); near(p.mp, 59.999); near(p.shield || 0, 0);
    p.skillLv[1] = 4; p.points = 18; p.level = 8; assert.equal(m.intent(p.id, { type: 'learn', i: 1 }), false);
    p.level = 9; assert(m.intent(p.id, { type: 'learn', i: 1 })); assert.equal(p.skillLv[1], 5);
    assert.equal(m.intent(p.id, { type: 'learn', i: 1 }), false);
  }
  return { unlearnedRejected: true, manaBelow60Rejected: true, fifthRankMinimumHeroLevel: 9, sixthRankRejected: true };
});

test('Existing stronger ordinary shields remain max-not-additive when E is cast', () => {
  return Object.entries(engines).map(([engine, Core]) => {
    const s = make(Core); learn(s, 5); const { m, p } = s;
    p.shield = p.maxHp * .7; p.buffs.shield = { t: 12 }; const prior = p.shield;
    assert(m.intent(p.id, { type: 'skill', i: 1, p })); near(p.shield, prior);
    near(p.buffs.shield.t, 8); assert(p.buffs.zuole1);
    return { engine, strongerExistingShield: prior, after: p.shield, originalMaxSemantics: true };
  });
});

test('All production input bytes remain unchanged after source/installed diagnostics', () => {
  assert.deepEqual(hashes(), before); return { readOnlyGame: true };
});
const after = hashes();
assert.deepEqual(after, before);
const report = {
  kind: 'zuole-E194-requested-rank-shield-curve', passed: true, installed, candidate: !installed,
  checkedAt: new Date().toISOString(), game, runtime, runtimeSHA256: before['assets/' + runtime],
  testedRuntimeSHA256: sha(source.runtime), testedCoreSHA256: sha(source.core),
  engineNames: Object.keys(engines), exactProductionRules: installed,
  patchBeforeTests: !installed, productionWritten: false, sourceUnchanged: true, readOnlyGame: true,
  ratios: P.RATIOS, before, after, checks, observations, visualAcceptance: false
};
const out = path.resolve(arg('out') || path.join(ROOT, 'reports/zuole-e194', installed ? 'installed-cpu.json' : 'source-cpu.json'));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, installed, checks: checks.length, out, testedRuntimeSHA256: report.testedRuntimeSHA256 }));
