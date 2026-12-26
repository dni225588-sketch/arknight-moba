'use strict';
// REL253-04. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.5.3 sources');
  assert.equal(c.version,'2.5.3');
  assert(/^b[1-9][0-9]*$/.test(c.tag));
  assert.equal(c.source,'docs/releases/2.5.3-source.json');
  assert.equal(c.inventory,'docs/releases/2.5.3-files.json');
  assert.equal(c.game,'.local/rel253/'+c.tag+'/game');
  const profile={
    version:'2.5.3',versionCode:2050300,baseVersion:'2.5.2',previousCode:2050200,
    build:'ark-moba-release-2530',game:c.game,
    work:'.local/rel253/host253/'+c.tag,reports:'reports/rel253/'+c.tag+'/native',
    previousOfficial:'docs/releases/2.5.2.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'207a27362aa403e7655759ac491c6d77ebe88323b74fc5514795a1c5108dcb1e');
  const {meta:m,inventory}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.releaseId,'RELEASE-2530');
  assert.equal(m.previousFormal,'docs/releases/2.5.2-source.json');
  assert.equal(m.coreSHA256,'5216da8e3c13bfbc356e94a3ccdb5c97ca06686cae1162a287bb785af08f48e0');
  assert.equal(m.game,profile.game);
  assert.equal(m.runtime,'release2530-'+m.runtimeSHA256.slice(0,16)+'.js');
  const bootstrap=inventory.files['assets/'+m.bootstrap];
  assert(bootstrap,'Missing 2.5.3 bootstrap');
  assert.equal(m.bootstrap,'release2530-bootstrap-'+bootstrap.sha256.slice(0,16)+'.js');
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
