'use strict';
const fs = require('node:fs'), path = require('node:path');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const gates = require('./close-sanctuary-gaps.cjs');
const forest = require('../art-source/verdant185/layout.cjs');
const root = path.resolve(__dirname, '..'), game = path.join(root, 'game');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const readBaseline = file => execFileSync('git', ['show', 'cf29e8a37d82d883d016640436ad11683d6fc6e6:' + file], { cwd: root, maxBuffer: 80 * 1024 * 1024 });
const baselineName = 'runtime-05-2cfa7f4bab321769e9bc.js';
const baseline = readBaseline('game/assets/' + baselineName).toString('utf8');
const html = fs.readFileSync(path.join(game, 'moba_single.html'), 'utf8');
const filename = html.match(/assets\/(runtime-05-[^"']+\.js)/)[1];
const source = fs.readFileSync(path.join(game, 'assets', filename), 'utf8');
const extensionPattern = /\/\/ SANCTUARY183_BEGIN[\s\S]*?\/\/ SANCTUARY183_END/g;
assert.equal([...source.matchAll(extensionPattern)].length, 1, 'Exactly one visual extension');
const normalized = text => text.replace(/\n+initClient23\(\);/, '\ninitClient23();');
const wallGuard = '\n    // SANCTUARY183_WALL_REPLACEMENT\n    if(sanctuaryColumnWall183(root,w))continue;';
assert.equal(source.split(wallGuard).length, 2, 'Exactly one render-only column guard');
const wallFunction = source.indexOf('function arenaWalls163(root){');
const wallLoop = source.indexOf('for(const w of MAP.walls23||[]){', wallFunction);
assert.equal(source.indexOf(wallGuard), wallLoop + 'for(const w of MAP.walls23||[]){'.length, 'Guard only belongs to wall render loop');
assert.equal(sha(normalized(source.replace(extensionPattern, '').replace(wallGuard, ''))), sha(normalized(forest.patchRuntime(gates.patchRuntime(baseline)))), 'Client changes must be restricted to authored map additions, selection and compatible map normalization');
for (const [file,patch] of [['lan-core.cjs',forest.patchCore],['lan-server.cjs',forest.patchServer],['editor-map.js',s=>s]]) {
  assert.equal(sha(fs.readFileSync(path.join(game, file))), sha(patch(readBaseline('game/' + file).toString('utf8'))), file + ' must match the declared map compatibility patch');
}
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8')),
  forest.applyToConfig(gates.applyToConfig(JSON.parse(readBaseline('game/lan-config.json')))), 'Server maps must match the preserved legacy and independent expanded layout');
assert.equal(fs.readFileSync(path.join(game, 'PRTS地图编辑器.html'), 'utf8'),
  forest.patchEditor(gates.patchEditor(readBaseline('game/PRTS地图编辑器.html').toString('utf8'))), 'Editor must match the same authored map additions');
assert.equal(html.replaceAll(filename, baselineName), readBaseline('game/moba_single.html').toString('utf8'), 'Only the linked runtime changes in the entry page');
const manifest = JSON.parse(fs.readFileSync(path.join(game, 'assets-manifest.json')));
const sentinelJSON = sha(fs.readFileSync(path.join(root, 'art-source/sentinel-tower/sentinel-tower.json'))) + '.json';
const sanctumCoreJSON = sha(fs.readFileSync(path.join(root, 'art-source/sanctum-core/sanctum-core.json'))) + '.json';
const originalManifest = JSON.parse(readBaseline('game/assets-manifest.json'));
for (const [key, value] of Object.entries(originalManifest)) {
  if (key === baselineName) continue;
  assert.deepEqual(manifest[key], value, 'Original asset manifest entry changed: ' + key);
}
for (const key of Object.keys(manifest).filter(k => !Object.hasOwn(originalManifest, k))) {
  assert(key === filename || key === sentinelJSON || key === sanctumCoreJSON || /\.png$/.test(key), 'Only runtime and declared art assets can be added');
}
assert(source.includes('// SENTINEL_TOWER183_BEGIN') && source.includes('// SENTINEL_TOWER183_END'), 'Sentinel tower renderer must be included');
assert(source.includes('// SANCTUM_CORE183_BEGIN') && source.includes('// SANCTUM_CORE183_END'), 'Sanctum core renderer must be included');
for (const module of ['PROFILE', 'TERRAIN', 'JUNGLE', 'WATER']) {
  assert(source.includes('// VERDANT184_' + module + '_BEGIN') && source.includes('// VERDANT184_' + module + '_END'), 'Verdant module must be included: ' + module);
}
assert(source.includes("legacy183: Object.freeze({"), 'Legacy art profile must be retained');
assert(source.includes('sanctuaryArt183.a*=sanctuaryInside183;'), 'Atlas local domain guard is required');
assert(source.includes('sanctuaryClamped183'), 'Filtering may not cross atlas halves');
assert(source.includes('// FOREST185_TERRAIN_BEGIN')&&source.includes('// VERDANT185_FOREST_BEGIN'),'185 terrain and architecture must be present');
const report = { passed: true, runtime: filename, runtimeSHA256: sha(source), originalCombatLogicUnchanged: true, authoredMapChanges: [forest.ID,...gates.SEALS.map(w => w.id)], serverClientEditorSynchronized: true, originalAssetsUnchanged: true, addedAssets: Object.keys(manifest).filter(k => !Object.hasOwn(originalManifest, k)), scope: 'CPU scope validation. Real navigation, WebGL captures and lifecycle checks are separate.' };
fs.mkdirSync(path.join(root, 'reports', 'sanctuary'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports', 'sanctuary', 'scope.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
