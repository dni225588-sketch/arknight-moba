'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const {root, stateFile, read, save, hash, json, frozen} = require('./release-skadi210.cjs');

const id = 'WARM-214';
const version = '2.0.13';
const base = {
  version, source:'docs/releases/WALL-213-source.json', sourceSHA256:'6833e3cc104e8b8a3431557f865f5ba63c1a5d18b44ddfe072c364d49764df80',
  inventory:'docs/releases/WALL-213-files.json', inventorySHA256:'ddf988994dbdc6e5e6a5515438204a2ba9e75de78aea184915db7aca57c51999'
};
const game = '.local/warm214/game', reports = 'reports/engine-fix214';
const source = 'docs/releases/WARM-214-source.json', inventory = 'docs/releases/WARM-214-files.json';
const acceptance = 'docs/acceptance/WARM-214.json';
const layerDir = 'art-source/warm214';
const scope = {category:'pc-performance',targets:['first-use-effects']};

function begin() {
  const state = read(stateFile);
  if (state.task.id === id) return;
  W.context(root,base);
  assert.equal(state.task.id,'WALL-213'); assert.equal(state.task.status,'complete');
  assert.equal(state.candidate?.sourceSHA256,base.sourceSHA256);
  state.taskHistory.push(state.task);
  state.localPreviewHistory.push(state.candidate);
  state.candidate = null;
  state.task = {
    id, kind:'performance', stage:'implementation', status:'in_progress', authorized:true,
    authorizationSource:'用户要求先修当前引擎。现有同机硬件测试在离线 5v5 复现约 22 秒的首次特效尖峰。',
    summary:'在保留卡墙修复的 2.0.13 本地候选上减少电脑离线对局首次使用特效时的长帧。',
    sourceBaseline:base.source, sourceSHA256:base.sourceSHA256, affected:[scope],
    requirements:[
      {...scope,id:id+'-FIRST-USE',status:'pending',text:'针对实测长帧修复当前渲染引擎；从正常菜单、相同名单与路线验证开局、移动帧时间、首次特效及资源清理。'},
      {...scope,id:id+'-PRESERVE',status:'pending',text:'保留既有技能画面、声音、战斗规则、联机协议和 2.0.13 卡墙修复。'}
    ],
    remaining:['定位触发图形驱动等待的材质并处理首次显示。','对照限定硬件场景，核对首用画面和资源生命周期。'],
    nextAction:'从冻结的 WALL-213 候选组装可逆渲染层，并开展同机帧时间复测。'
  };
  state.nextAction = state.task.nextAction;
  state.updatedAt = new Date().toISOString();
  save(stateFile,state);
}

// The only mutable tree is this task's isolated candidate. Replace whole files so a
// previous working build, including any accidentally shared hardlink, stays isolated.
function writeChanged(file, data) {
  const bytes = Buffer.from(data);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(bytes)) return;
  const staging = file+'.'+process.pid+'.tmp';
  fs.writeFileSync(staging,bytes,{flag:'wx'});
  try { fs.renameSync(staging,file); } finally { if (fs.existsSync(staging)) fs.unlinkSync(staging); }
}

function replaceOnce(text,before,after) {
  assert.equal(text.split(before).length-1,1,'Upstream anchor changed: '+before);
  return text.replace(before,()=>after);
}

function assemble(finalize) {
  const state = read(stateFile);
  assert.equal(state.task.id,id);
  const parent = W.context(root,base), m = parent.meta;
  W.verifyGame(path.resolve(m.game),parent,{full:true});
  for (const [name,digest] of Object.entries(m.sourceBuildInputs)) assert.equal(hash(name),digest,name);
  const inputs = {...m.sourceBuildInputs,'tools/build-warm214.cjs':hash(__filename)};
  const names = fs.readdirSync(layerDir,{recursive:true}).sort()
    .map(file=>layerDir+'/'+file.replaceAll('\\','/')).filter(file=>fs.statSync(file).isFile());
  for (const name of names) inputs[name] = hash(name);
  const patcher = require(path.resolve(layerDir,'patch.cjs'));
  const map = require(path.resolve(layerDir,'map.cjs'));
  const original = name => fs.readFileSync(path.join(m.game,name),'utf8');
  const parentRuntime = original('assets/'+m.runtime);
  const client = map.patch(patcher.patch(parentRuntime));
  assert.notEqual(W.sha(client),m.runtimeSHA256,'Missing client fix');
  assert.equal(patcher.strip(map.strip(client)),parentRuntime,'Unrelated runtime bytes changed');
  const range = browserCoreRange(client);
  assert.equal(W.sha(client.slice(range.bodyStart,range.bodyEnd)),m.embeddedCoreSHA256,'Offline rules changed');
  new vm.Script(client);
  const runtimeSHA256 = W.sha(client), runtime = 'warm214-'+runtimeSHA256.slice(0,16)+'.js';
  const boot = replaceOnce(original('assets/'+m.bootstrap),m.runtime,runtime);
  const bootstrap = 'warm214-bootstrap-'+W.sha(boot).slice(0,16)+'.js';
  let html = replaceOnce(original('moba_single.html'),'name="ark-preview-id" content="'+m.previewId+'"','name="ark-preview-id" content="'+id+'"');
  html = replaceOnce(html,version+' 预览版</title>',version+' 性能修复预览版</title>');
  html = replaceOnce(replaceOnce(html,m.runtime,runtime),m.bootstrap,bootstrap);

  const manifest = JSON.parse(original('assets-manifest.json'));
  const files = {...parent.inventory.files};
  const info = value => ({bytes:Buffer.byteLength(value),sha256:W.sha(value)});
  const changed = new Map([['moba_single.html',html]]);
  for (const [old,name,data] of [[m.runtime,runtime,client],[m.bootstrap,bootstrap,boot]]) {
    manifest[name] = {mime:manifest[old].mime,...info(data)};
    delete manifest[old]; delete files['assets/'+old]; changed.set('assets/'+name,data);
  }
  changed.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  for (const [name,data] of changed) files[name] = info(data);
  const catalog = {schema:1,version,runtimeSHA256,files}, inventoryText = json(catalog);
  const inventoryHash = W.sha(inventoryText);
  for (const file of ['lan-core.cjs','lan-server.cjs','lan-config.json'])
    assert.deepEqual(files[file],m.roots[file],'Unexpected rule/server change: '+file);
  if (fs.existsSync(inventory)) assert.equal(hash(inventory),inventoryHash,'Frozen inventory differs');
  const workingSource = reports+'/working-source.json';
  const previous = fs.existsSync(source) ? read(source) : fs.existsSync(workingSource) ? read(workingSource) : null;
  const sameInputs = previous?.fileInventorySHA256 === inventoryHash && json(previous.sourceBuildInputs) === json(inputs);
  const meta = {
    ...m,game,runtime,runtimeSHA256,bootstrap,previewId:id,
    roots:Object.fromEntries(Object.keys(m.roots).map(name=>[name,files[name]])),
    assets:Object.keys(manifest).length,assetBytes:Object.values(manifest).reduce((sum,row)=>sum+row.bytes,0),fileInventorySHA256:inventoryHash,
    sourceBuildInputs:inputs,layers:[...m.layers,...names.map(name=>({name,sha256:inputs[name]}))],
    baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,
    inherited:{...base,fingerprint:parent.fp},createdAt:sameInputs ? previous.createdAt : new Date().toISOString()
  };
  if (fs.existsSync(source)) assert.equal(hash(source),W.sha(json(meta)),'Frozen source inputs differ');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true}); fs.mkdirSync(reports,{recursive:true});
  for (const [name,data] of changed) writeChanged(path.join(game,name),data);
  for (const name of Object.keys(files)) {
    const target = path.join(game,name);
    if (changed.has(name) || fs.existsSync(target)) continue;
    const parentFile = path.join(m.game,name);
    if (name.startsWith('assets/')) fs.linkSync(parentFile,target);
    else fs.copyFileSync(parentFile,target,fs.constants.COPYFILE_EXCL);
  }
  for (const name of fs.readdirSync(path.join(game,'assets'))) {
    if (!/^warm214-(bootstrap-)?[a-f0-9]{16}\.js$/.test(name) || manifest[name]) continue;
    const old = path.join(game,'assets',name);
    assert.equal(hash(old).slice(0,16),name.slice(-19,-3));
    fs.unlinkSync(old);
  }
  const fp = W.fingerprint(meta);
  W.verifyGame(path.resolve(game),{meta,inventory:catalog,fp},{full:true});
  for (const name of names) assert.equal(hash(name),inputs[name],'Source changed during assembly: '+name);
  writeChanged(workingSource,json(meta));
  writeChanged(reports+'/assembly.json',json({passed:true,game,version,runtime,runtimeSHA256,fingerprint:fp,parent:base,
    exactInverse:true,unchangedEmbeddedCoreSHA256:m.embeddedCoreSHA256,unchangedConfigSHA256:m.configSHA256,
    unchangedServerSHA256:m.roots['lan-server.cjs'].sha256,unchangedCoreSHA256:m.coreSHA256,inventoryCount:Object.keys(files).length}));
  if (finalize) {
    frozen(inventory,inventoryText); frozen(source,json(meta));
    const candidate = {version,baseVersion:state.baseline.version,previousFormal:state.latestNativeDelivery.source,source,sourceSHA256:hash(source),
      inventory,inventorySHA256:hash(inventory),game,acceptance,status:'frozen',targets:['pc'],preview:true,formalRelease:false,
      reviewRequired:false,userReviewed:false,artifacts:[],fingerprint:fp};
    if (state.candidate) assert.equal(state.candidate.sourceSHA256,candidate.sourceSHA256);
    const matrix = [{...scope,requirements:state.task.requirements.map(r=>r.id)}];
    if (!fs.existsSync(acceptance)) save(acceptance,{schema:1,id,version,status:'draft',rules:W.rulesFP(root,state),fingerprint:fp,
      scope:matrix,cases:W.requiredCases(matrix,read(state.rules.templates)).map(row=>({...row,status:'not_run',environment:{device:row.device},evidence:[]})),limitations:[]});
    if (!state.candidate) {
      state.candidate=candidate; state.task.stage='acceptance'; state.updatedAt=new Date().toISOString(); save(stateFile,state);
    }
  }
  console.log(game,runtime,finalize?'frozen':'working');
}

switch (process.argv[2]) {
  case 'begin': begin(); break;
  case 'assemble': assemble(false); break;
  case 'freeze': assemble(true); break;
  default: throw Error('Use begin, assemble or freeze');
}
