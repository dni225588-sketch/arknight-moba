'use strict';
// BOSS-235. Apply only to the frozen 2.1.1 court. Share one path test between aim and impact.
const assert=require('node:assert/strict');
const rules={reach:32,firstStun:.35};
function spec235(old){
 const hero=structuredClone(old),[q,e,r]=hero.skills;
 assert.equal(r.range,24);r.range=rules.reach;q.firstStun=rules.firstStun;
 q.desc=q.desc.replace('停留2秒眩晕','每片血雾首次触及敌人时眩晕'+q.firstStun+'秒，连续停留2秒再眩晕');
 e.desc=e.desc.replace('上限8只','E 召唤上限8只');
 r.desc=r.range+'范围内有可见敌方干员生命低于30/35/40%时可用。消耗60/70/80血液。血柱穿过兵线、野怪等单位，止于首名敌方干员。每个目标受到250/425/600＋80/100/120%法强＋10/15/20%已损生命的法术伤害，并在命中处生成1只新生血裔，不占E上限。击杀干员后支配5秒，可用其普攻、Q和E。支配结束或身体被击败时，保留原生命在原地返回。';
 return hero;
}
// Keep the policy on visibility and temporary immunities with each caller.
// Resolve against the original unit list before dealing damage or creating pets.
function dukePath235(units,start,end,skill,eligible){
 const dx=end.x-start.x,dz=end.z-start.z,len=Math.hypot(dx,dz);
 if(!(len>0))return [];
 const ux=dx/len,uz=dz/len,epsilon=1e-7,others=[];
 let heroHit=null,stop=skill.range;
 for(const u of units){
   if(!u.alive||!['hero','minion','camp','crab','amber234','spawn234'].includes(u.kind))continue;
   const x=u.x-start.x,z=u.z-start.z,d=x*ux+z*uz;
   if(d< -epsilon||d>stop+epsilon||Math.abs(x*uz-z*ux)>skill.width/2+epsilon||!eligible(u))continue;
   if(u.kind==='hero'){
     if(!heroHit||d<stop){heroHit=u;stop=d;}
   }else others.push({u,d});
 }
 const hits=others.filter(h=>h.d<=stop+epsilon).sort((a,b)=>a.d-b.d).map(h=>h.u);
 if(heroHit)hits.push(heroHit);
 return hits;
}
function bolt(m,b){
 const {p,lv,start,end}=b;
 if(!active(m,p)||p.court234.body)return;
 const skill=m.c.heroes[hero].skills[2],sight=m.visionSources(p.team);
 const hits=dukePath235(m.units,start,end,skill,u=>hittable(m,p,u)&&!u.court234?.body&&m.visible(p.team,u,sight));
 const base=75+175*lv+(.6+.2*lv)*p.ap;
 for(const u of hits){
   if(!u.alive||!p.alive)continue;
   const main=u.kind==='hero',at={x:u.x,z:u.z},kills=p.kills;
   // Only a hero truncates the column. Impact and birth effects are local to each hit.
   if(main)effect(m,p,'rHit',u,.4,skill.width/2,start);
   m.damage(p,u,base+(.05+.05*lv)*(u.maxHp-u.hp),true,false,2);
   const pet=summon(m,p,at,2*lv-1);
   pet.fromColumn235=true;
   if(main&&!u.alive&&p.kills>kills&&p.alive)possess(m,p,u,lv);
   else effect(m,p,'hit',u);
 }
}
function fogEntry235(m,z,u){
 if(z.entry.has(u))return;
 z.entry.set(u,m.t);
 if(z.touched.has(u))return;
 z.touched.add(u);
 if(!u.epic163&&!m.skadiGuard210(u))fogStun235(m,z.p,u,m.c.heroes[hero].skills[0].firstStun);
}
function fogStun235(m,p,u,duration){
 const prior=u.stun||0,src=m.heroSource170,owner=m.controlSource163,damage=m.damageSource160;
 m.heroSource170=m.controlSource163=m.damageSource160=p;
 try{m.control23(u,'stun',duration);}
 finally{m.heroSource170=src;m.controlSource163=owner;m.damageSource160=damage;}
 if(u.stun>prior)effect(m,p,'stun',u,u.stun);
}
function rangeMarks235(sk,t,me){
 const hits=dukePath235(LAN.snapshot?.units||[],{x:charX,z:charZ},t,sk,u=>
   theresisEligible233(u,me,2,false)&&!u.duke234?.possessed&&!(u.duke234?.guardRemaining>0));
 // Prioritize the stop point even if there are more targets than aim rings.
 if(hits.at(-1)?.kind==='hero')hits.unshift(hits.pop());
 return hits;
}
function one(text,old,next){
 const i=text.indexOf(old);
 assert(i>=0&&text.lastIndexOf(old)===i,'Ambiguous BOSS-235 anchor '+old.slice(0,80));
 return text.slice(0,i)+next+text.slice(i+old.length);
}
function patchCore(text){
 const old=text.slice(text.indexOf('function bolt(m,b){'),text.indexOf('function updateFog(m,c){'));
 assert(old.includes('if(!best)return;')&&old.length<1400);
 text=one(text,old,[dukePath235,bolt,fogStun235,fogEntry235].join('\n')+'\n ');
 const insert=(a,b)=>{text=one(text,a,b)};
 insert('near(p,u)>24||u.hp/u.maxHp','near(p,u)>m.c.heroes[hero].skills[2].range+1e-7||u.hp/u.maxHp');
 insert('at=len?{x:p.x+(aim.x-p.x)*24/len,z:p.z+(aim.z-p.z)*24/len}:{x:p.x+24,z:p.z};',
   'const reach=m.c.heroes[hero].skills[2].range;at=len?{x:p.x+(aim.x-p.x)*reach/len,z:p.z+(aim.z-p.z)*reach/len}:{x:p.x+reach,z:p.z};');
 insert("effect(m,p,'r',at,.35,1.2)","effect(m,p,'r',at,.35,m.c.heroes[hero].skills[2].width/2)");
 insert("8-pets(m,p,'spawn234').length","8-pets(m,p,'spawn234').filter(u=>!u.fromColumn235).length");
 insert("if(!p?.alive){u.alive=false;return;}\n   let target=m.units.find(v=>v.id===u.target);","if(!p?.alive){u.alive=false;return;}\n   if(u.fromColumn235&&u.created234===m.t)return;\n   let target=m.units.find(v=>v.id===u.target);");
 insert('if(!z.entry.has(u))z.entry.set(u,m.t);','fogEntry235(m,z,u);');
 const oldStun=text.slice(text.indexOf('const duration=.7+lv*.1;u.stun='),text.indexOf("effect(m,p,'stun',u,duration);",text.indexOf('function updateFog(m,c){'))+"effect(m,p,'stun',u,duration);".length);
 assert(oldStun.length>50&&oldStun.length<300);
 insert(oldStun,'fogStun235(m,p,u,.7+lv*.1);');
 const oldZone=text.slice(text.indexOf('const entry=new Map();',text.indexOf('function cast(m,p,i,q){')),text.indexOf("effect(m,p,'q',at,5,4.5);")+"effect(m,p,'q',at,5,4.5);".length);
 assert(oldZone.includes('c.zones.push')&&oldZone.length<650);
 insert(oldZone,"const zone={p,lv,body:s===p.court234?null:p.court234.body,at:{x:at.x,z:at.z},entry:new Map(),touched:new Set(),stunned:new Set(),count:0,next:m.t+.5};\n     c.zones.push(zone);effect(m,p,'q',at,5,4.5);\n     for(const u of m.units)if(ordinary(u)&&hittable(m,p,u)&&near(at,u)<=4.5)fogEntry235(m,zone,u);");
 return text;
}
function patchHud(text,old,spec){
 text=one(text,JSON.stringify(old),JSON.stringify(spec));
 text=one(text,"return {...sk,self:false,shape:'line',range:24,width:2.4};","return {...sk,self:false,shape:'line',range:spec.skills[2].range,width:spec.skills[2].width};");
 const marks=text.slice(text.indexOf('function dukeMarks234('),text.indexOf('// Possession retains player ID'));
 assert(marks.includes('first=u;best=k;')&&marks.length<1100);
 return one(text,marks,dukePath235+'\n'+rangeMarks235+'\n'+
  "function dukeMarks234(i,t,sk){\n  const me=LAN.me;if(!me)return [];\n  if(i===2)return rangeMarks235(sk,t,me);\n  return (LAN.snapshot?.units||[]).filter(u=>i===1?\n    u.alive&&u.ownerId===me.id&&u.kind==='amber234'&&Math.hypot(u.x-charX,u.z-charZ)<=sk.range:\n    theresisEligible233(u,me,i,false)&&Math.hypot(u.x-t.x,u.z-t.z)<=sk.aoe);\n}\n");
}
module.exports={spec235,patchCore,patchHud,dukePath235};
