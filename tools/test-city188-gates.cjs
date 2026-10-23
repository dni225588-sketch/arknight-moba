'use strict';
// Keep the original four-seal Navigator assertions, with a map-only scope.
// The historical test's git HEAD predates expanded185 and Jian186 as well as
// Mon3tr188; its whole-config assertion is not this release's valid baseline.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process'), { isDeepStrictEqual } = require('node:util');
const root = path.resolve(__dirname, '..'), t = require('./close-sanctuary-gaps.cjs');
const { Navigator } = require('../game/lan-core.cjs');
function run() {
  const baseline = JSON.parse(execFileSync('git', ['show', 'HEAD:game/lan-config.json'], { cwd: root, encoding: 'utf8', maxBuffer: 80 * 1024 * 1024 }));
  const current = JSON.parse(fs.readFileSync(path.join(root, 'game/lan-config.json'), 'utf8'));
  const expected = t.applyToConfig(baseline), original = baseline.maps17[t.ID].map, m = current.maps17[t.ID].map;
  assert.deepEqual(current.maps17[t.ID], expected.maps17[t.ID], 'Old-map entry must contain exactly the original four seals');
  assert.deepEqual(t.stripFromMap(m), original, 'Seal inverse must recover the exact old map');
  assert.deepEqual(m.solids23, current.maps17[t.ID].solids); assert.deepEqual(m.solids149j, m.solids23);
  assert.deepEqual(m.walls23.filter(w => w.sanctuarySeal183), t.SEALS);
  const nav = entry => { const n = new Navigator(entry.solids, entry.map.halfX, entry.map.duel149h); n.setArena160(entry.map); return n; };
  const before = nav(baseline.maps17[t.ID]), after = nav(current.maps17[t.ID]);
  const pairs = [ ['a-east', { x: -60, z: -81.5 }, { x: -36, z: -81.5 }],
    ['a-north', { x: -79, z: -60 }, { x: -79, z: -36 }],
    ['e-west', { x: 60, z: 80.5 }, { x: 36, z: 80.5 }],
    ['e-south', { x: 81.2, z: 60 }, { x: 81.2, z: 36 }] ];
  const crossings = pairs.map(([id, start, end]) => {
    assert(before.walkClear24(start.x, start.z) && before.walkClear24(end.x, end.z), id + ': baseline endpoints');
    assert(after.walkClear24(start.x, start.z) && after.walkClear24(end.x, end.z), id + ': endpoints stay walkable');
    assert(before.walkLine24(start, end), id + ': historical side gap must reproduce');
    assert(!after.walkLine24(start, end), id + ': original seal must block direct walking');
    const route = after.path(start, end); assert(route.length > 1); assert.deepEqual(route.at(-1), end);
    return { id, beforeDirect: true, afterDirect: false, rerouteWaypoints: route.length, reachableThroughRegularEntrances: true };
  });
  const lanes = m.lanes.map(lane => {
    for (let i = 1; i < lane.points.length; i++) {
      const a = lane.points[i - 1], b = lane.points[i]; assert(before.walkLine24(a, b)); assert(after.walkLine24(a, b));
      assert.deepEqual(after.path(a, b), before.path(a, b), lane.id + ': unchanged lane route');
    }
    return { id: lane.id, unchangedSegments: lane.points.length - 1 };
  });
  const runtimeName = fs.readFileSync(path.join(root, 'game/moba_single.html'), 'utf8').match(/assets\/(runtime-05-[^"'<>\s]+\.js)/)[1];
  const runtime = fs.readFileSync(path.join(root, 'game/assets', runtimeName), 'utf8');
  const runtimeMap = t.binding(runtime, 'MAP_CATALOG17').value.find(e => e.id === t.ID);
  const editor = fs.readFileSync(path.join(root, 'game/PRTS地图编辑器.html'), 'utf8');
  const editorMap = t.binding(editor, 'STUDIO_CATALOG157').value[t.ID];
  for (const key of ['walls23', 'solids23', 'solids149j', 'lanes', 'surfaces28', 'allyBase', 'enemyBase']) {
    assert.deepEqual(runtimeMap[key], m[key], 'Runtime old-map ' + key); assert.deepEqual(editorMap[key], m[key], 'Editor old-map ' + key);
  }
  const normalized = JSON.parse(JSON.stringify(current)); normalized.heroes.mon3tr = baseline.heroes.mon3tr;
  const baselineMismatches = Object.keys(current).filter(k => !isDeepStrictEqual(current[k], expected[k]));
  const heroMismatches = Object.keys(current.heroes).filter(k => !isDeepStrictEqual(current.heroes[k], expected.heroes[k]));
  assert.deepEqual(baselineMismatches, ['map', 'solids', 'heroes', 'maps17']);
  assert.deepEqual(heroMismatches.sort(), ['jian', 'mon3tr']);
  assert(!isDeepStrictEqual(normalized, expected), 'Do not misattribute the stale whole-config assertion solely to Mon3tr');
  return { passed: true, map: t.ID, sealCount: 4, originalMapRecoveredExactly: true, crossings, lanes,
    runtimeAndEditorGeometryMatch: true, filesWritten: false,
    historicalWholeConfigTest: { compatibleWithCurrentRelease: false, observedFailureAssertion: 'Config changes must be limited to the four seals and exact derived solids',
      baselineSource: 'git HEAD predates expanded185, Jian186 and Mon3tr188', topLevelDifferences: baselineMismatches,
      heroDifferences: heroMismatches, normalizingMon3trAloneStillDiffers: true,
      explanation: 'Expanded185 map selection, its map/collision catalog, and the already integrated Jian186 are historical accepted differences; Mon3tr188 is the newly authorized difference. The four old-map seals remain exact.' } };
}
if (require.main === module) {
  const result = run(); fs.mkdirSync(path.join(root, 'reports/sanctuary'), { recursive: true });
  fs.writeFileSync(path.join(root, 'reports/sanctuary/city188-gates.json'), JSON.stringify(result, null, 2) + '\n'); console.log(JSON.stringify(result, null, 2));
}
module.exports = { run };
