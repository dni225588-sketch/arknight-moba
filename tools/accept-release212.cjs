'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('./workflow.cjs'),S=require('./release-equip212.cjs');
const state=S.read(S.stateFile),c=state.candidate,receipt=S.read(S.acceptance);
assert.equal(state.task.id,S.id);assert.equal(c.source,S.source);assert.equal(receipt.status,'draft');
const runtime=W.context(S.root,c).fp.runtimeSHA256;
function ref(name,kind='report',expected){
 const file=S.reports+'/'+name;
 const sha256=W.fileHash(path.join(S.root,file));
 if(expected)assert.equal(sha256,expected,name);
 if(kind==='report'){const r=S.read(file);assert.equal(r.passed,true,file);assert.equal(r.runtimeSHA256,runtime,file);}
 return {kind,path:file,sha256,runtimeSHA256:runtime};
}
function shot(dir,filename){
 const r=S.read(S.reports+'/'+dir+'/result.json');
 const row=r.screenshots.find(s=>path.basename(s.file)===filename);assert(row,dir+'/'+filename);
 return ref(dir+'/'+filename,'image',row.sha256);
}
const assembly=ref('assembly.json'),rules=ref('equipment-rules.json'),feedback=ref('feedback-rules.json'),levels=ref('equipment-level.json'),network=ref('network/result.json');
const attack=ref('attack/after/result.json'),shortUI=ref('browser/short/result.json'),dual=ref('multitouch/short/result.json');
for(const row of receipt.cases){
 if(row.phase==='deliver')continue;
 const phone=row.device==='mobile-simulated',dev=phone?'phone':'pc',browser='browser/'+dev,fx='effect-phases/'+dev;
 let note;row.environment={device:row.device};row.evidence=[assembly];
 if(['ui-layout','vfx-audio'].includes(row.category))Object.assign(row.environment,{renderer:'software',browser:'Microsoft Edge / SwiftShader',input:phone?'emulated touch':'keyboard and mouse'});
 switch(row.category){
 case 'ui-layout':
   row.evidence.push(ref(browser+'/result.json'),shot(browser,'layout-'+row.theme+'.png'));
   if(phone){
     row.evidence.push(shortUI,shot('browser/short','layout-'+row.theme+'.png'),attack,dual);
     const ar=S.read(attack.path).samples.find(p=>p.width===740&&p.theme===row.theme);
     row.evidence.push(ref('attack/after/'+ar.file,'image',ar.sha256));
   }
   if(row.review==='visual')note=phone?'已逐主题审查正常购买后的战斗界面和普攻键。装备栏位于右侧技能区，和普攻、技能、回城及召唤师按钮之间留有间隔。三尺寸剑图与文字分别对准圆心。':'已逐主题审查快速演习购买之后的底部装备栏。六件主动装备在技能与物品区域可见，键位与冷却状态清楚。';
   break;
 case 'vfx-audio':{
   const phases=ref(fx+'/result.json');
   row.evidence.push(phases,ref(browser+'/result.json'),feedback);
   const frames={cast:[browser,'stasis.png','施放金身时使用者位置出现金色闪光，装备槽显示冷却。'],travel:[fx,'gunblade-beam.png','橙色连线从使用者延伸到指定敌人，目标脚下出现落点。'],impact:[fx,'redemption-impact.png','救赎在友军脚下生成治疗环，治疗数字与落点同时出现。'],'range-alignment':[fx,'redemption-warning.png','地面范围沿目标投影展开，预警对应稍后落地与治疗的坐标。']};
   if(frames[row.surface]){const [d,f,n]=frames[row.surface];row.evidence.push(shot(d,f));note=n;}
   if(row.surface==='audio'){
     const ar=ref('audio/'+dev+'/audio-review.json'),r=S.read(ar.path);
     assert.equal(r.playbacks.length,33);assert.equal(r.sourceCount,16);
     row.evidence.push(ar,ref('audio/'+dev+'/result.json'),ref('audio/'+dev+'/audio-review.png','image'));
     for(const play of r.playbacks)row.evidence.push(ref('audio/'+dev+'/'+play.file,'audio',play.outputSHA256));
     note='逐项对照实际接入播放总线后的 32 个装备施放声和救赎落地声与 16 份原始音源的波形、增益、起音和重复事件。实际输出非静音、未削波，音源匹配。此项为数字声音的核对，不包含设备扬声器听感。';
   }
   break;
 }
 case 'rules':
   row.evidence.push(rules,levels,feedback);
   if(row.surface==='server-core'||row.surface==='invalid-and-interrupted-input')row.evidence.push(network);
   break;
 case 'platform': {
   const native=ref(row.target+'/native-source.json');
   assert.deepEqual(S.read(native.path).fingerprint,c.fingerprint);row.evidence.push(native);
   break;
 }
 case 'docs':row.evidence.push(ref('cleanup-scope.json'));break;
 default:throw Error(row.category);
 }
 if(note)row.review={by:'Codex',method:row.surface==='audio'?'audio':'visual',note};
 row.status='passed';
}
for(const r of state.task.requirements)if(r.phase!=='deliver')r.status='verified';
receipt.limitations=['电脑与手机测试使用 Edge 与软件渲染，手机为触控模拟；硬件帧率、实体扬声器听感和公网体验未在本项实测。','音频审查使用对局实际输出的全量录音与原版音源进行时域比较，未进行主观音色评分。'];
receipt.status='approved';receipt.approvedAt=new Date().toISOString();S.save(c.acceptance,receipt);
state.task.stage='package_ready';state.task.nextAction=state.nextAction='生成正式 PC ZIP 和安卓 APK，检查包内真实文件、签名及正常入口，再清理核实的旧包。';state.updatedAt=new Date().toISOString();S.save(S.stateFile,state);
const gate=W.gate({root:S.root,phase:'package'});
const gatePath=path.join(S.reports,'package-gate.json');
fs.writeFileSync(gatePath+'.tmp',JSON.stringify(gate,null,2)+'\n');fs.renameSync(gatePath+'.tmp',gatePath);
console.log(JSON.stringify(gate));

