'use strict';
// FX251-02. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.5.1 sources');
  assert.equal(c.version,'2.5.1');
  assert(/^b[1-9][0-9]*$/.test(c.tag));
  assert.equal(c.source,'docs/releases/2.5.1-source.json');
  assert.equal(c.inventory,'docs/releases/2.5.1-files.json');
  assert.equal(c.game,'.local/fx251/'+c.tag+'/game');
  const profile={
    version:'2.5.1',versionCode:2050100,baseVersion:'2.5.0',previousCode:2050000,
    build:'ark-moba-release-2510',game:c.game,
    work:'.local/fx251/host251/'+c.tag,reports:'reports/fx251/formal/native/'+c.tag,
    previousOfficial:'docs/releases/2.5.0.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'de52eee8d49f93edc9ebf2fb710d5959ed52759cd783137d909ad2ee01fe6bf8');
  const {meta:m,inventory}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.releaseId,'RELEASE-2510');
  assert.equal(m.previousFormal,'docs/releases/2.5.0-source.json');
  assert.equal(m.coreSHA256,'47f7fa8ba07f5f66d86eb91498e04c8fa5f3c52caee406ca4483beece56fb7bd');
  assert.equal(m.game,profile.game);
  assert.equal(m.runtime,'release2510-'+m.runtimeSHA256.slice(0,16)+'.js');
  const bootstrap=inventory.files['assets/'+m.bootstrap];
  assert(bootstrap,'Missing 2.5.1 bootstrap');
  assert.equal(m.bootstrap,'release2510-bootstrap-'+bootstrap.sha256.slice(0,16)+'.js');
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
