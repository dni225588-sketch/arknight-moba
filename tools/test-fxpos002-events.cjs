'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { browserCoreRange } = require('./add-theresis.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
process.chdir(root);

function engines(receipt) {
  const game = path.resolve(receipt.game);
  const configFile = path.join(game, 'lan-config.json');
  const runtimeFile = path.join(game, 'assets', receipt.runtime);
  const coreFile = path.join(game, 'lan-core.cjs');
  assert.equal(W.fileHash(runtimeFile), receipt.runtimeSHA256);
  assert.equal(W.fileHash(coreFile), receipt.coreSHA256);
  assert.equal(W.fileHash(configFile), receipt.configSHA256);
  const runtime = fs.readFileSync(runtimeFile, 'utf8');
  const { bodyStart, bodyEnd } = browserCoreRange(runtime);
  const embedded = new Module(path.join(game, 'embedded-core.cjs'), module);
  embedded.filename = embedded.id;
  embedded.paths = module.paths;
  embedded._compile(runtime.slice(bodyStart, bodyEnd), embedded.filename);
  return { server: require(coreFile).Match, embedded: embedded.exports.Match, config: require(configFile) };
}

function attack(Match, config, hero, direction, card) {
  const heals = hero === 'kaltsit';
  const seats = [
    { id: 'from', hero, team: 'A', theresisTrialUnlocked: hero === 'theresis' },
    { id: 'to', hero: 'saria', team: heals ? 'A' : 'E' },
    { id: 'third', hero: hero === 'chen' ? 'hsguma' : 'chen', team: heals ? 'E' : 'A' },
  ];
  const m = new Match(config, seats, { fillAI: false, mode: card ? 'hex' : 'standard', seed: 7913 });
  m.t = 30;
  m.wave = 1e8;
  const [actor, target, third] = seats.map(seat => m.players.find(p => p.id === seat.id));
  for (const unit of m.players) Object.assign(unit, { connected: true, bot: false, cd: 0 });
  const [dx, dz] = direction;
  const range = actor.range > 9 ? 8 : 4;
  Object.assign(actor, { x: 0, z: 0 });
  Object.assign(target, { x: dx * range, z: dz * range });
  Object.assign(third, { x: -40, z: 40 });
  if (heals) target.hp *= 0.3;
  if (card) assert(m.hexGrant206(actor, card));
  const hpBefore = target.hp;
  const events = [];
  const emit = m.emit.bind(m);
  m.emit = e => {
    if (e.from === actor.id && (e.to === target.id || e.target === target.id)) {
      const impact = Number.isFinite(e.impactX) && Number.isFinite(e.impactZ);
      events.push({
        type: e.type, kind: e.kind || e.action || null, tick: Math.round(m.t * 1000),
        x: impact ? e.impactX : e.x, z: impact ? e.impactZ : e.z,
        targetX: target.x, targetZ: target.z, flight: e.flight ?? e.flight40,
      });
    }
    return emit(e);
  };
  assert(m.intent(actor.id, { type: 'attack', target199: target.id, p: { x: target.x, z: target.z },
    ...(heals && { kaltsitHeal201: true }) }), hero + ' intent');
  let moved = false;
  let hit;
  for (let tick = 0; tick < 110; ++tick) {
    m.tick(0.025);
    hit = events.find(e => e.type === 'hit' || e.kind === 'healHit');
    if (hit) break;
    if (!moved && events.some(e => (e.type === 'attack' && e.flight > 0) || e.kind === 'healStart')) {
      target.x -= dz;
      target.z += dx;
      moved = true;
    }
  }
  assert(hit, 'No impact: ' + hero);
  assert(Math.hypot(hit.x - hit.targetX, hit.z - hit.targetZ) < 1e-8, hero + ' impact');
  if (card) {
    const impact = events.find(e => e.kind === 'projectileHit');
    assert(impact && Math.hypot(impact.x - impact.targetX, impact.z - impact.targetZ) < 1e-8, card);
  }
  return { hero, direction, card, moved, hpChange: +(target.hp - hpBefore).toFixed(4), events };
}

// Some critical-hit passives use Math.random directly. Replay the same rolls
// on both sides of the comparison, including those used by match creation.
function seededAttack(engine, config, scenario, seed) {
  const random = Math.random;
  let state = seed;
  Math.random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  try {
    return attack(engine, config, ...scenario);
  } finally {
    Math.random = random;
  }
}

const tag = process.argv[2] || 'b1';
assert(/^b[1-9]\d*$/.test(tag));
const meta = require('../docs/releases/FX-POS-002-' + tag + '-source.json');
const orig = require(path.resolve(meta.baseSource));
assert.equal(W.fileHash(meta.baseSource), meta.baseSourceSHA256);
const next = engines(meta);
const original = engines(orig);
const heroes = Object.keys(next.config.heroes).filter(h => {
  const { disabled, previewOnly } = next.config.heroes[h];
  return !disabled && !previewOnly;
});
const scenarios = heroes.flatMap(hero => [[1, 0], [-1, 0], [0.6, 0.8], [-0.6, -0.8]].map(d => [hero, d, null]));
const cards = Object.keys(require('../art-source/hex006/vfx-spec.json').projectiles);
for (const card of cards) scenarios.push(['typhon', [0.6, 0.8], card]);
const report = { runtimeSHA256: meta.runtimeSHA256, sourceRuntimeSHA256: orig.runtimeSHA256,
  heroes: heroes.length, shotsPerEngine: scenarios.length - cards.length, cards: cards.length,
  measurement: 'Accepted basic attack. Compare hit timing, event sequence and positions, recipient HP change, and replacement shot impact.', engines: {} };
for (const key of ['server', 'embedded']) {
  let moved = 0;
  for (const [index, scenario] of scenarios.entries()) {
    const before = seededAttack(original[key], original.config, scenario, 7913 + index);
    const after = seededAttack(next[key], next.config, scenario, 7913 + index);
    assert.deepEqual(after, before, key + ': ' + JSON.stringify(scenario));
    if (!after.card && after.moved) ++moved;
  }
  report.engines[key] = { compared: scenarios.length, movingOrdinaryShots: moved, passed: true };
}
report.passed = true;
const out = 'reports/fx-pos-002/' + tag;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(out + '/events.json', JSON.stringify(report, null, 2) + '\n');
console.log(report);

