'use strict';
// COMBAT254-04. Shared combat tuning for the authoritative and embedded cores.
const assert = require('node:assert/strict');
const Q_WIDTH = 4.4;
const Q = [65, 95, 125, 155, 185], E = [55, 80, 105, 130, 155], R = [70, 105, 140];
const qAD = 100, eAD = 85, rAD = 80;
const text = [
  `向前方20距离挥出宽${Q_WIDTH}的钩索，0.25秒后造成${Q.join('/')}＋${qAD}%攻击力物理伤害。敌方干员、小兵和普通或精英野怪向自己牵引最多8，停在身前2.5。首领免疫牵引，墙体阻挡攻击和牵引。储存2次，串行充能14/13/12/11/10秒，施放间隔至少0.65秒，法力40。`,
  `0.25秒内向前突进6，沿途造成${E.join('/')}＋${eAD}%攻击力物理伤害并减速30%，持续1.25秒。不能穿墙。结束后3秒内，Q或R对敌方干员造成伤害时返还本次E总冷却的20%。每次Q、每轮R各限1次，最多返还60%。冷却14/13/12/11/10秒，法力55。`,
  `锁定22内可见的敌方战斗单位，不能选防御塔或核心。0.4秒后在目标原位置形成半径6的漩涡，持续4.5秒。束缚圈内主目标1.2秒，圈内减速35/40/45%。每1.5秒造成${R.join('/')}＋${rAD}%攻击力源石技艺伤害并向中心拉4，共3次。结束时向身前牵引最多14，不追加伤害。首领免控。引导可移动，不能普攻或施法。眩晕、击飞、沉默、压制或死亡会打断，受伤、减速和束缚不会。结束或中断后冷却90/80/70秒，法力100。`
];
function replaceOnce(s, old, next) {
  const i = s.indexOf(old);
  assert(i >= 0 && s.lastIndexOf(old) === i, 'Missing or repeated Gladiia anchor: '+old.slice(0, 60));
  return s.slice(0, i) + next + s.slice(i + old.length);
}
function tune(hero) {
  assert.equal(hero.key, 'gladiia');
  const {q, e, r} = hero.mechanics171;
  assert.deepEqual([q.width, hero.skills[0].width, q.damageBase, e.damageBase, r.pulseDamageBase],
    [3, 3, [50,75,100,125,150], [40,60,80,100,120], [50,80,110]]);
  assert.deepEqual([q.damageAD, e.damageAD, r.pulseDamageAD], [.9,.7,.7]);
  Object.assign(q, {width:Q_WIDTH, damageBase:Q.slice(), damageAD:qAD/100});
  Object.assign(e, {damageBase:E.slice(), damageAD:eAD/100});
  Object.assign(r, {pulseDamageBase:R.slice(), pulseDamageAD:rAD/100});
  hero.skills[0].width = q.width;
  hero.skills.forEach((skill, i) => {
    assert.equal(skill.name, [q,e,r][i].name);
    skill.desc = text[i];
    if (hero.desc.length === 6) hero.desc[i+3] = skill.label+' '+skill.name+'：'+skill.desc;
  });
  hero.desc[2] = 'R不能锁定防御塔或核心。引导期间可移动，不能普攻或施法，会被硬控或沉默打断。';
}
function config(cfg) { tune(cfg.heroes.gladiia); return cfg; }
function core(s) {
  s = replaceOnce(s, 'lineHit(u,a,b,3)', 'lineHit(u,a,b,v.width)');
  s = replaceOnce(s, 'lineHit(u,before,at,3)', 'lineHit(u,before,at,spec(m,p).e.width)');
  // Use the same wall sweep and finite line (not a rounded cap) for client previews.
  const kinds = "['hero','minion','camp','crab','summon','construct','sentry'].includes(u.kind)";
  const tail = ';\n const moving=(m,p)=>!!p.gladiiaMotion171';
  s = replaceOnce(s, kinds+tail,'combatUnit254(u)'+tail);
  s = replaceOnce(s, 'P.gladiiaLevel171=function(u)', `function combatUnit254(u){return ${kinds};}
 Match.gladiiaAim254={sweep,lineHit,combatUnit254};
 P.gladiiaLevel171=function(u)`);
  // Keep existing interrupt conditions. air149y applies a stun before its airborne flag.
  s = replaceOnce(s, "event(m,p,'rCancel',2,{x:r.x,z:r.z,reason});", `const cause254=reason==='death'?'阵亡':p.suppress23>0?'压制':p.silence23>0?'沉默':p.stun>0||p.air149y?.until>m.t?'眩晕或击飞':'无法行动';
  event(m,p,'rCancel',2,{x:r.x,z:r.z,reason,cause254});`);
  return s;
}
// A snapshot only includes visible units. Server timers become remaining seconds in the client.
function gladiiaEligible254(u, me) {
  return u.alive && u.team!==me.team && u.visible!==false && !u.chess23 &&
    !(u.equipment160?.stasis>0) && !(u.timeEnd159F?.remaining>0) &&
    !u.schwarz149m?.untargetable && CORE23.Match.gladiiaAim254.combatUnit254(u);
}
function gladiiaTarget254(point) {
  const me = LAN.me;
  if (!me || !point) return null;
  let best = null, nearest = 4;
  for (const u of LAN.snapshot?.units || []) {
    if (!gladiiaEligible254(u,me)) continue;
    if (Math.hypot(u.x-me.x,u.z-me.z) > HEROES.gladiia.skills[2].range+1e-7) continue;
    if (point.target) {
      if (point.target === u.id) return u;
      continue;
    }
    const d = Math.hypot(u.x-point.x,u.z-point.z);
    if (d <= nearest && (!best || d < nearest || String(u.id).localeCompare(String(best.id)) < 0)) {
      best = u; nearest = d;
    }
  }
  return best;
}
function gladiiaPreview254(i, point, sk) {
  const api = CORE23.Match.gladiiaAim254;
  const from = {x:charX,z:charZ};
  let to = point, locked = null;
  if (i < 2) {
    if (!local23 && (gladiiaMap254 !== MAP || gladiiaSolids254 !== SOLIDS)) {
      gladiiaMap254 = MAP; gladiiaSolids254 = SOLIDS;
      gladiiaNav254 = new CORE23.Navigator(SOLIDS,MAP.halfX||84,MAP.duel149h);
    }
    const dx = point.x-charX, dz = point.z-charZ, d = Math.hypot(dx,dz);
    const end = d > 1e-7 ? {x:charX+sk.range*dx/d,z:charZ+sk.range*dz/d} :
      {x:charX,z:charZ+(LAN.me.face>=0?1:-1)*sk.range};
    to = api.sweep(local23 || {map:MAP,nav:gladiiaNav254},from,end);
  } else {
    locked = gladiiaTarget254(point);
    if (locked) to = {x:locked.x,z:locked.z};
  }
  const marks = [];
  if (i < 2 || locked) for (const u of LAN.snapshot?.units || []) {
    if (!gladiiaEligible254(u,LAN.me)) continue;
    if (i === 2 ? Math.hypot(u.x-to.x,u.z-to.z)<=sk.radius : api.lineHit(u,from,to,sk.width)) marks.push(u);
  }
  return {to,marks,locked};
}
function client(s) {
  for (const marker of ['HEROES.gladiia=', 'CONFIG_PATCH170.heroes.gladiia=', 'const GLADIIA_SKINFX_Q171=']) {
    const start = s.indexOf(marker), end = s.indexOf(';',start);
    assert(start>=0 && end>start);
    const row = JSON.parse(s.slice(start+marker.length,end));
    if (row.key) tune(row);
    else { assert(row.desc.startsWith('前方20距离、宽3直线')); row.desc = text[0]; }
    s = replaceOnce(s, s.slice(start,end), marker+JSON.stringify(row));
  }
  const old = s.split('\n').find(l=>l.startsWith(" if(hero.key==='gladiia'&&i===2&&LAN.active&&!point?.target)"));
  assert(old?.includes("请选择范围内可见的敌方战斗单位"));
  s = replaceOnce(s, old, ` if(hero.key==='gladiia'&&i===2&&LAN.active){
   const target=gladiiaTarget254(point);
   if(!target){tacticalNotice('请选择可见的敌方战斗单位，不能选防御塔或核心');return;}
   point={...point,target:target.id};
 }`);
  s = replaceOnce(s, "tacticalNotice('碎漩狂舞中断')", "tacticalNotice('碎漩狂舞中断'+(e.cause254?' · '+e.cause254:''))");
  s = replaceOnce(s, 'const gladiiaCommitBase171=commitSkill;', `let gladiiaMap254,gladiiaSolids254,gladiiaNav254;
${gladiiaEligible254}
${gladiiaTarget254}
${gladiiaPreview254}
const gladiiaCommitBase171=commitSkill;`);
  const anchor='const ther233=LAN.active&&hero.key==="theresis";';
  s = replaceOnce(s, anchor, `const glad254=LAN.active&&LAN.me&&hero.key==='gladiia'&&gladiiaPreview254(i,t,sk);
if(glad254){t=glad254.to;if(i===2)r=sk.radius;}
`+anchor);
  s = replaceOnce(s, 'ther233?theresisMarks233(i,t,sk):', 'glad254?glad254.marks:ther233?theresisMarks233(i,t,sk):');
  s = replaceOnce(s, 'if(ther233)hit=true;else if(shape===', 'if(glad254||ther233)hit=true;else if(shape===');
  s = replaceOnce(s, 'const extra=hero.key==="ascln"&&i===1?', `const extra=glad254&&i===2?(glad254.locked?'锁定目标当前位置 · 引导可被打断':'请选择敌方战斗单位 · 不能选防御塔或核心'):hero.key==="ascln"&&i===1?`);
  return s;
}
module.exports = {core,client,config};

