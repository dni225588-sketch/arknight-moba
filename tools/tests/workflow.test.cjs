'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const wf = require('../workflow.cjs');
const templates = require('../../docs/acceptance-templates.json');

// All receipts, packages and evidence below are disposable synthetic fixtures.
function fixture(category = 'docs', targets = ['cloud']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ark-workflow-test-'));
  const write = (name, data) => { const p = path.join(root, name); fs.mkdirSync(path.dirname(p), {recursive:true}); fs.writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data)); return p; };
  const hash = name => wf.fileHash(path.join(root, name));
  const row = name => ({bytes:fs.statSync(path.join(root,name)).size,sha256:hash(name)});
  write('AGENTS.md', 'fixture'); write('docs/workflow.md','fixture workflow'); write('docs/operator-presentation.md','fixture presentation'); write('docs/acceptance-templates.json',templates);
  function release(version, dir) {
    const runtime='runtime.js', bootstrap='bootstrap.js', capability='fixture-capability';
    write(`${dir}/assets/${runtime}`, capability + version); write(`${dir}/assets/${bootstrap}`,'bootstrap');
    const config={version,build:'fixture',map:{width:14},solids:[1,2]};
    write(`${dir}/lan-config.json`,config); write(`${dir}/lan-core.cjs`,'core '+version); write(`${dir}/lan-server.cjs`,capability);
    write(`${dir}/moba_single.html`,`assets/${runtime} assets/${bootstrap}`);
    const manifest={}; for(const n of [runtime,bootstrap]) manifest[n]=row(`${dir}/assets/${n}`);
    write(`${dir}/assets-manifest.json`,manifest);
    const files={}; for(const n of ['lan-config.json','lan-core.cjs','lan-server.cjs','moba_single.html','assets-manifest.json',`assets/${runtime}`,`assets/${bootstrap}`]) files[n]=row(`${dir}/${n}`);
    const rt=files[`assets/${runtime}`].sha256, inv={version,runtimeSHA256:rt,files};
    const inventory=`docs/releases/${version}-inventory.json`, source=`docs/releases/${version}-source.json`;
    write(inventory,inv);
    const roots=Object.fromEntries(Object.entries(files).filter(([k])=>!k.startsWith('assets/')));
    const meta={version,build:'fixture',runtime,bootstrap,runtimeSHA256:rt,coreSHA256:files['lan-core.cjs'].sha256,configSHA256:files['lan-config.json'].sha256,roots,assets:2,fileInventorySHA256:hash(inventory),mapSHA256:wf.sha(JSON.stringify(config.map)),solidsSHA256:wf.sha(JSON.stringify(config.solids)),capability};
    write(source,meta); return {version,source,inventory,meta,fp:wf.fingerprint(meta)};
  }
  const base=release('2.0.3','game'), candidate=release('2.0.4','candidate-game');
  write('docs/releases/delivery.json',{version:base.version,passed:true,source:base.meta});
  write('docs/acceptance/base.json',{schema:1,version:base.version,status:'legacy-baseline',fingerprint:base.fp,cases:[]});
  const affected=[{category,targets:['project']}], requirements=[{id:'R1',text:'fixture requirement',category,targets:['project'],status:'verified'}];
  const rules={workflow:'docs/workflow.md',presentation:'docs/operator-presentation.md',templates:'docs/acceptance-templates.json'};
  const state={schema:1,project:{id:'ark-moba'},rules,baseline:{version:base.version,source:base.source,inventory:base.inventory,delivery:'docs/releases/delivery.json',acceptance:'docs/acceptance/base.json',sourceSHA256:hash(base.source),inventorySHA256:hash(base.inventory),deliverySHA256:hash('docs/releases/delivery.json'),fingerprint:base.fp},candidate:{version:candidate.version,baseVersion:base.version,source:candidate.source,inventory:candidate.inventory,acceptance:'docs/acceptance/candidate.json',game:'candidate-game',status:'frozen',targets,reviewRequired:false,userReviewed:false,artifacts:[],sourceSHA256:hash(candidate.source),inventorySHA256:hash(candidate.inventory),fingerprint:candidate.fp},task:{id:'T1',summary:'fixture',status:'in_progress',authorized:true,requirements,affected}};
  const scope=[{...affected[0],requirements:['R1']}];
  const cases=wf.requiredCases(scope,templates).map((expected,i)=>{
    const name=`reports/case-${i}.${expected.review==='visual'?'png':'json'}`;
    write(name,expected.review==='visual'?'synthetic image':{passed:true,runtimeSHA256:candidate.fp.runtimeSHA256});
    const evidence=[{path:name,sha256:hash(name),kind:expected.review==='visual'?'image':'report',runtimeSHA256:candidate.fp.runtimeSHA256}];
    if(expected.review==='visual'){const report=`reports/case-${i}-report.json`;write(report,{passed:true,runtimeSHA256:candidate.fp.runtimeSHA256});evidence.push({path:report,sha256:hash(report),kind:'report',runtimeSHA256:candidate.fp.runtimeSHA256});}
    return {id:expected.id,status:'passed',environment:{device:expected.device,renderer:expected.device.endsWith('hardware')||expected.device==='android-physical'?'hardware':'software'},evidence,...(expected.review?{review:{by:'fixture reviewer',method:expected.review,note:'synthetic test only'}}:{})};
  });
  const receipt={schema:1,version:candidate.version,status:'approved',fingerprint:candidate.fp,rules:wf.rulesFP(root,state),scope,cases};
  function save(){write('docs/project-state.json',state);write(state.candidate?.acceptance||'docs/acceptance/candidate.json',receipt);}
  save();
  return {root,write,hash,state,receipt,base,candidate,save};
}
function using(category, targets, fn) {
  const f=fixture(category,targets);
  try { return fn(f); } finally { const parent=path.resolve(os.tmpdir()), p=path.resolve(f.root); assert.equal(path.dirname(p),parent); assert(path.basename(p).startsWith('ark-workflow-test-')); fs.rmSync(p,{recursive:true,force:true}); }
}
test('synthetic frozen candidate passes package and deployment capsule round trip',()=>using('docs',['cloud'],f=>{
  assert.equal(wf.check({root:f.root}).visualAcceptanceEstablished,false);
  assert.equal(wf.gate({root:f.root,phase:'package'}).passed,true);
  const out=path.join(f.root,'capsule'); assert.equal(wf.exportDeployment({root:f.root,out}).passed,true);
  assert.equal(wf.verifyDeploymentBundle({game:path.join(f.root,'candidate-game'),bundle:out}).passed,true);
  fs.appendFileSync(path.join(out,'reports/case-0.json'),'tamper');
  assert.throws(()=>wf.verifyDeploymentBundle({game:path.join(f.root,'candidate-game'),bundle:out}),/capsule (size|SHA) mismatch/i);
}));
test('clean checkout metadata check does not imply local evidence exists',()=>using('docs',['cloud'],f=>{
  fs.unlinkSync(path.join(f.root,f.receipt.cases[0].evidence[0].path));
  assert.equal(wf.check({root:f.root}).passed,true);
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}));
}));
test('legacy baseline alone cannot approve a new release',()=>using('docs',['cloud'],f=>{
  f.state.candidate=null; f.save(); assert.equal(wf.check({root:f.root}).passed,true);
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/No frozen candidate/);
}));

test('tracked workflow-only receipt survives missing raw reports and detects changed checked tools',()=>using('docs',['cloud'],f=>{
  const name='docs/acceptance/workflow-only.json';
  f.write(name,{schema:1,kind:'workflow-only',taskId:f.state.task.id,passed:true,checks:[{name:'synthetic workflow check',passed:true}],subjects:{'AGENTS.md':f.hash('AGENTS.md')},evidence:[{path:'reports/unavailable-original.json',sha256:'b'.repeat(64)}]});
  f.state.task.validation={path:name,sha256:f.hash(name)};f.save();
  assert.equal(wf.check({root:f.root}).passed,true);
  f.write('AGENTS.md','changed checked tool');
  assert.throws(()=>wf.check({root:f.root}),/Workflow source changed since validation/);
}));
test('different current directory still resumes the requested repository',()=>using('docs',['cloud'],f=>{
  const script=`const w=require(${JSON.stringify(path.resolve(__dirname,'../workflow.cjs'))});process.stdout.write(JSON.stringify(w.resume({root:process.argv[1]})))`;
  const p=spawnSync(process.execPath,['-e',script,f.root],{cwd:os.tmpdir(),encoding:'utf8'});
  assert.equal(p.status,0,p.stderr); assert.equal(JSON.parse(p.stdout).repository,fs.realpathSync.native(f.root));
}));
test('copied checker resumes a separate clean checkout from another working directory',()=>using('docs',['cloud'],f=>{
  const copy=path.join(f.root,'portable-checkout'); fs.mkdirSync(copy);
  for(const entry of ['AGENTS.md','docs','game','candidate-game']) fs.cpSync(path.join(f.root,entry),path.join(copy,entry),{recursive:true});
  fs.mkdirSync(path.join(copy,'tools')); fs.copyFileSync(path.resolve(__dirname,'../workflow.cjs'),path.join(copy,'tools/workflow.cjs'));
  for(const command of ['resume','check']){
    const p=spawnSync(process.execPath,[path.join(copy,'tools/workflow.cjs'),command],{cwd:os.tmpdir(),encoding:'utf8'});
    assert.equal(p.status,0,p.stderr); const result=JSON.parse(p.stdout); assert.equal(result.passed,true); assert.equal(result.visualAcceptanceEstablished,false);
    if(command==='resume') assert.equal(result.repository,fs.realpathSync.native(copy));
  }
  const gate=spawnSync(process.execPath,[path.join(copy,'tools/workflow.cjs'),'gate','--phase=package'],{cwd:os.tmpdir(),encoding:'utf8'});
  assert.notEqual(gate.status,0,'A checkout without ignored reports must not pass the release gate'); assert.match(gate.stderr,/ENOENT|no such file/i);
}));
test('missing matrix cell, stale fingerprint and evidence mutations are rejected',()=>using('avatar',['cloud'],f=>{
  const original=structuredClone(f.receipt);
  f.receipt.cases.pop(); f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/Missing required case/);
  Object.assign(f.receipt,structuredClone(original)); f.receipt.fingerprint.runtimeSHA256='0'.repeat(64); f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/fingerprint/i);
  Object.assign(f.receipt,structuredClone(original)); f.receipt.cases[0].evidence[0].kind='report'; f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/actual image/);
  Object.assign(f.receipt,structuredClone(original)); f.receipt.cases[0].evidence[0].sha256='0'.repeat(64); f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/Evidence SHA mismatch/);
  Object.assign(f.receipt,structuredClone(original)); f.receipt.cases[0].evidence[0].runtimeSHA256=f.base.fp.runtimeSHA256; f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/equivalence/i);
}));
test('simulated mobile cannot substitute for physical device acceptance',()=>using('performance',['cloud'],f=>{
  const row=f.receipt.cases.find(x=>x.id.includes('/android-physical/')); row.environment.device='mobile-simulated'; f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/Evidence device differs/);
}));
test('native delivery checks real package bytes, proof runtime, signature and upgrade continuity',()=>using('docs',['pc','android'],f=>{
  for(const platform of ['pc','android']){
    const file=`reports/${platform}.pkg`; f.write(file,`synthetic ${platform} package`); const sha=f.hash(file);
    const proof=platform==='pc'?{version:f.candidate.version,passed:true,fingerprint:f.candidate.fp,runtimeSHA256:f.candidate.fp.runtimeSHA256,zip:{sha256:sha},checks:{actualExeExtraction:true,allExtractedAssetHashes:true}}:{version:f.candidate.version,passed:true,fingerprint:f.candidate.fp,runtimeSHA256:f.candidate.fp.runtimeSHA256,sha256:sha,verification:{signatureVerified:true},upgradeContinuityVerified:true,signerSHA256:'a'.repeat(64)};
    const pf=`reports/${platform}-proof.json`; f.write(pf,proof); f.state.candidate.artifacts.push({platform,path:file,bytes:fs.statSync(path.join(f.root,file)).size,sha256:sha,proof:{path:pf,sha256:f.hash(pf)}});
  }
  f.save(); assert.equal(wf.gate({root:f.root,phase:'deliver'}).passed,true);
  const pc=f.state.candidate.artifacts[0],original=fs.readFileSync(path.join(f.root,pc.proof.path));
  const bad=JSON.parse(original); bad.runtimeSHA256='0'.repeat(64); f.write(pc.proof.path,bad); pc.proof.sha256=f.hash(pc.proof.path); f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'deliver'}),/another runtime/);
  const stale=JSON.parse(original); stale.fingerprint.configSHA256='0'.repeat(64); f.write(pc.proof.path,stale); pc.proof.sha256=f.hash(pc.proof.path); f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'deliver'}),/configSHA256/);
  stale.fingerprint=structuredClone(f.candidate.fp); stale.fingerprint.manifestSHA256='0'.repeat(64); f.write(pc.proof.path,stale); pc.proof.sha256=f.hash(pc.proof.path); f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'deliver'}),/manifestSHA256/);
  f.write(pc.proof.path,original.toString()); pc.proof.sha256=f.hash(pc.proof.path); f.save();
  fs.appendFileSync(path.join(f.root,pc.path),'tampered');
  assert.throws(()=>wf.gate({root:f.root,phase:'deliver'}),/Package (size|SHA) mismatch/);
}));
test('unverified requirements and changed governance rules cannot be approved',()=>using('docs',['cloud'],f=>{
  f.state.task.requirements[0].status='pending'; f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/not verified/);
  f.state.task.requirements[0].status='verified'; f.save(); f.write('docs/operator-presentation.md','changed');
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/predates current rules/);
}));
test('approval binds metadata to the actual inventory, runtime and map',()=>using('docs',['cloud'],f=>{
  f.write('candidate-game/lan-core.cjs','changed source');
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/Source (byte|SHA) mismatch/);
}));
test('frozen candidate rejects unlisted files and deploy cannot filter a platform',()=>using('docs',['cloud'],f=>{
  assert.throws(()=>wf.gate({root:f.root,phase:'deploy',platform:'cloud'}),/platform/i);
  f.write('candidate-game/unexpected.js','unlisted content');
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/unlisted|unexpected|unmanifested/i);
}));
test('CLI rejects unknown and duplicate flags',()=>using('docs',['cloud'],f=>{
  const checker=path.resolve(__dirname,'../workflow.cjs');
  for(const args of [['gate','--phase=package','--unknown=x'],['gate','--phase=package','--phase=deploy']]){
    const p=spawnSync(process.execPath,[checker,...args],{cwd:f.root,encoding:'utf8'}); assert.notEqual(p.status,0); assert.match(p.stderr,/Unknown workflow option|Duplicate workflow option/);
  }
}));
test('source build copies a portable workflow and native files in a tiny synthetic tree',()=>using('docs',['cloud'],f=>{
  const tiny=path.join(f.root,'tiny-build'); fs.mkdirSync(path.join(tiny,'tools'),{recursive:true});
  fs.copyFileSync(path.resolve(__dirname,'../build.cjs'),path.join(tiny,'tools/build.cjs'));
  fs.copyFileSync(path.resolve(__dirname,'../workflow.cjs'),path.join(tiny,'tools/workflow.cjs'));
  fs.writeFileSync(path.join(tiny,'tools/check.cjs'),'exports.check=()=>true;');
  for(const dir of ['game','docs','native']){fs.mkdirSync(path.join(tiny,dir),{recursive:true});fs.writeFileSync(path.join(tiny,dir,'fixture.txt'),'synthetic');}
  for(const name of ['AGENTS.md','package.json','README.md','CHANGELOG.md','.gitignore','.gitattributes'])fs.writeFileSync(path.join(tiny,name),'synthetic');
  fs.writeFileSync(path.join(tiny,'package.json'),'{}');
  const p=spawnSync(process.execPath,[path.join(tiny,'tools/build.cjs')],{cwd:os.tmpdir(),encoding:'utf8'});assert.equal(p.status,0,p.stderr);
  for(const name of ['AGENTS.md','docs/fixture.txt','native/fixture.txt','game/fixture.txt','tools/workflow.cjs'])assert(fs.existsSync(path.join(tiny,'dist',name)),name);
}));
test('release gate rejects missing task authorization',()=>using('docs',['cloud'],f=>{
  f.state.task.authorized=false; f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/authoriz/i);
}));
test('report payload cannot disguise a previous runtime with a new receipt binding',()=>using('docs',['cloud'],f=>{
  const e=f.receipt.cases[0].evidence[0]; f.write(e.path,{passed:true,runtimeSHA256:f.base.fp.runtimeSHA256}); e.sha256=f.hash(e.path); f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/runtime/i);
}));
test('reused evidence requires its component to exist in the old source inventory',()=>using('docs',['cloud'],f=>{
  const row=f.receipt.cases[0], e=row.evidence[0]; e.runtimeSHA256=f.base.fp.runtimeSHA256;
  f.write(e.path,{passed:true,runtimeSHA256:f.base.fp.runtimeSHA256}); e.sha256=f.hash(e.path);
  f.write('reports/unrelated-component.bin','not present in either release'); const h=f.hash('reports/unrelated-component.bin');
  f.write('reports/equivalence.json',{passed:true,sourceRuntimeSHA256:f.base.fp.runtimeSHA256,targetRuntimeSHA256:f.candidate.fp.runtimeSHA256,components:[{path:'reports/unrelated-component.bin',sourceSHA256:h,targetSHA256:h}]});
  row.reuse={scope:'synthetic test',sourceFingerprint:f.base.fp,sourceReceipt:{path:f.base.source,sha256:f.hash(f.base.source)},sourceInventory:{path:f.base.inventory,sha256:f.hash(f.base.inventory)},finalRuntimeSHA256:f.candidate.fp.runtimeSHA256,components:[{path:'reports/unrelated-component.bin',sha256:h,sourceSHA256:h}],equivalence:{path:'reports/equivalence.json',sha256:f.hash('reports/equivalence.json')}};
  f.save(); assert.throws(()=>wf.gate({root:f.root,phase:'package'}),/component|inventory|source/i);
}));
test('exactly identical indexed component permits properly proven historical evidence reuse',()=>using('docs',['cloud'],f=>{
  const row=f.receipt.cases[0], e=row.evidence[0], component='game/lan-server.cjs', h=f.hash(component);
  assert.equal(h,f.hash('candidate-game/lan-server.cjs'));
  e.runtimeSHA256=f.base.fp.runtimeSHA256; f.write(e.path,{passed:true,runtimeSHA256:f.base.fp.runtimeSHA256}); e.sha256=f.hash(e.path);
  const equivalence={passed:true,sourceRuntimeSHA256:f.base.fp.runtimeSHA256,targetRuntimeSHA256:f.candidate.fp.runtimeSHA256,components:[{path:component,sourceSHA256:h,targetSHA256:h}]};
  f.write('reports/equivalence.json',equivalence);
  row.reuse={scope:'synthetic identical server component',sourceFingerprint:f.base.fp,sourceReceipt:{path:f.base.source,sha256:f.hash(f.base.source)},sourceInventory:{path:f.base.inventory,sha256:f.hash(f.base.inventory)},finalRuntimeSHA256:f.candidate.fp.runtimeSHA256,components:[{path:component,sha256:h,sourceSHA256:h}],equivalence:{path:'reports/equivalence.json',sha256:f.hash('reports/equivalence.json')}};
  f.save(); assert.equal(wf.gate({root:f.root,phase:'package'}).passed,true);
  equivalence.components[0].targetSHA256='0'.repeat(64);f.write('reports/equivalence.json',equivalence);row.reuse.equivalence.sha256=f.hash('reports/equivalence.json');f.save();
  assert.throws(()=>wf.gate({root:f.root,phase:'package'}));
}));
