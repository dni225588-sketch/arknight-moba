/* THERESIS_TRIAL_NAVIGATION193_BEGIN */
(function installTheresisTrialNavigation193(Match){
 const P=Match.prototype,old=P.navigate,tick=P.tick,cache=new WeakMap(),EPS=1e-7,RETRY=.6,MAX_CANDIDATES=8;
 const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),point=p=>({x:p.x,z:p.z});
 function trial(m){return m.c?.theresisTrial?.enabled===true&&m.map?.id==='prts-duel149h'&&(m.map.teamSize===1||m.map.mode==='duel')&&m.c.training176!==true&&m.c.devSandbox!==true;}
 function actor(m,p){return trial(m)&&p?.bot===true&&p.hero==='theresis';}
 function locked(m,p){return !p?.alive||p.stun>0||p.root23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||m.attackMovementLocked153?.(p);}
 function discard(p,s){if(s?.path&&p.path===s.path){p.path=null;p.pathTime=0;p.pathGoal=null;}cache.delete(p);}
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
  if(!actor(this,p)){if(p&&cache.has(p))discard(p,cache.get(p));return old.call(this,p,goal,dt,...args);}
  let s=cache.get(p);
  if(s&&(!p.alive||!goal||D(s.goal,goal)>.05||D(s.lastPosition,p)>8)){discard(p,s);s=null;}
  if(locked(this,p)||!goal)return old.call(this,p,goal,dt,...args);
  const before=point(p),out=old.call(this,p,goal,dt,...args);if(s)s.lastPosition=point(p);
  // Preserve every successful original route and ordinary attack/control wait.
  if(D(before,p)>.001||locked(this,p)||this.nav.arenaWalls160||!this.nav.walkClear24(p.x,p.z)||!this.nav.block[this.nav.cell(p)]||p.path?.length)return out;
  if(!s){s={goal:point(goal),lastPosition:point(p),nextAt:0,attempts:0,candidatesTested:0,routes:0,anchor:null,path:null};cache.set(p,s);}
  if(this.t<s.nextAt-EPS)return out;s.nextAt=this.t+RETRY;s.attempts++;
  const found=route(this,p,goal,s);if(!found)return out;
  // Existing navigate -> move owns control gates, per-tick walking budget,
  // collision, and eventual replan. The anchor is a waypoint, never a teleport.
  p.path=s.path=found;p.pathTime=this.t+1.2;p.pathGoal=point(goal);const result=old.call(this,p,goal,dt,...args);s.lastPosition=point(p);return result;
 };
 P.tick=function(...args){
  for(const p of this.players||[]){const s=cache.get(p);if(s&&(!actor(this,p)||!p.alive||D(s.lastPosition,p)>8))discard(p,s);}
  const out=tick.apply(this,args);
  for(const p of this.players||[])if(cache.has(p)&&!p.alive)discard(p,cache.get(p));
  return out;
 };
 module.exports.TheresisTrialNavigation193=Object.freeze({version:'1.9.3-trial-navigation-1',trialRivalOnly:true,usesExistingCollision:true,maxCandidates:MAX_CANDIDATES,retrySeconds:RETRY,state:p=>{const s=cache.get(p);return s?{goal:point(s.goal),lastPosition:point(s.lastPosition),nextAt:s.nextAt,attempts:s.attempts,candidatesTested:s.candidatesTested,routes:s.routes,anchor:s.anchor&&point(s.anchor)}:null;}});
})(Match);
/* THERESIS_TRIAL_NAVIGATION193_END */