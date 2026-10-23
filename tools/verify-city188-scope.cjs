'use strict';
// Audit approved 188 changes against the actual accepted pre-187 local state.
// This is not an art-only release: Mon3tr / attack phases / mobile and PR1 are
// explicitly authorized, while all map, old-map and editor contracts stay fixed.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const U = require('./jian186-patch-utils.cjs'), root = path.resolve(__dirname, '..');
const baseline = process.argv[2] || 'D:/CodexBuild/map-archives/2026-10-23-before-city187';
const editorBaseline = 'D:/CodexBuild/ark-moba-art187';
const read = (base, name) => fs.readFileSync(path.join(base, name));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const jsonSHA = value => sha(JSON.stringify(value));
const unique = (text, token) => U.uniqueIndex(text, token);
function omitBlock(text, begin, end, replacement) {
  const a = unique(text, begin), b = unique(text, end) + end.length;
  assert(b > a); return text.slice(0, a) + replacement + text.slice(b);
}
function normalizedCore(text) {
  const span = require('./patch-mon3tr188.cjs').installer(text);
  text = text.slice(0, span.start) + '__APPROVED_MON3TR_INSTALLER__' + text.slice(span.end);
  const begin = '/* WALK_ATTACK188_CORE_BEGIN */', end = '/* WALK_ATTACK188_CORE_END */';
  if (text.includes(begin)) text = omitBlock(text, begin, end, '');
  const oldRange = "p.mon3tr170?.mode==='meltdown'?3.9:11.5";
  const newRange = "p.mon3tr170?.mode==='meltdown'?(this.c.heroes.mon3tr.mechanics170?.meltdownRange??4.5):11.5";
  const token = text.includes(oldRange) ? oldRange : newRange;
  unique(text, token); return text.replace(token, '__APPROVED_MON3TR_RANGE__').trimEnd();
}
function mapContract(m) {
  return { id: m.id, halfX: m.halfX, halfZ: m.halfZ, walls: m.walls23, solids: m.solids23,
    surfaces: m.surfaces28, brushes: m.brushes, towersA: m.towersA, towersE: m.towersE,
    allyBase: m.allyBase, enemyBase: m.enemyBase, fountains: m.fountains28,
    lanes: m.lanes, camps: m.camps, objectives: m.objectives };
}
function withoutArt(text) { return omitBlock(text, '// SANCTUARY183_BEGIN', '// SANCTUARY183_END', '__APPROVED_COSMETIC_EXTENSION__').replace(/\r\n/g, '\n'); }
function geometryContract(m) {
  const contract = mapContract(m);
  // Existing 170 bootstrap adds 20% tower AD after reading the raw catalogs.
  // Its numerical behavior is separately retained by exact runtime/config
  // replay; do not confuse the raw 170 and normalized 204 AD with geometry.
  for (const key of ['towersA', 'towersE']) contract[key] = contract[key].map(t => {
    const out = { ...t }; delete out.ad; delete out.baseADBefore170; return out;
  });
  return contract;
}
function run() {
  const baseConfig = JSON.parse(read(baseline, 'game/lan-config.json')), configBytes = read(root, 'game/lan-config.json'), config = JSON.parse(configBytes);
  const expected = JSON.parse(JSON.stringify(baseConfig));
  const previousHero = baseConfig.heroes.mon3tr, hero = config.heroes.mon3tr;
  assert.equal(previousHero.mechanics170.meltdownRange, 3.9); assert.equal(hero.mechanics170.meltdownRange, 4.5);
  expected.heroes.mon3tr.mechanics170.meltdownRange = 4.5;
  expected.heroes.mon3tr.desc[3] = previousHero.desc[3].replace('熔毁普攻距离3.9', '熔毁普攻距离4.5') +
    ' 切换动画期间不可阻挡：进入2/3秒、返回5/6秒，仅转换过程生效。';
  expected.heroes.mon3tr.skills[2].desc = previousHero.skills[2].desc.replace('熔毁普攻距离3.9', '熔毁普攻距离4.5') +
    ' 切换动画期间不可阻挡：进入2/3秒、返回5/6秒，仅转换过程生效。';
  assert.deepEqual(config, expected, 'Configuration escaped the three approved Mon3tr fields');
  for (const key of ['map', 'solids', 'maps17', 'archivedMaps171']) assert.deepEqual(config[key], baseConfig[key], key + ' changed');
  const expanded = config.maps17['sanctuary-forest-185'], legacy = config.maps17['summoners-rift-14-1'];
  assert(expanded && legacy); assert.deepEqual(config.map, expanded.map); assert.deepEqual(config.solids, expanded.solids);
  const mapSHA256 = jsonSHA(mapContract(expanded.map));
  const collisionSHA256 = jsonSHA({ walls: expanded.map.walls23, solids: expanded.map.solids23, navigation: expanded.solids });
  assert.equal(mapSHA256, '8d97780e8cd89bcb79b6c74d3caeb98767a26303cfbfd96b1a025cc3e378c7f5');
  assert.equal(collisionSHA256, '44a5c464d466958ec54c458b432804df1b7c60d80bf4d6b1b9ab23523ebbdd18');
  const fileChecks = [];
  for (const [name, from] of [['lan-server.cjs', baseline], ['PRTS地图编辑器.html', editorBaseline], ['editor-map.js', editorBaseline], ['地图工作室说明.txt', editorBaseline]]) {
    const now = read(root, 'game/' + name), before = read(from, 'game/' + name);
    assert(before.equals(now), 'Unapproved server/editor change: ' + name);
    fileChecks.push({ file: 'game/' + name, baseline: from, byteIdentical: true, sha256: sha(now), bytes: now.length });
  }
  const coreBytes = read(root, 'game/lan-core.cjs'), core = coreBytes.toString('utf8');
  assert.equal(normalizedCore(core), normalizedCore(read(baseline, 'game/lan-core.cjs').toString('utf8')), 'Core changed outside Mon3tr and generic attack-phase installers');
  const oldHTML = read(baseline, 'game/moba_single.html').toString('utf8'), html = read(root, 'game/moba_single.html').toString('utf8');
  const oldName = U.linkedRuntime(oldHTML), name = U.linkedRuntime(html), bytes = read(root, 'game/assets/' + name), runtime = bytes.toString('utf8');
  assert.equal(name, 'runtime-05-' + sha(bytes).slice(0, 20) + '.js');
  let replay = read(baseline, 'game/assets/' + oldName).toString('utf8');
  replay = require('./patch-mon3tr188.cjs').buildRuntime(replay, config, core);
  replay = require('./patch-walk-attack188.cjs').buildRuntime(replay, core);
  replay = require('./import-pr1-188.cjs').patch(replay);
  replay = require('./patch-mobile-controls188.cjs').applyRuntime(replay);
  assert.equal(withoutArt(runtime), withoutArt(replay), 'Runtime changed outside the reviewed cosmetic extension and exact approved fixes');
  const expectedHTML = require('./patch-mobile-controls188.cjs').applyHtml(oldHTML);
  assert.equal(html.replaceAll(name, '__RUNTIME__'), expectedHTML.replaceAll(U.linkedRuntime(expectedHTML), '__RUNTIME__'), 'HTML escaped reviewed mobile CSS and runtime reference');
  const manifest = JSON.parse(read(root, 'game/assets-manifest.json'));
  assert.equal(manifest[name].bytes, bytes.length); assert(!Object.keys(manifest).some(n => /\.exe$/i.test(n)), 'PC installer may only be restored in the isolated release stage');
  const bindings = require('./close-sanctuary-gaps.cjs');
  const catalog = bindings.binding(runtime, 'MAP_CATALOG17').value;
  const editorCatalog = bindings.binding(read(root, 'game/PRTS地图编辑器.html').toString('utf8'), 'STUDIO_CATALOG157').value;
  const originalRuntime = read(baseline, 'game/assets/' + oldName).toString('utf8');
  const originalCatalog = bindings.binding(originalRuntime, 'MAP_CATALOG17').value;
  assert.equal(jsonSHA(catalog), jsonSHA(originalCatalog), 'Raw browser map catalog changed from accepted baseline');
  for (const id of ['summoners-rift-14-1', 'sanctuary-forest-185']) {
    const m = config.maps17[id].map, entry = catalog.find(c => c.id === id);
    assert(entry && editorCatalog[id], 'Old/expanded map absent from browser/editor');
    assert.equal(jsonSHA(geometryContract(entry)), jsonSHA(geometryContract(m)), id + ' browser geometry differs');
    assert.equal(jsonSHA(geometryContract(editorCatalog[id])), jsonSHA(geometryContract(m)), id + ' editor geometry differs');
  }
  const gates = require('./test-city188-gates.cjs').run();
  const patchTools = ['patch-mon3tr188.cjs', 'patch-walk-attack188.cjs', 'import-pr1-188.cjs', 'patch-mobile-controls188.cjs'];
  return { passed: true, releaseScope: 188, baseline, editorBaseline, runtime: name, runtimeSHA256: sha(bytes),
    configSHA256: sha(configBytes), coreSHA256: sha(coreBytes), authoritativeFiles: fileChecks,
    maps: { expanded: { mapSHA256, collisionSHA256, unchanged: true },
      legacy: { mapSHA256: jsonSHA(mapContract(legacy.map)), collisionSHA256: jsonSHA({ walls: legacy.map.walls23, solids: legacy.map.solids23, navigation: legacy.solids }), unchanged: true },
      wholeCatalogSHA256: jsonSHA(config.maps17), archivedCatalogSHA256: jsonSHA(config.archivedMaps171), mapIDs: Object.keys(config.maps17), archivedMapIDs: Object.keys(config.archivedMaps171) },
    gameplayConfiguration: { unchangedExcept: ['heroes.mon3tr.mechanics170.meltdownRange', 'heroes.mon3tr.desc[3]', 'heroes.mon3tr.skills[2].desc'],
      allOtherHeroesUnchanged: true, jian186Preserved: true, rangeBefore: 3.9, rangeAfter: 4.5, qAndOverloadRangesUnchanged: true },
    coreOutsideApprovedInstallersUnchanged: true, runtimeReconstructedByExactApprovedPatches: true,
    runtimeOutsideApprovedArtAndFixesUnchanged: true, editorByteIdentical: true, navigationAndVisionDataUnchanged: true,
    allowedChanges: ['Mon3tr recall/recast UI, cooldown refund hit detection, meltdown locomotion, finite transform state and range 4.5',
      'Authoritative generic attack windup / launch / recovery and matching client animation',
      'Reviewed PR #1 targeting, minimap/camera controls and configured recall key',
      'Mobile touch lifecycle and responsive panels',
      'City188 stone/paving art, grass density and wall-exterior decorative ground trim within cosmetic extension'],
    upstreamPR: require('./import-pr1-188.cjs').provenance,
    patchToolSHA256: Object.fromEntries(patchTools.map(n => [n, sha(read(root, 'tools/' + n))])),
    fourSealNavigation: gates, releaseMetadataNotChangedInCanonical: true,
    limitations: ['This scope audit proves source boundaries and exact map/navigation data. Actual GL and gameplay tests are separate release gates.'] };
}
if (require.main === module) {
  const report = run(); fs.mkdirSync(path.join(root, 'reports/sanctuary'), { recursive: true });
  fs.writeFileSync(path.join(root, 'reports/sanctuary/city188-scope.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: true, runtime: report.runtime, runtimeSHA256: report.runtimeSHA256,
    mapSHA256: report.maps.expanded.mapSHA256, collisionSHA256: report.maps.expanded.collisionSHA256,
    oldMapRetained: true, fourSealCrossings: report.fourSealNavigation.crossings.length, coreScope: 'Mon3tr + WALK_ATTACK188 only' }, null, 2));
}
module.exports = { run, normalizedCore, mapContract, withoutArt };
