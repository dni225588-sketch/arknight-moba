'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {root, read, save, json, hash, frozen, stateFile} = require('./release-skadi210.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');

const version = '2.0.11';
const id = 'RAY-211';
const build = 'ark-moba-release-211';
const game = '.local/ray211/game';
const source = 'docs/releases/2.0.11-source.json';
const inventory = 'docs/releases/2.0.11-files.json';
const acceptance = 'docs/acceptance/2.0.11.json';
const reports = 'reports/ray211';
const patchFile = 'art-source/ray211/rank-hud.cjs';
const base = {
  version:'2.0.10', source:'docs/releases/2.0.10-source.json', inventory:'docs/releases/2.0.10-files.json',
  sourceSHA256:'ad303544d2a4682fc8326d10d09735fc084b342171ae362034ff69bd69826863',
  inventorySHA256:'d090614b8c005aa142b73e2514f2128ea224dd52d90b86254e060eeb07be841f'
};

function begin() {
  const s = read(stateFile);
  if (s.task.id === id) return;
  assert.equal(s.latestNativeDelivery.sourceSHA256, base.sourceSHA256);
  assert.equal(s.candidate.sourceSHA256, base.sourceSHA256);
  assert.equal(s.task.stage, 'delivered');
  W.context(root, base);
  const specs = [
    ['rules',['ray'],'实测莱伊 Q 正常召回的五级基础冷却，并验证离线与服务端战斗规则及非法输入。'],
    ['ui-layout',['ray-q'],'正常开局核对莱伊 Q 未学习及各级详情。核对电脑、触控和三个主题的显示与输入。'],
    ['platform',['pc','android'],'按原命名交付新版 Windows 和 Android；核对实际安装内容、正式签名和升级连续性。','deliver'],
    ['docs',['old-build-cleanup'],'清理已确认的旧交付物和可再生成中间文件，记录删除范围、空间和保留项。','deliver']
  ];
  s.taskHistory.push(s.task);
  (s.formalCandidateHistory ??= []).push(s.candidate);
  s.candidate = null;
  const requirements = specs.map(([category,targets,text,phase],i) => ({
    id:id+'-R'+(i+1), category,targets,text,status:'pending',...(phase?{phase}:{})
  }));
  s.task = {id,kind:'native-release',stage:'prepare',status:'in_progress',authorized:true,
    authorizationSource:'用户要求修复并打包新版本，同时清理老版本。',
    summary:'莱伊 Q 冷却详情、2.0.11 正式包与旧版本清理。',sourceBaseline:base.source,sourceSHA256:base.sourceSHA256,
    requirements,affected:specs.map(([category,targets])=>({category,targets})),
    remaining:['冻结修复并验证实际冷却及界面','双端打包与成品验证','清理旧版并核实空间'],
    nextAction:'从 2.0.10 正式维护源制作候选。'};
  s.nextAction=s.task.nextAction;
  s.updatedAt=new Date().toISOString();
  save(stateFile,s);
}

function replaceExact(text, from, to, count) {
  assert.equal(text.split(from).length-1,count,'Anchor count changed: '+from);
  return text.replaceAll(from,to);
}

function assemble() {
  const s=read(stateFile);
  assert.equal(s.task.id,id);
  const parent=W.context(root,base), m=parent.meta;
  W.verifyGame(path.resolve(m.game),parent,{full:true});
  for(const [file,sha] of Object.entries(m.sourceBuildInputs)) assert.equal(hash(file),sha,file);
  const get=file=>fs.readFileSync(path.join(m.game,file),'utf8');
  const bump=(content,versionCount,buildCount)=>replaceExact(replaceExact(content,base.version,version,versionCount),m.build,build,buildCount);
  const config=bump(get('lan-config.json'),1,1);
  const configSHA256=W.sha(config);
  const capability='skadi210-v1-'+m.coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const original=replaceExact(bump(get('assets/'+m.runtime),1,4),m.capability,capability,5);
  const patch=require(path.join(root,patchFile));
  const rt=patch.patchRuntime(original);
  assert.equal(patch.stripRuntime(rt),original,'Patch must only alter its own tooltip');
  const core=browserCoreRange(rt);
  assert.equal(W.sha(rt.slice(core.bodyStart,core.bodyEnd)),m.embeddedCoreSHA256);
  new vm.Script(rt);
  const runtimeSHA256=W.sha(rt), runtime='ray211-'+runtimeSHA256.slice(0,16)+'.js';
  const boot=replaceExact(get('assets/'+m.bootstrap),m.runtime,runtime,1);
  const bootstrap='release211-bootstrap-'+W.sha(boot).slice(0,16)+'.js';
  let html=replaceExact(get('moba_single.html'),base.version,version,3);
  html=replaceExact(html,m.releaseId,id,1).replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap);
  const server=replaceExact(bump(get('lan-server.cjs'),0,1),m.capability,capability,1);
  new vm.Script(server);
  const manifest=JSON.parse(get('assets-manifest.json')), files={...parent.inventory.files};
  const changed=new Map([['lan-config.json',config],['lan-server.cjs',server],['moba_single.html',html]]);
  const info=bytes=>({bytes:Buffer.byteLength(bytes),sha256:W.sha(bytes)});
  for (const [previous,name,bytes] of [[m.runtime,runtime,rt],[m.bootstrap,bootstrap,boot]]) {
    manifest[name]={mime:manifest[previous].mime,...info(bytes)};
    delete manifest[previous]; delete files['assets/'+previous];
    changed.set('assets/'+name,bytes);
  }
  changed.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});
  for(const [name,bytes] of changed) { files[name]=info(bytes); frozen(path.join(game,name),bytes); }
  for(const name of Object.keys(files)) {
    const target=path.join(game,name);
    if(!changed.has(name)&&!fs.existsSync(target)) fs.linkSync(path.join(m.game,name),target);
  }
  frozen(inventory,json({schema:1,version,runtimeSHA256,files}));
  const sourceBuildInputs={...m.sourceBuildInputs,[patchFile]:hash(patchFile),'tools/release-ray211.cjs':hash(__filename)};
  const meta={...m,version,build,game,runtime,runtimeSHA256,bootstrap,configSHA256,capability,releaseId:id,
    createdAt:fs.existsSync(source)?read(source).createdAt:new Date().toISOString(),newOperators:[],
    roots:Object.fromEntries(Object.keys(m.roots).map(k=>[k,files[k]])),assetBytes:Object.values(manifest).reduce((total,e)=>total+e.bytes,0),
    baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,
    layers:[...m.layers,{name:patchFile,sha256:sourceBuildInputs[patchFile]}],sourceBuildInputs,
    fileInventorySHA256:hash(inventory),inherited:{...base,fingerprint:parent.fp}};
  frozen(source,json(meta));
  const candidate={version,baseVersion:s.baseline.version,previousFormal:base.source,source,sourceSHA256:hash(source),inventory,
    inventorySHA256:hash(inventory),game,acceptance,status:'frozen',targets:['pc','android'],preview:false,formalRelease:true,
    reviewRequired:false,userReviewed:false,artifacts:[]};
  const ctx=W.context(root,candidate);
  W.verifyGame(path.resolve(game),ctx,{full:true});
  candidate.fingerprint=ctx.fp;
  if (!s.candidate) {
    const scope=s.task.affected.map(item=>({...item,requirements:s.task.requirements.filter(r=>r.category===item.category).map(r=>r.id)}));
    const cases=W.requiredCases(scope,read(s.rules.templates)).map(row=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
    frozen(acceptance,json({schema:1,id,version,status:'draft',rules:W.rulesFP(root,s),fingerprint:ctx.fp,scope,cases,limitations:[]}));
    s.candidate=candidate;s.task.stage='acceptance';s.updatedAt=new Date().toISOString();save(stateFile,s);
  } else assert.equal(s.candidate.sourceSHA256,candidate.sourceSHA256);
  fs.mkdirSync(reports,{recursive:true});
  save(reports+'/assembly.json',{passed:true,version,build,runtimeSHA256,fingerprint:ctx.fp,
    files:Object.keys(files).length,sourceSHA256:hash(source),serverCoreUnchanged:meta.coreSHA256===m.coreSHA256,
    embeddedCoreSHA256:m.embeddedCoreSHA256,patchReversedExactly:true});
  console.log(game,runtime);
}

module.exports={root,id,version,build,game,source,inventory,acceptance,reports,base,stateFile,read,save,hash,json,frozen};
if (require.main===module) {
  if (process.argv[2]==='begin') begin();
  else if (process.argv[2]==='assemble') assemble();
  else throw Error('Expected begin or assemble');
}
