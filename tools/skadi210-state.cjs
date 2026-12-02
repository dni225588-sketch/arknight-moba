'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const root=path.resolve(__dirname,'..'), stateFile='docs/project-state.json', id='SKADI-210', version='2.0.10', build='ark-moba-skadi210-b2-preview';
const from={version:'2.0.9',source:'docs/releases/TRIO-209-b2-source.json',sourceSHA256:'80f51fa50745697a53eda938b5d6e5954768e80c61b5929ebda5f19436b19ed2',inventory:'docs/releases/TRIO-209-b2-files.json',inventorySHA256:'acf37366d73a1cf38d4fd3c521111efd5bcf150e313e57c3bc0774af7ce099e4'};
const game='.local/skadi210/game-b2', source='docs/releases/SKADI-210-b2-source.json', inventory='docs/releases/SKADI-210-b2-files.json', acceptance='docs/acceptance/SKADI-210-b2.json';
const read=f=>JSON.parse(fs.readFileSync(path.resolve(root,f),'utf8').replace(/^\uFEFF/,''));
const save=(f,data)=>fs.writeFileSync(path.resolve(root,f),JSON.stringify(data,null,2)+'\n');
function begin(){
 const s=read(stateFile);if(s.task.id===id)return;
 assert(s.task.id==='TRIO-209' && s.task.status==='complete');assert.equal(s.candidate.sourceSHA256,from.sourceSHA256);assert.equal(s.latestPreviewDelivery.source.sha256,from.sourceSHA256);
 const requirements=[
   ['operator','斯卡蒂本体的选人头像、精二BP与部署、原版小人、编队语音与三技能图标。'],
   ['rules','仅实装小米笔记稿的迅捷掠食者、猎人的无畏、跃浪击、潮涌悲歌；保留5%逐目标回血，R开唱刷新Q及双盾。'],
   ['vfx-audio','普攻挥剑、加速、三段扇斩命中、吟唱护盾与传送的分阶段动作、音效、清理。'],
   ['network','离线与联机使用同套新规则；正常房间选人施法、目标合法性和重连视野。']
 ].map(([category,text],i)=>({id:id+'-R'+(i+1),category,text,targets:['skadi'],status:'pending'}));
 s.taskHistory.push(s.task);s.localPreviewHistory.push(s.candidate);s.candidate=null;
 s.task={id,kind:'operator-implementation',stage:'implementation',authorized:true,authorizationSource:'用户明确指定实装小米笔记稿。',status:'in_progress',summary:'斯卡蒂本体：小米笔记稿战斗、角色展示与视听适配。',sourceBaseline:from.source,sourceSHA256:from.sourceSHA256,requirements,affected:requirements.map(({category,targets})=>({category,targets})),remaining:requirements.map(r=>r.text),nextAction:'在 2.0.9 最新交付来源上完成独立的可玩候选并实测。'};
 s.nextAction=s.task.nextAction;s.updatedAt=new Date().toISOString();save(stateFile,s);
}
function register(){
 const s=read(stateFile);assert.equal(s.task.id,id);
 const c={version,baseVersion:from.version,source,inventory,game,acceptance,sourceSHA256:W.fileHash(path.join(root,source)),inventorySHA256:W.fileHash(path.join(root,inventory)),status:'frozen',targets:['pc','android'],preview:true,formalRelease:false,reviewRequired:false,userReviewed:false,artifacts:[]};
 const ctx=W.context(root,c);c.fingerprint=ctx.fp;
 if(s.candidate?.source===source){assert.equal(s.candidate.sourceSHA256,c.sourceSHA256);return;}
 if(s.candidate){assert.equal(s.candidate.source,'docs/releases/SKADI-210-source.json');W.context(root,s.candidate);s.localPreviewHistory.push(s.candidate);}
 const scope=s.task.affected.map(x=>({...x,requirements:s.task.requirements.filter(r=>r.category===x.category).map(r=>r.id)}));
 const cases=W.requiredCases(scope,read(s.rules.templates)).map(x=>({...x,status:'not_run',environment:{device:x.device},evidence:[]}));
 save(acceptance,{schema:1,id,version,status:'draft',rules:W.rulesFP(root,s),fingerprint:ctx.fp,scope,cases,limitations:['开发候选；验收环境按单元记录。']});
 s.candidate=c;s.task.stage='candidate_tests';s.updatedAt=new Date().toISOString();save(stateFile,s);
}
module.exports={root,id,version,build,from,game,source,inventory,acceptance,stateFile,read,save,begin,register};
if(require.main===module){begin();console.log(W.check({root}).passed);}
