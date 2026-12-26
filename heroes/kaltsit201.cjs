'use strict';
const SPEC=require('../art-source/kaltsit201/spec.json');
const list=a=>a.join('/'),pct=x=>Math.round(x*10000)/100+'%';
const TEXT={
 passive:`医师：射程${SPEC.doctor.range}，普攻治疗友方干员或M3，回复${SPEC.doctor.healBase}+每级${SPEC.doctor.healPerLevel}+${pct(SPEC.doctor.healAP)}法强；M3跟随时对其治疗减半，可治疗自身。M3拥有${pct(SPEC.pet.healthFraction)}未拆分最大生命，普攻造成40–80+${pct(SPEC.pet.attackAP)}法强+${pct(SPEC.pet.bonusADFraction)}额外攻击力的物理伤害，射程${SPEC.pet.range}。M3在场时凯尔希生命／双抗按40%分配，退场时为60%，切换保持生命比例。跟随且距离${SPEC.doctor.followShareRange}内，M3承接70%敌方伤害，泉水及自耗除外；远离治疗范围后失去继承双抗。`,
 reconstruct:`不毁重构：M3被击倒时在半径${SPEC.reconstruct.radius}内造成40–100+${pct(SPEC.reconstruct.damageAP)}法强的真实伤害及0.4–1秒眩晕；每${SPEC.reconstruct.bonusHealthStep}额外最大生命增加0.1秒，最多额外1秒。${SPEC.pet.respawn}秒后重建。M3退场时E/R不可施放且暂停冷却，Q仍可防身。凯尔希死亡会撤离M3，不触发自爆。`,
 q:`指令：结构加固。持续${SPEC.q.duration}秒，凯尔希和M3获得${list(SPEC.q.armor)}护甲，凯尔希另获${SPEC.q.ownerPhysicalReduction.map(pct).join('/')}物理减伤。点按保持M3状态；拖拽指挥M3冲撞至治疗范围内目标点，沿途造成${pct(SPEC.q.damageArmor)}M3护甲+${pct(SPEC.q.damageAP)}法强的物理伤害并击退。额外生命提高击退时长，最多1秒。冷却${list(SPEC.q.cd)}秒，消耗${SPEC.q.mana}法力。`,
 e:`指令：战术协同。点按由M3向前方${SPEC.e.coneAngle}°、半径${SPEC.e.coneRange}横扫，造成${list(SPEC.e.damage)}+${pct(SPEC.e.damageAP)}法强的物理伤害；拖拽指挥M3冲锋，沿途造成${list(SPEC.e.dashDamage)}+${pct(SPEC.e.dashAP)}法强的物理伤害。召回指令会冲回跟随位置。冷却${list(SPEC.e.cd)}秒，消耗${SPEC.e.mana}法力。`,
 r:`指令：熔毁。M3强化${SPEC.r.duration}秒，获得${SPEC.r.power.map(pct).join('/')}双强，增益每秒衰减1个百分点；期间M3普攻与Q/E伤害转为真实伤害。若未参与有效干员击倒，结束时M3损失${pct(SPEC.r.penaltyHealthFraction)}最大生命，可导致退场。凯尔希仍以普攻治疗。冷却${list(SPEC.r.cd)}秒，消耗${SPEC.r.mana}法力。`
};
const HERO={key:'kaltsit',name:'凯尔希',title:'重构与熔毁',role:'辅助 / 战士',avatar:'kaltsit',implemented:true,disabled:false,range:SPEC.doctor.range,battleModel:'kaltsit',walkModel:'kaltsitWalk201',atkAnim:'Attack',atkEnd:.6,atkScale:1.8,sizeMul:1,
 base:{level:1,...SPEC.base},talents:[{id:'kaltsitDoctor201',name:'医师与Mon3tr',innate:true,on:true,desc:TEXT.passive},{id:'kaltsitReconstruct201',name:'不毁重构',innate:true,on:true,desc:TEXT.reconstruct}],
 skills:[
  {key:'KeyQ',label:'Q',name:'结构加固',kind:'kaltsitQ201',range:SPEC.doctor.range,radius:SPEC.doctor.range,shape:'circle',self:false,cd:SPEC.q.cd[0],mana:SPEC.q.mana,desc:TEXT.q},
  {key:'KeyE',label:'E',name:'战术协同',kind:'kaltsitE201',range:SPEC.doctor.range,radius:SPEC.e.coneRange,angle:SPEC.e.coneAngle,shape:'circle',self:false,cd:SPEC.e.cd[0],mana:SPEC.e.mana,desc:TEXT.e},
  {key:'KeyR',label:'R',name:'熔毁',kind:'kaltsitR201',range:0,shape:'self',self:true,cd:SPEC.r.cd[0],mana:SPEC.r.mana,duration:SPEC.r.duration,desc:TEXT.r}
 ],desc:[TEXT.passive+' '+TEXT.reconstruct,TEXT.q,TEXT.e,TEXT.r],mechanics201:SPEC};
module.exports={SPEC,HERO,TEXT};
