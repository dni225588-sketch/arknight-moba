'use strict';

// Isolated authoring data. This file is not registered in any released game.
const SPEC = require('../art-source/talulah202/spec.json');
const { installTalulah202 } = require('../art-source/talulah202/core.js');
const list = xs => xs.join('/');
const pct = n => `${Math.round(n * 100)}%`;

const TEXT = {
  passive: `伤害技能命中叠加标记，持续${SPEC.passive.duration}秒；${SPEC.passive.threshold}层时引爆，造成${list(SPEC.passive.detonationBase)}+${pct(SPEC.passive.healthRatio)}最大生命+${pct(SPEC.passive.apRatio)}法强的法术伤害。每次引爆获得1层永久效果，每层增加${SPEC.passive.healthPerPermanent}最大生命，最多${SPEC.passive.maxPermanent}层。`,
  q: `强化接下来${SPEC.q.charges}次命中的普攻，持续${SPEC.q.duration}秒。以目标为中心造成半径${SPEC.q.radius}的法术伤害：${list(SPEC.q.base)}+${pct(SPEC.q.adRatio)}攻击力+${pct(SPEC.q.apRatio)}法强，并叠加标记。冷却${list(SPEC.q.cooldown)}秒。`,
  w: `获得${SPEC.w.duration}秒护盾（${list(SPEC.w.shieldBase)}+${pct(SPEC.w.healthRatio)}最大生命）和${list(SPEC.w.resist)}双抗，储存期间受到的减伤后敌方伤害的${pct(SPEC.w.storeFraction)}（包括护盾吸收），最多储存自身最大生命的${pct(SPEC.w.storeCapMaxHealth)}。再次施放朝前方扇形斩击，造成${list(SPEC.w.slashBase)}+${pct(SPEC.w.apRatio)}法强加储存值的法术伤害；释放后双抗结束，护盾持续到原定时间。冷却${list(SPEC.w.cooldown)}秒。`,
  extra: `冲向范围${SPEC.extra.range}内的一名友方干员或可见敌人。对友军施放时，抵达为其提供${SPEC.extra.shieldDuration}秒护盾（${list(SPEC.extra.shieldBase)}+${pct(SPEC.extra.apRatio)}法强）；${SPEC.extra.retaliationDuration}秒内攻击塔露拉或该友军的敌人获得标记，同一攻击者对每位受保护者最多每秒触发一次。对敌施放时，对路径中的敌人各造成${list(SPEC.extra.damageBase)}+${pct(SPEC.extra.damageApRatio)}法强的法术伤害，并施加${SPEC.extra.burnDuration}秒灼烧，每秒造成${list(SPEC.extra.burnBase)}+${pct(SPEC.extra.burnApRatio)}法强的法术伤害；灼烧不会重复叠加被动标记。冲刺可被控制或墙体打断，友军离开落点时无法获得护盾。技能随角色等级1/5/9/13/17自动成长，不消耗技能点。冷却${list(SPEC.extra.cooldown)}秒。`,
  r: `向指定方向原地引导${SPEC.r.channel}秒，随后在前方宽${SPEC.r.width}、长${SPEC.r.length}的区域释放${SPEC.r.waves}波火雨（约半段河道面积，地图边缘截断），每10层永久效果增加1波，最多${SPEC.r.maxWaves}波。${SPEC.r.columns}列簇火隔列留空，单颗爆炸半径${SPEC.r.impactRadius}（按单位实体边缘判定，范围受火雨区域限制），每个目标每波只受一次伤害：${list(SPEC.r.base)}+${pct(SPEC.r.apRatio)}法强的法术伤害，附加由${pct(SPEC.r.slow)}逐渐衰减的减速，基础时长${SPEC.r.slowDuration}秒。冷却${list(SPEC.r.cooldown)}秒。`
};

// The game currently reserves skill index 3 for passive upgrades. The separate
// ally-dash ability is described in extraSkill202, not inserted into that slot.
const HERO = {
  key: 'talulah', name: '塔露拉', title: '火焰与誓言', role: '战士|坦克',
  implemented: false, disabled: true, range: 8,
  base: { level: 1, hp: 1240, hpPer: 98, ad: 76, adPer: 4.1, armor: 38,
    armorPer: 3.9, mr: 32, mrPer: 1.6, as: .76, asPer: .02, mp: 390,
    mpPer: 40, mpRegen: 7, speed: 15.4, range: 8 },
  talents: [{ id: 'talulah_flame202', name: '焰印', innate: true, on: true, desc: TEXT.passive }],
  skills: [
    { key: 'KeyQ', label: 'Q', name: '烈焰双斩', cd: SPEC.q.cooldown[0], mana: SPEC.q.mana, range: 8, self: true, shape: 'self', kind: 'talulahQ202', desc: TEXT.q },
    { key: 'Space', label: '空格', name: '蓄焰反击', cd: SPEC.w.cooldown[0], mana: SPEC.w.mana, range: SPEC.w.coneRange, shape: 'cone', kind: 'talulahW202', desc: TEXT.w },
    { key: 'KeyR', label: 'R', name: '火雨', cd: SPEC.r.cooldown[0], mana: SPEC.r.mana, range: SPEC.r.length, width: SPEC.r.width, impactRadius: SPEC.r.impactRadius, shape: 'line', kind: 'talulahR202', desc: TEXT.r }
  ],
  extraSkill202: { name: '守护冲锋', kind: 'talulahExtra202', range: SPEC.extra.range,
    command: 'talulahExtra', autoLevels: [1, 5, 9, 13, 17], desc: TEXT.extra },
  desc: [TEXT.passive, TEXT.q, TEXT.w, TEXT.extra, TEXT.r]
};

module.exports = { HERO, SPEC, TEXT, installTalulah202 };
