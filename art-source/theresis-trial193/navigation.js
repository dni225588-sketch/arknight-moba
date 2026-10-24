'use strict';
// Trial-rival-only recovery from a continuous walkable position whose rounded
// circle-obstacle A* start cell is blocked. No coordinates/collision are edited.
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs'),A=require('../../tools/add-theresis.cjs');
const BEGIN='/* THERESIS_TRIAL_NAVIGATION193_BEGIN */',END='/* THERESIS_TRIAL_NAVIGATION193_END */';
const OLD_CHEST='if(u){p.target=u.id;if(Math.hypot(u.x-p.x,u.z-p.z)>p.range)this.navigate(p,u,dt);else this.attack(p,u);return;}';
const PREVIOUS_CHEST='if(u){p.target=u.id;if(Math.hypot(u.x-p.x,u.z-p.z)>p.range||!this.visible(p.team,u)||!this.clearLine23(p,u))this.navigate(p,u,dt);else this.attack(p,u);return;}';
const NEW_CHEST='if(u){p.target=u.id;if(Math.hypot(u.x-p.x,u.z-p.z)>p.range||!this.visible(p.team,u)||!this.clearLine23(p,u))this.navigate(p,u,dt);else{p.goal=p.path=p.dest=p.pathGoal=null;p.input={x:0,z:0};p.inputTime=0;this.attack(p,u);}return;}';
const BLOCK=String.raw`/* THERESIS_TRIAL_NAVIGATION193_BEGIN */
(function installTheresisTrialNavigation193(Match){
 const P=Match.prototype,old=P.navigate,tick=P.tick,cache=new WeakMap(),deadlines=new WeakMap(),EPS=1e-7,RETRY=.6,MAX_CANDIDATES=8;
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z});
 function trial(m){return m.c?.theresisTrial?.enabled===true&&m.map?.id==='prts-duel149h'&&(m.map.teamSize===1||m.map.mode==='duel')&&m.c.training176!==true&&m.c.devSandbox!==true;}
 function actor(m,p){return trial(m)&&p?.bot===true&&p.hero==='theresis';}
 function locked(m,p){return !p?.alive||p.stun>0||p.root23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||m.attackMovementLocked153?.(p);}
 function discard(p,s,resetRetry=false){if(s?.path&&p.path===s.path){p.path=null;p.pathTime=0;p.pathGoal=null;}cache.delete(p);if(resetRetry)deadlines.delete(p);}
 function route(m,p,goal,s){
  const nav=m.nav,n=nav.n,cell=nav.cell(p),cx=cell%n,cz=Math.floor(cell/n),candidates=[];
  for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
   const x=cx+dx,z=cz+dz;if(x<1||z<1||x>=n-1||z>=n-1)continue;
   const id=z*n+x;if(nav.block[id])continue;const q=nav.point(id);
   if(nav.walkClear24(q.x,q.z)&&nav.walkLine24(p,q))candidates.push({q,id,d:D(p,q)});
  }
  candidates.sort((a,b)=>a.d-b.d||a.id-b.id);
  for(const c of candidates.slice(0,MAX_CANDIDATES)){
   s.candidatesTested++;const tail=nav.path(c.q,goal),rows=[point(c.q)];
   if(!tail?.length&&!nav.walkLine24(c.q,goal))continue;
   for(const q of tail||[])if(D(rows[rows.length-1],q)>EPS)rows.push(point(q));
   if(!tail?.length&&D(rows[rows.length-1],goal)>EPS)rows.push(point(goal));
   let previous=p,valid=true;for(const q of rows){if(!nav.walkClear24(q.x,q.z)||!nav.walkLine24(previous,q)){valid=false;break;}previous=q;}
   if(valid){s.anchor=point(c.q);s.routes++;return rows;}
  }
  return null;
 }
 P.navigate=function(p,goal,dt,...args){
  if(!actor(this,p)){if(p)discard(p,cache.get(p),true);return old.call(this,p,goal,dt,...args);}
  let s=cache.get(p);
  if(s&&(!p.alive||!goal||D(s.goal,goal)>.05||D(s.lastPosition,p)>8)){discard(p,s,!p.alive||D(s.lastPosition,p)>8);s=null;}
  if(locked(this,p)||!goal)return old.call(this,p,goal,dt,...args);
  const before=point(p),out=old.call(this,p,goal,dt,...args);if(s)s.lastPosition=point(p);
  // Preserve every successful original route and ordinary attack/control wait.
  if(D(before,p)>0||locked(this,p)||this.nav.arenaWalls160||!this.nav.walkClear24(p.x,p.z)||!this.nav.block[this.nav.cell(p)]||p.path?.length)return out;
  if(!s){s={goal:point(goal),lastPosition:point(p),nextAt:deadlines.get(p)||0,attempts:0,candidatesTested:0,routes:0,anchor:null,path:null};cache.set(p,s);}
  if(this.t<s.nextAt-EPS)return out;s.nextAt=this.t+RETRY;deadlines.set(p,s.nextAt);s.attempts++;
  const found=route(this,p,goal,s);if(!found)return out;
  // Existing navigate -> move owns control gates, per-tick walking budget,
  // collision, and eventual replan. The anchor is a waypoint, never a teleport.
  p.path=s.path=found;p.pathTime=this.t+1.2;p.pathGoal=point(goal);const result=old.call(this,p,goal,dt,...args);s.lastPosition=point(p);return result;
 };
 P.tick=function(...args){
  for(const p of this.players||[]){const s=cache.get(p);if(!actor(this,p)||!p.alive||s&&D(s.lastPosition,p)>8)discard(p,s,true);}
  const out=tick.apply(this,args);
  for(const p of this.players||[])if(!p.alive)discard(p,cache.get(p),true);
  return out;
 };
 module.exports.TheresisTrialNavigation193=Object.freeze({version:'1.9.3-trial-navigation-1',trialRivalOnly:true,usesExistingCollision:true,maxCandidates:MAX_CANDIDATES,retrySeconds:RETRY,state:p=>{const s=cache.get(p);return s?{goal:point(s.goal),lastPosition:point(s.lastPosition),nextAt:s.nextAt,attempts:s.attempts,candidatesTested:s.candidatesTested,routes:s.routes,anchor:s.anchor&&point(s.anchor)}:null;}});
})(Match);
/* THERESIS_TRIAL_NAVIGATION193_END */`;
function chest(source){const a=U.uniqueIndex(source,'/* THERESIS_TRIAL_RULES_BEGIN */'),b=U.uniqueIndex(source,'/* THERESIS_TRIAL_RULES_END */');assert(b>a);let block=source.slice(a,b);const anchors=[OLD_CHEST,PREVIOUS_CHEST,NEW_CHEST],found=anchors.map(anchor=>block.split(anchor).length-1);assert(found.reduce((n,v)=>n+v,0)===1,'Known unique trial chest acquisition anchor required');block=block.replace(anchors[found.indexOf(1)],NEW_CHEST);return source.slice(0,a)+block+source.slice(b);}
function patchCore(source){let next=chest(source);if(next.includes(BEGIN)){const a=U.uniqueIndex(next,BEGIN),b=U.uniqueIndex(next,END)+END.length;assert(b>a);next=next.slice(0,a)+BLOCK+next.slice(b);}else{assert(!next.includes(END));next+='\n'+BLOCK+'\n';}return U.syntax(next,'theresis-trial-navigation193.cjs');}
function patchRuntime(source){const r=A.browserCoreRange(source),body=patchCore(source.slice(r.bodyStart,r.bodyEnd));return U.syntax(source.slice(0,r.bodyStart)+body+source.slice(r.bodyEnd),'theresis-trial-navigation193-runtime.js');}
module.exports={BEGIN,END,BLOCK,OLD_CHEST,PREVIOUS_CHEST,NEW_CHEST,patchCore,patchRuntime};
