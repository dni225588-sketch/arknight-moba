'use strict';
/* 锏 E 的核心验证：真实 lan-core.cjs，Node VM，无浏览器。 */
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
const originalCore = fs.readFileSync(path.join(ROOT, 'game', 'lan-core.cjs'), 'utf8');
// --source validates the prepared installer without writing game/ while another
// map build runs. Default always validates the actually installed server.
const core = process.argv.includes('--source')
  ? require('./add-jian186.cjs').buildCore(originalCore, require('../heroes/jian186.cjs').installJian186)
  : originalCore;
const cfgRaw = fs.readFileSync(path.join(ROOT, 'game', 'lan-config.json'), 'utf8');

const ctx = { module: { exports: {} }, console, require };
vm.runInNewContext(core, ctx, { filename: 'lan-core.cjs' });
const { Match } = ctx.module.exports;

const tests = [];
const test = (n, f) => tests.push([n, f]);

function make() {
  const cfg = JSON.parse(cfgRaw);
  delete cfg.training176;
  const m = new Match(cfg, [{ id: 'p', hero: 'jian', team: 'A' }, { id: 'q', hero: 'chen', team: 'E' }], { fillAI: false });
  m.tick(.001); m.wave = 1e9; m.t = 6; m.tick(.001);
  const p = m.players[0], q = m.players[1];
  m.players.forEach(h => { h.x = 0; h.z = 0; });
  p.level = 6; p.skillLv = [1, 3, 1]; p.skillCd = [0, 0, 0]; p.mp = 999; p.jian186 = null;
  m.stats(p); m.stats(q);
  return { m, p, q };
}
const place = (p, q, d) => { p.x = 0; p.z = 0; q.x = 0; q.z = d; };
const hits = (m, id, since) => m.events.filter(e => e.type === 'hit' && e.to === id && e.id > since).length;

test('近距离：突进 8u 内，路径两刀 + 终点一刀，目标吃 3 次伤害', () => {
  const { m, p, q } = make();
  place(p, q, 5);
  const seq = m.eventSeq, before = q.hp;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true);
  const n = hits(m, 'q', seq);
  assert.equal(n, 3, 'expected 3 hit events, got ' + n);
  assert.ok(q.hp < before);
  const d = Math.hypot(p.x - q.x, p.z - q.z);
  assert.ok(d <= 8.01, 'landing must stay within the 8u cap, got ' + d.toFixed(2));
});

test('远距离（12u）：只吃路径斩，目标不中；未命中英雄不回充', () => {
  const { m, p, q } = make();
  place(p, q, 12);
  const seq = m.eventSeq;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true);
  assert.equal(hits(m, 'q', seq), 0, 'target beyond the cap must not be reached');
  const st = m.jianState186(p);
  assert.equal(st.charges, 0, 'whiff must consume the charge');
  assert.ok(p.skillCd[1] > 0, 'charge exhausted => cooldown starts');
  assert.ok(Math.hypot(p.x, p.z) <= 8.01, 'travel is capped at 8u');
});

test('命中英雄回充，充能吃满后进入冷却', () => {
  const { m, p, q } = make();
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true);
  assert.equal(m.jianState186(p).charges, 1, 'hit hero refunds the charge');
  assert.equal(p.skillCd[1], 0, 'still has a charge => no cooldown');
  m.t += 3;
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true, 'second cast after the 2.5s gap');
});

test('施法间隔 2.5s：期间再按无效，之后可用', () => {
  const { m, p, q } = make();
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true);
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), false, 'gap not elapsed');
  m.t += 2.4;
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), false, 'still inside the gap');
  m.t += .2;
  place(p, q, 5);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true, 'gap elapsed');
});

test('战栗：同一次施法的三段斩击叠加时长，过期后重新施加从 1 层起', () => {
  const { m, p, q } = make();
  place(p, q, 5);
  const t0 = m.t;
  m.skill(p, 1, { x: q.x, z: q.z });
  const s1 = q.shiver186;
  assert.ok(s1 && s1.until > t0, 'shiver applied');
  assert.equal(s1.stacks, 3, 'three slashes inside one cast');
  assert.ok(Math.abs(s1.until - (t0 + 3 * .45)) < .01, 'duration = 3 x 0.45 at rank 3, got ' + (s1.until - t0));
  m.t = Math.max(s1.until + .5, t0 + 3);     // 过期且越过 2.5s 施法间隔
  place(p, q, 5);
  m.skill(p, 1, { x: q.x, z: q.z });
  assert.equal(q.shiver186.stacks, 3, 'fresh application starts a new stack chain, not a carry-over');
  assert.ok(q.shiver186.until > m.t);
});

test('非法条件：无技能等级 / 蓝不够 / 范围内无敌人', () => {
  const { m, p, q } = make();
  place(p, q, 5);
  p.skillLv[1] = 0;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), false, 'no skill level');
  p.skillLv[1] = 3; p.mp = 0;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), false, 'no mana');
  p.mp = 999; q.x = 0; q.z = 60;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), false, 'no target in 275 码');
});

test('充能耗尽：正常冷却结束自动恢复 1 次，之后可以再次施放', () => {
  const { m, p, q } = make();
  place(p, q, 12);
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true);
  assert.equal(m.jianState186(p).charges, 0);
  const cd = p.skillCd[1];
  q.x = 0; q.z = 60;
  m.tick(.1);
  assert.ok(p.skillCd[1] < cd && p.skillCd[1] > 0, 'ordinary cooldown is ticking');
  assert.equal(m.jianState186(p).charges, 0, 'no early recharge');
  for (let elapsed = .1; elapsed <= cd + .2; elapsed += .1) m.tick(.1);
  assert.equal(p.skillCd[1], 0);
  assert.equal(m.jianState186(p).charges, 1, 'natural completion restores initial charge');
  assert.equal(q.jian186, undefined, 'other heroes do not gain jian state');
  m.tick(.1);
  assert.equal(m.jianState186(p).charges, 1, 'cannot overflow to two charges on later ticks');
  place(p, q, 5); p.mp = 999;
  assert.equal(m.skill(p, 1, { x: q.x, z: q.z }), true, 'E is usable again');
});

let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); console.log('PASS  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + (e && e.message)); }
}
console.log('\n' + (tests.length - failed) + '/' + tests.length + ' passed');
process.exitCode = failed ? 1 : 0;
