'use strict';
// Re-run from the isolated preview without touching user profiles or previously archived reports.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),cp=require('child_process');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');process.chdir(root);
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const info=JSON.parse(fs.readFileSync('.local/combat255/'+tag+'.json'));
const ctx=W.context(root,info),dir='reports/combat255/'+tag+'/rules';
const {game,fingerprint}=info;
W.verifyGame(path.resolve(game),ctx,{full:true});
const tests={};
for(const item of ['texas','lee','talent','tower','wisadel','gladiia','duke']){
 const script='tools/'+(['wisadel','gladiia','duke'].includes(item)?'combat254':'combat255')+'/test-'+item+'.cjs';
 const raw=cp.execFileSync(process.execPath,[script,game],{encoding:'utf8',windowsHide:true});
 const result=JSON.parse(raw);
 assert(result.passed&&result.runtimeSHA256===fingerprint.runtimeSHA256);
 assert(!result.inMemory&&!result.baselinePatchedInMemory);
 tests[item]={script,sha256:W.fileHash(script),result};
}
const runtime=fs.readFileSync(game+'/assets/'+ctx.meta.runtime,'utf8');
assert(!runtime.includes('returnlabel251('));
assert(runtime.includes('COMBAT254-01')&&runtime.includes('scale:.8,anchor:'));
const native=require('../combat254/native.json'),source=require('../../art-source/fx251/provenance.json');
assert.equal(native.archive,source.sha256);
for(const entry of Object.values(native.parts)){
 const owner=Object.values(source.heroes).find(h=>h.prefabs[entry.prefab]);
 assert.equal(owner.prefabs[entry.prefab].variant,'default');
 assert(owner.prefabs[entry.prefab].meshes.includes(entry.mesh));
 assert(entry.loops.length&&entry.loops.every(loop=>loop.length>2&&loop.flat().every(Number.isFinite)));
}
const report={task:'COMBAT255',runtimeSHA256:fingerprint.runtimeSHA256,fingerprint,tests,passed:true,source:native.archive};
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(dir,Object.keys(tests),fingerprint.capability);
