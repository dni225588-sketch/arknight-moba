'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('./trio209-product.cjs'),W=require('./workflow.cjs');
function check(){
  const s=S.read(S.stateFile),c=s.candidate;assert(s.task.authorized && s.task.id===S.id);
  assert(c?.preview && c.formalRelease===false && c.baseVersion===S.from.version && c.version===S.version && c.status==='frozen');
  assert.equal(c.game,S.game);assert.equal(c.source,S.source);assert.equal(c.inventory,S.inventory);
  const ctx=W.context(S.root,c),m=ctx.meta;
  assert(m.preview && !m.formalRelease && m.mutableDevelopment===false);
  assert.equal(m.baseSourceSHA256,S.from.sourceSHA256);assert.equal(m.baseInventorySHA256,S.from.inventorySHA256);
  const parent=W.context(S.root,S.from);for(const key of ['mapSHA256','solidsSHA256'])assert.equal(ctx.fp[key],parent.fp[key]);
  for(const [f,h] of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(path.join(S.root,f)),h,f);
  W.verifyGame(path.join(S.root,c.game),ctx,{full:true});assert.deepEqual(m.newOperators,S.heroes);
  const proof=S.read(S.reports+'/preview-smoke.json'); assert(proof.passed);assert.deepEqual(proof.fingerprint,ctx.fp);
  for(const key of S.heroes){assert(proof.operators[key].enteredBattle,key);const e=proof.operators[key].screenshot;assert.equal(W.fileHash(path.join(S.root,e.path)),e.sha256);}
  return {passed:true,preview:true,previewOnly:true,formalRelease:false,releaseApproval:false,version:c.version,game:c.game,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,testedSourceFingerprint:ctx.fp,files:Object.keys(ctx.inventory.files).length};
}
module.exports={check};if(require.main===module)console.log(JSON.stringify(check()));
