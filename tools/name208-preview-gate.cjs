'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8')),hash=p=>W.fileHash(path.resolve(root,p));
const source='docs/releases/2.0.8-preview-source.json',inventory='docs/releases/2.0.8-preview-files.json',origin='docs/releases/FX-POS-002-b2-source.json',baseHash='e76e28287b9cfefc688b081c04db07ee1c940963f57aba0dea98ee5cb56ba36b';
function check(){
  const s=read('docs/project-state.json'),c=s.candidate;assert(s.task.id==='NAME-208' && s.task.authorized);
  assert(c?.version==='2.0.8' && c.baseVersion==='2.0.7' && c.preview && c.formalRelease===false && c.status==='frozen');
  assert.equal(c.source,source);assert.equal(c.inventory,inventory);assert.equal(c.game,'.local/name208/game');
  const ctx=W.context(root,c),m=ctx.meta,b=read(origin);
  assert(m.preview && m.formalRelease===false && m.mutableDevelopment===false);
  assert.equal(m.baseSource,origin);assert.equal(m.baseSourceSHA256,hash(origin));assert.equal(m.baseSourceSHA256,baseHash);
  assert.equal(m.fileInventorySHA256,hash(inventory));assert.deepEqual(c.fingerprint,ctx.fp);
  for(const k of ['capability','coreSHA256','mapSHA256','solidsSHA256'])assert.equal(m[k],b[k],k);
  for(const [file,sha] of Object.entries(m.sourceBuildInputs))assert.equal(hash(file),sha,file);
  W.verifyGame(path.resolve(root,c.game),ctx,{full:true});
  const eq=read('reports/name208/source-equivalence.json');
  assert(eq.passed && eq.embeddedCombatIdentical===true && eq.serverCombatIdentical===true);
  assert.equal(eq.sourceSHA256,c.sourceSHA256);assert.equal(eq.inventorySHA256,c.inventorySHA256);
  assert.equal(eq.previousSourceSHA256,baseHash);assert.equal(eq.targetRuntimeSHA256,m.runtimeSHA256);
  return {schema:1,passed:true,previewOnly:true,preview:true,formalRelease:false,releaseApproval:false,version:c.version,game:c.game,source,sourceSHA256:c.sourceSHA256,inventory,inventorySHA256:c.inventorySHA256,testedSourceFingerprint:ctx.fp,files:Object.keys(ctx.inventory.files).length};
}
module.exports={check};
if(require.main===module)console.log(JSON.stringify(check()));
