'use strict';
// Source-integrity check for PACK-206 previews. Never returns release approval.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');
function check(){
 const state=JSON.parse(fs.readFileSync(path.join(root,'docs/project-state.json'))),c=state.candidate;
 assert.equal(state.task.id,'PACK-206');assert.equal(state.task.authorized,true);
 assert.equal(c.source,'docs/releases/HEX-007-b1-source.json');assert.equal(c.sourceSHA256,'94f6d7a4e0348ba510af4ae5c30e52ec3e74725ae3b9e4acc6bf45fb2b30b26f');
 assert.equal(c.inventorySHA256,'79c598938f54e3bde2c62940d4e5c5883ff59f6fc02316ac66dc04322b66f62e');
 const ctx=W.context(root,c),m=ctx.meta;assert.equal(m.version,'2.0.6');assert.equal(m.preview,true);assert.equal(m.formalRelease,false);assert.equal(m.mutableDevelopment,false);assert.equal(c.status,'frozen');
 W.verifyGame(path.join(root,m.game),ctx,{full:true});
 for(const[p,h]of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,p)),h,p);
 const receipt=JSON.parse(fs.readFileSync(path.join(root,c.acceptance)));W.receiptShape(receipt,ctx,{templates:JSON.parse(fs.readFileSync(path.join(root,state.rules.templates)))});assert.equal(receipt.status,'draft');
 for(const row of receipt.cases){assert.equal(row.status,'passed',row.id);for(const e of row.evidence){assert.equal(W.fileHash(path.join(root,e.path)),e.sha256,e.path);if(e.kind==='report'){const r=JSON.parse(fs.readFileSync(path.join(root,e.path)));assert(r.passed,e.path);assert.equal(r.runtimeSHA256,m.runtimeSHA256,e.path);}}}
 return{schema:1,passed:true,previewOnly:true,formalRelease:false,releaseApproval:false,version:m.version,game:m.game,source:c.source,sourceSHA256:c.sourceSHA256,inventory:c.inventory,inventorySHA256:c.inventorySHA256,testedSourceFingerprint:W.fingerprint(m),acceptance:{path:c.acceptance,sha256:W.fileHash(path.join(root,c.acceptance)),status:'draft'},files:Object.keys(ctx.inventory.files).length,limitations:receipt.limitations};
}
if(require.main===module){try{assert(process.argv.slice(2).length===0,'No flags: this is a pinned preview integrity check');console.log(JSON.stringify(check()));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={check};
