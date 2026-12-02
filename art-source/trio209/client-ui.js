'use strict';
const trioIds = Object.keys(TRIO209_SPECS);
const moduleLabels = {frost:'制冷', laser:'激光', armed:'武装'};
const builds = {
  ray:{style:'侦察狙击 · 打野／射手', tip:'用沙地兽标出猎物。留兽可以远狙，召回后可以翻滚。', start:['arena_1036','arena_2003'], items:['arena_3006','arena_3031','arena_3094','arena_3036','arena_3072','arena_3026']},
  magallan:{style:'无人机阵地 · 支援', tip:'E 部署当前模块；Q 切换会收回场上全部无人机，三种模块各自计算大招冷却。', start:['arena_1056','arena_2003'], items:['arena_3020','arena_3115','arena_3116','arena_3157','arena_3135','arena_3089']},
  lee:{style:'黄符反手 · 游走', tip:'普攻叠高黄符伤害，E 可以提前引爆；留意可用 R 支援的低血队友。', start:['arena_1055','arena_2003'], items:['arena_3047','arena_3078','arena_3053','arena_3065','arena_3026','arena_3748']}
};
for (const id of trioIds) {
  // Older global balance passes scale all registered operators, including
  // additions. These three definitions already use the server's world units.
  const h = HEROES[id], authored = TRIO209_SPECS[id];
  Object.assign(h.base, authored.base);
  h.range = authored.range;
  for (let i = 0; i < 3; i++) Object.assign(h.skills[i], authored.skills[i]);
  const unit = HERO_UNITS['hu_'+id];
  if (unit) {
    unit.range = h.range;
    unit.ranged = id !== 'lee';
    unit.attack = h.atkAnim;
  }
  const entries = h.skills.map(s => s.desc);
  LAN_SKILLS[id] = entries;
  tacticalDescriptions[id] = entries;
  SKILL_VFX_DATA[id] = h.skills.map(s => ({name:s.name, color:s.color, shape:s.shape, phases:{cast:[],hit:[],loop:[],end:[]}}));
  BUILDS17[id] = {...builds[id], why:[], situ:[]};
}
const exportConfig = window.__EXPANSION.config;
window.__EXPANSION.config = function() {
  const c = exportConfig.apply(this, arguments);
  for (const id of trioIds) c.heroes[id] = JSON.parse(JSON.stringify(TRIO209_SPECS[id]));
  return c;
};

const ownState = () => LAN.active && LAN.me?.alive && LAN.me?.trio209 && LAN.me.hero === hero.key ? LAN.me.trio209 : null;
function stateText(i, s) {
  if (!s || !(skillLv[i] > 0)) return null;
  if (hero.key === 'ray') {
    if (i === 0) return {recall:'召回沙地兽', return:'沙地兽返航', roll:'向目标点翻滚'}[s.qPhase];
    if (i === 1 && s.qPhase === 'recall') return '指令扑咬';
    if (i === 2) return {select:'选择狙击目标', aim:'正在瞄准', boost:'疾速装填'}[s.rPhase];
  }
  if (hero.key === 'magallan') {
    if (i === 0) return (moduleLabels[s.mode] || '制冷')+'模块';
    if (i === 1) return '库存 '+(s.charges ?? 0)+'/3';
    if (i === 2 && (skillCd[2] || 0) < .05) return (moduleLabels[s.mode] || '制冷')+'强化';
  }
  if (hero.key === 'lee' && i === 2 && s.field?.remaining > 0) return '法阵 '+Math.ceil(s.field.remaining)+'s';
  return null;
}
const prevStatus = tacticalStatus, prevRecast = tacticalRecast;
tacticalStatus = function(i) {return stateText(i,ownState()) || prevStatus.apply(this,arguments);};
tacticalRecast = function(i) {
  const s = ownState();
  if (s && hero.key === 'ray' && ((i === 0 && ['recall','roll'].includes(s.qPhase)) || (i === 2 && s.rPhase === 'select'))) return true;
  return prevRecast.apply(this, arguments);
};
const prevSkillRows = skillRows10;
skillRows10 = function(unit) {
  const u = unit || (LAN.active ? LAN.me : null), rows = prevSkillRows.apply(this, arguments);
  if (u?.hero !== 'ray' || !u.alive || !u.trio209) return rows;
  const ammo = Math.max(0, Math.min(8, u.trio209.ammo || 0));
  return rows.concat({kind:'ammo', label:'弹匣', value:ammo, max:8, above149y:false, ammoHUD1951:true, ammoText1951:ammo+'/8'});
};
const prevIndicator = indicatorSkill;
indicatorSkill = function(i, id = hero.key) {
  const sk = prevIndicator.apply(this, arguments);
  if (!trioIds.includes(id)) return sk;
  const state = ownState();
  if (id === 'ray' && i === 2 && state?.rPhase === 'select') {
    // Targeted scope can shoot beyond ordinary range only at a scouted unit.
    // The spatial targeting below resolves visibility and exact actor ID.
    const ownPet = (LAN.snapshot?.trioSummons209 || []).find(p => p.owner === LAN.id);
    const petRange = ownPet ? Math.hypot(ownPet.x-charX, ownPet.z-charZ) + 6 : 0;
    return {...sk, self:false, shape:'circle', range:Math.max(14,petRange), aoe:1.15};
  }
  if (id === 'ray' && i === 0 && state?.qPhase === 'roll') return {...sk,self:false,shape:'line',range:7,width:1};
  if (id === 'magallan' && i === 2 && state?.mode !== 'laser') return {...sk,self:true,shape:'selfCircle'};
  return sk;
};
function targetAt(point, friendly) {
  if (!point || !LAN.me) return null;
  const choices = (LAN.snapshot?.units || []).filter(u =>
    u.alive && u.visible !== false && u.id !== LAN.id &&
    (friendly ? u.kind === 'hero' && u.team === LAN.me.team && u.hp < u.maxHp*.7 :
      u.team !== LAN.me.team && !['tower','base','sentry','trioMimic'].includes(u.kind) && !u.chess23));
  const distance = u => Math.hypot(u.x-point.x, u.z-point.z);
  choices.sort((a,b) => distance(a)-distance(b));
  return choices[0] && distance(choices[0]) <= 4 ? choices[0] : null;
}
const prevCommit = commitSkill;
commitSkill = function(i, point) {
  const s = ownState();
  if (!s || i !== 2) return prevCommit.apply(this, arguments);
  if (hero.key === 'lee' || (hero.key === 'ray' && s.rPhase === 'select')) {
    const t = targetAt(point,hero.key === 'lee');
    if (!t) {tacticalNotice(hero.key === 'lee' ? '请选择生命低于 70% 的友方干员' : '请选择可见的敌方目标');return;}
    recallCancel('施法');stopAim();
    return lanCmd({type:'skill', i, target:t.id, p:{x:t.x,z:t.z,target:t.id}});
  }
  return prevCommit.apply(this, arguments);
};
const prevAim = beginAim;
beginAim = function(i) {
  const s = ownState();
  if (s && hero.key === 'ray' && i === 2 && s.rPhase === 'select') {
    if (SET21.scheme === 'lol') return commitSkill(i, mouseWorld);
    if (aiming === i) return commitSkill(i, aimTargetFor(i));
    aiming = i;updateIndicator();return;
  }
  if (s && skillLv[i] > 0 && ((hero.key === 'ray' && ((i === 2 && s.rPhase === 'ready') || (i === 0 && s.qPhase === 'recall'))) ||
      (hero.key === 'magallan' && i === 2 && s.mode !== 'laser'))) return commitSkill(i, {x:charX,z:charZ});
  return prevAim.apply(this, arguments);
};
const prevMobileAim = mobileAimRefresh149o;
mobileAimRefresh149o = function(a) {
  const out = prevMobileAim.apply(this, arguments);
  if (a && !a.moved && a.kind === 'skill' && a.i === 2 && hero.key === 'lee' && ownState()) {
    const allies = LAN.snapshot.units.filter(u => u.kind === 'hero' && u.alive && u.visible !== false &&
      u.id !== LAN.id && u.team === LAN.me.team && u.hp < u.maxHp*.7 && Math.hypot(u.x-charX,u.z-charZ) <= a.range);
    allies.sort((x,y) => x.hp/x.maxHp-y.hp/y.maxHp);
    if (allies.length) {a.p={x:allies[0].x,z:allies[0].z};mobileMouse149o(a.p);updateIndicator();}
  }
  return out;
};
