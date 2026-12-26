'use strict';
// COMBAT254-05. Apply to both authoritative copies and the exportable hero data.
const assert=require('node:assert/strict');
function one(s,before,after){
 const i=s.indexOf(before);
 assert(i>=0&&i===s.lastIndexOf(before),'Missing or ambiguous Duke source: '+before.slice(0,80));
 return s.slice(0,i)+after+s.slice(i+before.length);
}
const oldDesc='消耗15/17/19/21/23血液，转化最多2/3/4/5/6个血珀。没有血珀时额外消耗15血液召唤1/1/2/2/3只。血裔追击10秒，物理攻击并减速15～27%，被击败回复2%生命及4血液。E 召唤上限8只，充能10～6秒。';
const desc='消耗15/17/19/21/23血液，对半径12内的敌人造成一次50/80/110/140/170＋35%法强的法术伤害（不伤建筑），转化最多2/3/4/5/6个血珀。无血珀时额外消耗15血液召唤1/1/2/2/3只。血裔存在10秒，无目标时跟随大君，自动追击18范围内可见敌人，物理攻击并减速15～27%。被击败为大君回复2%生命及4血液。E 召唤上限8只，充能10～6秒。';
function config(cfg){
 const e=cfg.heroes.duke234.skills[1];
 assert.equal(e.range,12);assert.equal(e.desc,oldDesc);e.desc=desc;
 return cfg;
}
function core(s){
 // Snapshot recipients once. Kills can produce new amber, which must not
 // participate in the conversion or be hit again by the same cast.
 s=one(s,"   effect(m,p,'e',p,.6,12);",`   const radius=m.c.heroes[hero].skills[1].range,damage=20+30*lv+.35*p.ap;
   effect(m,p,'e',p,.6,radius);
   const victims=m.units.filter(v=>['hero','minion','camp','crab','amber234','spawn234'].includes(v.kind)&&
     hittable(m,p,v)&&near(p,v)<=radius+1e-7);
   for(const v of victims)m.damage(p,v,damage,true,false,1);`);
 // Stable offsets spread the followers around the caster. A wall between
 // the caster and an offset must not send a pet into another corridor.
 s=one(s,"   c.pets.push(u);effect(m,p,amber?",`   if(!amber){
     const angle=c.seq*2.399963;
     u.follow234={x:1.95*Math.cos(angle),z:1.95*Math.sin(angle)};
   }
   c.pets.push(u);effect(m,p,amber?`);
 s=one(s,"   let target=m.units.find(v=>v.id===u.target);",`   let target=u.target?m.units.find(v=>v.id===u.target):null;`);
 s=one(s,"       if(!ordinary(v)||!hittable(m,u,v))continue;","       if(!(ordinary(v)||v.trainingDummy176)||!hittable(m,u,v))continue;");
 s=one(s,`   if(u.stun>0||!target||!hittable(m,u,target)||!m.visible(p.team,target))return;
   if(near(u,target)>u.range){m.navigate(u,target,dt,u.speed);return;}`,`   if(u.stun>0)return;
   if(!target||!hittable(m,u,target)||near(u,target)>18||!m.visible(p.team,target)){
     // A target turning invisible cannot be used as a movement anchor.
     if(target){u.target=null;u.think234=0;}
     if(!u.following234){u.path=null;u.following234=true;}
     if(u.root23>0)return;
     const slot={x:p.x+u.follow234.x,z:p.z+u.follow234.z};
     const goal=m.nav.walkLine24(p,slot)?slot:p;
     const d=near(u,goal);
     if(d>.55){
       if(d<8&&m.nav.walkLine24(u,goal))m.move(u,goal.x,goal.z,dt);
       else m.navigate(u,goal,dt);
     }
     return;
   }
   if(u.following234){u.path=null;u.following234=false;}
   if(near(u,target)>u.range){m.navigate(u,target,dt,u.speed);return;}`);
 return s;
}
function client(s){
 s=one(s,oldDesc,desc);
 // Keep the soft envelope, prefiltered buffers and original two samples.
 // Leave the gain of the E and basic attack voices alone.
 s=one(s,"q:[['e_atk_bldmnrchmgc',.082,0],['e_atk_bldmnrchfgrls',.074,.26]]",
         "q:[['e_atk_bldmnrchmgc',.145,0],['e_atk_bldmnrchfgrls',.18,.26]]");
 s=one(s,"q:[1.2,93,.076,.1,.80]","q:[1.2,93,.145,.1,.80]");
 s=one(s,"const range=Math.hypot((birth?e.tx:e.x)-charX,(birth?e.tz:e.z)-charZ);",
      `const distance=Math.hypot((birth?e.tx:e.x)-charX,(birth?e.tz:e.z)-charZ);
  const range=action==='q'?Math.min(distance,Math.hypot(e.tx-charX,e.tz-charZ)):distance;`);
 // The normal voice pool reaches 10 concurrent sources (hits, attacks,
 // minion deaths). Leave one extra pair for Q, including the cold fallback.
 s=one(s,'if(sources.size+cues.length>8)return true;',`if(sources.size+cues.length>(action==='q'?12:8))return true;`);
 s=one(s,"document.hidden||sources.size>=9)return true;","document.hidden||sources.size>=(action==='q'?12:9))return true;");
 // At t=0 flash the full damage footprint once. Keep the original sweeping
 // conversion animation, its lifetime and the skill indicator unchanged.
 s=one(s,`  arc(0,0,.998,0,TAU,.007,'#87011bbb');`,`  if(t<.18){
   c.globalAlpha=.74*(1-t/.18);
   dot(0,0,1,'#a708233c');
   arc(0,0,.989,0,TAU,.022,ink237);
   arc(0,0,.989,0,TAU,.010,'#ff8775');
   c.globalAlpha=.65*fade;
  }
  arc(0,0,.998,0,TAU,.007,'#87011bbb');`);
 return s;
}
module.exports={core,client,config};
