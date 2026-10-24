'use strict';
const preview=require('./preview-source.json');
const passive='每次成功施放技能强化下一次普攻，最多储存2层。每次普攻命中消耗1层，额外造成55/65/75（等级1/7/13）+30%攻击力+70%源石技艺强度的源石技艺伤害；持有强化时攻击速度提高80%。强化不随时间过期，阵亡清空。';
const descriptions=[
 '向前方半径10、120°扇形横斩，起手0.22秒后造成60/65/70/75/85+30%攻击力+60%源石技艺强度的源石技艺伤害，最外侧2单位内的敌人额外沉默1秒。起手阶段输入移动或攻击指令，斩击完成后朝该方向短冲刺3单位，不能穿墙。冷却5秒，法力40。',
 '锁定14单位内的可见敌人，突进至其身后1.8单位，沿途宽3单位造成70/75/80/85/95+75%源石技艺强度的源石技艺伤害，并削弱15%源石技艺抗性1.5秒。首次施放后6秒内参与击杀敌方干员，显形28单位内敌方干员4秒，并获得8秒内一次免费再施放；再施放不刷新该奖励。突进不能穿墙。冷却12秒，法力60。',
 '向指定位置突进至多16单位，落地半径7内造成150/175/210+80%源石技艺强度的源石技艺伤害，并眩晕1.5秒。之后剑雨跟随自身，每秒对半径9内敌人造成30/50/70+10%源石技艺强度的源石技艺伤害，持续5秒、共5轮；每个目标的剑雨基础总伤害上限600。突进不能穿墙，阵亡结束剑雨。冷却60/50/45秒，法力100。'
];
const HERO={key:'texas2',name:preview.name,officialId:preview.officialId,title:'双剑雨幕',role:'特种 · 法术刺客',avatar:'texas2',icons:[],battleModel:'texas193',walkModel:'texas193',atkAnim:'Attack',atkEnd:.65,atkScale:1,sizeMul:1,barY:8.2,range:8,disabled:false,previewOnly:false,excludeFromAIPool:false,implemented:true,unavailableReason:'',base:{level:1,hp:1090,hpPer:83,ad:76,adPer:3.8,armor:28,armorPer:3.2,mr:30,mrPer:1.4,as:.82,asPer:.024,mp:380,mpPer:40,mpRegen:7,speed:15.5},talents:[{id:'texas193',name:'德克萨斯剑术',innate:true,on:true,desc:passive}],skills:[{key:'KeyQ',label:'Q',name:'细雨无声',anim:'Attack',cd:5,mana:40,range:10,angle:120,shape:'cone',kind:'cone',color:'#d34140',desc:descriptions[0],aggro170:'direction'},{key:'KeyE',label:'E',name:'阵雨连绵',anim:'Start_2',cd:12,mana:60,range:14,width:3,shape:'line',kind:'line',color:'#d34140',desc:descriptions[1],aggro170:'direction'},{key:'KeyR',label:'R',name:'剑雨滂沱',anim:'Start_3',cd:60,mana:100,range:16,radius:7,aoe:6,shape:'circle',kind:'circle',color:'#d34140',desc:descriptions[2],aggro170:'direction'}],desc:[passive,...descriptions],recommendedBuild149m:['arena_3020','arena_3115','arena_3100','arena_3089','arena_3135','arena_3157']};
module.exports={HERO,preview,passive,descriptions};
