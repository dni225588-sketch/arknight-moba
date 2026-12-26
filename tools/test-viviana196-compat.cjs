'use strict';
// Run unchanged old-role suites against actual installed product bytes. Only
// their installer proof calls normalize the later exact Viviana addition.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const ROOT=path.resolve(__dirname,'..'),U=require('./jian186-patch-utils.cjs');
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const game=path.resolve(arg('game')||path.resolve(__dirname,'../game')),outdir=path.resolve(arg('outdir')||path.join(ROOT,'reports/viviana196/compat-diagnostic'));
assert(process.argv.includes('--installed'),'Actual --installed is mandatory; synthetic candidate engines are forbidden');
const names=['ew195','logos195','bounty1953','pr8-compat1951'];
const selected=arg('suite')?arg('suite').split(','):names;assert(selected.every(s=>names.includes(s)),'Known unchanged suite required');
function watched(){const runtime=U.linkedRuntime(fs.readFileSync(path.join(game,'moba_single.html'),'utf8')),files=['moba_single.html','lan-core.cjs','lan-config.json','lan-server.cjs','assets-manifest.json','assets/'+runtime];return{game,runtime,hashes:Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(game,f)))]))};}
function authors(){const files=[...names.map(n=>'tools/test-'+n+'.cjs'),'art-source/ew195/patch.js','art-source/logos195/patch.js','art-source/bounty1953/core.js','art-source/bounty1953/patch.js','art-source/upstream/pr8/core-adapter.js','tools/bounty1953-test-compat.cjs'];return Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(ROOT,f)))]));}
fs.mkdirSync(outdir,{recursive:true});
const worker=arg('worker');
if(worker){
 assert(names.includes(worker));const before=watched(),authorBefore=authors(),T=require('./viviana196-test-compat.cjs');
 if(arg('expected-sha'))assert.equal(before.hashes['assets/'+before.runtime],arg('expected-sha'));
 const adapterGuards=[];const coreSource=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),runtimeSource=fs.readFileSync(path.join(game,'assets',before.runtime),'utf8');
 if(coreSource.includes('/* VIVIANA196_CORE_BEGIN */')){
  assert.equal(T.core(coreSource,s=>s),coreSource);adapterGuards.push('all-five-core-anchors-and-installer-exact-inverse');
  for(const role of ['top','jungle']){const V=require('../art-source/viviana196/patch-core.cjs'),needle=V.ANCHORS[role==='top'?0:1][1];assert(coreSource.includes(needle));assert.throws(()=>T.core(coreSource.replace(needle,needle.replace("'viviana'","'viviana_unknown196'")),s=>s));adapterGuards.push('reject-unknown-'+role+'-AI-pool');}
  assert(coreSource.includes('spec.passive.shieldRatio'));assert.throws(()=>T.core(coreSource.replace('spec.passive.shieldRatio','(spec.passive.shieldRatio+0.01)'),s=>s));adapterGuards.push('reject-unknown-shield-implementation');
  assert.equal(T.runtime(runtimeSource,s=>s),runtimeSource);adapterGuards.push('three-client-blocks-exact-authored-reapply');
  assert.throws(()=>T.runtime(runtimeSource.replace('HEROES.viviana=','HEROES.vivianaUnknown196='),s=>s));adapterGuards.push('reject-unknown-client-register');
 }
 const filename=path.join(__dirname,'test-'+worker+'.cjs'),restore=T.install({configSource:fs.readFileSync(path.join(game,'lan-config.json'),'utf8')}),started=Date.now();let error=null;
 const out=path.join(outdir,worker+'-adapted.json');process.argv=process.argv.filter(a=>!a.startsWith('--out=')).concat('--out='+out);
 try{require(filename);}catch(e){error={name:e.name,message:e.message,stack:e.stack,actual:typeof e.actual==='string'?sha(e.actual):e.actual,expected:typeof e.expected==='string'?sha(e.expected):e.expected};console.error(e.stack);}finally{restore();}
 const after=watched(),authorAfter=authors();assert.deepEqual(after,before,'Installed product mutated during compatibility worker');assert.deepEqual(authorAfter,authorBefore,'Old author source or original assertions mutated');
 let report=null;if(!error){report=JSON.parse(fs.readFileSync(out,'utf8'));assert(report.passed&&report.installed&&!report.candidate&&report.sourceUnchanged,'Original actual installed report required');assert.equal(report.testedCoreSHA256,before.hashes['lan-core.cjs'],'Match server engine source must equal actual installed core');assert.equal(report.testedRuntimeSHA256,before.hashes['assets/'+before.runtime],'CORE23 engine source must equal actual installed runtime');}
 const result={suite:worker,passed:!error,installed:true,actualEngineSourcesUnmodified:true,onlyPureInstallerProofsNormalized:true,before,after,authorBefore,authorAfter,adapterGuards,proofNormalizations:T.evidence,originalChecks:report?.checks?.length||0,error,elapsedMs:Date.now()-started};
 fs.writeFileSync(path.join(outdir,worker+'-adapter-proof.json'),JSON.stringify(result,null,2)+'\n');process.exitCode=error?1:0;
}else{
 const before=watched(),authorBefore=authors(),results=[];
 if(arg('expected-sha'))assert.equal(before.hashes['assets/'+before.runtime],arg('expected-sha'));
 for(const n of selected){const log=path.join(outdir,n+'-adapted.log'),f=fs.openSync(log,'w');
  const args=[__filename,'--worker='+n,'--installed','--game='+game,'--outdir='+outdir,'--expected-sha='+before.hashes['assets/'+before.runtime]],r=cp.spawnSync(process.execPath,args,{cwd:ROOT,stdio:['ignore',f,f],windowsHide:true,timeout:180000});fs.closeSync(f);
  const p=path.join(outdir,n+'-adapter-proof.json'),proof=fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):null;results.push({suite:n,exitCode:r.status,error:r.error?.message,passed:r.status===0&&proof?.passed===true,checks:proof?.originalChecks||0,log,proof:p});console.log(JSON.stringify(results.at(-1)));
 }
 const after=watched(),authorAfter=authors();assert.deepEqual(after,before,'Candidate changed during final compatibility run');assert.deepEqual(authorAfter,authorBefore);
 const result={passed:results.every(r=>r.passed),installed:true,originalAssertionsPreserved:true,actualEngineSourcesUnmodified:true,before,after,authorBefore,authorAfter,checks:results.reduce((n,r)=>n+r.checks,0),results};
 fs.writeFileSync(path.join(outdir,'summary.json'),JSON.stringify(result,null,2)+'\n');process.exitCode=result.passed?0:1;
}
