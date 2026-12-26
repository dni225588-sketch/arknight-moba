'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const localTool=path.resolve(__dirname,'../../tools/add-theresis.cjs'),A=require(fs.existsSync(localTool)?localTool:'D:/CodexBuild/ark-moba-pr190-ci/tools/add-theresis.cjs');
const BEGIN='/* MOVEMENT_SAFETY199_BEGIN */',END='/* MOVEMENT_SAFETY199_END */';
const edits=[
 ["const visual=p.hero==='ascln'&&i===1?(()=>{const q=JUNGLE6.dash(p,point,this.nav.s,this.map.halfX);return this.map.duel149h?this.nav.resolve(q.x,q.z):q;})():pt;","const visual=p.hero==='ascln'&&i===1?this.ascalonDash199(p,point,false):pt;"],
 ["let to=JUNGLE6.dash(p,point,this.nav.s,this.map.halfX);if(this.map.duel149h)to=this.nav.resolve(to.x,to.z);p.x=to.x;p.z=to.z;","const to=this.ascalonDash199(p,point,true);"],
 ["const r=rules(this),life=p.structureLife154||0,generation=p.structureGeneration154,flight=Math.max(r.minimumFlight,D(p,u)/r.projectileSpeed),base=p.ad;","const r=rules(this),life=p.structureLife154||0,targetLife199=u.deaths||0,flight=Math.max(r.minimumFlight,D(p,u)/r.projectileSpeed),base=p.ad;"],
 ["if(generation!==p.structureGeneration154||life!==(p.structureLife154||0)||!this.structureTargetValid154(p,u))return;","if(life!==(p.structureLife154||0)||!this.structureImpactValid199(p,u,targetLife199))return;"],
 ["const qualifies=!p.legacyExtra154&&!this.itemProcDepth160&&(slot===null||slot<3)&&!building(u);","const qualifies=!building(p)&&!p.legacyExtra154&&!this.itemProcDepth160&&(slot===null||slot<3)&&!building(u);"],
 ["const theresisAbsorbed=this.theresisAbsorb?.(p,u,dmg)||0;","const theresisAbsorbed=this.fountainPulseTarget199===u.id?0:this.theresisAbsorb?.(p,u,dmg)||0;"],
 ["const vivianaAbsorbed196=this.vivianaAbsorb196?.(p,u,dmg)||0;","const vivianaAbsorbed196=this.fountainPulseTarget199===u.id?0:this.vivianaAbsorb196?.(p,u,dmg)||0;"],
 ["if(u.shield>0){const absorbed=Math.min(dmg,u.shield);absorbed171+=absorbed;u.shield-=absorbed;dmg-=absorbed;}","if(u.shield>0&&this.fountainPulseTarget199!==u.id){const absorbed=Math.min(dmg,u.shield);absorbed171+=absorbed;u.shield-=absorbed;dmg-=absorbed;}"],
 ["if(u.hp<=0&&!this.surtrForceDeath170)this.silenceLethal1512?.(u);","if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.silenceLethal1512?.(u);"],
 ["if(u.hp<=0&&u.hero==='swire2')this.swireLethal158?.(u);","if(u.hp<=0&&u.hero==='swire2'&&this.fountainPulseTarget199!==u.id)this.swireLethal158?.(u);"],
 ["if(u.hp<=0)this.surtrLethal170(u,p);","if(u.hp<=0&&this.fountainPulseTarget199!==u.id)this.surtrLethal170(u,p);"],
 ["if(u.hp<=0&&!this.surtrForceDeath170)this.tryTimeEnd159F?.(u);","if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.tryTimeEnd159F?.(u);"],
 ["if(u.hp<=0&&!this.surtrForceDeath170)this.itemLethal160?.(u);","if(u.hp<=0&&!this.surtrForceDeath170&&this.fountainPulseTarget199!==u.id)this.itemLethal160?.(u);"],
 ["this.damage(base,p,n,false,true,null,true);","this.fountainPulse199(base,p,n);"],
];
function install(Match,FOUNTAIN18){
 const P=Match.prototype;if(P.ascalonDash199)return;
 const O={ai:P.ai,navigate:P.navigate},D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z}),searches=new WeakMap(),contexts=new WeakMap(),EPS=1e-8;
 P.structureImpactValid199=function(p,u,life){return !!(p?.alive&&u?.alive&&u.team!==p.team&&u.team!=='N'&&['hero','minion','summon','theresisClone'].includes(u.kind)&&(u.deaths||0)===life&&!u.chess23&&!this.schwarzUntargetable149m?.(u));};
 P.ascalonDash199=function(p,aim,apply=true){
  const start=point(p),dx=aim.x-start.x,dz=aim.z-start.z,d=Math.hypot(dx,dz),length=Math.min(4.5,d);if(!Number.isFinite(d)||d<.001)return start;
  const angle=Math.atan2(dz,dx),step=.12;let end=start,travel=0,lastAngle=angle;
  for(let n=0;n<40&&travel<length-EPS;n++){
   const amount=Math.min(step,length-travel),choices=[];
   for(const offset of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,Math.PI/2,-Math.PI/2]){
    const a=angle+offset,q={x:end.x+Math.cos(a)*amount,z:end.z+Math.sin(a)*amount};
    if(!this.nav.walkClear24(q.x,q.z)||!this.nav.walkLine24(end,q)||!this.nav.walkLine24(start,q))continue;
    const turn=Math.abs(Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))),score=Math.cos(offset)*2-turn*.25;
    choices.push({q,a,score});
   }
   choices.sort((a,b)=>b.score-a.score);const next=choices[0];if(!next)break;travel+=D(end,next.q);end=next.q;lastAngle=next.a;
  }
  if(apply){p.x=end.x;p.z=end.z;p.dest=p.path=p.pathGoal=null;p.destStall=0;p.input={x:0,z:0};p.inputTime=0;}
  return end;
 };
 P.fountainPulse199=function(source,p,n){
  // Only the pre-existing enemy fountain guard may use these rules. Normal
  // crystal attacks and towers still traverse the ordinary combat shield path.
  const defending=p.team==='A'?'E':'A';
  if(source?.kind!=='base'||source.team!==defending||!FOUNTAIN18.contains(this.map,defending,p))return false;
  const previous=this.fountainPulseTarget199;
  this.fountainPulseTarget199=p.id;
  try{return this.damage(source,p,n,false,true,null,true);}finally{this.fountainPulseTarget199=previous;}
 };
 function theresis(p){return p?.kind==='hero'&&p.hero==='theresis'&&p.bot&&p.alive;}
 P.theresisSearch199=function(p){const s=searches.get(p);return s?{last:{...s.last},until:s.until,arrived:s.arrived}:null;};
 P.ai=function(p,dt,...args){
  if(!theresis(p))return O.ai.call(this,p,dt,...args);
  const visible=this.enemies(p,Math.max(26,(p.range||8)+4)).filter(u=>['hero','minion','camp','crab'].includes(u.kind));
  const target=visible.find(u=>u.id===p.target)||visible.find(u=>u.kind==='hero');
  if(target){searches.set(p,{last:point(target),until:this.t+1.8,arrived:false});return O.ai.call(this,p,dt,...args);}
  const s=searches.get(p);
  if(visible.length||!s||this.t>s.until){if(s&&this.t>s.until){searches.delete(p);p.path=null;p.pathTime=0;}return O.ai.call(this,p,dt,...args);}
  // Never dereference the hidden target's present position. Every search goal
  // below is a value copy captured during actual shared-team visibility.
  p.target=null;p.attackUntil=0;contexts.set(p,s);
  try{return O.ai.call(this,p,dt,...args);}finally{contexts.delete(p);}
 };
 P.navigate=function(p,goal,dt,...args){
  const s=contexts.get(p),mode=this.aiState198?.(p)?.mode;
  if(s&&mode==='fight'){
   p.target=null;p.attackUntil=0;
   if(D(p,s.last)<=1.3){s.arrived=true;p.goal=null;p.path=null;p.pathTime=0;p.anim='idle';return false;}
   p.goal=point(s.last);return O.navigate.call(this,p,p.goal,dt,...args);
  }
  return O.navigate.call(this,p,goal,dt,...args);
 };
 module.exports.MovementSafety199=Object.freeze({version:199,ascalonDash:4.5,ascalonWallSlide:true,theresisSearchSeconds:1.8,towerProjectilesKeepLock:true,fountainIgnoresCombatShields:true,fountainStopsLethalPassives:true,fountainPreservesUnactableInvulnerability:true});
}
const block=()=>BEGIN+'\n('+install.toString()+')(Match,FOUNTAIN18);\n'+END;
function once(s,a,b){const i=s.indexOf(a);assert(i>=0&&s.indexOf(a,i+a.length)<0,'Movement199 unique anchor '+a.slice(0,85));return s.slice(0,i)+b+s.slice(i+a.length);}
function stripCore(s){if(!s.includes(BEGIN))return s;const b=block();s=once(s,'\n'+b+'\n','');for(const[a,b]of [...edits].reverse())s=once(s,b,a);return s;}
function patchCore(s){if(s.includes(BEGIN)){assert.equal(patchCore(stripCore(s)),s);return s;}for(const[a,b]of edits)s=once(s,a,b);s+='\n'+block()+'\n';new vm.Script(s);return s;}
function patchRuntime(s){const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+patchCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
function stripRuntime(s){const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+stripCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
module.exports={BEGIN,END,edits,patchCore,stripCore,patchRuntime,stripRuntime,patchConfig:s=>s};
