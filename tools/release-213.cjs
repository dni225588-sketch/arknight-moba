'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const {root, stateFile, read, save, json, hash, frozen} = require('./release-skadi210.cjs');

const id = 'RELEASE-213', version = '2.0.13', build = 'ark-moba-release-213';
const game = '.local/release213/game', reports = 'reports/release213';
const source = 'docs/releases/2.0.13-source.json', inventory = 'docs/releases/2.0.13-files.json';
const acceptance = 'docs/acceptance/2.0.13.json';
const base = {
  version, source:'docs/releases/WARM-214-source.json', inventory:'docs/releases/WARM-214-files.json',
  sourceSHA256:'f154e1127a9f070d233c62fc64e051b83841a677339500b5470c63eb2ce3a470',
  inventorySHA256:'c6a108d8eeaebc5c6d6a28dc72ce47dca7530b13deedecb4e40463f75925634a'
};

function begin() {
  const state = read(stateFile);
  if (state.task.id === id) return;
  assert.equal(state.task.status, 'complete');
  assert.equal(state.task.id, 'WARM-214');
  assert.equal(state.candidate.sourceSHA256, base.sourceSHA256);
  const tested = W.context(root, base);
  const wall = read(tested.meta.baseSource);
  assert.equal(wall.baseSourceSHA256,state.latestNativeDelivery.sourceSHA256);
  assert.equal(state.latestNativeDelivery.version,'2.0.12');
  const old = state.task;
  const landing = state.taskHistory.find(r=>r.id==='WALL-213');
  assert.equal(landing.status,'complete');
  state.taskHistory.push(old);
  state.localPreviewHistory.push(state.candidate);
  const pack = {id:id+'-PACK', category:'platform', targets:['pc','android'], phase:'deliver',
    text:'交付可启动的 2.0.13 电脑正式包、保持原签名升级连续性的安卓正式包和完整源码，逐项核对交付哈希。'};
  state.task = {
    id, kind:'native-release', authorized:true, stage:'prepare', status:'in_progress',
    authorizationSource:'用户要求更新正式版并同步更新 GitHub。',
    summary:'发布包含墙体碰撞、电脑离线首次特效与地图卡顿修复的 2.0.13 正式版，向项目 GitHub 同步正式源。',
    sourceBaseline:base.source, sourceSHA256:base.sourceSHA256,
    requirements:[...landing.requirements,...old.requirements,pack].map(r=>({...r,status:'pending'})),
    affected:[...landing.affected,...old.affected,{category:pack.category,targets:pack.targets}],
    publication:{id:id+'-GITHUB',status:'pending',text:'向项目原 GitHub 仓库提交并核验 2.0.13 的远端提交及正式版本信息。'},
    remaining:['正式源规则及 PC 实际帧时间验收','核验并交付双端安装包及完整源码','同步并核对 GitHub'],
    nextAction:'冻结正式身份，验证墙体规则和性能，并核对原生打包输入。'
  };
  state.candidate = null;
  state.nextAction = state.task.nextAction;
  state.updatedAt = new Date().toISOString();
  save(stateFile,state);
}

// A replacement is only valid when the old value appears the expected number
// of times and restoring the new value reproduces every byte of the input.
function change(text, from, to, count) {
  assert(!text.includes(to), 'Formal identity already present: '+to);
  assert.equal(text.split(from).length-1, count, 'Identity occurrence count: '+from);
  const next=text.replaceAll(from,to);
  assert.equal(next.replaceAll(to,from),text,'Irreversible identity change');
  return next;
}
function assemble(){
  const state=read(stateFile);
  assert.equal(state.task.id,id);
  const parent=W.context(root,base),m=parent.meta;
  W.verifyGame(path.resolve(m.game),parent,{full:true});
  for(const [name,digest] of Object.entries(m.sourceBuildInputs)) assert.equal(hash(name),digest,name);
  const get=n=>fs.readFileSync(path.join(m.game,n),'utf8');
  const cfg=change(get('lan-config.json'),m.build,build,1), configSHA256=W.sha(cfg);
  const capability='wall213-v1-'+m.coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const rebrand=(text,b,c)=>change(change(text,m.build,build,b),m.capability,capability,c);
  const runtimeText=rebrand(get('assets/'+m.runtime),4,5);
  new vm.Script(runtimeText);
  const {bodyStart,bodyEnd}=browserCoreRange(runtimeText);
  assert.equal(W.sha(runtimeText.slice(bodyStart,bodyEnd)),m.embeddedCoreSHA256);
  const runtimeSHA256=W.sha(runtimeText),runtime='release213-'+runtimeSHA256.slice(0,16)+'.js';
  const bootstrapText=change(get('assets/'+m.bootstrap),m.runtime,runtime,1);
  const bootstrap='release213-bootstrap-'+W.sha(bootstrapText).slice(0,16)+'.js';
  const server=rebrand(get('lan-server.cjs'),1,1);
  new vm.Script(server);
  let html=change(get('moba_single.html'),version+' 性能修复预览版</title>',version+'</title>',1);
  html=change(html,'name="ark-preview-id" content="'+m.previewId+'"','name="ark-release-id" content="'+id+'"',1);
  html=change(change(html,m.runtime,runtime,1),m.bootstrap,bootstrap,1);

  const manifest=JSON.parse(get('assets-manifest.json')), files={...parent.inventory.files};
  const data=new Map([['moba_single.html',html],['lan-config.json',cfg],['lan-server.cjs',server]]);
  const info=bytes=>({bytes:Buffer.byteLength(bytes),sha256:W.sha(bytes)});
  for(const [old,name,content] of [[m.runtime,runtime,runtimeText],[m.bootstrap,bootstrap,bootstrapText]]){
    const mime=manifest[old].mime;
    delete manifest[old];delete files['assets/'+old];
    manifest[name]={mime,...info(content)};data.set('assets/'+name,content);
  }
  data.set('assets-manifest.json', JSON.stringify(manifest)+'\n');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});
  for(const [name,content] of data){files[name]=info(content);frozen(path.join(game,name),content);}
  for(const name of Object.keys(files)) if(!data.has(name)&&!fs.existsSync(path.join(game,name))) fs.linkSync(path.join(m.game,name),path.join(game,name));
  frozen(inventory,json({schema:1,version,runtimeSHA256,files}));
  const meta={
    ...m,createdAt:fs.existsSync(source)?read(source).createdAt:new Date().toISOString(),
    build,game,runtime,runtimeSHA256,configSHA256,capability,bootstrap,
    preview:false,formalRelease:true,releaseId:id,assetBytes:Object.values(manifest).reduce((sum,item)=>sum+item.bytes,0),
    roots:Object.fromEntries(Object.keys(m.roots).map(n=>[n,files[n]])),
    sourceBuildInputs:{...m.sourceBuildInputs,'tools/release-213.cjs':hash(__filename)},
    baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,
    fileInventorySHA256:hash(inventory),inherited:{...base,fingerprint:parent.fp}
  };
  delete meta.previewId;
  frozen(source,json(meta));
  const candidate={version,baseVersion:state.baseline.version,previousFormal:state.latestNativeDelivery.source,
    source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory),game,acceptance,status:'frozen',
    targets:['pc','android'],preview:false,formalRelease:true,reviewRequired:false,userReviewed:false,artifacts:[]};
  const ctx=W.context(root,candidate);
  W.verifyGame(path.resolve(game),ctx,{full:true});
  candidate.fingerprint=ctx.fp;
  fs.mkdirSync(reports,{recursive:true});
  save(reports+'/assembly.json',{
    passed:true,version,build,sourceSHA256:candidate.sourceSHA256,runtimeSHA256,fingerprint:ctx.fp,
    parent:base,parentFingerprint:parent.fp,files:Object.keys(files).length,
    replacedPaths:[...data.keys()],unchangedFiles:Object.keys(files).length-data.size,
    identityReversible:true,serverCoreUnchanged:hash(path.join(game,'lan-core.cjs'))===m.coreSHA256,
    embeddedCoreUnchanged:true,embeddedCoreSHA256:m.embeddedCoreSHA256,maintenanceLayers:Object.fromEntries(Object.entries(m.sourceBuildInputs).filter(([n])=>n.startsWith('art-source/warm214/')||n.startsWith('art-source/wall213/')))
  });
  if(state.candidate){
    assert.equal(state.candidate.sourceSHA256,candidate.sourceSHA256);
    return;
  }
  const scope = state.task.affected.map(row=>({...row,requirements:state.task.requirements.filter(r=>r.category===row.category).map(r=>r.id)}));
  const cases=W.requiredCases(scope,read(state.rules.templates)).map(row=>({...row,status:'not_run',environment:{device:row.device},evidence:[]}));
  frozen(acceptance,json({schema:1,id,version,status:'draft',rules:W.rulesFP(root,state),fingerprint:ctx.fp,scope,cases,limitations:[]}));
  state.candidate=candidate;state.task.stage='acceptance';state.updatedAt=new Date().toISOString();save(stateFile,state);
  console.log(game,runtime,candidate.sourceSHA256);
}
module.exports={root,id,version,build,game,source,inventory,acceptance,reports,base,stateFile,read,save,hash,json,frozen};
if(require.main===module){
  if(process.argv[2]==='begin')begin();
  else if(process.argv[2]==='assemble')assemble();
  else throw Error('Use begin or assemble');
}
