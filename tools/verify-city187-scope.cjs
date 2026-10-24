'use strict';
// Compare to the actual local work present before this art change, not an old
// Git commit that would erase concurrent character and HUD improvements.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const baseline = process.argv[2] || 'D:/CodexBuild/map-archives/2026-10-23-before-city187';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const read = (base, file) => fs.readFileSync(path.join(base, file));
const frozen = ['game/lan-config.json', 'game/lan-core.cjs', 'game/lan-server.cjs', 'game/PRTS地图编辑器.html'];
const checks = frozen.map(file => {
  const before = read(baseline, file), after = read(root, file);
  assert(before.equals(after), 'Art modified authoritative/shared file: ' + file);
  return { file, bytes: after.length, sha256: sha(after), unchanged: true };
});
const htmlBefore = read(baseline, 'game/moba_single.html').toString('utf8');
const htmlAfter = read(root, 'game/moba_single.html').toString('utf8');
const linked = html => {
  const names = [...new Set([...html.matchAll(/assets\/(runtime-05-[a-f0-9]+\.js)/g)].map(m => m[1]))];
  assert.equal(names.length, 1, 'Ambiguous linked runtime'); return names[0];
};
const oldName = linked(htmlBefore), newName = linked(htmlAfter);
assert.equal(htmlBefore.replaceAll(oldName, '__RUNTIME__'), htmlAfter.replaceAll(newName, '__RUNTIME__'), 'Unexpected HTML mutation');
const before = read(baseline, 'game/assets/' + oldName).toString('utf8');
const afterBytes = read(root, 'game/assets/' + newName), after = afterBytes.toString('utf8');
function withoutArt(source) {
  const a = '// SANCTUARY183_BEGIN', b = '// SANCTUARY183_END';
  assert.equal(source.split(a).length, 2); assert.equal(source.split(b).length, 2);
  const i = source.indexOf(a), j = source.indexOf(b);
  assert(j > i); return source.slice(0, i) + '__ART_EXTENSION__' + source.slice(j + b.length);
}
assert.equal(withoutArt(before), withoutArt(after), 'Change escaped cosmetic extension');
assert.equal(newName, 'runtime-05-' + sha(afterBytes).slice(0, 20) + '.js', 'Runtime content hash mismatch');
const manifest = JSON.parse(read(root, 'game/assets-manifest.json'));
assert.equal(manifest[newName].bytes, afterBytes.length, 'UTF-8 runtime byte count mismatch');
const maps = JSON.parse(read(root, 'game/lan-config.json')).maps17;
assert(maps['summoners-rift-14-1'] && maps['sanctuary-forest-185'], 'Independent old map missing');
const report = { passed: true, baseline, runtime: newName, runtimeSHA256: sha(afterBytes),
  authoritativeFiles: checks, runtimeOutsideArtUnchanged: true, htmlOnlyRuntimeReferenceChanged: true,
  oldMapRetained: true, mapCollisionAndCombatUnchanged: true };
fs.mkdirSync(path.join(root, 'reports/sanctuary'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports/sanctuary/city187-scope.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
