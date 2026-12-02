'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { browserCoreRange } = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const receipt = require('../docs/releases/MAP-ART-001-b4-source.json');
const catalog = require('../art-source/hex007/live-cards.json').cards;
const game = path.resolve(root, receipt.game);
const files = [path.join(game, 'assets', receipt.runtime), path.join(game, 'lan-core.cjs'), path.join(game, 'lan-config.json')];
const hashes = files.map(file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
assert.deepEqual(hashes, [receipt.runtimeSHA256, receipt.coreSHA256, receipt.configSHA256]);
const runtime = fs.readFileSync(files[0], 'utf8');
const config = require(files[2]);
const embedded = new Module(path.join(game, 'bal001-offline.cjs'));
embedded.filename = embedded.id;
embedded.paths = Module._nodeModulePaths(game);
const range = browserCoreRange(runtime);
embedded._compile(runtime.slice(range.bodyStart, range.bodyEnd), embedded.filename);

function create(Match, seed, hero = 'kaltsit') {
  return new Match(structuredClone(config), [
    { id: 'medic', team: 'A', hero },
    { id: 'opp', team: 'E', hero: 'typhon' }
  ], { fillAI: false, hex206: true, seed });
}

function pick(m, p, id) {
  const offer = p.hex206.offer;
  assert(offer.cards.includes(id), 'seed did not offer ' + id);
  const intent = { type: 'hexSelect206', round: offer.round, token: offer.token, cardId: id };
  assert.equal(m.intent(p.id, intent), true);
  assert.equal(m.intent(p.id, intent), false);
  assert(p.hex206.selected.includes(id));
}

function m3(Match, id, damageAtMax) {
  const m = create(Match, id === 'UC02' ? 'bal-audit-48' : 'bal-audit-35');
  const [a, b] = m.players;
  m.tick(.05);
  assert(m.purchase(a, 'arena_1036'));
  const pet = m.kaltsitPet201(a);
  if (id) pick(m, b, id);
  if (id === 'UC10') assert.equal(a.hexCombat206.rejection.type, 'flesh_mutation');
  // Fast-forward the opening countdown and position both players for one normal pet attack.
  m.t = 40;
  m.wave = 1e9;
  const center = m.nav.resolve(0, 0);
  a.x = center.x; a.z = center.z;
  pet.x = center.x + .5; pet.z = center.z;
  b.x = center.x + 2; b.z = center.z;

  const originalDamage = m.damage, attackPackets = [], frames = {};
  m.damage = function (source, target, amount, ...args) {
    if (source === pet && target === b) attackPackets.push(amount);
    return originalDamage.call(this, source, target, amount, ...args);
  };
  for (let i = 0; i < 48; i++) {
    const row = m.snapshot('A').units.find(u => u.id === pet.id);
    assert(row);
    const key = [row.ad, row.maxHp].join('/');
    frames[key] = (frames[key] || 0) + 1;
    if (damageAtMax !== undefined && Math.abs(pet.maxHp - damageAtMax) < .001) {
      const healthBefore = pet.hp;
      m.damage(b, pet, 900, false, true);
      return { frame: i, healthBefore, survived: pet.alive, remaining: pet.hp };
    }
    m.tick(.05);
  }
  if (damageAtMax !== undefined) return { observed: false };
  assert(attackPackets.length, 'expected a real pet attack');
  return { ownerAD: a.ad, snapshotFrames: frames, attackPackets };
}

function selections(Match) {
  const samples = ['kaltsit', 'typhon', 'chen'];
  const observed = new Set(), chosen = new Set();
  let rounds = 0, completed = 0;
  for (let i = 0; i < 108; i++) {
    const m = create(Match, 'bal001-draft-' + i, samples[i % samples.length]);
    const p = m.players[0];
    for (let r = 0; r < 6; r++) {
      const at = 180 * r;
      if (r) {
        m.t = at - .01;
        assert.equal(m.hexOffer206(p), null);
        m.t = at;
        m.hexOffer206(p);
      }
      const offer = p.hex206.offer;
      assert.equal(offer.round, r);
      assert.equal(new Set(offer.cards).size, 3);
      offer.cards.forEach(id => observed.add(id));
      const selected = offer.cards.find(id => !chosen.has(id)) || offer.cards[(r+i)%3];
      pick(m, p, selected);
      chosen.add(selected);
      rounds++;
    }
    m.t = 1440;
    assert.equal(m.hexOffer206(p), null);
    assert.equal(p.hex206.round, 6);
    completed++;
  }
  return { completed, roundPicks: rounds, cardsInOffers: observed.size, differentCardsPicked: chosen.size,
    absentFromOffers: catalog.filter(c => !observed.has(c.id)).map(c => c.id),
    notPicked: catalog.filter(c => !chosen.has(c.id)).map(c => c.id) };
}

// Isolate the order of HP clamping during stat recalculation. This experiment
// applies only to this one instance, one hero and one selected card.
function guardedHealth(Match, preserveFraction) {
  const m = create(Match, 'bal001-hp-13', 'typhon');
  const [a] = m.players;
  m.t = 40;
  m.wave = 1e9;
  m.tick(.05);
  const pos = m.nav.resolve(0, 0);
  a.x = pos.x; a.z = pos.z;
  if (preserveFraction) {
    const stats = m.stats;
    m.stats = function (u, ...args) {
      const hp = u.hp, max = u.maxHp;
      const out = stats.call(this, u, ...args);
      if (u === a && u.alive && max > 0 && this.hexHas206(u, 'UP01-II'))
        u.hp = Math.min(u.maxHp, hp / max * u.maxHp);
      return out;
    };
  }
  pick(m, a, 'UP01-II');
  const before = a.hp;
  for (let i = 0; i < 8; i++) m.tick(.05);
  return { before, after: a.hp, maximum: a.maxHp };
}

function run(Match) {
  return { selection: selections(Match), control: m3(Match), fleshMutation: m3(Match, 'UC10'),
    greatSilence: m3(Match, 'UC02'), damageAtReducedHP: m3(Match, 'UC02', 806.4),
    damageAtNativeHP: m3(Match, 'UC02', 1008), unchangedHealth: guardedHealth(Match, false),
    isolatedFinalHpClampExperiment: guardedHealth(Match, true) };
}

const server = run(require(files[1]).Match);
const offline = run(embedded.exports.Match);
const output = { source: 'docs/releases/MAP-ART-001-b4-source.json', hashes, server, offline,
  engineResultsEqual: JSON.stringify(server) === JSON.stringify(offline) };
const outDir = path.join(root, 'reports', 'bal001');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'selection-m3.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ server, engineResultsEqual: output.engineResultsEqual }, null, 2));
