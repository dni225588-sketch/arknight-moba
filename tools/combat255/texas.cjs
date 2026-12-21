'use strict';
// COMBAT255-01 — boost rank growth without changing AP scaling, crowd control or resets.
const assert = require('node:assert/strict');
const ranks = [
  ['q', [60,65,70,75,85], [75,100,125,150,175]],
  ['e', [70,75,80,85,95], [85,105,125,145,165]],
  ['r', [150,175,210], [175,225,275]]
];
function once(s, old, next) {
  const i = s.indexOf(old);
  assert(i>=0 && s.lastIndexOf(old)===i,'Missing or ambiguous Texas anchor: '+old);
  return s.slice(0,i)+next+s.slice(i+old.length);
}
function core(s) {
  const start=s.indexOf('/* TEXAS194_RULES_BEGIN */'), end=s.indexOf('/* TEXAS194_RULES_END */');
  assert(start>=0 && end>start);
  let body=s.slice(start,end);
  for (const [key,old,next] of ranks) {
    const token = key+':{base:';
    body=once(body,token+JSON.stringify(old),token+JSON.stringify(next));
  }
  return once(s,s.slice(start,end),body);
}
function tune(h) {
  assert.equal(h.key,'texas2');
  assert.equal(h.desc[0],h.talents[0].desc);
  // The roster already renders talents in its own section, filtering 天赋： from h.desc.
  h.desc[0]='天赋：'+h.desc[0];
  ranks.forEach(([key,old,next],i)=>{
    const skill=h.skills[i];
    assert.equal(skill.label,key.toUpperCase());
    assert.equal(h.desc[i+1],skill.desc);
    let text=once(skill.desc,old.join('/'),next.join('/'));
    if (key==='r') text=once(text,'每个目标的剑雨基础总伤害上限600','每名目标承受的五轮剑雨合计上限600（含技艺强度加成，减伤前计算，不含落地伤害）');
    skill.desc=text;
    h.desc[i+1]=skill.label+' · '+skill.name+'：'+text;
  });
}
function config(cfg) { tune(cfg.heroes.texas2); return cfg; }
function client(s) {
  const marker='var TEXAS193_ASSETS=',start=s.indexOf(marker),end=s.indexOf(';',start);
  assert(start>=0 && end>start);
  const row=JSON.parse(s.slice(start+marker.length,end));
  tune(row.hero);
  s=once(s,s.slice(start,end),marker+JSON.stringify(row));
  // Q and E have fixed base cooldowns; leave haste and the pre-existing R curve intact.
  const r="if(hero.key==='texas2'&&i===2)return[60,50,45]";
  return once(s,r,"if(hero.key==='texas2'&&(i===0||i===1))return skills[i].cd;"+r);
}
module.exports={core,client,config};
