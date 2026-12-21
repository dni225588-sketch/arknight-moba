'use strict';
const assert=require('node:assert/strict');
const rate=7, cap=35;
function tune(h) {
 const t=h.talents.find(t=>t.name==='弱肉强食'),s=h.mechanics171.talents.survival;
 assert.deepEqual([s.perLevelDamageBonus,s.maxBonus],[.05,.25]);
 assert(t.desc.includes('每领先1级提高5%，最多25%')&&s.targetLevels.boss.includes('25%'));
 t.desc=t.desc.replace('每领先1级提高5%，最多25%', '每领先1级提高'+rate+'%，最多'+cap+'%');
 s.perLevelDamageBonus=rate/100;s.maxBonus=cap/100;
 s.targetLevels.boss=s.targetLevels.boss.replace('25%',cap+'%');
 s.formula='1 + min('+s.maxBonus+', max(0, casterLevel - targetCombatLevel) * '+s.perLevelDamageBonus+')';
 for(const e of s.examples)e.bonus=Math.min(cap,e.levelDelta*rate)/100;
}
function config(cfg){tune(cfg.heroes.gladiia);return cfg;}
function core(s){
 const old='if(l!==null)n*=1+Math.min(.25,Math.max(0,(p.level||1)-l)*.05);';
 assert.equal(s.split(old).length,2);
 return s.replace(old,'if(l!==null){const talent=spec(this,p).talents.survival;n*=1+Math.min(talent.maxBonus,Math.max(0,(p.level||1)-l)*talent.perLevelDamageBonus);}');
}
function client(s){
 for(const key of ['HEROES.gladiia=', 'CONFIG_PATCH170.heroes.gladiia=']){
  const i=s.indexOf(key),end=s.indexOf(';',i);
  assert(i>=0&&s.lastIndexOf(key)===i&&end>i);
  const h=JSON.parse(s.slice(i+key.length,end));
  tune(h);s=s.slice(0,i+key.length)+JSON.stringify(h)+s.slice(end);
 }
 assert(!s.includes('每领先1级提高5%，最多25%'));
 return s;
}
module.exports={core,config,client};
