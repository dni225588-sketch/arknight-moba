'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {root, stateFile, read, save, hash, json, frozen} = require('./release-skadi210.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');

const id = 'EQUIP-212';
const version = '2.0.12';
const build = 'ark-moba-equip212-preview';
const base = {version:'2.0.11', source:'docs/releases/2.0.11-source.json',
  sourceSHA256:'d445660632b1622a83c901e776a7ff9ccc454c12d9b9900de0edcb9971259917',
  inventory:'docs/releases/2.0.11-files.json',inventorySHA256:'0bcd98768645f8a7fa0c03fedff7db07e56bf34db7d732c7045281bc7a86b6df'};
const game = '.local/equip212/game', reports='reports/equip212', layer='art-source/equip212';
const source='docs/releases/EQUIP-212-source.json', inventory='docs/releases/EQUIP-212-files.json', acceptance='docs/acceptance/EQUIP-212.json';
const attackAlignment={id:id+'-ATTACK',category:'ui-layout',targets:['equipment-panel'],text:'手机普攻按钮的剑图和「攻击」文字在圆框内水平居中，保持剑原有朝向、按钮热区及按键布局。'};

function begin(){
  const state=read(stateFile);
  if(state.task.id===id){
    if(!state.task.requirements.some(row=>row.id===attackAlignment.id)){
      state.task.requirements.push({...attackAlignment,status:'pending'});
      state.updatedAt=new Date().toISOString();save(stateFile,state);
    }
    return;
  }
  assert.equal(state.latestNativeDelivery.sourceSHA256,base.sourceSHA256);
  assert.equal(state.task.status,'complete');
  assert.equal(state.candidate?.sourceSHA256,base.sourceSHA256);
  state.taskHistory.push(state.task);
  state.formalCandidateHistory.push(state.candidate);
  state.candidate=null;
  const requirements=[
    {id:id+'-HUD',category:'ui-layout',targets:['equipment-panel'],text:'电脑和移动战斗面板根据实际背包显示主动装备。手机沿右手战斗区放置，不遮挡原按键，保留槽位、冷却、死亡例外与取消瞄准。'},
    {id:id+'-AV',category:'vfx-audio',targets:['equipment-feedback'],text:'按成功施放事件、实际目标和阶段为主动装备播放对应特效及音效；遵循声音开关及可见性，失败不误播，结束清理。'},
    {id:id+'-CORE',category:'rules',targets:['equipment-events'],text:'离线和服务端使用同源的装备表现事件，保留现有装备触发条件、数值及独立冷却。'}];
  state.task={id,kind:'gameplay-ui',authorized:true,status:'in_progress',stage:'implementation',
    authorizationSource:'用户要求双端面板加入主动装备栏，手机版参考右手操作布局，并增加装备特效和音效。',
    summary:'双端战斗中施放主动装备，按实际战斗事件播放视听反馈。',
    sourceBaseline:base.source,sourceSHA256:base.sourceSHA256,
    requirements:[...requirements,attackAlignment].map(r=>({...r,status:'pending'})),affected:requirements.map(({category,targets})=>({category,targets})),
    remaining:['制作并测试双端主动装备入口及装备反馈'],nextAction:'核实真实客户端输入、离线及联机表现事件。'};
  state.nextAction=state.task.nextAction;state.updatedAt=new Date().toISOString();save(stateFile,state);
}

function replaceN(text,before,after,count=1){
  assert.equal(text.split(before).length-1,count,'Changed upstream anchor '+before.slice(0,75));
  return text.replaceAll(before,()=>after);
}
function withCore(fn,text){
  const {bodyStart,bodyEnd}=browserCoreRange(text);
  return text.slice(0,bodyStart)+fn(text.slice(bodyStart,bodyEnd))+text.slice(bodyEnd);
}
function immutableInputs(parent){
  W.verifyGame(path.resolve(parent.meta.game),parent,{full:true});
  for(const [file, digest] of Object.entries(parent.meta.sourceBuildInputs))assert.equal(hash(file),digest,file);
}
function atomic(file,value){
  if(fs.existsSync(file)&&fs.readFileSync(file).equals(Buffer.from(value)))return;
  const temp=file+'.'+process.pid+'.tmp';fs.writeFileSync(temp,value,{flag:'wx'});
  fs.renameSync(temp,file);
}
function assemble(finalize){
  const state=read(stateFile);assert.equal(state.task.id,id);
  const parent=W.context(root,base), m=parent.meta;
  immutableInputs(parent);
  const inputs={...m.sourceBuildInputs,'tools/build-equip212.cjs':hash(__filename)};
  const addInput=f=>{const name=layer+'/'+f;inputs[name]=hash(name);return fs.readFileSync(name,'utf8').trim();};
  const readBase=f=>fs.readFileSync(path.join(m.game,f),'utf8');
  const hud=addInput('hud.js'), css=addInput('hud.css')+'\n'+addInput('attack-align.css'), feedback=addInput('feedback.js');
  addInput('feedback-core.cjs');
  const fx=require(path.resolve(layer,'feedback-core.cjs'));
  const serverOriginal=readBase('lan-core.cjs'), serverCore=fx.patch(serverOriginal);
  assert.equal(fx.strip(serverCore),serverOriginal);new vm.Script(serverCore);
  const config=replaceN(replaceN(readBase('lan-config.json'),base.version,version),m.build,build);
  const coreSHA256=W.sha(serverCore),configSHA256=W.sha(config);
  const capability='equip212-v1-'+coreSHA256.slice(0,16)+'-'+configSHA256.slice(0,16);
  const sourceRt=replaceN(replaceN(replaceN(readBase('assets/'+m.runtime),base.version,version),m.build,build,4),m.capability,capability,5);
  const oldStart=sourceRt.indexOf('const activeEquipment194=(()=>{'),oldEnd='window.__ACTIVE_EQUIPMENT194=Object.freeze(activeEquipment194);';
  assert(oldStart>=0&&sourceRt.indexOf(oldEnd,oldStart)>oldStart);
  const oldHud=sourceRt.slice(oldStart,sourceRt.indexOf(oldEnd,oldStart)+oldEnd.length);
  const oldDisabled="(cd>0||!p.alive?'disabled':'')",newDisabled="(cd>0||!p.alive&&it.effects160.active!=='redemption'?'disabled':'')";
  const withCss="\n{const style=document.createElement('style');style.id='equipStyle212';style.textContent="+JSON.stringify(css)+";document.head.appendChild(style);}\n";
  const fxInsert='\n'+feedback+'\ninitClient23();';
  const changedCore=withCore(fx.patch,sourceRt);let rt=changedCore;
  if(fx.patchClient)rt=fx.patchClient(rt);
  rt=replaceN(replaceN(replaceN(rt,oldDisabled,newDisabled),oldHud,hud+withCss),'\ninitClient23();',fxInsert);
  let reversed=replaceN(replaceN(replaceN(rt,fxInsert,'\ninitClient23();'),hud+withCss,oldHud),newDisabled,oldDisabled);
  if(fx.stripClient)reversed=fx.stripClient(reversed);
  assert.equal(withCore(fx.strip,reversed),sourceRt,'Unrelated runtime bytes changed');new vm.Script(rt);
  const coreRange=browserCoreRange(rt);
  const embeddedCoreSHA256=W.sha(rt.slice(coreRange.bodyStart,coreRange.bodyEnd));
  const runtimeSHA256=W.sha(rt),runtime='equip212-'+runtimeSHA256.slice(0,16)+'.js';
  const boot=replaceN(readBase('assets/'+m.bootstrap),m.runtime,runtime);
  const bootstrap='equip212-bootstrap-'+W.sha(boot).slice(0,16)+'.js';
  let html=replaceN(readBase('moba_single.html'),base.version,version,3);
  html=replaceN(html,version+'</title>',version+' 预览版</title>');
  html=replaceN(html,'name="ark-release-id" content="'+m.releaseId+'"','name="ark-preview-id" content="'+id+'"').replaceAll(m.runtime,runtime).replaceAll(m.bootstrap,bootstrap);
  const server=replaceN(replaceN(readBase('lan-server.cjs'),m.build,build),m.capability,capability);
  const manifest=JSON.parse(readBase('assets-manifest.json')),files={...parent.inventory.files};
  const info=v=>({bytes:Buffer.byteLength(v),sha256:W.sha(v)});
  const data=new Map([['moba_single.html',html],['lan-config.json',config],['lan-core.cjs',serverCore],['lan-server.cjs',server]]);
  for(const [old,name,content] of [[m.runtime,runtime,rt],[m.bootstrap,bootstrap,boot]]){
    const mime=manifest[old].mime;delete manifest[old];delete files['assets/'+old];
    manifest[name]={mime,...info(content)};data.set('assets/'+name,content);
  }
  data.set('assets-manifest.json',JSON.stringify(manifest)+'\n');
  for(const [name,content] of data)files[name]=info(content);
  const packageFiles={schema:1,version,runtimeSHA256,files},inventoryText=json(packageFiles);
  const existingFreeze=fs.existsSync(inventory);
  if(existingFreeze)assert.equal(hash(inventory),W.sha(inventoryText),'Candidate is frozen; use a new revision for additional changes');
  fs.mkdirSync(path.join(game,'assets'),{recursive:true});fs.mkdirSync(reports,{recursive:true});
  const oldAssets=fs.readdirSync(path.join(game,'assets')).filter(n=>/^equip212-(bootstrap-)?[a-f0-9]{16}\.js$/.test(n)&&!manifest[n]);
  for(const [name,content] of data)atomic(path.join(game,name),content);
  for(const name of Object.keys(files))if(!data.has(name)&&!fs.existsSync(path.join(game,name)))fs.linkSync(path.join(m.game,name),path.join(game,name));
  // Only retire this builder's own previous content-addressed JS in its isolated candidate.
  for(const n of oldAssets){const f=path.join(game,'assets',n);assert.equal(hash(f).slice(0,16),n.slice(-19,-3));fs.unlinkSync(f);}
  const meta={...m,version,build,game,runtime,bootstrap,runtimeSHA256,coreSHA256,embeddedCoreSHA256,configSHA256,capability,
    roots:Object.fromEntries(Object.keys(m.roots).map(n=>[n,files[n]])),assets:Object.keys(manifest).length,
    assetBytes:Object.values(manifest).reduce((n,item)=>n+item.bytes,0),sourceBuildInputs:inputs,
    createdAt:fs.existsSync(source)?read(source).createdAt:new Date().toISOString(),
    layers:[...m.layers,...Object.keys(inputs).filter(n=>n.startsWith(layer+'/')).map(name=>({name,sha256:inputs[name]}))],
    preview:true,formalRelease:false,previewId:id,baseSource:base.source,baseSourceSHA256:base.sourceSHA256,
    baseInventory:base.inventory,baseInventorySHA256:base.inventorySHA256,fileInventorySHA256:W.sha(inventoryText),inherited:{...base,fingerprint:parent.fp}};
  delete meta.releaseId;
  const ctx={meta,inventory:packageFiles,fp:W.fingerprint(meta)};
  W.verifyGame(path.resolve(game),ctx,{full:true});
  save(reports+'/assembly.json',{passed:true,runtimeSHA256,fingerprint:ctx.fp,parent:base,sourceStripVerified:true,inventoryCount:Object.keys(files).length,finalize});
  if(finalize){
    frozen(inventory,inventoryText);frozen(source,json(meta));
    const candidate={version,baseVersion:state.baseline.version,previousFormal:base.source,source,sourceSHA256:hash(source),inventory,inventorySHA256:hash(inventory),game,acceptance,status:'frozen',targets:['pc','android'],preview:true,formalRelease:false,reviewRequired:false,userReviewed:false,artifacts:[],fingerprint:ctx.fp};
    if(state.candidate)assert.equal(state.candidate.sourceSHA256,candidate.sourceSHA256);
    const scope=state.task.affected.map(s=>({...s,requirements:state.task.requirements.filter(r=>r.category===s.category).map(r=>r.id)}));
    if(!fs.existsSync(acceptance))save(acceptance,{schema:1,id,version,status:'draft',rules:W.rulesFP(root,state),fingerprint:ctx.fp,scope,cases:W.requiredCases(scope,read(state.rules.templates)).map(row=>({...row,status:'not_run',environment:{device:row.device},evidence:[]})),limitations:[]});
    state.candidate=candidate;state.task.stage='acceptance';state.updatedAt=new Date().toISOString();save(stateFile,state);
  }
  console.log(game,runtime,finalize?'frozen':'working');
}
const command=process.argv[2];
if(command==='begin')begin();
else if(command==='assemble'||command==='freeze')assemble(command==='freeze');
else throw Error('Use begin, assemble or freeze');

