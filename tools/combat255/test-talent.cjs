'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {browserCoreRange}=require('../add-theresis.cjs'),W=require('../workflow.cjs');
const game=process.argv[2],read=f=>fs.readFileSync(path.join(game,f),'utf8');
const rt=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]),cfg=JSON.parse(read('lan-config.json'));
const {bodyStart,bodyEnd}=browserCoreRange(rt);
const hero=cfg.heroes.gladiia,t=hero.mechanics171.talents.survival;
assert.deepEqual([t.perLevelDamageBonus,t.maxBonus],[.07,.35]);
for(const key of ['HEROES.gladiia=', 'CONFIG_PATCH170.heroes.gladiia=']){
 const i=rt.indexOf(key),h=JSON.parse(rt.slice(i+key.length,rt.indexOf(';',i)));
 assert.deepEqual(h.mechanics171.talents.survival,t);
 assert.equal(h.talents[1].desc,hero.talents[1].desc);
 assert(h.talents[1].desc.includes('7%，最多35%'));
}
function suite(src){
 const module={exports:{}};
 new Function('module','exports','require',src)(module,module.exports,require);
 const {Match,Navigator}=module.exports;
 const m=new Match(cfg,[{id:'me',team:'A',hero:'gladiia'},{id:'foe',team:'E',hero:'chen'}],{fillAI:false});
 const [p,u]=m.players;m.t=22;m.wave=999;m.nav=new Navigator([],84);
 m.units=m.players.slice();
 const mob=m.add({id:'minion1',kind:'minion',x:3,z:0,team:'E',maxHp:999999,hp:999999,armor:0,mr:0});
 Object.assign(p,{level:17,x:0,z:0,skillLv:[5,5,3]});m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
 const delta=[];
 function hit(target,magic=false,slot=null,pure=false,fixed=false){
  const hp=target.hp;m.damage(p,target,100,magic,pure,slot,fixed);return hp-target.hp;
 }
 for(const [lead,want] of [[-1,100],[0,100],[1,107],[2,114],[3,121],[4,128],[5,135],[9,135],[16,135]]){
  mob.combatLevel171=p.level-lead;
  const a=[hit(mob),hit(mob,false,0),hit(mob,false,1),hit(mob,true,2)];
  assert.deepEqual(a,[want,want,want,want]);
  delta.push({lead,damage:a});
 }
 for(const flag of ['itemProcDepth160','extra23']){
  m[flag]=1;assert.equal(hit(mob),100);m[flag]=0;
 }
 assert.equal(hit(mob,false,null,true),100);assert.equal(hit(mob,false,null,false,true),100);
 assert.equal(hit(mob,true,3),100);delete mob.combatLevel171;assert.equal(hit(mob),100);
 const heroHits=[];
 for(const lv of [18,17,16,14,12,8]){
  u.level=lv;m.stats(u);u.hp=u.maxHp;
  const hp=u.hp,base=hit(u,false,0);
  assert.equal(base,Math.round(100*(1+Math.min(.35,Math.max(0,17-lv)*.07))*100/(100+u.armor)));
  assert(u.alive&&hp===u.maxHp);heroHits.push({lv,base});
 }
 return {delta,heroHits,exclusions:['true','fixed','items','extra','slot3','missing level']};
}
const server=suite(read('lan-core.cjs')),embedded=suite(rt.slice(bodyStart,bodyEnd));assert.deepEqual(server,embedded);
console.log(JSON.stringify({task:'COMBAT255-04',passed:true,runtimeSHA256:W.sha(rt),server,embedded}));
