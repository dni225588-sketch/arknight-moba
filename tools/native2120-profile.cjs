'use strict';
// DEV-236-02. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.1.2 sources');
  assert.equal(c.version,'2.1.2');
  assert(/^b(?:2[1-9]|[3-9]\d)$/.test(c.tag));
  assert.equal(c.source,'docs/releases/2.1.2-source.json');
  assert.equal(c.inventory,'docs/releases/2.1.2-files.json');
  assert.equal(c.game,'.local/duke234/'+c.tag+'/game');
  const profile={
    version:'2.1.2',versionCode:2010200,baseVersion:'2.1.1',previousCode:2010100,
    build:'ark-moba-release-2120',game:c.game,
    work:'.local/duke234/host212/'+c.tag,reports:'reports/duke236/formal/native/'+c.tag,
    previousOfficial:'docs/releases/2.1.1.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'a809620fbcb0f994a51be4f800625201601f05678751b44ffea0d74b5d97899c');
  const {meta:m}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.game,profile.game);
  assert.equal(m.build,profile.build);
  assert.equal(m.preview,false);
  assert.equal(m.formalRelease,true);
  assert(!m.mutableDevelopment);
  assert(/^[a-z0-9]+-v1-[0-9a-f]{16}-[0-9a-f]{16}$/.test(m.capability));
  const file=path.join(root,profile.work,'profile.json');
  if(fs.existsSync(file))assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),profile);
  return {profile,file};
}
module.exports={locate};
