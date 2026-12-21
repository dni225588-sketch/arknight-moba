'use strict';
// REL-238-02. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.4.9 sources');
  assert.equal(c.version,'2.4.9');
  assert.equal(c.tag,'b25');
  assert.equal(c.source,'docs/releases/2.4.9-source.json');
  assert.equal(c.inventory,'docs/releases/2.4.9-files.json');
  assert.equal(c.game,'.local/duke234/'+c.tag+'/game');
  const profile={
    version:'2.4.9',versionCode:2040900,baseVersion:'2.1.2',previousCode:2010200,
    build:'ark-moba-release-2490',game:c.game,
    work:'.local/duke234/host249/'+c.tag,reports:'reports/rel238/formal/native/'+c.tag,
    previousOfficial:'docs/releases/2.1.2.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'fb6bf40cc8f38f7139e731e095ae0572ede49d3c8f35d0998450d5e99b27d3c7');
  const {meta:m}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.releaseId,'RELEASE-2490');
  assert.equal(m.previousFormal,'docs/releases/2.1.2-source.json');
  assert.equal(m.game,profile.game);
  assert.equal(m.build,profile.build);
  assert.equal(m.preview,false);
  assert.equal(m.formalRelease,true);
  assert(!m.mutableDevelopment);
  assert(/^[a-z0-9]+-v1-[0-9a-f]{16}-[0-9a-f]{16}$/.test(m.capability));
  assert.equal(m.capability,'duke235-v1-'+m.coreSHA256.slice(0,16)+'-'+m.configSHA256.slice(0,16));
  const file=path.join(root,profile.work,'profile.json');
  if(fs.existsSync(file))assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),profile);
  return {profile,file};
}
module.exports={locate};
