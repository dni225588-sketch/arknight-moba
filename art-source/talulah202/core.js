'use strict';
// Isolated module. Requires an explicit damage-pipeline hook, documented below.
function installTalulah202(Match,spec){
 const P=Match.prototype;if(P.talulahInstalled202)return;Object.defineProperty(P,'talulahInstalled202',{value:true});
 const O={};for(const k of ['intent','skill','attack','damage','tick','snapshot','move','navigate','stats'])O[k]=P[k];
 const EPS=1e-7,is=p=>p?.kind==='hero'&&p.hero==='talulah',dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z});
 const excluded=u=>['tower','base','building','construct'].includes(u?.kind)||u?.chess23;
 const rank=(p,i,max=5)=>Math.max(0,Math.min(max,Math.trunc(p.skillLv?.[i]||0))),extraRank=p=>Math.min(5,1+Math.floor((Math.max(1,p.level||1)-1)/4));
 const cool=(p,v)=>v*100/(100+Math.max(-90,Number(p.haste)||0));
 const blocked=(m,p)=>!p?.alive||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;
 const S=p=>p.talulah202||(p.talulah202={wasAlive:p.alive!==false,life:1,permanent:0,serial:0,q:null,w:null,extraCd:0,dash:null,channel:null,rain:null,lastQAttack:null});
 const event=(m,p,phase,data={})=>m.emit({type:'talulah202',phase,from:p.id,team:p.team,hero:'talulah',x:p.x,z:p.z,life:S(p).life,...data});
 const legal=(p,u)=>!!(u?.alive&&u.team!==p.team&&!excluded(u));
 function slowRate(m,u){if(!u?.alive)return 0;return Math.max(0,...Object.values(u.talulahSlows202||{}).filter(v=>v.until>m.t+EPS).map(v=>v.initial*(v.until-m.t)/v.duration));}
 function applySlow(m,p,u){if(!u?.alive)return;const key='talulahSlowProbe202',had=Object.prototype.hasOwnProperty.call(u,key),prior=u[key],ds=m.damageSource160,hs=m.heroSource170,cs=m.controlSource163;let duration=0;u[key]=0;m.damageSource160=p;m.heroSource170=p;m.controlSource163=p;try{m.control23(u,key,spec.r.slowDuration);duration=Math.max(0,Number(u[key])||0);}finally{if(had)u[key]=prior;else delete u[key];m.damageSource160=ds;m.heroSource170=hs;m.controlSource163=cs;}if(duration>EPS){u.talulahSlows202||(u.talulahSlows202={});u.talulahSlows202[p.id]={initial:spec.r.slow,duration,until:m.t+duration};m.recordHeroDebuff170?.(p,u,duration,spec.r.slow);}}
 function hitEvent(m,start,p,u){return m.events.find(e=>e.id>start&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&(Number(e.n)>0||Number(e.absorbed171)>0));}
 function damage(m,p,u,n,slot,kind='ability'){if(!legal(p,u)||!(n>0))return false;const start=m.eventSeq||0,old=m.talulahInternal202;m.talulahInternal202=kind;try{m.damage(p,u,n,true,false,slot);}finally{m.talulahInternal202=old;}return !!hitEvent(m,start,p,u);}
 function mark(m,p,u){if(!legal(p,u))return;const marks=u.talulahMarks202||(u.talulahMarks202={}),entry=marks[p.id]||{n:0,until:0},n=(entry.until>m.t+EPS?entry.n:0)+1;if(n<spec.passive.threshold){marks[p.id]={n,until:m.t+spec.passive.duration};event(m,p,'mark',{to:u.id,stacks:n});return;}delete marks[p.id];const s=S(p),i=Math.min(4,Math.floor((Math.max(1,p.level||1)-1)/4)),nDamage=spec.passive.detonationBase[i]+p.maxHp*spec.passive.healthRatio+(p.ap||0)*spec.passive.apRatio;s.permanent=Math.min(spec.passive.maxPermanent,s.permanent+1);if(u.alive)damage(m,p,u,nDamage,3,'detonation');m.stats(p);event(m,p,'detonate',{to:u.id,permanent:s.permanent});}
 function hit(m,p,u,n,slot,doesMark=true){const landed=damage(m,p,u,n,slot);if(landed&&doesMark&&p.alive)mark(m,p,u);return landed;}
 function shield(m,p,u,kind,value,duration){const shields=u.talulahShields202||(u.talulahShields202={});shields[kind+':'+p.id]={owner:p.id,value:Math.max(0,value),until:m.t+duration,life:S(p).life};event(m,p,'shield',{to:u.id,kind,value,duration});}
 // Integrator must call this before ordinary shared shields in the existing
 // post-mitigation damage block and add returned value to absorbed171.
 P.talulahAbsorb202=function(source,u,amount){let left=Math.max(0,amount),absorbed=0;for(const [key,v]of Object.entries(u?.talulahShields202||{})){const owner=this.players.find(p=>p.id===v.owner);if(!owner?.alive||S(owner).life!==v.life||v.until<=this.t+EPS||v.value<=EPS){delete u.talulahShields202[key];continue;}const n=Math.min(left,v.value);v.value-=n;left-=n;absorbed+=n;if(v.value<=EPS)delete u.talulahShields202[key];if(left<=EPS)break;}return absorbed;};
 function stop(m,p,reason){const s=S(p);if(s.dash){const d=s.dash;s.dash=null;event(m,p,'extraEnd',{seq:d.seq,to:d.target,reason,start:d.start,end:m.t,x:p.x,z:p.z});}if(s.channel){s.channel=null;event(m,p,'rCancel',{reason});}if(s.rain){s.rain=null;event(m,p,'rEnd',{reason});}}
 function cancelAttack(m,p){if(p.attack188?.phase==='windup')p.attack188.phase='cancelled';p.attack188=null;p.attackMoveUntil153=0;p.target=null;p.attackUntil=0;p.path=p.dest=p.goal=null;}
 function death(m,p){const s=S(p);if(!s.wasAlive)return;stop(m,p,'death');s.wasAlive=false;s.life++;s.q=s.w=null;s.lastQAttack=null;for(const u of m.units){for(const [key,v]of Object.entries(u.talulahShields202||{}))if(v.owner===p.id)delete u.talulahShields202[key];if(u.talulahProtection202)delete u.talulahProtection202[p.id];if(u.talulahMarks202)delete u.talulahMarks202[p.id];}}
 function aim(p,q){if(!Number.isFinite(q?.x)||!Number.isFinite(q?.z))return null;const d=dist(p,q);if(!Number.isFinite(d)||d<=EPS)return null;const x=(q.x-p.x)/d,z=(q.z-p.z)/d;return Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)>.99?{x,z}:null;}
 function cone(p,dir,u,r,angle){const d=dist(p,u);return d<=r+EPS&&(d<EPS||((u.x-p.x)*dir.x+(u.z-p.z)*dir.z)/d>=Math.cos(angle*Math.PI/360)-EPS);}
 function slash(m,p,q){const s=S(p),w=s.w,dir=aim(p,q);if(!w||w.end<=m.t+EPS||!dir)return false;s.w=null;const power=spec.w.slashBase[w.rank-1]+(p.ap||0)*spec.w.apRatio+w.stored;let count=0;for(const u of m.units)if(legal(p,u)&&cone(p,dir,u,spec.w.coneRange,spec.w.coneAngle)&&m.clearLine23(p,u)){if(hit(m,p,u,power,1))count++;}m.stats(p);event(m,p,'wSlash',{dirX:dir.x,dirZ:dir.z,stored:w.stored,targets:count});return true;}
 function cast(m,p,i,q){if(blocked(m,p)||m.result)return false;const s=S(p);if(s.channel||s.dash||(i===2&&s.rain))return false;const r=rank(p,i,i===2?3:5);if(!r)return false;if(i===1&&s.w&&s.w.end>m.t+EPS)return slash(m,p,q);const cfg=[spec.q,spec.w,spec.r][i];if(!cfg||p.skillCd[i]>EPS||p.mp<cfg.mana)return false;let dir=null;if(i===2){const hx=m.map.halfX||m.map.half,hz=m.map.halfZ||m.map.half;if(!Number.isFinite(q?.x)||!Number.isFinite(q?.z)||!Number.isFinite(hx)||!Number.isFinite(hz)||Math.abs(q.x)>hx+EPS||Math.abs(q.z)>hz+EPS||!(dir=aim(p,q)))return false;}
  p.mp-=cfg.mana;p.skillCd[i]=cool(p,cfg.cooldown[r-1]);m.cancelRecall?.(p,'施法');s.serial++;
  if(i===0){s.q={charges:spec.q.charges,end:m.t+spec.q.duration,rank:r};event(m,p,'qStart',{charges:s.q.charges,duration:spec.q.duration});}
  else if(i===1){s.w={rank:r,end:m.t+spec.w.duration,stored:0};shield(m,p,p,'w',spec.w.shieldBase[r-1]+p.maxHp*spec.w.healthRatio,spec.w.duration);m.stats(p);event(m,p,'wStart',{duration:spec.w.duration});}
  else{cancelAttack(m,p);s.channel={rank:r,dir,start:m.t,end:m.t+spec.r.channel,origin:pos(p),life:s.life};event(m,p,'rChannel',{dirX:dir.x,dirZ:dir.z,duration:spec.r.channel,width:spec.r.width,length:spec.r.length});}return true;
 }
 function extra(m,p,id){const s=S(p),u=m.units.find(v=>v.id===id);if(blocked(m,p)||p.root23>0||m.result||s.channel||s.dash||s.extraCd>EPS||p.mp<spec.extra.mana||!u?.alive||u===p||dist(p,u)>spec.extra.range+EPS)return false;
  const enemy=u.team!==p.team;if(enemy?(!legal(p,u)||!m.visible(p.team,u)):(u.kind!=='hero'))return false;
  const from=pos(p),d=dist(p,u),dx=(u.x-p.x)/(d||1),dz=(u.z-p.z)/(d||1),length=Math.max(0,d-1.2),target={x:p.x+dx*length,z:p.z+dz*length};let prev=from;
  // Validate the intended route first, then recheck each step against dynamic changes.
  for(let v=.2;v<=length+.2;v+=.2){const x=Math.min(v,length),q={x:from.x+dx*x,z:from.z+dz*x};if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkLine24(prev,q))return false;prev=q;}
  p.mp-=spec.extra.mana;s.extraCd=cool(p,spec.extra.cooldown[extraRank(p)-1]);m.cancelRecall?.(p,'施法');cancelAttack(m,p);const seq=++s.serial,speed=15;
  s.dash={seq,target:id,enemy,from,to:target,start:m.t,end:m.t+length/speed,length,speed,travelled:0,last:from,life:s.life,rank:extraRank(p),hit:new Set()};
  event(m,p,'extraStart',{seq,to:id,enemy,ox:from.x,oz:from.z,tx:target.x,tz:target.z,start:m.t,end:s.dash.end,speed,rank:s.dash.rank});return true;}
 function dashEnd(m,p,reason){const s=S(p),d=s.dash;if(!d)return;s.dash=null;const u=m.units.find(v=>v.id===d.target);
  // Target is sampled at cast time. If it moved away, died, or changed team, no shield is delivered.
  if(reason==='arrived'&&!d.enemy&&u?.alive&&u.team===p.team&&dist(p,u)<=1.8+EPS){shield(m,p,u,'e',spec.extra.shieldBase[d.rank-1]+(p.ap||0)*spec.extra.apRatio,spec.extra.shieldDuration);for(const v of [p,u]){v.talulahProtection202||(v.talulahProtection202={});v.talulahProtection202[p.id]={until:m.t+spec.extra.retaliationDuration,last:{},life:s.life};}}
  else if(reason==='arrived'&&!d.enemy)reason='targetUnavailable';
  event(m,p,'extraEnd',{seq:d.seq,to:d.target,reason,start:d.start,end:m.t,x:p.x,z:p.z});
 }
 const bodyRadius=u=>u?.kind==='hero'?1.35:u?.kind==='minion'?(u.bodyRadius189||1.9):u?.kind==='crab'?1.55:u?.kind==='camp'?(u.epic163||u.boss23?3.25:2.15):Math.max(0,Number(u?.radius)||.6);
 function rainColumns(){const columns=spec.r.columns,slots=spec.r.columnSlots;return Array.from({length:columns},(_,i)=>{const slot=columns===1?(slots-1)/2:i*(slots-1)/(columns-1);return{column:i,slot,across:((slot+.5)/slots-.5)*spec.r.width,lag:(slot%3)*.35};});}
 function rainContact(rain,along,across,previous,distance,radius){let best=null,best2=Infinity;for(const c of rain.columns){const start=Math.max(0,previous-c.lag),end=Math.max(0,distance-c.lag),at=Math.max(start,Math.min(end,along)),a=along-at,b=across-c.across,d2=a*a+b*b;if(d2<=(radius+EPS)*(radius+EPS)&&d2<best2){best2=d2;best={column:c.column,slot:c.slot,along:at,across:c.across};}}return best;}
 function dashImpact(m,p,d,a,b){if(!d.enemy)return;const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;for(const u of m.units){if(!legal(p,u)||d.hit.has(u.id))continue;const t=l2>EPS?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/l2)):0,q={x:a.x+dx*t,z:a.z+dz*t};if(dist(q,u)>spec.extra.pathRadius+bodyRadius(u)+EPS||!m.clearLine23(q,u))continue;d.hit.add(u.id);if(hit(m,p,u,spec.extra.damageBase[d.rank-1]+(p.ap||0)*spec.extra.damageApRatio,3)&&u.alive){u.talulahBurn202||(u.talulahBurn202={});u.talulahBurn202[p.id]={owner:p.id,until:m.t+spec.extra.burnDuration,next:m.t+spec.extra.burnInterval,amount:spec.extra.burnBase[d.rank-1]+(p.ap||0)*spec.extra.burnApRatio};event(m,p,'burn',{to:u.id,duration:spec.extra.burnDuration});}}}
 function tickDash(m,p,dt){const d=S(p).dash;if(!d)return;if(blocked(m,p)||p.root23>0||p.charm23?.t>0){dashEnd(m,p,'control');return;}if(dist(p,d.last)>.1){dashEnd(m,p,'displaced');return;}
  const total=Math.min(d.length,d.travelled+d.speed*dt);let at=pos(p),v=d.travelled;
  const start=pos(p);while(v<total-EPS){v=Math.min(total,v+.2);const ratio=d.length>EPS?v/d.length:1,q={x:d.from.x+(d.to.x-d.from.x)*ratio,z:d.from.z+(d.to.z-d.from.z)*ratio};if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkLine24(at,q)){p.x=at.x;p.z=at.z;d.travelled=dist(d.from,at);d.last=pos(p);dashImpact(m,p,d,start,at);dashEnd(m,p,'collision');return;}at=q;}
  p.x=at.x;p.z=at.z;d.travelled=total;d.last=pos(p);dashImpact(m,p,d,start,at);if(total>=d.length-EPS)dashEnd(m,p,'arrived');
 }
 P.intent=function(id,c,...args){const p=this.players.find(u=>u.id===id);if(is(p)){if(c?.type==='talulahExtra')return extra(this,p,c.target);if((S(p).channel||S(p).dash)&&['move','moveTo','attack','skill','summon','recall','heal'].includes(c?.type))return false;}return O.intent.call(this,id,c,...args);};
 P.skill=function(p,i,q,...args){if(is(p))return cast(this,p,i,q);return O.skill.call(this,p,i,q,...args);};
 P.attack=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;return O.attack.call(this,p,...args);};
 P.move=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;const own=slowRate(this,p),existing=Math.max(p.slow>0?Math.max(0,Math.min(1,p.slowPct23==null?.4:p.slowPct23)):0,p.gladiiaSlow171?.rate||0,this.vivianaSlowRate196?.(p)||0);if(own<=existing+EPS)return O.move.call(this,p,...args);const resistance=p.kind==='hero'?Math.max(0,Math.min(1,1-(this.items160?.(p)?.fx?.slowResist||0))):1,adjust=(1-own*resistance)/Math.max(EPS,1-existing*resistance),speed=p.speed;p.speed=speed*adjust;if(Number.isFinite(args[3]))args[3]*=adjust;try{return O.move.call(this,p,...args);}finally{p.speed=speed;}};
 P.navigate=function(p,...args){if(is(p)&&(S(p).channel||S(p).dash))return false;return O.navigate.call(this,p,...args);};
 P.damage=function(p,u,...args){const before=this.eventSeq||0,internal=this.talulahInternal202,launch=this.attackLaunch188,wasAlive=!!u?.alive;const out=O.damage.call(this,p,u,...args);if(wasAlive&&!u.alive){delete u.talulahSlows202;delete u.talulahBurn202;if(is(u))death(this,u);}if(!wasAlive||!p||!u||p.team===u.team)return out;const h=hitEvent(this,before,p,u);if(!h)return out;
  if(is(u)&&S(u).w&&S(u).w.end>this.t+EPS){const w=S(u).w,n=Math.max(0,Number(h.n)||0)+Math.max(0,Number(h.absorbed171)||0);w.stored=Math.min(u.maxHp*spec.w.storeCapMaxHealth,w.stored+n*spec.w.storeFraction);}
  if(internal==='detonation')return out;
  for(const [id,v]of Object.entries(u.talulahProtection202||{})){const owner=this.players.find(x=>x.id===id);if(!owner?.alive||v.life!==S(owner).life||v.until<=this.t+EPS){delete u.talulahProtection202[id];continue;}if(legal(owner,p)&&(v.last[p.id]??-Infinity)+spec.extra.markInterval<=this.t+EPS){v.last[p.id]=this.t;mark(this,owner,p);}}
  if(!internal&&is(p)&&launch?.p===p&&args[3]==null){const s=S(p),q=s.q,id=launch.s?.id;if(q&&q.end>this.t+EPS&&q.charges>0&&id!==s.lastQAttack){s.lastQAttack=id;q.charges--;const impact=pos(u),n=spec.q.base[q.rank-1]+(p.ad||0)*spec.q.adRatio+(p.ap||0)*spec.q.apRatio;for(const v of this.units)if(legal(p,v)&&dist(impact,v)<=spec.q.radius+EPS)hit(this,p,v,n,0);event(this,p,'qHit',{to:u.id,charges:q.charges,attack188Id:id,impactX:impact.x,impactZ:impact.z});if(!q.charges)s.q=null;}}
  return out;};
 P.stats=function(p,...args){const out=O.stats.call(this,p,...args);if(is(p)){const s=S(p),extra=s.permanent*spec.passive.healthPerPermanent;p.maxHp+=extra;if(s.w&&s.w.end>this.t+EPS){p.armor+=spec.w.resist[s.w.rank-1];p.mr+=spec.w.resist[s.w.rank-1];}}return out;};
 function tickHero(m,p,dt){const s=S(p);if(!p.alive){death(m,p);return;}if(!s.wasAlive)s.wasAlive=true;tickDash(m,p,dt);s.extraCd=Math.max(0,s.extraCd-dt);if(s.q&&s.q.end<=m.t+EPS)s.q=null;if(s.w&&s.w.end<=m.t+EPS){s.w=null;m.stats(p);event(m,p,'wEnd',{reason:'expired'});}if(s.channel){const c=s.channel;if(blocked(m,p)||dist(c.origin,p)>.1)stop(m,p,'interrupted');else if(m.t>=c.end-EPS){s.channel=null;s.rain={rank:c.rank,origin:c.origin,dir:c.dir,length:spec.r.length,columns:rainColumns(),life:c.life,waves:Math.min(spec.r.maxWaves,spec.r.waves+Math.floor(s.permanent*spec.r.perStackWaves)),next:c.end,index:0,active:[]};event(m,p,'rRelease',{ox:c.origin.x,oz:c.origin.z,dirX:c.dir.x,dirZ:c.dir.z,width:spec.r.width,length:s.rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,speed:spec.r.speed,waves:s.rain.waves});}}
  const rain=s.rain;if(!rain)return;while(rain.index<rain.waves&&rain.next<=m.t+EPS){rain.active.push({index:rain.index,born:rain.next,last:0,seen:new Set()});event(m,p,'rainWave',{wave:rain.index,ox:rain.origin.x,oz:rain.origin.z,dirX:rain.dir.x,dirZ:rain.dir.z,width:spec.r.width,length:rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,speed:spec.r.speed,born:rain.next});rain.index++;rain.next+=spec.r.interval;}const hx=m.map.halfX||m.map.half,hz=m.map.halfZ||m.map.half,max=rain.length;
  for(const wave of rain.active){const distance=Math.min(max,Math.max(0,m.t-wave.born)*spec.r.speed),a=wave.last;for(const u of m.units){if(!legal(p,u)||wave.seen.has(u.id)||Math.abs(u.x)>hx+EPS||Math.abs(u.z)>hz+EPS)continue;const dx=u.x-rain.origin.x,dz=u.z-rain.origin.z,along=dx*rain.dir.x+dz*rain.dir.z,across=dz*rain.dir.x-dx*rain.dir.z;if(along<-EPS||along>max+EPS||Math.abs(across)>spec.r.width/2+EPS)continue;const contact=rainContact(rain,along,across,a,distance,spec.r.impactRadius+bodyRadius(u));if(!contact)continue;wave.seen.add(u.id);if(hit(m,p,u,spec.r.base[rain.rank-1]+(p.ap||0)*spec.r.apRatio,2)){applySlow(m,p,u);event(m,p,'rImpact',{to:u.id,wave:wave.index,column:contact.column,slot:contact.slot,impactX:rain.origin.x+rain.dir.x*contact.along-rain.dir.z*contact.across,impactZ:rain.origin.z+rain.dir.z*contact.along+rain.dir.x*contact.across,radius:spec.r.impactRadius,ox:rain.origin.x,oz:rain.origin.z,dirX:rain.dir.x,dirZ:rain.dir.z,width:spec.r.width,length:rain.length});}}wave.last=distance;}
  rain.active=rain.active.filter(w=>w.last<max-EPS);if(rain.index===rain.waves&&!rain.active.length){s.rain=null;event(m,p,'rEnd',{reason:'complete'});}}
 P.tick=function(dt,...args){if(this.result)return O.tick.call(this,dt,...args);for(const p of this.players)if(is(p)){if(S(p).channel&&blocked(this,p))stop(this,p,'interrupted');if(S(p).dash&&(blocked(this,p)||p.root23>0||p.charm23?.t>0))dashEnd(this,p,'control');}const out=O.tick.call(this,dt,...args);for(const p of this.players)if(is(p))tickHero(this,p,dt);for(const u of this.units){for(const v of Object.values(u.talulahBurn202||{})){const owner=this.players.find(p=>p.id===v.owner);while(u.alive&&owner&&v.next<=this.t+EPS&&v.next<=v.until+EPS){damage(this,owner,u,v.amount,3,'burn');v.next+=spec.extra.burnInterval;}}for(const key of ['talulahShields202','talulahProtection202','talulahMarks202','talulahSlows202','talulahBurn202']){const values=u[key];if(!values)continue;for(const[id,v]of Object.entries(values))if(v.until<=this.t+EPS||((key==='talulahSlows202'||key==='talulahBurn202')&&!u.alive))delete values[id];if(!Object.keys(values).length)delete u[key];}}return out;};
 P.snapshot=function(...args){
  const out=O.snapshot.call(this,...args),visible=new Set((out.units||[]).map(row=>row.id)),visibleKeys=new Set((out.units||[]).map(row=>String(row.id)));
  for(const row of out.units||[]){
   const p=this.players.find(u=>u.id===row.id);
   if(is(p)){
    const s=S(p);row.talulah202={permanent:s.permanent,qCharges:s.q?.charges||0,wRemaining:Math.max(0,(s.w?.end||0)-this.t),wStored:s.w?.stored||0,extraRank:extraRank(p),extraCooldown:s.extraCd,channelRemaining:Math.max(0,(s.channel?.end||0)-this.t),rainActive:!!s.rain,dash:s.dash?{seq:s.dash.seq,target:s.dash.target,from:s.dash.from,to:s.dash.to,start:s.dash.start,end:s.dash.end,position:pos(p),progress:s.dash.length>EPS?s.dash.travelled/s.dash.length:1}:null,channel:s.channel?{origin:s.channel.origin,dir:s.channel.dir,width:spec.r.width,length:spec.r.length,start:s.channel.start,end:s.channel.end,life:s.channel.life}:null,rain:s.rain?{origin:s.rain.origin,dir:s.rain.dir,rank:s.rain.rank,life:s.rain.life,width:spec.r.width,length:s.rain.length,columns:spec.r.columns,columnSlots:spec.r.columnSlots,impactRadius:spec.r.impactRadius,speed:spec.r.speed,total:s.rain.waves,next:s.rain.next,index:s.rain.index,active:s.rain.active.map(w=>({index:w.index,born:w.born,distance:w.last}))}:null,serverTime:this.t};
    if(args[0]&&args[0]!==p.team&&row.talulah202.dash){delete row.talulah202.dash.target;delete row.talulah202.dash.to;}
   }
   const u=this.units.find(v=>v.id===row.id);
   if(u?.talulahMarks202)row.talulahMarks202=Object.fromEntries(Object.entries(u.talulahMarks202).filter(([owner,v])=>visibleKeys.has(owner)&&v.until>this.t).map(([k,v])=>[k,{stacks:v.n,remaining:v.until-this.t}]));
   if(u?.talulahBurn202){const active=Object.values(u.talulahBurn202).filter(v=>v.until>this.t+EPS);if(active.length)row.talulahBurn202={remaining:Math.max(...active.map(v=>v.until-this.t)),stacks:active.length};}
   if(u?.alive&&u.talulahShields202){
    // Do not expose an unseen caster's identity through an otherwise visible
    // recipient. Delayed spectator frames call snapshot() and retain their own
    // frame time and already-filtered layer values when serialized.
    const layers=[];let total=0;
    for(const [key,v] of Object.entries(u.talulahShields202)){
     const owner=this.players.find(q=>q.id===v.owner),kind=key===`w:${v.owner}`?'w':key===`e:${v.owner}`?'e':null;
     if(!kind||!is(owner)||!owner.alive||S(owner).life!==v.life||!Number.isFinite(v.value)||v.value<=EPS||!Number.isFinite(v.until)||v.until<=this.t+EPS)continue;
     total+=v.value;if(visible.has(owner.id))layers.push({owner:owner.id,kind,remaining:v.until-this.t,value:v.value});
    }
    if(total>0)row.talulahShield202=total;if(layers.length)row.talulahShieldLayers202=layers;
   }
   if(slowRate(this,u)>EPS)row.talulahSlow202=slowRate(this,u);
  }
  return out;
 };
 P.talulahState202=function(p){return S(p);};
 P.talulahSlowRate202=function(p){return slowRate(this,p);};
}
module.exports={installTalulah202};
