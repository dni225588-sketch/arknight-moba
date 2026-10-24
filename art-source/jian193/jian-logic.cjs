'use strict';
// Full playable rules derived from the existing Jian186 configuration. Installed
// after legacy middleware so the same real Match path serves LAN and CORE23.
function installJian193(Match,SYSTEMS,FOUNTAIN18){
 const P=Match.prototype;if(P.jianInstalled193)return;Object.defineProperty(P,'jianInstalled193',{value:true});
 const O={};for(const k of ['stats','skill','learn','tick','damage','attack','move','ai','snapshot','equipmentResist160','schwarzUntargetable149m','control23'])O[k]=P[k];
 const EPS=1e-7,HERO='jian',CODE=18.75,V={q:{flat:[20,30,40,50,60,70],ad:1,cd:[8,7.5,7,6.5,6,5.5],duration:5,rangeBonus:100/CODE,angle:120,slow:.25,critSlow:.25,slowDuration:1},e:{flat:[30,45,60,75,90,115],ad:.4,shiver:[.35,.4,.45,.5,.55,.6],lock:275/CODE,dash:8,behind:1.5,width:2.2,endRadius:8,gap:2.5,charges:2},r:{flat:[60,90,120],ad:.25,range:400/CODE,width:2.2,untargetable:.3,lock:.5,shiver:.5,window:6,recasts:3,cd:[140,133,126]},passive:{critMin:.10,critMax:.25,ignoreMin:.10,ignoreMax:.20,shiver:.6}};
 const is=p=>p?.kind==='hero'&&p.hero===HERO,D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z}),building=u=>['tower','base','building'].includes(u?.kind),level=p=>Math.max(0,Math.min(1,((p.level||1)-1)/17)),rank=(p,i)=>Math.max(0,Math.min(i===2?3:6,Math.trunc(p.skillLv?.[i]||0))),cool=(p,n)=>n*100/(100+Math.max(-90,Number(p.haste)||0));
 function state(p){const s=p.jian186||(p.jian186={charges:1,gap:0,casts:0,lastHit:null});if(!s.j193)s.j193={qUntil:0,qRank:0,rUntil:0,rRemaining:0,rInvulnerableUntil:0,rLockUntil:0,sequence:0};return s.j193;}
 function blocked(m,p,moving=false){return !p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||is(p)&&state(p).rLockUntil>m.t+EPS||moving&&p.root23>0;}
 function invulnerable(m,u){return is(u)&&state(u).rInvulnerableUntil>m.t+EPS;}
 function legal(m,p,u){return u?.alive&&u!==p&&u.team!==p.team&&!building(u)&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t)&&!(u.timeEnd159F?.until>m.t);}
 function event(m,p,phase,data={}){m.emit({type:'jian193',hero:HERO,from:p.id,phase,x:p.x,z:p.z,...data});}
 function cancelBasic(m,p,reason='skill'){const a=p.attack188;if(a?.phase==='windup'){a.phase='cancelled';a.reason=reason;a.cancelledAt=m.t;p.attackMoveUntil153=0;m.emit({type:'attackCancel188',from:p.id,hero:p.hero,attack188Id:a.id,reason,x:p.x,z:p.z});}}
 function animate(m,p,slot,life){cancelBasic(m,p);m.cancelRecall(p,'施放技能');p.anim='attack';p.animUntil=m.t+life;p.jianAnim193={slot,startedAt:m.t,until:p.animUntil};}
 function announce(m,p,slot,phase,castId,from,to,extra={}){event(m,p,phase,{slot,castId,ox:from.x,oz:from.z,x:to.x,z:to.z,fromPoint:from,toPoint:to,...extra});}
 function sequence(p){return p.id+'-jian193-'+(++state(p).sequence);}
 function recovery(p){const s=p.jian186;if(s&&s.charges<=0&&(p.skillCd?.[1]||0)<=EPS)s.charges=1;}
 function shivers(u){return u.jianShivers193||(u.jianShivers193={});}
 function activeShiver(m,u,owner){return owner?u?.jianShivers193?.[owner]?.until>m.t+EPS:Object.values(u?.jianShivers193||{}).some(s=>s.until>m.t+EPS)||u?.shiver186?.until>m.t+EPS;}
 function aggregateShiver(m,u){const sources=Object.values(u?.jianShivers193||{}).filter(s=>s.until>m.t+EPS).map(s=>({...s}));if(u?.shiver186?.until>m.t+EPS&&!u.jianShivers193?.[u.shiver186.src])sources.push({...u.shiver186});sources.sort((a,b)=>b.until-a.until||String(a.src).localeCompare(String(b.src)));return sources.length?{...sources[0],sources}:null;}
 function applyShiver(m,p,u,duration,stack=false){
  if(!legal(m,p,u))return;const table=shivers(u),prior=table[p.id];if(prior?.until>m.t+EPS&&!stack)return;
  const s=prior?.until>m.t+EPS?{until:prior.until+duration,stacks:prior.stacks+1,src:p.id}:{until:m.t+duration,stacks:1,src:p.id};table[p.id]=s;u.shiver186={...s};cancelBasic(m,u,'shiver');event(m,p,'shiver',{to:u.id,x:u.x,z:u.z,duration,until:s.until,stacks:s.stacks,stack});
 }
 function landed(m,p,u,hp,shield,seq){return u.hp<hp-EPS||(u.shield||0)<shield-EPS||m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&((e.n||0)>0||(e.absorbed171||0)>0));}
 function packet(m,p,u,n,slot,forcedCrit=false){
  if(!legal(m,p,u))return false;const hp=u.hp,shield=u.shield||0,seq=m.eventSeq||0,prior=m.critContext1517;
  if(forcedCrit)m.critContext1517={from:p.id,chance:1,multiplier:Math.max(1,p.critDamage||1.5),rolled:true,critical:true,seq:m.critSeq1517=(m.critSeq1517||0)+1,depth:0,currentHit:false,exclude:0};
  try{m.damage(p,u,n,false,false,slot);}finally{m.critContext1517=prior;}
  return landed(m,p,u,hp,shield,seq);
 }
 function pathDistance(u,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/l)):0;return Math.hypot(u.x-a.x-t*dx,u.z-a.z-t*dz);}
 function pathTargets(m,p,a,b,width){return m.units.filter(u=>legal(m,p,u)&&pathDistance(u,a,b)<=width/2+(u.bodySize||u.r172||1));}
 function dashLanding(m,from,raw){
  const distance=D(from,raw);if(distance<EPS)return from;const steps=Math.max(1,Math.ceil(distance/.2));let last=from;
  for(let i=1;i<=steps;i++){const f=i/steps,c={x:from.x+(raw.x-from.x)*f,z:from.z+(raw.z-from.z)*f},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)>.05||m.nav?.walkLine24&&!m.nav.walkLine24(from,c))break;last=c;}return last;
 }
 function blinkLanding(m,from,aim){const length=D(from,aim);if(length<EPS)return from;const travel=Math.min(length,V.r.range),dx=(aim.x-from.x)/length,dz=(aim.z-from.z)/length;for(let n=travel;n>=0;n-=.2){const c={x:from.x+dx*n,z:from.z+dz*n},r=m.nav?.resolve?m.nav.resolve(c.x,c.z):c;if(D(c,r)<=.05)return c;}return from;}
 function q(m,p){const s=state(p),lv=rank(p,0),sk=m.c.heroes[HERO].skills[0];if(!lv||s.qUntil>m.t+EPS||p.skillCd[0]>EPS||p.mp<sk.mana)return false;p.mp-=sk.mana;p.skillCd[0]=cool(p,V.q.cd[lv-1]);s.qUntil=m.t+V.q.duration;s.qRank=lv;animate(m,p,0,.25);m.stats(p);announce(m,p,0,'qReady',sequence(p),pos(p),pos(p),{until:s.qUntil,rank:lv,range:p.range});return true;}
 function e(m,p){
  recovery(p);const s=state(p),legacy=p.jian186,lv=rank(p,1),sk=m.c.heroes[HERO].skills[1];if(!lv||legacy.gap>m.t+EPS||legacy.charges<=0||p.skillCd[1]>EPS||p.mp<sk.mana||p.root23>0)return false;
  const candidates=m.units.filter(u=>legal(m,p,u)&&D(p,u)<=V.e.lock&&m.visible(p.team,u));candidates.sort((a,b)=>(b.kind==='hero')-(a.kind==='hero')||D(p,a)-D(p,b)||String(a.id).localeCompare(String(b.id)));const target=candidates[0];if(!target)return false;
  const from=pos(p),d=D(from,target),dir=d>EPS?{x:(target.x-from.x)/d,z:(target.z-from.z)/d}:{x:p.face||1,z:0},travel=Math.min(d+V.e.behind,V.e.dash),raw={x:from.x+dir.x*travel,z:from.z+dir.z*travel},to=dashLanding(m,from,raw),reached=d<=V.e.dash+EPS&&D(to,target)<=V.e.behind+EPS&&(!m.nav?.walkLine24||m.nav.walkLine24(from,pos(target)));
  if(D(from,to)<.05)return false;p.mp-=sk.mana;animate(m,p,1,.55);p.x=to.x;p.z=to.z;p.path=p.dest=p.pathGoal=p.goal=null;p.input={x:0,z:0};p.inputTime=0;p.face=dir.z>=0?1:-1;
  const castId=sequence(p),hits=new Set();announce(m,p,1,'eDash',castId,from,to,{target:target.id,reached,width:V.e.width,endRadius:V.e.endRadius,animationUntil:p.animUntil});
  const path=pathTargets(m,p,from,to,V.e.width),base=V.e.flat[lv-1]+V.e.ad*p.ad;
  for(let index=0;index<3;index++){if(index===2&&!reached)break;const list=index<2?path:m.units.filter(u=>legal(m,p,u)&&D(u,to)<=V.e.endRadius);for(const u of list)if(packet(m,p,u,base,1,true)){hits.add(u.id);applyShiver(m,p,u,V.e.shiver[lv-1],true);}announce(m,p,1,'eSlash',castId,from,to,{index,reached,width:V.e.width,endRadius:V.e.endRadius,targets:[...hits]});}
  legacy.casts++;legacy.charges--;if([...hits].some(id=>m.units.find(u=>u.id===id)?.kind==='hero')&&legacy.charges<V.e.charges)legacy.charges++;if(legacy.charges<=0)p.skillCd[1]=cool(p,(sk.cd||20)*(1-.05*(lv-1)));legacy.gap=m.t+V.e.gap;legacy.lastHit=hits.size;return true;
 }
 function r(m,p,point){
  const s=state(p),lv=rank(p,2),sk=m.c.heroes[HERO].skills[2],recast=s.rUntil>m.t+EPS&&s.rRemaining>0;if(!lv||p.root23>0||!Number.isFinite(point?.x)||!Number.isFinite(point?.z)||D(p,point)<.001||!recast&&(p.skillCd[2]>EPS||p.mp<sk.mana))return false;
  const from=pos(p),to=blinkLanding(m,from,point);if(D(from,to)<.05)return false;const castId=sequence(p);if(recast)s.rRemaining--;else{p.mp-=sk.mana;p.skillCd[2]=cool(p,V.r.cd[lv-1]);s.rUntil=m.t+V.r.window;s.rRemaining=V.r.recasts;}
  animate(m,p,2,V.r.lock);p.x=to.x;p.z=to.z;p.path=p.dest=p.pathGoal=p.goal=null;p.input={x:0,z:0};p.inputTime=0;p.face=to.z>=from.z?1:-1;s.rInvulnerableUntil=m.t+V.r.untargetable;s.rLockUntil=m.t+V.r.lock;const detonateAt=s.rLockUntil,damage=V.r.flat[lv-1]+V.r.ad*p.ad,life=s.life||0;
  announce(m,p,2,'rBlink',castId,from,to,{rank:lv,recast,remaining:s.rRemaining,until:s.rUntil,invulnerableUntil:s.rInvulnerableUntil,detonateAt,width:V.r.width});
  m.pending13.push({at:detonateAt,run:()=>{if(!p.alive||(s.life||0)!==life)return;const hits=new Set();for(let index=0;index<3;index++){for(const u of pathTargets(m,p,from,to,V.r.width))if(packet(m,p,u,damage,2)){hits.add(u.id);applyShiver(m,p,u,V.r.shiver,true);}announce(m,p,2,'rDetonate',castId,from,to,{index,width:V.r.width,targets:[...hits]});}}});return true;
 }
 P.stats=function(p,...a){const out=O.stats.call(this,p,...a);if(is(p)){const s=state(p),t=level(p);p.critChance=Math.max(0,Math.min(1,(p.critChance||0)+V.passive.critMin+(V.passive.critMax-V.passive.critMin)*t));if(s.qUntil>this.t+EPS)p.range+=V.q.rangeBonus;}return out;};
 P.learn=function(p,i,...a){if(!is(p)||i!==0&&i!==1)return O.learn.call(this,p,i,...a);const n=rank(p,i);if(!(p.points>0)||n>=6||p.level<1+n*2)return false;p.points--;p.skillLv[i]=n+1;return true;};
 P.equipmentResist160=function(p,u,magic,...a){const n=O.equipmentResist160.call(this,p,u,magic,...a);return is(p)&&!magic&&activeShiver(this,u,p.id)?n*(1-(V.passive.ignoreMin+(V.passive.ignoreMax-V.passive.ignoreMin)*level(p))):n;};
 P.schwarzUntargetable149m=function(u,...a){return invulnerable(this,u)||O.schwarzUntargetable149m.call(this,u,...a);};
 P.control23=function(u,...a){if(invulnerable(this,u))return;return O.control23.call(this,u,...a);};
 P.attack=function(p,u,...a){if(activeShiver(this,p)||invulnerable(this,u)||is(p)&&blocked(this,p))return false;return O.attack.call(this,p,u,...a);};
 P.move=function(p,...a){if(is(p)&&state(p).rLockUntil>this.t+EPS)return false;return O.move.call(this,p,...a);};
 // The bounded patch routes the established inner skill dispatcher here, so
 // item spellblade/eternity/actualize middleware still owns the real cast.
 P.jianSkill193=function(p,i,point){if(!is(p)||blocked(this,p))return false;if(i===0)return q(this,p);if(i===1)return e(this,p);if(i===2)return r(this,p,point);return false;};
 P.ai=function(p,dt,...a){const out=O.ai.call(this,p,dt,...a);if(!is(p)||this.result||blocked(this,p)||this.trainingState176?.controls.ai===false&&(this.c.training176===true||this.c.devSandbox===true))return out;const s=state(p);if(s.rRemaining>0&&s.rUntil>this.t+EPS&&this.t>=(s.aiThinkAt||0)){s.aiThinkAt=this.t+.35;const u=this.enemies(p,V.r.range).filter(u=>legal(this,p,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(p,a)-D(p,b))[0];if(u){const point=D(p,u)>.1?pos(u):{x:p.x+3*(p.face||1),z:p.z};this.skill(p,2,point);}}return out;};
 P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,...a){
  // Disarm cancels windup and rejects new attacks. A projectile which was
  // already launched before the shiver remains a valid committed attack.
  if(invulnerable(this,u))return 0;
  if(!is(p)||this.jianDepth193>0||this.itemProcDepth160||p.legacyExtra154)return O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);
  const s=state(p),basic=slot===null&&!magic&&!trueDmg&&n>0&&legal(this,p,u),empowered=basic&&s.qUntil>this.t+EPS,seq=this.eventSeq||0,hp=u?.hp,shield=u?.shield||0;
  let targets=[],direction,rankQ=0,sweepRange=0,sweepCritChance=0,qUntilBefore=0;if(empowered){rankQ=s.qRank;qUntilBefore=s.qUntil;sweepRange=Math.max(0,p.range||0);sweepCritChance=Math.max(0,Math.min(1,p.critChance||0));s.qUntil=0;s.qRank=0;const from=pos(p),d=D(p,u)||1;direction={x:(u.x-p.x)/d,z:(u.z-p.z)/d};targets=this.units.filter(v=>legal(this,p,v)&&D(p,v)<=sweepRange+(v.bodySize||v.r172||.75)&&((v.x-p.x)*direction.x+(v.z-p.z)*direction.z)/Math.max(EPS,D(p,v))>=.5-EPS);n+=V.q.flat[rankQ-1]+V.q.ad*p.ad;this.stats(p);}
  let out;this.jianDepth193=(this.jianDepth193||0)+1;try{out=O.damage.call(this,p,u,n,magic,trueDmg,slot,...a);}finally{this.jianDepth193--;}
  const hit=basic&&landed(this,p,u,hp,shield,seq),critical=this.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&e.critical1517&&((e.n||0)>0||(e.absorbed171||0)>0));if(empowered&&!hit&&p.alive&&s.qUntil===0&&qUntilBefore>this.t+EPS){s.qUntil=qUntilBefore;s.qRank=rankQ;this.stats(p);}if(hit&&critical)applyShiver(this,p,u,V.passive.shiver,false);
  if(empowered&&hit){const castId=sequence(p),all=[u];for(const v of targets)if(v!==u){if(packet(this,p,v,p.ad+V.q.flat[rankQ-1]+V.q.ad*p.ad,0,critical)){all.push(v);if(critical)applyShiver(this,p,v,V.passive.shiver,false);}}
   for(const v of all){v.slow=Math.max(v.slow||0,V.q.slowDuration);v.slowPct23=Math.max(v.slowPct23||0,V.q.slow+V.q.critSlow*sweepCritChance);}announce(this,p,0,'qSweep',castId,pos(p),pos(u),{rank:rankQ,angle:V.q.angle,range:sweepRange,critical,critChance:sweepCritChance,targets:all.map(v=>v.id)});
  }return out;
 };
 P.tick=function(dt=.05,...a){const out=O.tick.call(this,dt,...a);for(const p of this.players){if(is(p)){const s=state(p);recovery(p);if(!p.alive){if(!s.dead){s.dead=true;s.life=(s.life||0)+1;s.qUntil=s.rUntil=s.rRemaining=s.rInvulnerableUntil=s.rLockUntil=0;}}else s.dead=false;if(s.qUntil>0&&s.qUntil<=this.t+EPS){s.qUntil=0;s.qRank=0;this.stats(p);}if(s.rUntil<=this.t+EPS)s.rRemaining=0;}}for(const u of this.units){for(const[owner,s]of Object.entries(u.jianShivers193||{}))if(s.until<=this.t+EPS)delete u.jianShivers193[owner];const aggregate=aggregateShiver(this,u);if(aggregate)u.shiver186={until:aggregate.until,stacks:aggregate.stacks,src:aggregate.src};else if(u.shiver186)delete u.shiver186;}return out;};
 P.snapshot=function(...a){const out=O.snapshot.apply(this,a),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of[...out.units,...out.roster]){const u=lookup.get(row.id);if(!u)continue;if(is(u)){const s=state(u),e=u.jian186;row.jian193={...s,eCharges:e.charges,eMax:V.e.charges,eGapUntil:e.gap,animation:u.jianAnim193?{...u.jianAnim193}:null};}const aggregate=aggregateShiver(this,u);if(aggregate)row.shiver193=aggregate;}return out;};
 P.jianRules193=function(){return JSON.parse(JSON.stringify(V));};
}
module.exports={installJian193};
