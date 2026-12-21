'use strict';
// OP250-06. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.5.0 sources');
  assert.equal(c.version,'2.5.0');
  assert(/^b[1-9][0-9]*$/.test(c.tag));
  assert.equal(c.source,'docs/releases/2.5.0-source.json');
  assert.equal(c.inventory,'docs/releases/2.5.0-files.json');
  assert.equal(c.game,'.local/op250/'+c.tag+'/game');
  const profile={
    version:'2.5.0',versionCode:2050000,baseVersion:'2.4.9',previousCode:2040900,
    build:'ark-moba-release-2500',game:c.game,
    work:'.local/op250/host250/'+c.tag,reports:'reports/op250/formal/native/'+c.tag,
    previousOfficial:'docs/releases/2.4.9.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'802e3e1e5c66b51b76dcdf33584f0c2e5ef4e63e0f78218deeb74a343bb1c28c');
  const {meta:m,inventory}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.releaseId,'RELEASE-2500');
  assert.equal(m.previousFormal,'docs/releases/2.4.9-source.json');
  assert.equal(m.game,profile.game);
  assert.equal(m.runtime,'release2500-'+m.runtimeSHA256.slice(0,16)+'.js');
  const bootstrap=inventory.files['assets/'+m.bootstrap];
  assert(bootstrap,'Missing 2.5.0 bootstrap');
  assert.equal(m.bootstrap,'release2500-bootstrap-'+bootstrap.sha256.slice(0,16)+'.js');
  assert.equal(m.build,profile.build);
  assert.equal(m.preview,false);
  assert.equal(m.formalRelease,true);
  assert(!m.mutableDevelopment);
  assert(/^[a-z0-9]+-v1-[0-9a-f]{16}-[0-9a-f]{16}$/.test(m.capability));
  assert.equal(m.capability,'op250-v1-'+m.coreSHA256.slice(0,16)+'-'+m.configSHA256.slice(0,16));
  const file=path.join(root,profile.work,'profile.json');
  if(fs.existsSync(file))assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),profile);
  return {profile,file};
}
module.exports={locate};
