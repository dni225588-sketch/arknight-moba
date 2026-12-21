'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const profiles = {'2.0.11':'ray211','2.0.12':'release212','2.0.13':'release213'};
function locate() {
  const {candidate} = JSON.parse(fs.readFileSync(path.join(root,'docs/project-state.json'),'utf8'));
  if (candidate?.version==='2.1.0') return require('./native225-profile.cjs').locate(candidate);
  if (candidate?.version==='2.1.1') return require('./native2110-profile.cjs').locate(candidate);
  if (candidate?.version==='2.1.2') return require('./native2120-profile.cjs').locate(candidate);
  if (candidate?.version==='2.5.3') return require('./native2530-profile.cjs').locate(candidate);
  if (candidate?.version==='2.5.2') return require('./native2520-profile.cjs').locate(candidate);
  if (candidate?.version==='2.5.1') return require('./native2510-profile.cjs').locate(candidate);
  if (candidate?.version==='2.5.0') return require('./native2500-profile.cjs').locate(candidate);
  if (candidate?.version==='2.4.9') return require('./native2490-profile.cjs').locate(candidate);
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
