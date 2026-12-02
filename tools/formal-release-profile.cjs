'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const profiles = {'2.0.11':'ray211','2.0.12':'release212','2.0.13':'release213'};
function locate() {
  const {candidate} = JSON.parse(fs.readFileSync(path.join(root,'docs/project-state.json'),'utf8'));
  const directory = profiles[candidate?.version];
  assert(directory && candidate.formalRelease === true && candidate.preview === false, 'A registered formal release candidate is required');
  const file = path.join(root, 'art-source', directory, 'native-release.json');
  const profile = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(candidate.game,profile.game);
  assert.equal(candidate.source,'docs/releases/'+profile.version+'-source.json');
  return {file,profile};
}
if (require.main === module) console.log(locate().file);
module.exports = {locate};
