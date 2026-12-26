'use strict';
const {installHex206} = require('../hex007/core.cjs');
const {applyOperatorCombat} = require('../hex008/combat.cjs');
const {applySurvivorRules} = require('./survivor.cjs');
function one(s,a,b) {
  const i=s.indexOf(a);
  if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('HEX-009-b2 ambiguous anchor: '+a.slice(0,120));
  return s.slice(0,i)+b+s.slice(i+a.length);
}
const line=(src,p)=>{const v=src.split(/\r?\n/).filter(x=>x.startsWith(p));if(v.length!==1)throw Error('line '+p);return v[0];};
function correctPassive(s){
  const original=installHex206.toString(), edit=(a,b)=>{s=one(s,a,b);};
  s=applySurvivorRules(s);
  for(const p of [' const legal=',' function control(',' function packet(',' function summonSection(']){
    let restored=line(original,p);
    if(p.includes('summonSection'))restored=restored.replace("extraAD(m,p)","Math.max(0,m.hexNativeAttribute208(p,'ad')-baseStat(m,p,'ad','adPer'))");
    edit(line(s,p),restored);
  }
  edit('function shield(m,p,u,n,t,key){if(!operator(m,u)||!u.alive)',"function shield(m,p,u,n,t,key){if(!u?.alive||!operator(m,u)&&!(key==='C04'&&u.owner===p.id))");
  edit("shield(this,h,h,amount,3,'C04');","shield(this,h,h,amount,3,'C04');shield(this,h,p,amount,3,'C04');");
  edit('if(!p.alive||!operator(m,u)||info.derived||info.source!==p)', 'if(!p.alive||hero(u)&&!operator(m,u)||info.derived||info.source!==p)');
  edit('if(operator(this,u))this.hexHit206?.(h,u,info);','this.hexHit206?.(h,u,info);');
  edit('this.enemies(p,z.r,z))if(operator(this,u)){','this.enemies(p,z.r,z))if(!building(u)){');
  edit('filter(u=>hero(u)&&legal(this,p,u,3)', 'filter(u=>operator(this,u)&&legal(this,p,u,3)');
  edit('operator(this, source) && operator(this, target) && source.team !== target.team','operator(this, source) && target && source.team !== target.team');
  const reflection="  if(!info.derived&&m.hexRank206(u,'UP01')>=4&&u.alive&&loss>0&&operator(m,p)&&p.alive&&D(u,p)<=18)packet(m,u,p,loss*.15,true);";
  edit(reflection,'');
  edit("function incoming(m,p,u,loss,absorbed,info){if(!operator(m,u)||!own(m,p)||own(m,p).team===u.team)return;const s=S(u);",
       "function incoming(m,p,u,loss,absorbed,info){if(!operator(m,u)||!p||p.team===u.team)return;"+line(original,'  if(!info.derived&&m.hexRank206')+"if(!own(m,p))return;const s=S(u);");
  edit("if(teamHas(this,p.team,'UC03')&&ranged(this,p))p.ad*=1.35;","s.teamAdBonus209=0;if(teamHas(this,p.team,'UC03')&&ranged(this,p)){s.teamAdBonus209=p.ad*.35;p.ad*=1.35;}");
  edit('return values[key]??p[key]??0;', "return key==='ad'?Math.max(0,(p.ad??0)-(S(p).teamAdBonus209||0)):(p[key]??0);");
  // Recalculate only native Mon3tr from the post-Hex doctor's stats. The native
  // equipment inheritance reads hexNativeAttribute208, so UC03 never gets shared.
  const refresh=line(original,' function refreshNativeM3');
  edit(' function nativeSummoner(',refresh+'\n function nativeSummoner(');
  edit('if(!enabled(this)||!operator(this,p))return O.stats.call(this,p,...a);',
    'if(!enabled(this))return O.stats.call(this,p,...a);if(!operator(this,p)){if(p?.kaltsitPet201){const h=own(this,p);if(h){refreshNativeM3(this,h,p);return;}}return O.stats.call(this,p,...a);}');
  edit('  return out;\n };\n P.hexShopMultiplier206=', '  refreshNativeM3(this,p);return out;\n };\n P.hexShopMultiplier206=');
  // An enemy HP debuff has different targets from a friendly team buff. Do not rewrite attack,
  // armor or attack timers on lane units merely because Hex mode is running.
  edit(' P.hexInstalled206=true;',`
 function updateEnemyHp209(m){
   if(!m.hex206.enemyHpDebuff209)return;
   const teams=new Set(m.players.filter(x=>m.hexHas206(x,'UC02')).map(x=>x.team));
   for(const u of m.units){
     if(!u.alive||hero(u)||building(u)||u.kaltsitPet201||u.hexKnight206||u.hexDerived206||u.hexMirror206)continue;
     const affected=teams.size>1||(teams.size===1&&!teams.has(u.team));
     if(!affected&&!u.hexHp209)continue;
     const old=u.maxHp;if(!(old>0))continue;
     const base=u.hexHp209?.last===old?u.hexHp209.base:old, next=affected?Math.max(1,base*.8):base;
     if(next!==old){u.maxHp=next;u.hp=cl(u.hp/old*next,0,next);}
     if(affected){if(!u.hexHp209||u.hexHp209.base!==base)u.hexHp209={base,last:next};}else delete u.hexHp209;
   }
 }
 P.hexInstalled206=true;`);
  edit("allStats(this,true);emit(this,p,'selected'", "allStats(this,true);if(id==='UC02'){this.hex206.enemyHpDebuff209=true;updateEnemyHp209(this);}emit(this,p,'selected'");
  edit('this.units=this.units.filter(u=>!u.hexSection206||u.alive);return out;', 'this.units=this.units.filter(u=>!u.hexSection206||u.alive);updateEnemyHp209(this);return out;');
  return s;
}
function correctCombat(original){
  let s=original;
  const restricted=applyOperatorCombat(original);
  const edit=(a,b)=>{s=one(s,a,b);};
  edit('const enabled=m=>m.hex206?.enabled===true;', 'const enabled=m=>m.hex206?.enabled===true;\n const operator=(m,u)=>m.hexOperator208(u);');
  for(const [a,b] of [
    ['enabled(m)&&!!p&&!!(m.hexHas206','enabled(m)&&operator(m,p)&&!!(m.hexHas206'],
    ["if(!enabled(m)||p?.kind!=='hero'||['kaltsit'","if(!enabled(m)||!operator(m,p)||['kaltsit'"],
    ['if(!enabled(this))return result;const own=state(p);','if(!enabled(this)||!operator(this,p))return result;const own=state(p);'],
    ["if(!has(this,p,'UC10')||u?.kind!=='hero'","if(!has(this,p,'UC10')||!operator(this,u)"],
    ["if(r?.type==='flesh_mutation'&&p.kind==='hero')","if(r?.type==='flesh_mutation'&&operator(this,p))"],
    ["if(u.kind==='hero'&&state(u).rejection?.type==='flesh_mutation')","if(operator(this,u)&&state(u).rejection?.type==='flesh_mutation')"],
    ['info.n<=0||structure(u))return out;','info.n<=0||structure(u)||u.team===p.team)return out;'],
    ['maxHp:Math.max(1,p.maxHp*.15)',"maxHp:Math.max(1,this.hexNativeAttribute208(p,'maxHp')*.15)"],
    ['u.speed=p.speed;u.ad=100+6*((p.level||1)-1)+.25*p.ad;u.maxHp=1000+80*(p.level||1)+.3*p.maxHp;', "u.speed=m.hexNativeAttribute208(p,'speed');u.ad=100+6*((p.level||1)-1)+.25*m.hexNativeAttribute208(p,'ad');u.maxHp=1000+80*(p.level||1)+.3*m.hexNativeAttribute208(p,'maxHp');"]
  ])edit(a,b);
  edit(line(original,' P.hexSpawnKnight206='),line(restricted,' P.hexSpawnKnight206='));
  return s;
}
module.exports={correctPassive,correctCombat};
