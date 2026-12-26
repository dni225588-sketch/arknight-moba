'use strict';

const rules = require('./rules.cjs');
const mechanics = {
  q: {duration:1, cd:[14,13,12,11,10], mana:40, speed:2, incoming:.30},
  e: {cd:[12,11,10,9,8], mana:55, damage:[35,50,65,80,95], adRatio:.55,
    radius:6, halfAngle:55, step:2.4, recovery:.32, window:1, heal:.05, stages:3},
  r: {cd:[110,95,80], mana:90, range:42, duration:2, shield:[.12,.16,.20]},
  passive: {hunters:['skadi','gladiia','ulpian'], physical:1.07, ap:1.07, respawn:.8}
};
function patchConfig(c) {
  const passive='自身复活时间缩短20%。本队深海猎人干员（斯卡蒂、歌蕾蒂娅、乌尔比安）的物理伤害与法术强度提高7%。同名被动全队只生效一次。';
  const rows=[
    ['猎人的无畏','self',0,'获得100%移动速度，免疫控制，受到的物理与法术伤害降至30%，持续1秒。冷却14/13/12/11/10秒。'],
    ['跃浪击','cone',mechanics.e.radius,'向前斩击110°扇形并踏进2.4单位，每段造成35/50/65/80/95＋55%攻击力物理伤害。每命中一名敌人即回复当前已损生命的5%，小兵和野怪也计入。每段后摇0.32秒，随后1秒内可再斩，最多三段。首段消耗法力，连段结束进入冷却。'],
    ['潮涌悲歌','circle',mechanics.r.range,'选取42单位内另一名友方干员，引导2秒，起手刷新一技能冷却，双方各获得相当于斯卡蒂最大生命12%/16%/20%的护盾。完成时传送到队友当前位置。自身受硬控、被沉默或任一方阵亡则中断，引导结束时剩余护盾消失。']
  ];
  const skills=rows.map(([name,shape,range,desc],i)=>{
    const v=mechanics['qer'[i]];
    return {key:['KeyQ','KeyE','KeyR'][i],label:'QER'[i],kind:'skadi210'+i,name,shape,range,desc,
      self:i===0,cd:v.cd[0],mana:v.mana,radius:i===1?v.radius:0,color:'#69baca'};
  });
  c.heroes.skadi={...c.heroes.skadi,key:'skadi',name:'斯卡蒂',role:'战士 / 打野',avatar:'skadi',implemented:true,disabled:false,
    range:3.6,base:{level:1,hp:1150,hpPer:90,mp:320,mpPer:42,mpRegen:7,ad:77,adPer:3.8,armor:33,armorPer:3.8,mr:30,mrPer:1.4,as:.78,asPer:.025,range:3.6},
    mechanics210:structuredClone(mechanics),talents:[{id:'skadi210',name:'迅捷掠食者',desc:passive,innate:true,on:true}],
    skills,desc:[passive,...rows.map(s=>s[3])],recommendedBuild149m:[...(c.heroes.zuole.recommendedBuild149m||[])]};
  return c;
}
function replaceOnce(text,anchor,next) {
  if(text.split(anchor).length!==2)throw Error('SKADI-210 核心基线不匹配 '+anchor);
  return text.replace(anchor,()=>next);
}
function patchCore(text) {
  if(text.includes('/* SKADI210_BATTLE_BEGIN */'))return text;
  const replace=(a,b)=>{text=replaceOnce(text,a,b);};
  replace('skill(p,i,point){if(this.trioIs209(p))','skill(p,i,point){if(this.skadiIs210(p))return this.skadiSkill210(p,i,point);if(this.trioIs209(p))');
  replace('if(!this.trioIs209(p)&&p.mp>60)','if(!this.skadiIs210(p)&&!this.trioIs209(p)&&p.mp>60)');
  replace('this.assignRoles38();this.hexInit206(options);','this.assignRoles38();this.hexInit206(options);this.skadiInit210();');
  replace('let dmg=n*(trueDmg?1:',"if(!trueDmg){if(!magic&&this.skadiHunter210(p))n*=this.c.heroes.skadi.mechanics210.passive.physical;if(this.skadiGuard210(u))n*=this.c.heroes.skadi.mechanics210.q.incoming;}let dmg=n*(trueDmg?1:");
  replace('let absorbed171=0;/* THERESIS_SHIELD_ABSORB */','let absorbed171=this.fountainPulseTarget199===u.id?0:this.skadiAbsorb210(u,dmg);dmg-=absorbed171;/* THERESIS_SHIELD_ABSORB */');
  replace("Math.ceil(12+u.level*1.2):u.kind==='camp'","Math.ceil(12+u.level*1.2)*(this.skadiIs210(u)?this.c.heroes.skadi.mechanics210.passive.respawn:1):u.kind==='camp'");
  replace('if(immune(m,u))return null;const old=u.gladiiaMotion171','if(m.skadiGuard210(u)||immune(m,u))return null;const old=u.gladiiaMotion171');
  replace('function push(m,u,from,distance){if(epic(u)||!alive(u))return;','function push(m,u,from,distance){if(m.skadiGuard210(u)||epic(u)||!alive(u))return;');
  replace('if(c.slot===2&&track.landed&&!immune(u)&&u.alive){','if(c.slot===2&&track.landed&&!this.skadiGuard210(u)&&!immune(u)&&u.alive){');
  replace("if(u.kind==='hero'){u.deaths++;this.emit({type:'heroKill36'","if(u.kind==='hero'){u.deaths++;this.skadiDeath210(u);this.emit({type:'heroKill36'");
  return text+'\n/* SKADI210_BATTLE_BEGIN */\n('+rules.toString()+')(Match);\n/* SKADI210_BATTLE_END */\n';
}
module.exports={patchConfig,patchCore};
