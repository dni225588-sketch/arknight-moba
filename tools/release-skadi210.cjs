'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname,'..');
process.chdir(root);
const id='SKADI-210-FORMAL', version='2.0.10', build='ark-moba-release-210';
const stateFile='docs/project-state.json', baseSource='docs/releases/SKADI-210-b2-source.json', baseInventory='docs/releases/SKADI-210-b2-files.json';
const base={version,source:baseSource,sourceSHA256:'726562f0408f7215049e39962658f524b27e5d5e0431e13e48f8c042c3c4adff',inventory:baseInventory,inventorySHA256:'1231b5573b39f70abf8dc392eb76db263201ee45d0596a8baf5e39cf6a0594ba'};
const game='.local/skadi210/formal-game',source='docs/releases/2.0.10-source.json',inventory='docs/releases/2.0.10-files.json',acceptance='docs/acceptance/2.0.10.json',reports='reports/skadi210/formal';
const json = value => JSON.stringify(value,null,2)+'\n';
const read = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const hash = file => W.fileHash(path.resolve(file));
const save = (file,value) => fs.writeFileSync(file,json(value));
function frozen(file,bytes) {
  if(fs.existsSync(file)) assert(fs.readFileSync(file).equals(Buffer.from(bytes)),'Frozen content differs: '+file);
  else fs.writeFileSync(file,bytes,{flag:'wx'});
}
function begin() {
  const s=read(stateFile);
  if(s.task.id===id)return;
  assert.equal(s.candidate.sourceSHA256,base.sourceSHA256);assert.equal(s.task.status,'complete');
  W.context(root,base);
  const parentTask=s.task;
  s.taskHistory.push(parentTask);s.localPreviewHistory.push(s.candidate);
  const spec=[
    ['operator',['skadi'],'在正式运行文件中复查斯卡蒂的原版素材、六组展示入口、语音与键位。'],
    ['rules',['skadi'],'通过正常加点链在固定面板下核实 Q/E/R 每级的实战数值，提示与实战一致，保留稿中固定比例。'],
    ['vfx-audio',['skadi'],'在正式运行文件上复查键鼠和触控施法、剑轨、护盾、音效和清场。'],
    ['network',['skadi'],'复核正式服内核与离线内核、同机联机重连和观战。'],
    ['platform',['pc','android'],'生成正式 Windows ZIP 与正式渠道同签名 Android APK，核验宿主与包内字节。']
  ];
  const requirements=spec.map(([category,targets,text],i)=>({id:id+'-R'+(i+1),category,targets,text,status:'pending',...(category==='platform'?{phase:'deliver'}:{})}));
  s.candidate=null;
  s.task={id,kind:'native-release',stage:'prepare',status:'in_progress',authorized:true,authorizationSource:'用户要求实装正式版并检查技能等级成长。',summary:'斯卡蒂正式版 2.0.10 和逐级战斗数值核对。',sourceBaseline:base.source,sourceSHA256:base.sourceSHA256,requirements,affected:spec.map(([category,targets])=>({category,targets})),remaining:['核验等级、正式源、展示与原生包'],nextAction:'从冻结的斯卡蒂 b2 转入正式版，再独立从成品验收。'};
  s.nextAction=s.task.nextAction;s.updatedAt=new Date().toISOString();save(stateFile,s);
}
function register(){
  const s=read(stateFile);
  assert.equal(s.task.id,id);assert.equal(read(source).formalRelease,true);
  const c={version,baseVersion:s.baseline.version,previousFormal:s.latestNativeDelivery.source,source,inventory,game,acceptance,sourceSHA256:hash(source),inventorySHA256:hash(inventory),status:'frozen',targets:['pc','android'],preview:false,formalRelease:true,artifacts:[],reviewRequired:false,userReviewed:false};
  const ctx=W.context(root,c);c.fingerprint=ctx.fp;
  if(s.candidate){assert.equal(s.candidate.sourceSHA256,c.sourceSHA256);return;}
  const scope=s.task.affected.map(x=>({...x,requirements:s.task.requirements.filter(r=>r.category===x.category).map(r=>r.id)}));
  const cases=W.requiredCases(scope,read(s.rules.templates)).map(x=>({...x,status:'not_run',environment:{device:x.device},evidence:[]}));
  frozen(acceptance,json({schema:1,id,version,status:'draft',rules:W.rulesFP(root,s),fingerprint:ctx.fp,scope,cases,limitations:[]}));
  s.candidate=c;s.task.stage='acceptance';s.updatedAt=new Date().toISOString();save(stateFile,s);
}
module.exports={root,id,version,build,game,source,inventory,acceptance,reports,base,stateFile,read,save,hash,json,frozen,begin,register};
if(require.main===module)begin();
