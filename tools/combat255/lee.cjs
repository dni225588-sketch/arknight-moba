'use strict';
// COMBAT255-02. The browser exports the trio specs as its offline match config.
const assert = require('node:assert/strict');
const baseDamage = [70,100,130,160,190];
const cooldowns = [[10,9,8,7,6],[16,15,14,13,12],[120,100,80]];
const manaQ = [50,55,60,65,70];

function once(s, old, replacement) {
  const i = s.indexOf(old);
  assert(i !== -1 && i === s.lastIndexOf(old), 'COMBAT255-02 anchor: '+old.slice(0,80));
  return s.slice(0,i)+replacement+s.slice(i+old.length);
}

function revise(h) {
  assert.equal(h.key,'lee');
  assert.deepEqual([h.base.hp,h.base.hpPer,h.base.ad,h.base.adPer],[640,100,72,3.8]);
  assert.deepEqual(h.skills.map(x=>x.kind), ['lee2090','lee2091','lee2092']);
  const [q,e,r] = h.skills;
  assert.match(q.desc,/60\/90\/120\/150\/180＋80%额外攻击力/);
  assert.equal(e.radius,2);
  Object.assign(h.base,{hp:1100,hpPer:90,ad:76});
  q.desc = '向前扇形掷出3枚黄符，每枚附着在首个命中的敌人身上，3秒后造成'+baseDamage.join('/')+'＋80%额外攻击力的物理伤害，减速30%持续1.5秒。普攻使目标已有的黄符伤害提高10%，最多50%。每8秒普攻可接近目标最多3单位并贴符。自身最多同时贴3枚，可叠在同一目标上。消耗'+manaQ.join('/')+'法力，冷却'+cooldowns[0].join('/')+'秒。';
  e.radius = 3.5;
  e.desc = '消失0.3秒后在9单位内的指定位置现身，击退半径3.5内的敌人3单位，并立即引爆其身上的黄符。位移本身不造成伤害。冷却'+cooldowns[1].join('/')+'秒。';
  r.desc = '选择28单位内生命低于70%的另一名友方干员，吟唱3秒后传送至其身边，展开半径8的法阵，持续6秒。阵内普攻射程变为8，剑气对目标造成普通攻击伤害，并震退阵内敌人，间隔0.5秒。在阵内引爆黄符可为目标重新贴1枚符，间隔2秒。冷却'+cooldowns[2].join('/')+'秒。';
  h.desc = [h.talents[0].desc, q.desc, e.desc, r.desc];
}

function config(cfg) {
  revise(cfg.heroes.lee);
  return cfg;
}

function core(s) {
  s = once(s,'const n=(30+30*rank(p,0)+.8*bonus(m,p))*(1+.1*mark.amp);',
    'const n=('+JSON.stringify(baseDamage)+'[rank(p,0)-1]+.8*bonus(m,p))*(1+.1*mark.amp);');
  s = once(s,'const s=S(p),k=rank(p,i)-1;if(s.blink||s.channel)return false;',
    'const s=S(p),k=rank(p,i)-1;if(!Number.isInteger(rank(p,i))||k<0||k>(i===2?2:4)||s.blink||s.channel)return false;');
  return s;
}

function client(s) {
  const specs = s.match(/const TRIO209_SPECS=(\{[^\r\n]+\});/);
  assert(specs,'TRIO209_SPECS');
  const h = JSON.parse(specs[1]).lee;
  const before = JSON.stringify(h);
  revise(h);
  s = once(s,before,JSON.stringify(h));
  // Both HUDs, aim and commit read the live skill object, not the export spec.
  const anchor = 'const prevStatus = tacticalStatus, prevRecast = tacticalRecast;';
  s = once(s,anchor,`// LEE255_RANKS_BEGIN
const leeCooldowns255 = ${JSON.stringify(cooldowns)}, leeMana255 = ${JSON.stringify(manaQ)};
const leeRank255 = i => Math.max(0, (skillLv[i] || 1) - 1);
Object.defineProperty(HEROES.lee.skills[0], 'mana', {
  enumerable:true, configurable:true,
  get(){return hero.key==='lee' ? leeMana255[leeRank255(0)] ?? 50 : 50;}
});
const beforeLeeCd255 = skillCdBase;
skillCdBase = function(i){
  if(hero.key==='lee' && leeCooldowns255[i]) return leeCooldowns255[i][leeRank255(i)] ?? leeCooldowns255[i][0];
  return beforeLeeCd255.apply(this,arguments);
};
// LEE255_RANKS_END
${anchor}`);
  // Generic circles add reach(1) padding. These radii are already in world units.
  const aimAnchor = 'if(glad254){t=glad254.to;if(i===2)r=sk.radius;}';
  s = once(s,aimAnchor,aimAnchor+"\nif(hero.key==='lee' && (i===1 || i===2)) r=sk.radius;");
  return once(s,'else ring(end.x,end.z,3,ink,.35);break;', 'else ring(end.x,end.z,3.5,ink,.35);break;');
}
module.exports={core,client,config};
