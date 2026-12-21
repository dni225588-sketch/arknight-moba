'use strict';
// BOSS-234-16, private preview only. Never issues a formal gate approval.
const W=require('./workflow.cjs'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
function check(){
 const s=JSON.parse(fs.readFileSync(path.join(root,'docs/project-state.json'),'utf8')),c=s.candidate;
 assert(s.task.id==='BOSS-234'&&s.task.authorized&&s.task.requirements.some(x=>x.id==='BOSS-234-16'));
 assert(c.preview&&!c.formalRelease&&c.version==='2.1.1'&&c.status==='frozen'&&/^b\d+$/.test(c.tag));
 const ctx=W.context(root,c),m=ctx.meta;
 assert.equal(m.game,'.local/duke234/'+c.tag+'/game');
 assert(m.preview&&!m.formalRelease&&!m.mutableDevelopment&&m.build==='ark-moba-duke234-211-preview');
 for(const [f,h]of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,f)),h,f);
 W.verifyGame(path.join(root,m.game),ctx,{full:true});
 const receipt=JSON.parse(fs.readFileSync(path.join(root,c.acceptance),'utf8'));
 assert.deepEqual(receipt.fingerprint,ctx.fp);assert.equal(receipt.status,'draft');
 for(const k of ['core','assets','amber','column','network','engines','trial-pc','trial-mobile','bp-pc','bp-mobile','visual-pc','visual-mobile','amber-pc','amber-mobile','hud-pc','hud-mobile','mix','unlock','professions','transition','launcher','roster','theresis','entries-pc','entries-mobile','profession-pc','profession-mobile','transition-bp-pc','transition-bp-mobile','transition-quick-pc','transition-quick-mobile']){
  const report=receipt.checks[k];assert(report,k);const f=path.join(root,report.path);
  assert.equal(W.fileHash(f),report.sha256,k);
  const test=JSON.parse(fs.readFileSync(f,'utf8'));
  assert.equal(test.runtimeSHA256,m.runtimeSHA256,k);assert(test.passed,k);
  if(test.servedSHA256)assert.equal(test.servedSHA256,m.runtimeSHA256,k);
  if(k.startsWith('entries-'))assert(!test.probe&&test.checks.length>=6&&test.shots.length>=6,k);
  if(k==='mix')assert.equal(W.fileHash(path.join(path.dirname(f),'mix.wav')),test.mixSHA256);
  for(const img of test.shots||[])assert.equal(W.fileHash(path.join(root,img.path)),img.sha256,img.path);
 }
 return {passed:true,preview:true,previewOnly:true,formalRelease:false,releaseApproval:false,version:c.version,tag:c.tag,game:c.game,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,testedSourceFingerprint:ctx.fp,files:Object.keys(ctx.inventory.files).length};
}
module.exports={check};if(require.main===module)console.log(JSON.stringify(check()));
