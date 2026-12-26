'use strict';
// Keep the old, version-bound locators intact. A future candidate cannot reuse this profile.
const assert = require('node:assert/strict');
const path = require('node:path');
const W = require('./workflow.cjs');
const profile = require('./native225-profile.json');
const root = path.resolve(__dirname, '..');
function code(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return major * 1000000 + minor * 10000 + patch * 100;
}
function locate(candidate) {
  assert(candidate && candidate.formalRelease === true && candidate.preview === false, 'Expected formal 2.1.0 candidate');
  assert.equal(candidate.version, '2.1.0');
  assert.equal(profile.version, candidate.version);
  assert.equal(profile.versionCode, code(candidate.version));
  assert.equal(profile.baseVersion, '2.0.13');
  assert.equal(profile.previousCode, code(profile.baseVersion));
  assert(profile.versionCode > profile.previousCode);
  assert.equal(profile.work, '.local/rel225');
  assert.equal(profile.game, profile.work + '/game');
  assert.equal(profile.reports, 'reports/rel225/native');
  assert.equal(profile.previousOfficial, 'docs/releases/2.0.13.json');
  assert.equal(candidate.game, profile.game);
  assert.equal(candidate.source, 'docs/releases/2.1.0-source.json');
  assert.equal(candidate.inventory, 'docs/releases/2.1.0-files.json');
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)), 'bf45b06a0c9a61720de4b86249721aedb1179cb73e952b1655b16ee7009e01c2');
  const {meta} = W.context(root, candidate);
  assert.equal(meta.game, profile.game);
  assert.equal(meta.build, profile.build);
  assert.equal(meta.formalRelease, true);
  assert.equal(meta.preview, false);
  return {file:require.resolve('./native225-profile.json'), profile};
}
module.exports = {locate};
