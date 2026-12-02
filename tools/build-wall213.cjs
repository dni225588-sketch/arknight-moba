'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {root, stateFile, read, save, hash, json, frozen} = require('./release-skadi210.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');

const id = 'WALL-213';
const version = '2.0.13';
const build = 'ark-moba-wall213-preview';
const base = {version:'2.0.12',source:'docs/releases/2.0.12-source.json',
  sourceSHA256:'7d56689939d34f7d2a6270dabff526ec412c23f6b70ecc6e48530828ad9dc335',
  inventory:'docs/releases/2.0.12-files.json',inventorySHA256:'910d6ae3985015e4d956734f637cfa1e7a4f99ccb35c29c585b1583612504196'};
const game = '.local/wall213/game', reports = 'reports/wall213';
const source = 'docs/releases/WALL-213-source.json', inventory = 'docs/releases/WALL-213-files.json', acceptance = 'docs/acceptance/WALL-213.json';
const layer = 'art-source/wall213/collision.cjs';

function begin() {
  const state = read(stateFile);
  if (state.task.id === id) return;
  W.context(root,base);
  assert.equal(state.latestNativeDelivery.sourceSHA256,base.sourceSHA256);
  assert.equal(state.candidate?.sourceSHA256,base.sourceSHA256);
  assert.equal(state.task.status,'complete');
  state.taskHistory.push(state.task);
  state.formalCandidateHistory.push(state.candidate);
  state.candidate = null;
  const affected = [{category:'rules',targets:['skill-displacement']}];
  state.task = {id,kind:'gameplay-fix',stage:'implementation',status:'in_progress',authorized:true,
    authorizationSource:'用户反馈对墙使用技能会卡进墙内，并附伊内丝训练营截图。',
    summary:'修正位移、影哨与回返的墙体落点判定，验证贴墙后的正常移动。',
    sourceBaseline:base.source,sourceSHA256:base.sourceSHA256,affected,
    requirements:[{...affected[0],id:id+'-LANDING',status:'pending',
      text:'技能或装备位移后落在当前地图可行走的位置；保留原有合法穿薄墙、开放场地距离和技能消耗，核对伊内丝 E 与 R、同源位移及离线与权威内核。'}],
    remaining:['修复并验证碰墙、越薄墙、影哨回返和脱离墙边的移动。'],nextAction:'从正式 2.0.12 创建独立候选。'};
  state.nextAction = state.task.nextAction; state.updatedAt = new Date().toISOString(); save(stateFile,state);
}

function change(text, from, to, count=1) {
  assert.equal(text.split(from).length-1,count,'Upstream anchor changed: '+from);
  return text.replaceAll(from,()=>to);
}

function writeCandidateFile(filename,data) {
  if (fs.existsSync(filename) && fs.readFileSync(filename).equals(Buffer.from(data))) return;
  const temp = filename+'.'+process.pid+'.tmp';
  fs.writeFileSync(temp,data,{flag:'wx'}); fs.renameSync(temp,filename);
}

function assemble(finalize) {
  const state = read(stateFile); assert.equal(state.task.id,id);
  const parent = W.context(root,base), m = parent.meta;
  W.verifyGame(path.resolve(m.game),parent,{full:true});
  for (const [name,digest] of Object.entries(m.sourceBuildInputs)) assert.equal(hash(name),digest,name);
  const patcher = require(path.resolve(layer));
  const original = name => fs.readFileSync(path.join(m.game,name),'utf8');
  function patched(text) {
    const next = patcher.patch(text);
    assert.equal(patcher.strip(next),text,'Unrelated simulation bytes changed');
    return next;
  }
  const core = patched(original('lan-core.cjs')); new vm.Script(core);
  const config = change(change(original('lan-config.json'),base.version,version),m.build,build);
  const coreSHA256 = W.sha(core), configSHA256 = W.sha(config);
  const capability = 'wall213-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const rt = change(change(change(original('assets/'+m.runtime),base.version,version),m.build,build,4),m.capability,capability,5);
  const {bodyStart,bodyEnd} = browserCoreRange(rt);
  const embedded = patched(rt.slice(bodyStart,bodyEnd));
  const client = rt.slice(0,bodyStart)+embedded+rt.slice(bodyEnd); new vm.Script(client);
  const runtimeSHA256 = W.sha(client), runtime = 'wall213-'+runtimeSHA256.slice(0,16)+'.js';
  const boot = change(original('assets/'+m.bootstrap),m.runtime,runtime);
  const bootstrap = 'wall213-bootstrap-'+W.sha(boot).slice(0,16)+'.js';
  let html = change(original('moba_single.html'),base.version,version,3);
  html = change(change(html,version+'</title>',version+' 预览版</title>'),
    'name="ark-release-id" content="'+m.releaseId+'"','name="ark-preview-id" content="'+id+'"');
  html = change(change(html,m.bootstrap,bootstrap),m.runtime,runtime);
  const server = change(change(original('lan-server.cjs'),m.build,build),m.capability,capability);
  const manifest = JSON.parse(original('assets-manifest.json')), files = {...parent.inventory.files};
  const info = data => ({bytes:Buffer.byteLength(data),sha256:W.sha(data)});
  const changed = new Map([['lan-core.cjs',core],['lan-config.json',config],['lan-server.cjs',server],['moba_single.html',html]]);
  for (const [old,name,data] of [[m.runtime,runtime,client],[m.bootstrap,bootstrap,boot]]) {
    manifest[name] = {mime:manifest[old].mime,...info(data)};
    delete manifest[old]; delete files['assets/'+old]; changed.set('assets/'+name,data);
  }
  changed.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  for (const [name,data] of changed) files[name] = info(data);
  const catalog = {schema:1,version,runtimeSHA256,files};
  if (fs.existsSync(inventory)) assert.equal(hash(inventory),W.sha(json(catalog)),'Frozen candidate differs');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true}); fs.mkdirSync(reports,{recursive:true});
  for (const [name,data] of changed) writeCandidateFile(path.join(game,name),data);
  for (const name of Object.keys(files)) {
    if (!changed.has(name) && !fs.existsSync(path.join(game,name))) fs.linkSync(path.join(m.game,name),path.join(game,name));
  }
  for (const name of fs.readdirSync(path.join(game,'assets'))) {
    if (/^wall213-(bootstrap-)?[a-f0-9]{16}\.js$/.test(name) && !manifest[name]) {
      const file = path.join(game,'assets',name);
      assert.equal(hash(file).slice(0,16),name.slice(-19,-3)); fs.unlinkSync(file);
    }
  }
  const meta = {...m,version,game,build,runtime,bootstrap,capability,coreSHA256,configSHA256,runtimeSHA256,embeddedCoreSHA256:W.sha(embedded),
    roots:Object.fromEntries(Object.keys(m.roots).map(name=>[name,files[name]])),assets:Object.keys(manifest).length,
    assetBytes:Object.values(manifest).reduce((sum,row)=>sum+row.bytes,0),fileInventorySHA256:W.sha(json(catalog)),
    sourceBuildInputs:{...m.sourceBuildInputs,'tools/build-wall213.cjs':hash(__filename),[layer]:hash(layer)},
    layers:[...m.layers,{name:layer,sha256:hash(layer)}],preview:true,formalRelease:false,previewId:id,
    baseSource:base.source,baseSourceSHA256:base.sourceSHA256,baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,
    inherited:{...base,fingerprint:parent.fp},createdAt:fs.existsSync(source)?read(source).createdAt:new Date().toISOString()};
  delete meta.releaseId;
  const fp = W.fingerprint(meta);
  W.verifyGame(path.resolve(game),{meta,fp,inventory:catalog},{full:true});
  save(reports+'/assembly.json',{passed:true,game,version,runtime,runtimeSHA256,fingerprint:fp,parent:base,sourceStripVerified:true,files:Object.keys(files).length});
  if (finalize) {
    frozen(inventory,json(catalog)); frozen(source,json(meta));
    const candidate = {version,baseVersion:state.baseline.version,previousFormal:base.source,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory),
      game,acceptance,status:'frozen',targets:['pc','android'],preview:true,formalRelease:false,reviewRequired:false,userReviewed:false,artifacts:[],fingerprint:fp};
    if (state.candidate) assert.equal(state.candidate.sourceSHA256,candidate.sourceSHA256);
    const scope = state.task.affected.map(item=>({...item,requirements:state.task.requirements.map(r=>r.id)}));
    if (!fs.existsSync(acceptance)) save(acceptance,{schema:1,id,version,status:'draft',rules:W.rulesFP(root,state),fingerprint:fp,scope,
      cases:W.requiredCases(scope,read(state.rules.templates)).map(row=>({...row,status:'not_run',environment:{device:row.device},evidence:[]})),limitations:[]});
    state.candidate=candidate; state.task.stage='acceptance'; state.updatedAt=new Date().toISOString(); save(stateFile,state);
  }
  console.log(game,runtime,finalize?'frozen':'working');
}

switch (process.argv[2]) {
  case 'begin': begin(); break;
  case 'assemble': assemble(false); break;
  case 'freeze': assemble(true); break;
  default: throw Error('Use begin, assemble or freeze');
}
