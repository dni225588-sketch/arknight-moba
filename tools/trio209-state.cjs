'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const from = {version:'2.0.8',source:'docs/releases/2.0.8-preview-source.json',sourceSHA256:'98bd887f092596e7164c937823d8d0a22f3d59848c93593ec640e1e42e292636',inventory:'docs/releases/2.0.8-preview-files.json',inventorySHA256:'b423d7932472b5f388cc2e9fdf173925ac5a482278f79405b24774458cb611ac'};
const version='2.0.9', build='ark-moba-trio209-preview', id='TRIO-209';
const source='docs/releases/2.0.9-preview-source.json', inventory='docs/releases/2.0.9-preview-files.json';
const game='.local/trio209/game', stateFile='docs/project-state.json', acceptance='docs/acceptance/TRIO-209.json';
const heroes=['ray','magallan','lee'];
const read=f=>JSON.parse(fs.readFileSync(path.resolve(root,f),'utf8').replace(/^\uFEFF/,''));
const save=(f,x)=>fs.writeFileSync(path.resolve(root,f),JSON.stringify(x,null,2)+'\n');
function begin(){
  const s=read(stateFile); if(s.task.id===id)return;
  assert(s.task.id==='NAME-208' && s.task.status==='complete');
  assert.equal(s.candidate.sourceSHA256,from.sourceSHA256);
  const reqs=[
    ['operator',heroes,'三名干员的编成、头像、语音、精二BP和部署、原版小人、技能栏与键位。'],
    ['rules',heroes,'按精选投稿实现三套技能、召唤、状态与AI，在离线和联机核心验证。'],
    ['vfx-audio',heroes,'适配普攻出手位置、朝向、施法阶段、命中、特效寿命、低特效显示与音效。'],
    ['network',heroes,'通过既有联机入口验证新干员选择、状态、表现与视野同步。'],
    ['platform',['pc','android'],'按历次预览版本号构建 Windows ZIP 与已签名安卓 APK，由产物校验内容。']
  ].map(([category,targets,text],n)=>({id:id+'-R'+(n+1),category,targets,text,status:'pending'}));
  s.taskHistory.push(s.task); s.localPreviewHistory.push(s.candidate); s.candidate=null;
  s.task={id,kind:'operator-preview',stage:'implementation',status:'in_progress',authorized:true,authorizationSource:'用户要求实装已选三名干员、适配特效并打包新版。',summary:'实装莱伊、麦哲伦、老鲤并打包 2.0.9 双端预览。',sourceBaseline:from.source,sourceSHA256:from.sourceSHA256,requirements:reqs,affected:reqs.map(({category,targets})=>({category,targets})),remaining:reqs.map(r=>r.text),nextAction:'完成三名干员的战斗、展示、验收和双端打包。'};
  s.nextAction=s.task.nextAction;s.updatedAt=new Date().toISOString();save(stateFile,s);
}
function register(){
  const s=read(stateFile);assert.equal(s.task.id,id);
  const c={version,baseVersion:from.version,status:'frozen',game,source,sourceSHA256:W.fileHash(path.join(root,source)),inventory,inventorySHA256:W.fileHash(path.join(root,inventory)),acceptance,targets:['pc','android'],reviewRequired:false,userReviewed:false,preview:true,formalRelease:false,artifacts:[]};
  const ctx=W.context(root,c);c.fingerprint=ctx.fp;
  if(s.candidate){assert.equal(s.candidate.sourceSHA256,c.sourceSHA256);return;}
  const scope=s.task.affected.map(x=>({...x,requirements:s.task.requirements.filter(r=>r.category===x.category).map(r=>r.id)}));
  const cases=W.requiredCases(scope,read(s.rules.templates)).map(x=>({...x,status:'not_run',environment:{device:x.device},evidence:[]}));
  save(acceptance,{schema:1,id,version,status:'draft',rules:W.rulesFP(root,s),fingerprint:ctx.fp,scope,cases,limitations:['独立双端预览。场景、设备、效果及音频以逐项收据为准。']});
  s.candidate=c;s.task.stage='building_preview';s.updatedAt=new Date().toISOString();save(stateFile,s);
}
if(require.main===module){if(process.argv[2]==='register')register();else begin();console.log(W.check({root}));}
module.exports={root,from,version,build,id,source,inventory,game,stateFile,acceptance,heroes,read,save,register};
