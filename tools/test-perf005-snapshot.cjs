'use strict';
// Current server/embedded snapshot equivalence. Optional CPU timings are kept
// separate from the default contracts and are never used as an FPS claim.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), crypto = require('node:crypto'), { performance } = require('node:perf_hooks');
const S = require('../art-source/perf005/snapshot.cjs'), A = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..'), args = {};
for (const arg of process.argv.slice(2)) { const m = /^--(out|timing)=(.+)$/.exec(arg); assert(m && !Object.hasOwn(args, m[1])); args[m[1]] = m[2]; }
assert(args.timing === undefined || ['0', '1'].includes(args.timing));
const sourcePath = 'docs/releases/PERF-004-b2-source.json', meta = JSON.parse(fs.readFileSync(path.join(root, sourcePath)));
const game = path.join(root, meta.game), runtime = fs.readFileSync(path.join(game, 'assets', meta.runtime), 'utf8');
const core = fs.readFileSync(path.join(game, 'lan-core.cjs'), 'utf8'), configBytes = fs.readFileSync(path.join(game, 'lan-config.json'));
const config = JSON.parse(configBytes), range = A.browserCoreRange(runtime), body = runtime.slice(range.bodyStart, range.bodyEnd);
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
assert.equal(hash(runtime), meta.runtimeSHA256); assert.equal(hash(core), meta.coreSHA256); assert.equal(hash(configBytes), meta.configSHA256);
const out = path.resolve(root, args.out || ('reports/perf005/snapshot-' + (args.timing === '1' ? 'timing' : 'equality') + '-v1.json'));
assert(!fs.existsSync(out), 'Existing evidence must be preserved');
const report = { schema: 1, taskId: 'PERF-005', requirement: ['PERF-005-R2', 'PERF-005-R4'],
  createdAt: new Date().toISOString(), passed: false, source: { path: sourcePath, sha256: hash(fs.readFileSync(path.join(root, sourcePath))) },
  fingerprint: { runtimeSHA256: meta.runtimeSHA256, coreSHA256: meta.coreSHA256, configSHA256: meta.configSHA256 },
  moduleSHA256: hash(fs.readFileSync(path.join(root, 'art-source/perf005/snapshot.cjs'))), testSHA256: hash(fs.readFileSync(__filename)),
  kind: 'Controlled snapshot semantics and optional Node CPU diagnostics', timingRequested: args.timing === '1', cases: [], engines: [], timings: [],
  limits: ['Only five late decorators row-to-authority unit lookups change; existing173 indexes and earlier Map-last lookups remain untouched.',
    'Each new first-ID index belongs to one synchronous decorator body after the inherited snapshot returns; no tick/team/match or reentrant-snapshot persistent cache.',
    'The supported indexed input is a dense array with ordinary own data ID fields, unchanged during that decorator body. Tiny arrays, holes, accessors and inherited IDs fall back to original Array.find. Stateful proxies or concurrent ID mutation are not game unit input.',
    'Fixtures use current real server and embedded cores independently, deterministic RNG, legitimate terrain placements, direct fixture state tags and normal/hex modes. They are not ordinary user gameplay or browser acceptance.',
    'Optional alternating CPU snapshot timings include current complete snapshot serialization preparation, but not JSON transport, WebGL, GPU, physical Android, WAN or gameplay FPS.'] };
function check(name, fn) { const detail = fn(); report.cases.push({ name, passed: true, ...(detail ? { detail } : {}) }); }
function same(a, b, label) { assert.equal(JSON.stringify(a), JSON.stringify(b), label); }
function library(source, label) {
  let seed = 0x5005; const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const context = vm.createContext({ module: { exports: {} }, Math: math, console });
  vm.runInContext(source, context, { filename: label + '.cjs' });
  return { C: context.module.exports, reset() { seed = 0x5005; } };
}
const heroes = ['wisdel', 'kaltsit', 'talulah', 'logos', 'mon3tr', 'wisdel', 'kaltsit', 'talulah', 'typhon', 'dusk'];
function fixture(lib, hex) {
  lib.reset(); const m = new lib.C.Match(structuredClone(config), heroes.map((hero, i) => ({
    id: 'snapshot005-' + i, hero, team: i < 5 ? 'A' : 'E', bot: false, name: hero })),
  { fillAI: false, mode: hex ? 'hex' : 'normal', hexSeed206: 5005 });
  m.tick(.05); m.t = 10;
  for (const [i, p] of m.players.entries()) {
    const q = m.nav.resolve(p.team === 'A' ? -8 : 8, (i % 5 - 2) * 1.5);
    Object.assign(p, { x: q.x, z: q.z, skillLv: [2, 2, 1], cd: 0, target: null, input: { x: 0, z: 0 } });
    assert(m.nav.walkClear24(p.x, p.z));
    p.mp = p.maxMp;
    if (p.hero === 'kaltsit') { const pet = m.kaltsitPet201(p); assert(pet, 'Actual KaI pet spawned'); const v = m.nav.resolve(p.x + 1.5, p.z); Object.assign(pet, v); }
  }
  if (hex) {
    const p = m.players[0]; for (const id of ['UC05', 'UC12', 'A05', 'S05', 'UP01-IV', 'UC04']) assert(m.hexGrant206(p, id), id);
    m.add({ id: 'snapshot005-section', kind: 'summon', team: 'A', alive: true, owner: p.id,
      x: p.x, z: p.z, hp: 100, maxHp: 100, hexSection206: { up: true, end: m.t + 30 } });
  }
  return m;
}
function active(m) {
  for (const p of m.players.filter(p => p.hero === 'wisdel')) {
    assert(m.ewSkill195(p, 0, m.nav.resolve(p.x, p.z + 2)), 'Actual EW shadow');
    const target = m.players.find(q => q.team !== p.team && m.ewLegalTarget195(p, q));
    assert(target); p.cd = 0; assert(m.ewAttack195(p, target), 'Actual EW projectile');
  }
  for (const p of m.players.filter(p => p.hero === 'talulah')) {
    assert(m.skill(p, 0, {}), 'Actual Talulah Q'); assert(m.skill(p, 1, {}), 'Actual Talulah W shield');
    const target = m.players.find(q => q.team !== p.team);
    target.talulahMarks202 = { [p.id]: { n: 3, until: m.t + 9 } };
    target.talulahBurn202 = { [p.id]: { owner: p.id, until: m.t + 9, next: m.t + 1, amount: 1 } };
  }
  // Public real core state accessors seed additional serialized states without
  // changing game/source/config bytes. These tags are explicitly fixture data.
  for (const p of m.players.filter(p => p.hero === 'logos')) assert(m.skill(p, 0, {}), 'Actual Logos Q toggle');
  for (const p of m.players.filter(p => p.hero === 'mon3tr')) { const s = m.mon3trState170(p); s.energy = 61; s.eCharges = 1; }
  assert(m.units.some(u => u.ewShadow195)); assert(m.ewProjectiles195?.length > 0);
}
function authority(m) { return hash(JSON.stringify({ t: m.t, units: m.units, players: m.players, events: m.events, pending: m.pending13 })); }
function compare(a, b, label) {
  const hashes = [];
  for (const team of [undefined, 'A', 'E', 'N']) {
    const x = a.snapshot(team), y = b.snapshot(team);
    same(x, y, label + ' exact ordered snapshot ' + team); hashes.push(hash(JSON.stringify(x)));
  }
  same(authority(a), authority(b), label + ' same post-query authority');
  return hashes;
}
function summary(values) { const s = values.slice().sort((a, b) => a - b); return { count: s.length, mean: values.reduce((a, b) => a + b, 0) / values.length, p50: s[Math.floor(s.length * .5)], p95: s[Math.floor((s.length - 1) * .95)], max: s.at(-1) }; }
try {
  check('server/embedded/runtime exact inverse, idempotence and untouched outside-core bytes', () => {
    const pc = S.patchCore(core), pe = S.patchCore(body), pr = S.patchRuntime(runtime), next = A.browserCoreRange(pr);
    assert.equal(S.stripCore(pc), core); assert.equal(S.patchCore(pc), pc); assert.equal(S.stripCore(pe), body);
    assert.equal(S.stripRuntime(pr), runtime); assert.equal(S.patchRuntime(pr), pr);
    assert.equal(pr.slice(0, next.bodyStart), runtime.slice(0, range.bodyStart));
    assert.equal(pr.slice(next.bodyEnd), runtime.slice(range.bodyEnd)); assert.equal(pr.slice(next.bodyStart, next.bodyEnd), pe);
    return { serverSHA256: hash(pc), embeddedSHA256: hash(pe), runtimeSHA256: hash(pr) };
  });
  check('source drift, duplicate anchors, changed helper and orphan markers fail closed', () => {
    assert.throws(() => S.patchCore(core.replace(S.transforms[0].old, S.transforms[0].old.replace('team=args[0]', 'team0=args[0]'))));
    assert.throws(() => S.patchCore(core + S.transforms[0].old));
    assert.throws(() => S.stripCore(S.patchCore(core).replace('rows.length < 24', 'rows.length < 25')));
    assert.throws(() => S.stripCore(core + S.END));
  });
  check('first duplicate, numeric/object IDs and strict NaN semantics', () => {
    const objectID = {}, ids = ['dup', 'dup', 0, -0, NaN, undefined, null, objectID, {}, '0'];
    const rows = Array.from({ length: 40 }, (_, i) => ({ id: i < ids.length ? ids[i] : 'tail-' + i, index: i }));
    const find = S.snapshotLookup005(rows);
    for (const id of [...ids, 'missing', 100, {}, NaN]) assert.strictEqual(find(id), rows.find(row => row.id === id));
    assert.strictEqual(find('dup'), rows[0]); assert.equal(find(NaN), undefined);
  });
  check('short, sparse, accessor/inherited IDs and invalid late rows retain native find behavior', () => {
    const variants = [[{ id: 0 }], Array.from({ length: 30 }, (_, i) => ({ id: i }))]; delete variants[1][8];
    const getter = Array.from({ length: 30 }, (_, i) => ({ id: i })); let reads = 0;
    Object.defineProperty(getter[5], 'id', { get() { reads++; return 5; } }); variants.push(getter);
    variants.push(Array.from({ length: 30 }, (_, i) => i === 4 ? Object.create({ id: 4 }) : ({ id: i })));
    variants.push([...Array.from({ length: 29 }, (_, i) => ({ id: i })), null]);
    for (const rows of variants) {
      const lookup = S.snapshotLookup005(rows);
      for (const id of [0, 4, 5, 15, 99]) {
        let old, next, oldError, nextError;
        try { old = rows.find(row => row.id === id); } catch (e) { oldError = e.constructor; }
        try { next = lookup(id); } catch (e) { nextError = e.constructor; }
        assert.strictEqual(next, old); assert.strictEqual(nextError, oldError);
      }
    }
    assert(reads > 0);
  });
  const inputs = [{ kind: 'server', source: core }, { kind: 'embedded', source: body }];
  for (const input of inputs) {
    const old = library(input.source, input.kind + '-old'), next = library(S.patchCore(input.source), input.kind + '-next');
    for (const hex of [false, true]) {
      const a = fixture(old, hex), b = fixture(next, hex), checkpoints = [];
      checkpoints.push({ stage: 'initial', snapshots: compare(a, b, 'initial') });
      active(a); active(b); checkpoints.push({ stage: 'active-shadows-projectiles-shields-M3-Kaltsit', snapshots: compare(a, b, 'active') });
      const coverage = { units: a.units.length, shadows: a.units.filter(u => u.ewShadow195).length,
        projectiles: a.ewProjectiles195.length, kaltsitPets: a.units.filter(u => u.kaltsitPet201).length,
        talulahShields: a.units.filter(u => u.talulahShields202).length,
        logosQActive: a.players.some(p => p.hero === 'logos' && a.logosSnapshot195(p).Qactive),
        hexSection: a.units.filter(u => u.hexSection206).length };
      assert(coverage.shadows && coverage.projectiles && coverage.kaltsitPets && coverage.talulahShields && coverage.logosQActive);
      if (hex) assert(coverage.hexSection);
      for (let i = 0; i < 6; i++) { a.tick(.05); b.tick(.05); }
      checkpoints.push({ stage: 'post-tick', snapshots: compare(a, b, 'post tick') });
      for (const m of [a, b]) { const p = m.players.find(p => p.hero === 'kaltsit'), pet = m.kaltsitPet201(p); m.damage(m.players.find(p => p.team !== pet.team), pet, 1e7, false, true, 3); }
      checkpoints.push({ stage: 'pet-death', snapshots: compare(a, b, 'pet death') });
      assert(a.events.some(e => e.action === 'petDeath'));
      for (const m of [a, b]) { const row = m.units.find(u => u.kind === 'camp'); assert(row); m.units.push({ ...row, hp: row.hp - 1 }); }
      checkpoints.push({ stage: 'duplicate-unit-ID', snapshots: compare(a, b, 'duplicate id') });
      for (const m of [a, b]) m.units.reverse();
      checkpoints.push({ stage: 'same-length-reordering-between-queries', snapshots: compare(a, b, 'reorder') });
      for (const m of [a, b]) m.units = m.units.slice().reverse();
      checkpoints.push({ stage: 'replacement-array-between-queries', snapshots: compare(a, b, 'replacement') });
      report.engines.push({ kind: input.kind, mode: hex ? 'hex' : 'normal', passed: true, coverage, checkpoints });
      if (args.timing === '1') {
        // Benchmark fresh actual states, never the deliberately duplicated-ID
        // or reordered malformed probes from the semantic test above.
        const timingA = fixture(old, hex), timingB = fixture(next, hex);
        active(timingA); active(timingB); compare(timingA, timingB, 'clean timing fixture');
        const times = { baseline: [], candidate: [] }, count = 20;
        for (let i = 0; i < 12; i++) { timingA.snapshot(i % 2 ? 'A' : 'E'); timingB.snapshot(i % 2 ? 'A' : 'E'); }
        for (let batch = 0; batch < 8; batch++) for (const which of (batch % 2 ? ['candidate', 'baseline'] : ['baseline', 'candidate'])) {
          const m = which === 'baseline' ? timingA : timingB, start = performance.now();
          for (let i = 0; i < count; i++) m.snapshot(i % 2 ? 'A' : 'E'); times[which].push((performance.now() - start) / count);
        }
        report.timings.push({ kind: input.kind, mode: hex ? 'hex' : 'normal', callsPerBatch: count, alternatingBatches: true,
          units: timingA.units.length, cleanSeparateFixture: true, duplicateIDs: false,
          baseline: summary(times.baseline), candidate: summary(times.candidate), samples: times });
      }
    }
  }
  check('all current input bytes remain unchanged', () => {
    assert.equal(hash(fs.readFileSync(path.join(game, 'assets', meta.runtime))), meta.runtimeSHA256);
    assert.equal(hash(fs.readFileSync(path.join(game, 'lan-core.cjs'))), meta.coreSHA256);
    assert.equal(hash(fs.readFileSync(path.join(game, 'lan-config.json'))), meta.configSHA256);
  });
  report.passed = true;
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally {
  report.finishedAt = new Date().toISOString(); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ passed: report.passed, cases: report.cases.length, engines: report.engines.length,
    timings: report.timings, report: path.relative(root, out), error: report.error }));
}
