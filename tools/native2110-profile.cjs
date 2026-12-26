'use strict';
// BOSS-234-23. The 2.1.1 preview has another package ID, another signer and no upgrade path to this channel.
const assert=require('node:assert/strict');
const path=require('node:path');
const W=require('./workflow.cjs');
const profile=require('./native2110-profile.json');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.1.1 sources');
  assert.equal(c.version,'2.1.1');
  assert.equal(c.tag,'b19');
  assert.equal(c.version,profile.version);
  assert.equal(c.source,'docs/releases/2.1.1-source.json');
  assert.equal(c.inventory,'docs/releases/2.1.1-files.json');
  assert.equal(c.game,profile.game);
  assert.equal(profile.game,'.local/duke234/formal/game');
  assert.equal(profile.work,'.local/duke234/host211/b19');
  assert.equal(profile.reports,'reports/duke234/formal/native/b19');
  assert.equal(profile.previousOfficial,'docs/releases/2.1.0.json');
  assert.equal(profile.baseVersion,'2.1.0');
  assert.equal(profile.previousCode,2010000);
  assert.equal(profile.versionCode,2010100);
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)), '3274561ae1e60bcc09de17f0514b75bf979f0dc4515dff724c862526ddd8a298');
  const {meta:m}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.game,profile.game);
  assert.equal(m.build,'ark-moba-release-2110');
  assert.equal(m.build,profile.build);
  assert.equal(m.preview,false);
  assert.equal(m.formalRelease,true);
  assert(!m.mutableDevelopment);
  assert(/^[a-z0-9]+-v1-[0-9a-f]{16}-[0-9a-f]{16}$/.test(m.capability));
  return {profile,file:require.resolve('./native2110-profile.json')};
}
module.exports={locate};
