'use strict';
// Run with Node.js 22. This check reads tracked files only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.resolve(__dirname, name), 'utf8').replaceAll('\r\n', '\n');
const battle = '../../unity/Assets/Scripts/Battle/';
const score = read('score.js').trim();
const rules = read(battle + 'SpringRules125.cs');
assert(rules.includes(score.replaceAll('"', '""') + '\n\ninstallReport257(rate257);'),
  'Preview scoring must match the formula embedded in the Windows rules.');
assert.match(read(battle + 'LocalSnapshotDecoder.cs'), /public PostMatchReport257 post257;/);
const data = vm.runInNewContext(read('examples.js') + '\nJSON.stringify(PROOF)');
const {bg, icons, items, games} = JSON.parse(data);
const compute = vm.runInNewContext(score + '\nrate257');
const rate = game => JSON.parse(JSON.stringify(compute(game)));
const links = new Set([bg, ...Object.values(icons).map(x => x.src), ...Object.values(items).map(x => x.src)]);
for (const link of links) {
  assert.match(link, /^\.\.\/\.\.\/unity\/Assets\/Resources\/(Icons\/[\da-f]{64}|FrontEnd\/DeploymentCity)\.png$/);
  const bytes = fs.readFileSync(path.resolve(__dirname, link));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', link);
}
const expected = {
  five: [55,69,90,76,40,42,58,47,84,60],
  squad: [68,54,44,90,54,58,52,88,29,45],
  normal: [47,49,47,88,44,85,56,88,45,39],
  ace: [53,80,73,73,35,40,59,50,93,49],
  duel: [87,36], duke: [23,90], regent: [19,90], trial: [-1,43]
};
const flip = side => side === 'A' ? 'E' : 'A';
const points = game => rate(game).players.map(p => p.score10);
assert.deepEqual(games.map(g => g.id).sort(), Object.keys(expected).sort());
let seats = 0;
for (const g of games) {
  const result = rate(g);
  assert.deepEqual(points(g), expected[g.id], g.id);
  assert.deepEqual(points({...g, winner: flip(g.winner)}), expected[g.id]);
  assert.deepEqual(points({...g, players: g.players.slice().reverse()}).reverse(), expected[g.id]);
  for (const p of g.players) {
    assert(icons[p.hero] && p.items.every(k => items[k]));
    assert(!Object.hasOwn(p, 'score10'), 'Fixtures must contain raw stats only.');
  }
  for (const p of result.players) {
    seats++;
    assert.equal(p.weights.reduce((sum, n) => sum + n, 0), 100);
    assert(p.points.length === 5 && p.points.every(v => Number.isInteger(v) && v >= 0 && v <= 100));
    const sum = p.points.reduce((n, v, i) => n + v * p.weights[i], 0);
    assert.equal(p.score10, p.why ? -1 : Math.round(sum / 100));
    const team = result.players.filter(x => x.team === p.team);
    const rank = g.players.length === 2 || p.why ? 0 : 1 + team.filter(x => x.score10 > p.score10).length;
    assert.equal(p.rank, rank);
    assert.equal(p.award, rank !== 1 ? '' : p.team === g.winner ? 'MVP' : 'SVP');
  }
}
const first = games[0];
assert.equal(rate({...first, winner: ''}), null);
assert.equal(rate({...first, players: first.players.slice(1)}), null);
assert.equal(rate({...first, players: first.players.map((p, i) => i ? p : {...p, id: first.players[1].id})}), null);
assert(rate({...first, seconds: 179}).players.every(p => p.why === 'short' && !p.award));
assert.equal(rate(games.at(-1)).players[0].why, 'inactive');
assert.deepEqual(points({...first, mode: 'hex'}), expected.five);
assert.deepEqual(points({...games[4], mode: 'hexDuel'}), expected.duel);
console.log(`Verified ${games.length} examples, ${seats} seats, ${links.size} images and the Windows scoring formula.`);
