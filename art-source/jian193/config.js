'use strict';
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs');
const descriptions=[
 '强化下一次普攻，持续5秒：攻击距离增加100码（5.33单位），横扫前方120°，额外造成20/30/40/50/60/70+100%攻击力物理伤害。命中减速25%+25%当前暴击率，持续1秒。冷却8/7.5/7/6.5/6/5.5秒。',
 '自动锁定275码内的敌人（干员优先），向其突进至多150码；路径斩击两次，确实抵达目标身边后再补终点斩。每段造成30/45/60/75/90/115+40%攻击力物理伤害，必定暴击，并叠加0.35/0.4/0.45/0.5/0.55/0.6秒战栗。初始1次充能，命中敌方干员回充1次，上限2次；施法间隔2.5秒。突进不能穿过墙体，战栗期间不能发起普攻。',
 '向指定方向闪烁至多400码，0.3秒内不可选中，动作锁定0.5秒后引爆路径上的3道斩击；每道造成60/90/120+25%攻击力物理伤害并叠加0.5秒战栗。首次施放后的6秒内最多可免费再次施放3次，再次施放不延长窗口。'
];
const overview='轻装战刺。暴击施加战栗，强化普攻横扫，突进斩击并以多段闪烁追击。';
function hero(raw){
 const parsed=JSON.parse(raw.replaceAll(':ATTACK_ANIM_END',':0').replaceAll(':ATTACK_TIME_SCALE',':0'));assert.equal(parsed.key,'jian');assert.equal(parsed.skills?.length,3);
 const skills=parsed.skills.map((s,i)=>({...s,desc:descriptions[i]}));
 Object.assign(skills[0],{self:true,shape:'self',kind:'buff',range:0,animation:'Skill_1',anim:'Skill_1'});
 Object.assign(skills[1],{animation:'Skill_2',anim:'Skill_2'});
 Object.assign(skills[2],{animation:'Skill_3_Begin',anim:'Skill_3_Begin'});
 const changes=[['skills',skills],['desc',Array.isArray(parsed.desc)?[overview]:overview]];
 let out=raw;for(const[key,value]of changes){const r=U.jsonProperty(out,0,key);assert(r,'Jian '+key+' missing');out=out.slice(0,r.start)+JSON.stringify(value)+out.slice(r.end);}
 return out;
}
function patchConfig(s){const hs=U.jsonProperty(s,0,'heroes'),h=hs&&U.jsonProperty(s,hs.start,'jian');assert(h);const out=s.slice(0,h.start)+hero(s.slice(h.start,h.end))+s.slice(h.end);JSON.parse(out);return out;}
function patchRuntime(s){
 const begin=U.uniqueIndex(s,'/* JIAN186_CLIENT */'),end=U.uniqueIndex(s,'/* JIAN186_CLIENT_END */');assert(end>begin);
 const block=s.slice(begin,end),a=U.uniqueIndex(block,'{config:')+'{config:'.length,b=U.uniqueIndex(block,',models:');assert(b>a);
 const out=s.slice(0,begin)+block.slice(0,a)+hero(block.slice(a,b))+block.slice(b)+s.slice(end);
 return U.syntax(out,'jian193-config-runtime.js');
}
module.exports={descriptions,overview,hero,patchConfig,patchRuntime};
