'use strict';
// Preload for the unchanged old-role regression runner. Only pure installer
// proofs peel/reapply later owned additions; installed engine bytes and file
// reads are never intercepted or rewritten.
const path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv.find(a=>a.startsWith('--root='))?.slice(7)||'D:/CodexBuild/ark-moba-pr190-ci');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
require(path.join(root,'tools/optimization197-test-compat.cjs'));
const TPath=require.resolve(path.join(root,'tools/viviana196-test-compat.cjs')),T=require(TPath);
const AI=require(path.join(root,'art-source/ai-retreat198/patch.cjs')),V=require(path.join(root,'art-source/ai-retreat198/vision.cjs'));
const OLD='ark-moba-release-197',NEW='ark-moba-release-198',evidence=T.evidence;
function oldVersion(s){return s.replaceAll(NEW,OLD).replace("c.version='1.9.8';c.build='"+OLD+"'","c.version='1.9.7';c.build='"+OLD+"'");}
function newVersion(s){return s.replaceAll(OLD,NEW).replace("c.version='1.9.7';c.build='"+NEW+"'","c.version='1.9.8';c.build='"+NEW+"'");}
function core(source,operation){
 if(!source.includes(AI.BEGIN))return T.core(source,operation);
 const bare=AI.stripCore(source);assert.equal(AI.patchCore(bare),source,'Exact installed AI198 inverse required');
 const result=AI.patchCore(T.core(bare,operation));evidence.push({scope:'pure-core-installer-proof-ai198',sourceSHA256:sha(source),bareSHA256:sha(bare),resultSHA256:sha(result),exactAIInverse:true});return result;
}
function runtime(source,operation){
 if(!source.includes(AI.BEGIN)&&!source.includes(V.BEGIN))return T.runtime(source,operation);
 assert(source.includes(AI.BEGIN)&&source.includes(V.BEGIN),'All 198 AI and overview additions required');
 const withoutVision=V.stripRuntime(source);assert.equal(V.patchRuntime(withoutVision),source,'Exact installed overview inverse required');
 const withoutAI=AI.stripRuntime(withoutVision);assert.equal(AI.patchRuntime(withoutAI),withoutVision,'Exact embedded AI198 inverse required');
 const bare=oldVersion(withoutAI);assert.equal(newVersion(bare),withoutAI,'Only exact 198 version normalization allowed');
 const result=V.patchRuntime(AI.patchRuntime(newVersion(T.runtime(bare,operation))));
 evidence.push({scope:'pure-runtime-installer-proof-ai198',sourceSHA256:sha(source),bareSHA256:sha(bare),resultSHA256:sha(result),exactAIInverse:true,exactOverviewInverse:true});return result;
}
function install(options){
 const restoreBase=T.install(options),BPath=require.resolve(path.join(root,'tools/bounty1953-test-compat.cjs')),B=require(BPath),PPath=require.resolve(path.join(root,'art-source/bounty1953/patch.js')),P=require(PPath);
 require.cache[BPath].exports={...B,core:(s,fn)=>core(s,x=>B.core(x,fn)),runtime:(s,fn)=>runtime(s,x=>B.runtime(x,fn))};
 require.cache[PPath].exports={...P,patchCore:s=>core(s,P.patchCore),patchRuntime:s=>runtime(s,P.patchRuntime)};
 return()=>{require.cache[BPath].exports=B;require.cache[PPath].exports=P;restoreBase();};
}
require.cache[TPath].exports={...T,core,runtime,install,evidence};
module.exports={core,runtime,install,evidence,root};
