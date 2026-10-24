'use strict';

// Authoritative server rules. This function is also embedded by add-theresis.cjs.
function installTheresis(Match, SYSTEMS, FOUNTAIN18) {
  const P = Match.prototype;
  if (P.theresisInstalled) return;
  Object.defineProperty(P, 'theresisInstalled', { value: true });
  const O = {};
  for (const k of ['stats','skill','learn','tick','damage','snapshot','heroOwner170','pending149k','ai']) O[k] = P[k];
  const EPS = 1e-7, HERO = 'theresis';
  const V = {
    q: { ad:[2.4,2.6,2.8,3,3.2], hp:[.03,.035,.04,.045,.05], cd:[16,15,14,13,12], mana:50, gap:.75, windup:.45, speed:36, range:22, width:3.2 },
    e: { shield:[.30,.35,.40,.45,.50], heal:[.01,.015,.02,.025,.03], ally:[.12,.14,.16,.18,.20], ad:[1,1.2,1.4,1.6,1.8], cd:[24,22.8,21.6,20.4,19.2], mana:70, duration:8, recast:6, range:18, speed:22 },
    r: { hp:[.30,.35,.40], ad:[.30,.40,.50], cd:[100,95,90], mana:120, duration:15, radius:3.2, stun:3 }
  };
  const is = p => p?.kind === 'hero' && p.hero === HERO;
  const D = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const point = p => ({x:p.x,z:p.z});
  const building = p => ['tower','base','building'].includes(p?.kind);
  const rank = (p,i) => Math.max(0,Math.min(i===2?3:5,Math.trunc(p.skillLv?.[i]||0)));
  const blocked = (m,p) => !p?.alive || p.stun>0 || p.silence23>0 || p.suppress23>0 || p.air149y?.until>m.t || p.timeEnd159F?.until>m.t || p.shop160?.stasis>m.t;
  const legal = (m,p,u) => u?.alive && p.team!==u.team && !building(u) && !u.chess23 && !m.schwarzUntargetable149m?.(u);
  const cooldown = (p,n) => n*100/(100+Math.max(-90,Number(p.haste)||0));
  function state(p) {
    return p.theresis || (p.theresis={version:1,qCharges:2,qRechargeRemaining:0,qGapUntil:0,offense:{},defense:{},eSerial:0,shield:null,eRecast:null,r:null,cast:null,wasAlive:p.alive!==false});
  }
  function event(m,type,phase,p,data={}) { m.emit({type,phase,from:p.id,owner:p.owner||p.id,hero:HERO,x:p.x,z:p.z,...data}); }
  function shield(m,p) { const s=state(p); return !!(p.alive && s.shield && s.shield.value>EPS && s.shield.until>m.t+EPS); }
  function endShield(m,p,reason) {const s=state(p);if(s.shield){const id=s.shield.id;s.shield=null;event(m,'theresisE','shieldEnd',p,{shieldId:id,reason});}}
  function decay(table,t) {for(const [id,s] of Object.entries(table)){if(t+EPS>=s.decayAt){const n=1+Math.floor(Math.max(0,t-s.decayAt)+EPS);s.stacks=Math.max(0,s.stacks-n);s.decayAt+=n;if(!s.stacks)delete table[id];}}}
  function addStack(table,id,t) {const a=table[id]||(table[id]={stacks:0,lastHit:t,decayAt:t+5});a.stacks=Math.min(20,a.stacks+1);a.lastHit=t;a.decayAt=t+5;return a.stacks;}
  function group(m,kind,owner) {return {id:'theresis-hit-'+(m.theresisHitSeq=(m.theresisHitSeq||0)+1),kind,owner:owner?.id,targets:new Map(),healed:false};}
  function context(m,g,fn) {const prior=m.theresisDamageContext;m.theresisDamageContext=g;try{return fn();}finally{m.theresisDamageContext=prior;}}
  function fresh(m,p,u,g) {
    let a=g.targets.get(u.id);
    if(!a){if(is(p))decay(state(p).offense,m.t);if(is(u))decay(state(u).defense,m.t);a={factor:(is(p)?1+.015*(state(p).offense[u.id]?.stacks||0):1)*(is(u)?1-.015*(state(u).defense[p.id]?.stacks||0):1),committed:false};g.targets.set(u.id,a);}
    return a;
  }
  function landed(m,p,u,hp,sh,seq) {return u.hp<hp-EPS || (u.shield||0)<sh-EPS || m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===u.id&&((e.n||0)>0||(e.absorbed171||0)>0));}
  function healOnce(m,p,g) {if(!is(p)||g.healed||!shield(m,p))return;g.healed=true;const s=state(p).shield,n=m.heal(p,p.maxHp*V.e.heal[s.rank-1],p,'ability');if(n>0)event(m,'theresisE','attackHeal',p,{hitId:g.id,n});}
  function commit(m,p,u,g,a) {
    if(!a.committed){a.committed=true;const o=is(p)?addStack(state(p).offense,u.id,m.t):undefined,d=is(u)?addStack(state(u).defense,p.id,m.t):undefined;if(o!==undefined||d!==undefined)event(m,'theresisPassive','hit',p,{to:u.id,hitId:g.id,offenseStacks:o,defenseStacks:d});}
    healOnce(m,p,g);
  }
  function notifyKill(m,p,u,g) {
    if(!is(p)||u.kind!=='hero'||u.team===p.team)return;
    const s=state(p);
    if(shield(m,p)&&s.eRecast&&!s.eRecast.unlocked){s.eRecast.unlocked=true;s.eRecast.ready=true;s.eRecast.until=m.t+V.e.recast;event(m,'theresisE','recastReady',p,{until:s.eRecast.until,shieldId:s.eRecast.shieldId});}
    if(g.kind==='q'&&s.r?.active&&s.r.until>m.t+EPS)spawnClone(m,p,point(u),false,-1);
  }
  P.theresisAbsorb=function(source,u,n) {
    if(!is(u)||!shield(this,u))return 0;
    const s=state(u).shield,absorbed=Math.min(n,s.value);s.value-=absorbed;
    if(absorbed>0)this.recordHeroImpact170?.(source,u,'damage');
    if(s.value<=EPS)endShield(this,u,'broken');
    return absorbed;
  };
  P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...rest) {
    if(this.theresisDamageDepth>0||!p||!u?.alive||p.team===u.team||!(n>0))return O.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...rest);
    let g=this.theresisDamageContext;
    if(!g&&p.oldBasic154){g=p.oldBasic154.theresisGroup||(p.oldBasic154.theresisGroup=group(this,'basic',p));}
    if(!g)g=group(this,slot===null?'basic':'skill',p);
    // The real source owns offense/healing. A clone never borrows its owner's
    // talents, while a Theresis victim still defends against that clone source.
    const qualifies=!p.legacyExtra154&&!this.itemProcDepth160&&(slot===null||slot<3)&&!building(u);
    const a=qualifies?fresh(this,p,u,g):null,hp=u.hp,sh=u.shield||0,seq=this.eventSeq;
    this.theresisDamageDepth=(this.theresisDamageDepth||0)+1;let out;
    try{out=O.damage.call(this,p,u,a?n*a.factor:n,magic,trueDmg,slot,fixed,...rest);}finally{this.theresisDamageDepth--;}
    if(landed(this,p,u,hp,sh,seq)){if(a)commit(this,p,u,g,a);if(hp>0&&!u.alive&&qualifies)notifyKill(this,p,u,g);}
    if(u.kind==='theresisClone'&&hp>0&&!u.alive)cloneDefeated(this,u);
    if(is(u)&&!u.alive)cleanup(this,u,'ownerDeath');
    return out;
  };
  P.pending149k=function(...a) {const prior=O.pending149k.apply(this,a),arr=[],push=prior.push,m=this;Object.defineProperty(arr,'push',{value:function(...jobs){const g=m.theresisDamageContext;return push.apply(this,jobs.map(job=>{if(!g||typeof job?.run!=='function')return job;const run=job.run;return {...job,run:function(...v){return context(m,g,()=>run.apply(this,v));}};}));}});return arr;};
  P.heroOwner170=function(p) {if(p?.kind==='theresisClone')return this.players.find(u=>u.id===p.owner&&u.team===p.team)||null;return O.heroOwner170.call(this,p);};
  P.stats=function(p,...a) {const out=O.stats.call(this,p,...a);if(is(p)){state(p);p.ap=(p.ap||0)+10;}return out;};
  P.learn=function(p,i,...a) {if(is(p)&&i>=0&&i<3&&rank(p,i)>=(i===2?3:5))return false;return O.learn.call(this,p,i,...a);};
  function syncQ(p) {const s=state(p);p.skillCd[0]=s.qCharges>0?0:Math.max(0,s.qRechargeRemaining);}
  function recharge(p) {const s=state(p);if(s.qCharges<2&&s.qRechargeRemaining<=EPS)s.qRechargeRemaining=cooldown(p,V.q.cd[Math.max(0,rank(p,0)-1)]);syncQ(p);}
  function cancelBasic(m,p) {const a=p.attack188;if(a?.phase==='windup'){a.phase='cancelled';a.reason='skill';a.cancelledAt=m.t;p.attackMoveUntil153=0;m.emit({type:'attackCancel188',from:p.id,hero:HERO,attack188Id:a.id,reason:'skill',x:p.x,z:p.z});}}
  function castAnimation(m,p,i) {cancelBasic(m,p);m.cancelRecall(p,'施放技能');p.anim='attack';p.animUntil=m.t+(i===0?V.q.windup:.4);m.emit({type:'skill',from:p.id,hero:HERO,slot:i,x:p.x,z:p.z});}
  function emitQ(m,phase,source,b,data={}) {event(m,'theresisQ',phase,source,{castId:b.castId,owner:b.owner,clone:!!b.clone,point:b.point,fromPoint:b.fromPoint,toPoint:b.toPoint,range:V.q.range,width:V.q.width,windup:V.q.windup,speed:V.q.speed,launchAt:b.launchAt,...data});}
  function launchQ(m,p,source,cast,clone) {
    if(!p.alive||!source.alive)return;
    const dx=cast.point.x-source.x,dz=cast.point.z-source.z,d=Math.hypot(dx,dz)||1,dir={x:dx/d,z:dz/d};
    const b={castId:cast.castId,owner:p.id,source:source.id,clone,point:cast.point,fromPoint:point(source),toPoint:{x:source.x+dir.x*V.q.range,z:source.z+dir.z*V.q.range},launchAt:m.t,dir,distance:0,hits:new Set(),rank:cast.rank,ad:p.ad,ratio:clone?state(p).r?.adRatio:V.q.ad[cast.rank-1],group:cast.group};
    if(clone){source.anim='attack';source.animUntil=m.t+.5;b.group=group(m,'cloneQ',p);}
    (m.theresisProjectiles||(m.theresisProjectiles=[])).push(b);emitQ(m,'launch',source,b);
  }
  function q(m,p,pt) {
    const s=state(p),lv=rank(p,0);if(!lv||s.qCharges<=0||s.qGapUntil>m.t+EPS||p.mp<V.q.mana||!Number.isFinite(pt?.x)||!Number.isFinite(pt?.z))return false;
    const at=point(pt);if(D(p,at)<.001)return false;
    s.qCharges--;s.qGapUntil=m.t+V.q.gap;p.mp-=V.q.mana;recharge(p);castAnimation(m,p,0);
    const c={kind:'q',castId:'theresis-q-'+(m.theresisCastSeq=(m.theresisCastSeq||0)+1),startedAt:m.t,launchAt:m.t+V.q.windup,point:at,rank:lv,group:group(m,'q',p)};s.cast=c;
    emitQ(m,'cast',p,{...c,owner:p.id,fromPoint:point(p),toPoint:at,clone:false});
    for(const u of clones(m,p)){u.anim='attack';u.animUntil=c.launchAt+.5;emitQ(m,'cast',u,{...c,owner:p.id,fromPoint:point(u),toPoint:at,clone:true});}
    m.pending13.push({at:c.launchAt,run:()=>{if(!p.alive||s.cast!==c)return;launchQ(m,p,p,c,false);for(const u of clones(m,p))launchQ(m,p,u,c,true);}});
    return true;
  }
  function clones(m,p) {const r=state(p).r;return r?.active&&r.until>m.t+EPS?m.units.filter(u=>u.kind==='theresisClone'&&u.owner===p.id&&u.alive&&u.theresisClone.group===r.group):[];}
  function position(m,p,desired,exclude) {
    const neighbors=m.units.filter(u=>u.alive&&u.id!==exclude&&(u===p||u.kind==='theresisClone'&&u.owner===p.id));
    for(const radius of [0,.8,1.6,2.4,3.2,4.8,6.4,8])for(let i=0;i<(radius?16:1);i++){
      const a=i*Math.PI/8,c={x:desired.x+Math.cos(a)*radius,z:desired.z+Math.sin(a)*radius},v=m.nav.resolve(c.x,c.z);
      if(D(v,c)>.15||neighbors.some(u=>D(u,v)<2.2-EPS))continue;
      if(m.nav.lineClear&&!m.nav.lineClear(c,v))continue;
      return v;
    }
    return null;
  }
  function spawnClone(m,p,desired,followOwner,orbitIndex) {
    const s=state(p),r=s.r;if(!r?.active||r.until<=m.t+EPS)return null;
    const at=position(m,p,desired);if(!at)return null;
    const id='theresis-clone-'+(m.theresisCloneSeq=(m.theresisCloneSeq||0)+1),meta={owner:p.id,group:r.group,expiresAt:r.until,spawnAt:m.t,followOwner,orbitIndex};
    const u=m.add({id,kind:'theresisClone',hero:HERO,name:'特雷西斯残影',owner:p.id,team:p.team,...at,maxHp:p.maxHp*r.hpRatio,armor:p.armor,mr:p.mr,ad:0,range:0,speed:p.speed,cd:999,atkCd:999,items:[],buffs:{},level:p.level,noBounty149f:true,bodySize:1.1,theresisClone:meta});
    r.cloneIds.push(id);event(m,'theresisR','cloneSpawn',p,{group:r.group,cloneId:id,until:r.until,followOwner,orbitIndex,x:u.x,z:u.z,maxHp:u.maxHp});return u;
  }
  function endR(m,p,reason) {const s=state(p),r=s.r;if(!r?.active)return;r.active=false;for(const u of m.units.filter(u=>u.kind==='theresisClone'&&u.owner===p.id&&u.theresisClone.group===r.group&&u.alive)){u.alive=false;u.hp=0;u.anim='die';u.theresisRemoveAt=m.t+1;event(m,'theresisR','cloneEnd',p,{group:r.group,cloneId:u.id,reason,x:u.x,z:u.z});}event(m,'theresisR','end',p,{group:r.group,reason,until:r.until});}
  function cloneDefeated(m,u) {const p=m.players.find(p=>p.id===u.owner);if(!p)return;const r=state(p).r;u.theresisRemoveAt=m.t+1;event(m,'theresisR','cloneEnd',p,{group:u.theresisClone.group,cloneId:u.id,reason:'defeated',x:u.x,z:u.z});if(r?.active&&r.group===u.theresisClone.group&&r.until>m.t+EPS&&!clones(m,p).length){endR(m,p,'allDefeated');if(p.alive){m.control23(p,'stun',V.r.stun);event(m,'theresisR','allDefeated',p,{group:r.group,stun:V.r.stun,until:m.t+V.r.stun});}}}
  function cleanup(m,p,reason) {endShield(m,p,reason);endR(m,p,reason);const s=state(p);s.eRecast=null;s.cast=null;}
  function r(m,p) {const lv=rank(p,2);if(!lv||p.skillCd[2]>EPS||p.mp<V.r.mana)return false;const s=state(p);endR(m,p,'replaced');p.mp-=V.r.mana;p.skillCd[2]=cooldown(p,V.r.cd[lv-1]);s.r={active:true,group:'theresis-r-'+(m.theresisRSeq=(m.theresisRSeq||0)+1),until:m.t+V.r.duration,rank:lv,hpRatio:V.r.hp[lv-1],adRatio:V.r.ad[lv-1],cloneIds:[]};s.qCharges=Math.min(3,s.qCharges+1);if(s.qCharges>=2)s.qRechargeRemaining=0;syncQ(p);castAnimation(m,p,2);event(m,'theresisR','start',p,{...s.r});for(let i=0;i<3;i++){const a=i*Math.PI*2/3;spawnClone(m,p,{x:p.x+Math.cos(a)*V.r.radius,z:p.z+Math.sin(a)*V.r.radius},true,i);}return true;}
  function e(m,p,pt) {const s=state(p),lv=rank(p,1);if(!lv)return false;
    if(s.eRecast?.ready&&s.eRecast.until>m.t+EPS){if(!Number.isFinite(pt?.x)||!Number.isFinite(pt?.z)||D(p,pt)<.001)return false;const d=D(p,pt),dir={x:(pt.x-p.x)/d,z:(pt.z-p.z)/d},id='theresis-orb-'+(m.theresisOrbSeq=(m.theresisOrbSeq||0)+1);s.eRecast.ready=false;const b={orbId:id,owner:p.id,source:p.id,rank:s.eRecast.rank,launchAt:m.t,fromPoint:point(p),toPoint:{x:p.x+dir.x*V.e.range,z:p.z+dir.z*V.e.range},dir,distance:0,group:group(m,'orb',p)};(m.theresisOrbs||(m.theresisOrbs=[])).push(b);castAnimation(m,p,1);event(m,'theresisE','orbLaunch',p,{...b,group:undefined,range:V.e.range,speed:V.e.speed});return true;}
    if(p.skillCd[1]>EPS||p.mp<V.e.mana)return false;endShield(m,p,'replaced');p.mp-=V.e.mana;p.skillCd[1]=cooldown(p,V.e.cd[lv-1]);const id=p.id+'-e-'+(++s.eSerial),value=p.maxHp*V.e.shield[lv-1];s.shield={id,value,max:value,until:m.t+V.e.duration,rank:lv};s.eRecast={ready:false,unlocked:false,until:0,rank:lv,shieldId:id};castAnimation(m,p,1);event(m,'theresisE','shieldStart',p,{shieldId:id,value,max:value,until:s.shield.until,rank:lv});return true;}
  P.theresisSkill=function(p,i,pt) {if(!is(p)||blocked(this,p))return false;if(i===0)return q(this,p,pt);if(i===1)return e(this,p,pt);if(i===2)return r(this,p);return false;};
  P.skill=function(p,i,pt,...a) {const g=group(this,'skill',p);return context(this,g,()=>O.skill.call(this,p,i,pt,...a));};
  function cooldownCandidate(m,p,i) {
    const simple=(remaining,apply)=>({slot:i,remaining:Math.max(0,Number(remaining)||0),apply});
    const nativeCooldown=n=>n*100/(100+Math.max(0,p.haste||0));
    const ordinary=()=>simple(p.skillCd?.[i],()=>{p.skillCd[i]=0;});
    // A visible skillCd may be zero while another charge is still recovering,
    // or may contain only a short recast lock. Compare the actual clock instead.
    if(is(p)&&i===0){const s=state(p);return simple(s.qCharges<2?s.qRechargeRemaining:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qRechargeRemaining=0;recharge(p);});}
    if(p.hero==='zuole'&&i===0)return simple((p.zlQCharges??2)<2?p.skillCd[0]:0,()=>{p.zlQCharges=Math.min(2,(p.zlQCharges||0)+1);p.skillCd[0]=p.zlQCharges<2?nativeCooldown(m.c.heroes.zuole.skills[0].cd*(1-.05*(Math.max(1,p.skillLv[0])-1))):0;});
    if(p.hero==='saria'&&i===0){const s=p.saria1511;return simple(s&&s.charges<2?p.skillCd[0]:0,()=>{s.charges=Math.min(2,s.charges+1);p.skillCd[0]=s.charges<2?m.sariaRecharge1511(p):0;});}
    if(p.hero==='ines'&&(i===0||i===2)){const s=p.ines149,key=i===0?'charges':'rCharges',clock=i===0?'recharge':'rRecharge',max=i===0?3:2;return simple(s&&s[key]<max?s[clock]:0,()=>{s[key]=Math.min(max,s[key]+1);const n=i===0?14-(Math.max(1,p.skillLv[0])-1):30-6*(Math.max(1,p.skillLv[2])-1);s[clock]=s[key]<max?nativeCooldown(n):0;p.skillCd[i]=0;});}
    if(['bagpipe','haruka'].includes(p.hero)&&i===1){const s=p.duo149y;return simple(s&&s.charges<3?m.duoCd149y(p,1)-s.chargeProgress:0,()=>{s.charges=Math.min(3,s.charges+1);s.chargeProgress=0;p.skillCd[1]=0;});}
    if(p.hero==='cqbw'&&i===0){const s=p.cqbw1514;return simple(s&&s.qCharges<2?p.skillCd[0]:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);p.skillCd[0]=s.qCharges<2?m.cqbwCooldown1514(p,0):0;});}
    if(p.hero==='dusk'&&i===0){const s=p.dusk1517;return simple(s&&s.qCharges<2&&s.qNext?s.qNext-m.t:0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qFull=s.qCharges<2?m.duskCd1517(p,0):0;s.qNext=s.qCharges<2?m.t+s.qFull:0;p.skillCd[0]=0;});}
    if(p.hero==='wang'&&(i===0||i===1)){const s=p.wang167,key=i===0?'black':'white',clock=i===0?'nextBlack':'nextWhite',max=i===0?7:3,period=i===0?5:10;return simple(s&&s[key]<max&&s[clock]?s[clock]-m.t:0,()=>{s[key]=Math.min(max,s[key]+1);s[clock]=s[key]<max?m.t+period:0;m.wangCharges167(p);});}
    if(p.hero==='gladiia'&&i===0){const s=p.gladiiaState171;return simple(s&&s.qCharges<2?(1-s.qProgress)*m.gladiiaCd171(p,0):0,()=>{s.qCharges=Math.min(2,s.qCharges+1);s.qProgress=0;p.skillCd[0]=Math.max(0,s.qLockUntil-m.t);});}
    if(p.hero==='mon3tr'){const s=m.mon3trState170(p);if(i===2)return simple(s.rCd,()=>{s.rCd=0;p.skillCd[2]=0;});if(s.mode==='medical')return simple(s.medCd[i],()=>{s.medCd[i]=0;p.skillCd[i]=0;});if(i===0)return simple(s.meltQ,()=>{s.meltQ=0;p.skillCd[0]=0;});return simple(s.eCharges<2?s.eRecharge:0,()=>{s.eCharges=Math.min(2,s.eCharges+1);s.eRecharge=s.eCharges<2?nativeCooldown(12-(Math.max(1,p.skillLv[1])-1)):0;p.skillCd[1]=0;});}
    // Jian's exhaustion cooldown restores its one initial charge. Its optional
    // second charge is earned by hits, rather than a second natural recharge.
    if(p.hero==='jian'&&i===1){const s=p.jian186;return simple(s&&s.charges<=0?p.skillCd[1]:0,()=>{s.charges=1;p.skillCd[1]=0;});}
    return ordinary();
  }
  function cooldownCandidates(m,p) {if(!p?.alive||p.kind!=='hero')return [];return [0,1,2].filter(i=>(p.skillLv?.[i]||0)>0).map(i=>cooldownCandidate(m,p,i)).filter(c=>c.remaining>EPS).sort((a,b)=>b.remaining-a.remaining||a.slot-b.slot);}
  P.theresisCooldowns=function(p){return cooldownCandidates(this,p).map(({slot,remaining})=>({slot,remaining}));};
  P.theresisRefreshLongest=function(p) {const selected=cooldownCandidates(this,p)[0];if(!selected)return null;selected.apply();return selected.slot;};
  function projection(u,a,b,width) {const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz,t=d2?Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.z-a.z)*dz)/d2)):0,x=a.x+t*dx,z=a.z+t*dz;return Math.hypot(u.x-x,u.z-z)<=width/2+(u.bodySize||u.r172||.75)?t:null;}
  function advanceProjectiles(m,dt) {
    const keep=[];for(const b of m.theresisProjectiles||[]){const p=m.players.find(p=>p.id===b.owner),source=m.units.find(u=>u.id===b.source);if(!p||!source)continue;const n=Math.min(V.q.range,b.distance+Math.min(dt,Math.max(0,m.t-b.launchAt))*V.q.speed),a={x:b.fromPoint.x+b.dir.x*b.distance,z:b.fromPoint.z+b.dir.z*b.distance},z={x:b.fromPoint.x+b.dir.x*n,z:b.fromPoint.z+b.dir.z*n};
      const list=m.units.filter(u=>legal(m,source,u)&&!b.hits.has(u.id)).map(u=>({u,t:projection(u,a,z,V.q.width)})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t||String(a.u.id).localeCompare(String(b.u.id)));
      for(const {u} of list){b.hits.add(u.id);const hp=u.hp,sh=u.shield||0,seq=m.eventSeq;context(m,b.group,()=>{if(b.clone)m.damage(source,u,b.ad*b.ratio,false,false,0,true);else{const allTrue=shield(m,p);m.damage(p,u,b.ad*V.q.ad[b.rank-1],false,allTrue,0);if(u.alive)m.damage(p,u,u.maxHp*V.q.hp[b.rank-1],false,true,0);}});if(landed(m,source,u,hp,sh,seq))emitQ(m,'hit',source,b,{to:u.id,hitAt:m.t,x:u.x,z:u.z});}
      b.distance=n;if(n<V.q.range-EPS)keep.push(b);else emitQ(m,'end',source,b,{reason:'range'});
    }m.theresisProjectiles=keep;
    const orbs=[];for(const b of m.theresisOrbs||[]){const p=m.players.find(p=>p.id===b.owner);if(!p)continue;const n=Math.min(V.e.range,b.distance+Math.min(dt,Math.max(0,m.t-b.launchAt))*V.e.speed),a={x:b.fromPoint.x+b.dir.x*b.distance,z:b.fromPoint.z+b.dir.z*b.distance},z={x:b.fromPoint.x+b.dir.x*n,z:b.fromPoint.z+b.dir.z*n};const hit=m.units.filter(u=>u!==p&&u.alive&&!building(u)&&u.kind!=='theresisClone'&&!u.chess23&&(u.team===p.team?u.kind==='hero':legal(m,p,u))).map(u=>({u,t:projection(u,a,z,1.1)})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t||String(a.u.id).localeCompare(String(b.u.id)))[0]?.u;
      if(hit){let healed=0,mp=0,refreshed=null;if(hit.team===p.team){healed=m.heal(hit,hit.maxHp*V.e.ally[b.rank-1],p,'ability');const before=hit.mp;hit.mp=Math.min(hit.maxMp,hit.mp+hit.maxMp*V.e.ally[b.rank-1]);mp=hit.mp-before;refreshed=m.theresisRefreshLongest(hit);}else context(m,b.group,()=>m.damage(p,hit,p.ad*V.e.ad[b.rank-1],false,true,1));event(m,'theresisE','orbHit',p,{orbId:b.orbId,to:hit.id,team:hit.team,heal:healed,mp,refreshedSlot:refreshed,x:hit.x,z:hit.z});}
      else if(n<V.e.range-EPS){b.distance=n;orbs.push(b);}else event(m,'theresisE','orbEnd',p,{orbId:b.orbId,reason:'range',x:z.x,z:z.z});
    }m.theresisOrbs=orbs;
  }
  function follow(m,p,u,dt) {const meta=u.theresisClone;if(!meta.followOwner)return;const a=meta.orbitIndex*Math.PI*2/3,goal=position(m,p,{x:p.x+Math.cos(a)*V.r.radius,z:p.z+Math.sin(a)*V.r.radius},u.id);if(!goal)return;const travel=Math.max(0,p.speed||15)*dt,others=clones(m,p).filter(v=>v!==u),dist=D(u,goal);if(dist<.05){if(!(u.anim==='attack'&&u.animUntil>m.t))u.anim='idle';return;}
    // Existing Navigator supplies wall-aware paths; cap each movement step and
    // reject crossing/colliding steps instead of teleporting to the orbit point.
    if(!u.theresisPath||m.t>(u.theresisPathAt||0)+.35||D(goal,u.theresisGoal||goal)>1){u.theresisGoal=goal;u.theresisPath=m.nav.path?.(point(u),goal)||[goal];u.theresisPathAt=m.t;}
    const path=u.theresisPath;while(path.length&&D(u,path[0])<.4)path.shift();const target=path[0]||goal,delta=D(u,target);if(delta<.01)return;const step=Math.min(travel,delta),v=m.nav.resolve(u.x+(target.x-u.x)/delta*step,u.z+(target.z-u.z)/delta*step);
    if(D(u,v)>travel+.05||D(p,v)<2.2-EPS||others.some(c=>D(c,v)<2.2-EPS)||!m.nav.walkLine24(u,v))return;
    u.x=v.x;u.z=v.z;if(!(u.anim==='attack'&&u.animUntil>m.t))u.anim='move';u.face=target.z>=u.z?1:-1;
  }
  P.tick=function(dt=.05) {const before=this.t;for(const p of this.players.filter(is)){const s=state(p);if(s.shield&&(!p.alive||s.shield.until<=this.t+EPS))endShield(this,p,p.alive?'expired':'ownerDeath');if(s.r?.active&&(!p.alive||s.r.until<=this.t+EPS))endR(this,p,p.alive?'expired':'ownerDeath');}
    const out=O.tick.call(this,dt),elapsed=Math.max(0,this.t-before);if(!elapsed)return out;
    for(const p of this.players.filter(is)){const s=state(p);decay(s.offense,this.t);decay(s.defense,this.t);if(!p.alive){cleanup(this,p,'ownerDeath');s.wasAlive=false;}else{if(!s.wasAlive){s.wasAlive=true;s.offense={};s.defense={};}if(s.shield&&s.shield.until<=this.t+EPS)endShield(this,p,'expired');if(s.r?.active&&s.r.until<=this.t+EPS)endR(this,p,'expired');if(s.eRecast?.ready&&s.eRecast.until<=this.t+EPS)s.eRecast.ready=false;for(const u of clones(this,p))follow(this,p,u,elapsed);}
      if(s.qCharges<2){recharge(p);s.qRechargeRemaining-=elapsed*(p.buffs?.blue?1.2:1);while(s.qRechargeRemaining<=EPS&&s.qCharges<2){s.qCharges++;s.qRechargeRemaining=s.qCharges<2?s.qRechargeRemaining+cooldown(p,V.q.cd[Math.max(0,rank(p,0)-1)]):0;}}else s.qRechargeRemaining=0;syncQ(p);
      if(s.cast&&this.t>s.cast.launchAt+.6)s.cast=null;
    }advanceProjectiles(this,elapsed);this.units=this.units.filter(u=>u.kind!=='theresisClone'||!u.theresisRemoveAt||u.theresisRemoveAt>this.t);return out;
  };
  P.ai=function(p,dt,...a) {const out=O.ai.call(this,p,dt,...a);if(is(p)&&!blocked(this,p)&&this.t>=(p.theresisThinkAt||0)){p.theresisThinkAt=this.t+.35;const u=this.enemies(p,22).filter(u=>legal(this,p,u)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||D(a,p)-D(b,p))[0];if(u){if(state(p).eRecast?.ready)this.skill(p,1,u);if(u.kind==='hero')this.skill(p,2,p);if(D(p,u)<14)this.skill(p,1,p);this.skill(p,0,u);}}return out;};
  P.theresisState=function(p) {const s=state(p);return {version:1,qCharges:s.qCharges,qMax:2,qStoredCap:3,qRechargeRemaining:Math.max(0,s.qRechargeRemaining),qGapUntil:s.qGapUntil,shield:s.shield?{...s.shield}:null,eRecast:s.eRecast?{...s.eRecast}:null,r:s.r?{...s.r,cloneIds:s.r.cloneIds.slice()}:null,cast:s.cast?{kind:'q',castId:s.cast.castId,startedAt:s.cast.startedAt,launchAt:s.cast.launchAt,point:{...s.cast.point}}:null,offense:Object.entries(s.offense).map(([target,a])=>({target,...a,bonus:a.stacks*.015})),defense:Object.entries(s.defense).map(([source,a])=>({source,...a,reduction:a.stacks*.015}))};};
  P.snapshot=function(...a) {const out=O.snapshot.apply(this,a),lookup=new Map(this.units.map(u=>[u.id,u]));for(const row of [...out.units,...out.roster]){const u=lookup.get(row.id);if(is(u)){row.theresis=this.theresisState(u);row.shield=(u.shield||0)+(shield(this,u)?state(u).shield.value:0);}else if(u?.kind==='theresisClone'){row.theresisClone={...u.theresisClone};row.owner=u.owner;row.bodySize=1.1;}}return out;};
  P.theresisRules=function(){return JSON.parse(JSON.stringify(V));};
}

const HERO = {
  key:'theresis',name:'特雷西斯',title:'卡兹戴尔的摄政王',role:'战士|刺客',range:9,lockedByDefault:true,unlockKey:'theresisTrial',excludeFromAIPool:true,
  base:{level:1,hp:1750,mp:430,ad:146,armor:58,mr:46,as:.86,speed:15.7,mpRegen:19,haste:25,ap:10,hpPer:105,mpPer:50,adPer:4.2,armorPer:4.2,mrPer:1.8,asPer:.027},
  talents:[{id:'theresisOffense',name:'卡兹戴尔的摄政王',innate:true,on:true,desc:'对同一目标每次有效攻击后，使下次伤害提高1.5%，最多20层；5秒未命中后每秒衰减1层。'},{id:'theresisDefense',name:'双子·双生',innate:true,on:true,desc:'被同一来源每次有效命中后，使该来源下次伤害降低1.5%，最多20层；5秒未被命中后每秒衰减1层。'}],
  skills:[
    {key:'KeyQ',label:'Q',name:'瞬杀',anim:'Attack',cd:16,mana:50,range:22,width:3.2,shape:'line',kind:'line',charges:2,color:'#dc1235',desc:'射程22、剑气宽度3.2。贯穿剑气造成240/260/280/300/320%攻击力物理伤害及目标3/3.5/4/4.5/5%最大生命真实伤害。2充能，16/15/14/13/12秒回充，间隔0.75秒。E专属盾存在时全部为真实伤害。'},
    {key:'KeyE',label:'E',name:'卫护',anim:'Idle',cd:24,mana:70,range:18,shape:'self',kind:'self',color:'#bcbbc1',desc:'获得30/35/40/45/50%最大生命护盾8秒，期间每次本体有效攻击回复1/1.5/2/2.5/3%最大生命。击杀敌方干员后6秒内可发能量球：友方恢复12/14/16/18/20%最大生命和法力并刷新最长剩余技能CD；敌方承受100/120/140/160/180%攻击力真实伤害。'},
    {key:'KeyR',label:'R',name:'尊主残影',anim:'Idle',cd:100,mana:120,range:3.2,shape:'self',kind:'self',color:'#713d51',desc:'15秒召唤3个随动残影并恢复1次Q，最多临时储存3次。残影30/35/40%本体最大生命，同步Q造成30/40/50%本体攻击力物理伤害。本体Q击杀干员在原地生成固定残影；全部被击败则本体眩晕3秒。'}
  ],desc:'完成特雷西斯的试炼后永久解锁。'
};
module.exports={installTheresis,HERO};
