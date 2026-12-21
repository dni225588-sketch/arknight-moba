'use strict';
// REL252-03. The private build directory follows the immutable candidate tag.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');

function locate(c) {
  assert(c && c.formalRelease === true && c.preview === false,'Expected formal 2.5.2 sources');
  assert.equal(c.version,'2.5.2');
  assert(/^b[1-9][0-9]*$/.test(c.tag));
  assert.equal(c.source,'docs/releases/2.5.2-source.json');
  assert.equal(c.inventory,'docs/releases/2.5.2-files.json');
  assert.equal(c.game,'.local/rel252/'+c.tag+'/game');
  const profile={
    version:'2.5.2',versionCode:2050200,baseVersion:'2.5.1',previousCode:2050100,
    build:'ark-moba-release-2520',game:c.game,
    work:'.local/rel252/host252/'+c.tag,reports:'reports/rel252/'+c.tag+'/native',
    previousOfficial:'docs/releases/2.5.1.json',operator:'ray',operatorName:'莱伊',equipmentPanel:true
  };
  assert.equal(W.fileHash(path.join(root,profile.previousOfficial)),'5a2fa2b3b2d74cdf8d9ba8bef80ab5b00c71c2563ec340ae97a525f29d1a31a1');
  const {meta:m,inventory}=W.context(root,c);
  assert.equal(m.version,profile.version);
  assert.equal(m.releaseId,'RELEASE-2520');
  assert.equal(m.previousFormal,'docs/releases/2.5.1-source.json');
  assert.equal(m.coreSHA256,'47f7fa8ba07f5f66d86eb91498e04c8fa5f3c52caee406ca4483beece56fb7bd');
  assert.equal(m.game,profile.game);
  assert.equal(m.runtime,'release2520-'+m.runtimeSHA256.slice(0,16)+'.js');
  const bootstrap=inventory.files['assets/'+m.bootstrap];
  assert(bootstrap,'Missing 2.5.2 bootstrap');
  assert.equal(m.bootstrap,'release2520-bootstrap-'+bootstrap.sha256.slice(0,16)+'.js');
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
