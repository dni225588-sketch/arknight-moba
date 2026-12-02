'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const {root, stateFile, read, save, json, hash, frozen} = require('./release-skadi210.cjs');

const id = 'RELEASE-212', version = '2.0.12', build = 'ark-moba-release-212';
const game = '.local/release212/game', reports = 'reports/release212';
const source = 'docs/releases/2.0.12-source.json', inventory = 'docs/releases/2.0.12-files.json';
const acceptance = 'docs/acceptance/2.0.12.json';
const base = {
  version, source:'docs/releases/EQUIP-212-source.json', inventory:'docs/releases/EQUIP-212-files.json',
  sourceSHA256:'c1c4194102322c3860cb5815c94390b2d8cfd4ebde77a6d8757a3c57adf16fd2',
  inventorySHA256:'cc1ee4cdaf42c1d1538ddedcd4b972e8753329c4d8b0bf81bc646304bfff3829'
};

function begin() {
  const state = read(stateFile);
  if (state.task.id === id) return;
  assert.equal(state.task.status, 'complete');
  assert.equal(state.task.id, 'EQUIP-212');
  assert.equal(state.candidate.sourceSHA256, base.sourceSHA256);
  assert.equal(state.latestNativeDelivery.sourceSHA256, read(base.source).baseSourceSHA256);
  assert.equal(state.latestNativeDelivery.version, '2.0.11');
  W.context(root, base);
  const old = state.task;
  state.taskHistory.push(old);
  state.localPreviewHistory.push(state.candidate);
  const additions = [
    {id:id+'-PACK', category:'platform', targets:['pc','android'], phase:'deliver', text:'打包并核验 2.0.12 电脑、安卓正式版，保持原有命名、正式签名和升级连续性。'},
    {id:id+'-CLEAN', category:'docs', targets:['old-build-cleanup'], phase:'deliver', text:'交付验证后，清理确认不再需要的旧版本安装包，并记录实际清理数量及字节。'}
  ];
  state.task = {
    id, kind:'native-release', authorized:true, stage:'prepare', status:'in_progress',
    authorizationSource:'用户要求打包新版本并删除不需要的老版包。',
    summary:'主动装备双端栏位、视听表现和手机普攻按钮对齐的 2.0.12 正式交付，以及旧包清理。',
    sourceBaseline:base.source, sourceSHA256:base.sourceSHA256,
    requirements:[...old.requirements,...additions].map(r=>({...r,status:'pending'})),
    affected:[...old.affected,...additions.map(({category,targets})=>({category,targets}))],
    remaining:['核验正式候选的装备规则、双端画面与声音','核验并交付双端安装包','核实旧包清理'],
    nextAction:'冻结正式候选，并用正式运行文件检查装备及原生打包来源。'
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
  const capability='equip212-v1-'+m.coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const rebrand=(text,b,c)=>change(change(text,m.build,build,b),m.capability,capability,c);
  const runtimeText=rebrand(get('assets/'+m.runtime),4,5);
  new vm.Script(runtimeText);
  const {bodyStart,bodyEnd}=browserCoreRange(runtimeText);
  assert.equal(W.sha(runtimeText.slice(bodyStart,bodyEnd)),m.embeddedCoreSHA256);
  const runtimeSHA256=W.sha(runtimeText),runtime='equip212-'+runtimeSHA256.slice(0,16)+'.js';
  const bootstrapText=change(get('assets/'+m.bootstrap),m.runtime,runtime,1);
  const bootstrap='release212-bootstrap-'+W.sha(bootstrapText).slice(0,16)+'.js';
  const server=rebrand(get('lan-server.cjs'),1,1);
  new vm.Script(server);
  let html=change(get('moba_single.html'),version+' 预览版</title>',version+'</title>',1);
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
    sourceBuildInputs:{...m.sourceBuildInputs,'tools/release-equip212.cjs':hash(__filename)},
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
    embeddedCoreUnchanged:true,embeddedCoreSHA256:m.embeddedCoreSHA256,equipmentLayerHashes:Object.fromEntries(Object.entries(m.sourceBuildInputs).filter(([n])=>n.startsWith('art-source/equip212/')))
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
