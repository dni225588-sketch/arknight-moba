'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const W=require('./workflow.cjs'), root=path.resolve(__dirname,'..');
const read=f=>JSON.parse(fs.readFileSync(path.resolve(root,f),'utf8')), hash=f=>W.fileHash(path.resolve(root,f));
function check(){
  const state=read('docs/project-state.json'), c=state.candidate,t=state.task;
  assert.equal(t.id,'FX-POS-002'); assert(t.authorized && t.packageRequest?.authorized && t.packageRequest.channel==='preview');
  assert.equal(c.sourceSHA256,'e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b');
  assert.equal(c.status,'frozen'); assert(c.preview && c.formalRelease===false);
  const ctx=W.context(root,c); assert.deepEqual(ctx.fp,c.fingerprint); assert(ctx.meta.preview && ctx.meta.formalRelease===false && ctx.meta.mutableDevelopment===false);
  assert.equal(c.game,ctx.meta.game); W.verifyGame(path.join(root,c.game),ctx,{full:true});
  for(const [file,sha] of Object.entries(ctx.meta.sourceBuildInputs))assert.equal(hash(file),sha,file);
  assert.equal(hash(ctx.meta.baseSource),ctx.meta.baseSourceSHA256); assert.equal(hash(ctx.meta.baseInventory),ctx.meta.baseInventorySHA256);
  assert.equal(hash(c.acceptance),t.evidenceSHA256);
  const a=read(c.acceptance), templates=read(state.rules.templates);
  W.receiptShape(a,ctx,{templates}); assert.deepEqual(a.rules,W.rulesFP(root,state));
  assert.deepEqual(a.cases.map(x=>x.id).sort(),W.requiredCases(t.affected,templates).map(x=>x.id).sort());
  function proof(e){assert.equal(hash(e.path),e.sha256,e.path); if(e.kind==='report'){const r=read(e.path);assert.equal(r.runtimeSHA256,ctx.fp.runtimeSHA256,e.path);}}
  const passed=a.cases.filter(x=>x.status==='passed');
  for(const row of passed){assert(row.evidence.length);row.evidence.forEach(proof);}
  for(const r of t.regressionEvidence){proof(r);if(r.kind==='report')assert(read(r.path).passed);}
  for(const target of ['talulah-blade','native-muzzle','directed-ammo'])
    for(const device of ['pc','mobile-simulated'])assert(passed.some(x=>x.target===target && x.device===device && x.surface==='range-alignment'));
  assert(!a.cases.some(x=>x.status==='failed'));
  return {schema:1,passed:true,previewOnly:true,preview:true,formalRelease:false,releaseApproval:false,version:c.version,
    game:c.game,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,
    testedSourceFingerprint:ctx.fp,files:Object.keys(ctx.inventory.files).length,
    acceptance:{path:c.acceptance,sha256:t.evidenceSHA256,status:a.status},passedCases:passed.length,
    unverified:a.cases.filter(x=>x.status!=='passed').map(x=>x.id)};
}
module.exports={check};
if(require.main===module)console.log(JSON.stringify(check()));
