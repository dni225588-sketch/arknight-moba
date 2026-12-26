'use strict';

// Embedded verbatim in both simulation cores by battle.cjs.
module.exports=function installSkadi210(Match) {
  const P=Match.prototype, EPS=1e-7;
  const old=Object.fromEntries(['stats','tick','snapshot','ai','intent','attack','move','navigate','control23','air149y','swireKnock158','summon','recall'].filter(k=>typeof P[k]==='function').map(k=>[k,P[k]]));
  const isOperator=p=>p?.kind==='hero'&&!p.trainingDummy176;
  const isSkadi=p=>isOperator(p)&&p.hero==='skadi';
  const config=m=>m.c.heroes.skadi.mechanics210;
  const pos=u=>({x:u.x,z:u.z}), distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const finite=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z);
  const state=p=>p.skadiState210||(p.skadiState210={guard:0,chain:null,recovery:0,channel:null,thinkAt:0});
  const hasted=(p,n)=>n*100/(100+Math.max(-90,p.haste||0));
  function event(m,p,action,a=p,b=a,more={}){
    m.emit({type:'skadi210',hero:'skadi',from:p.id,team:p.team,action,x:a.x,z:a.z,tx:b.x,tz:b.z,...more});
  }
  function stop(p){p.dest=p.path=p.goal=p.target=null;p.input={x:0,z:0};p.attackUntil=0;}
  function hard(m,p){return !p.alive||p.stun>0||p.suppress23>0||p.fear23>0||p.taunt23>0||p.charm23?.t>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t;}
  function locked(m,p){return isSkadi(p)&&(p.skadiState210?.channel||p.skadiState210?.recovery>m.t+EPS);}
  function spend(m,p,i,rank,v){if(p.skillCd[i]>EPS||p.mp+EPS<v.mana)return false;
    p.mp-=v.mana;p.skillCd[i]=hasted(p,v.cd[rank-1]);m.cancelRecall(p,'施法');return true;}
  function target(m,p,q){
    const id=q?.target??q?.to??q?.id,range=config(m).r.range;
    const ok=v=>v!==p&&isOperator(v)&&v.alive&&v.team===p.team&&distance(p,v)<=range+EPS;
    if(id!=null)return m.players.find(v=>v.id===id&&ok(v));
    if(!finite(q))return null;
    return m.players.filter(v=>ok(v)&&distance(q,v)<=2.5).sort((a,b)=>distance(q,a)-distance(q,b))[0];
  }
  P.skadiIs210=isSkadi;
  P.skadiInit210=function(){
    this.skadiRoster210=this.players.filter(isSkadi);
    if(!this.skadiRoster210.length)return;
    this.skadiTeams210=new Set(this.skadiRoster210.map(p=>p.team));
    for(const p of this.players)if(this.skadiHunter210(p))this.stats(p);
  };
  P.skadiHunter210=function(p){return isOperator(p)&&this.skadiTeams210?.has(p.team)&&config(this).passive.hunters.includes(p.hero);};
  P.skadiGuard210=function(u){return isSkadi(u)&&u.alive&&u.skadiState210?.guard>this.t+EPS;};
  P.stats=function(p,...args){const r=old.stats.call(this,p,...args);if(this.skadiHunter210(p))p.ap*=config(this).passive.ap;
    if(this.skadiGuard210(p))p.speed*=config(this).q.speed;return r;};
  // Keep older control-timer setters (e.g. tenacity) authoritative outside Q.
  // Some legacy hits write timers directly without going through control23.
  function armControl(m,p){
    if(p.skadiControl210)return;p.skadiControl210=true;
    for(const key of ['stun','slow','root23','silence23','disarm23','taunt23','fear23','suppress23','charm23']){
      const d=Object.getOwnPropertyDescriptor(p,key);if(d&&!d.configurable)continue;
      let value=p[key];Object.defineProperty(p,key,{configurable:true,enumerable:true,
        get(){return d?.get?d.get.call(this):value;},
        set(v){if(m.skadiGuard210(this)&&(typeof v==='object'?!!v:v>0))return;
          if(d?.set)d.set.call(this,v);else value=v;}});
    }
  }
  for(const key of ['control23','air149y','swireKnock158'])P[key]=function(...args){
    const u=args[key==='control23'?0:1];if(this.skadiGuard210(u))return false;
    const result=old[key].apply(this,args);if(u?.skadiState210?.channel&&(hard(this,u)||u.root23>0||u.silence23>0))endChannel(this,u,'control');return result;};
  function finishChain(m,p){
    const s=state(p);if(!s.chain)return;
    p.skillCd[1]=hasted(p,config(m).e.cd[s.chain.rank-1]);s.chain=null;
  }
  function step(m,p,dx,dz,n){
    const origin=pos(p),pieces=Math.ceil(n/.30);
    for(let j=1;j<=pieces;j++){const x=origin.x+dx*n*j/pieces,z=origin.z+dz*n*j/pieces;
      if(!m.nav.walkClear24(x,z))break;p.x=x;p.z=z;}
    stop(p);
  }
  function slash(m,p,q,rank){
    const s=state(p),v=config(m).e;
    if(!finite(q)||distance(p,q)<.02||p.root23>0)return false;
    if(s.chain&&m.t>s.chain.until+EPS){finishChain(m,p);return false;}
    if(!s.chain){
      if(!spend(m,p,1,rank,v))return false;
      s.chain={stage:0,rank,until:0};p.skillCd[1]=0;
    }
    const a=pos(p),dx=q.x-a.x,dz=q.z-a.z,length=Math.hypot(dx,dz),angle=Math.atan2(dz,dx),cos=Math.cos(v.halfAngle*Math.PI/180);
    const chain=s.chain,stage=++chain.stage;s.recovery=m.t+v.recovery;chain.until=s.recovery+v.window;
    const victims=m.units.filter(u=>{
      if(!u.alive||u===p||u.team===p.team||['tower','base','sentry'].includes(u.kind)||u.noTarget201||u.chess23||m.schwarzUntargetable149m?.(u))return false;
      const range=distance(a,u);return range<=v.radius+EPS&&(range<EPS||((u.x-a.x)*dx+(u.z-a.z)*dz)/(range*length)>=cos-EPS);
    });
    step(m,p,dx/length,dz/length,v.step);p.face=dx>=0?1:-1;p.anim='attack';p.animUntil=s.recovery;
    event(m,p,'eSlash',a,p,{angle,stage,duration:v.recovery});
    for(const u of victims){
      if(!p.alive)break;const before=m.eventSeq;m.damage(p,u,v.damage[chain.rank-1]+p.ad*v.adRatio,false,false,1);
      // Fully shielded contacts count, rejected/invulnerable targets do not.
      const landed=m.events.some(e=>e.id>before&&e.type==='hit'&&e.from===p.id&&e.to===u.id);
      if(landed){const amount=m.heal(p,(p.maxHp-p.hp)*v.heal,p,'ability');event(m,p,'eHit',u,u,{to:u.id,stage,angle,heal:amount});}
    }
    if(stage>=v.stages)finishChain(m,p);return true;
  }
  function shields(u){return u.skadiShields210||(u.skadiShields210=[]);}
  P.skadiAbsorb210=function(u,n){
    let damage=n;for(const b of u.skadiShields210||[]){if(b.end<=this.t+EPS||damage<=0)continue;
      const absorbed=Math.min(b.left,damage);b.left-=absorbed;damage-=absorbed;}return n-damage;
  };
  function endChannel(m,p,reason=null){
    const s=state(p),c=s.channel;if(!c)return;s.channel=null;
    const ally=m.players.find(v=>v.id===c.id);
    for(const u of [p,ally])if(u?.skadiShields210)u.skadiShields210=u.skadiShields210.filter(b=>b.owner!==p.id);
    const a=pos(p);
    if(!reason&&ally?.alive){const land=m.nav.resolve(ally.x,ally.z);
      if(finite(land)&&m.nav.walkClear24(land.x,land.z)){p.x=land.x;p.z=land.z;stop(p);p.anim='idle';event(m,p,'rEnd',a,p,{to:ally.id});return;}
      reason='blocked';}
    event(m,p,'rCancel',p,p,{to:c.id,reason:reason||'target'});if(p.alive)p.anim='idle';
  }
  P.skadiDeath210=function(u){
    for(const p of this.skadiRoster210||[]){const c=p.skadiState210?.channel;if(c&&(p===u||c.id===u.id))endChannel(this,p,'death');}
  };
  P.skadiSkill210=function(p,i,q){
    if(this.result||!isSkadi(p)||!Number.isInteger(i)||i<0||i>2||!p.skillLv[i]||hard(this,p)||p.silence23>0||locked(this,p))return false;
    const s=state(p),spec=config(this),rank=p.skillLv[i];
    if(i===0){
      if(!spend(this,p,i,rank,spec.q))return false;
      this.nearlCleanse167(p);delete p.gladiiaMotion171;delete p.hexPush206;armControl(this,p);
      s.guard=this.t+spec.q.duration;this.stats(p);event(this,p,'qStart',p,p,{duration:spec.q.duration});return true;
    }
    if(i===1)return slash(this,p,q,rank);
    const ally=target(this,p,q);if(!ally||p.root23>0||!spend(this,p,2,rank,spec.r))return false;
    s.channel={id:ally.id,end:this.t+spec.r.duration};p.skillCd[0]=0;
    const shield=p.maxHp*spec.r.shield[rank-1];
    for(const u of [p,ally])shields(u).push({owner:p.id,left:shield,end:s.channel.end});
    stop(p);p.anim='skill';p.animUntil=s.channel.end;
    event(this,p,'rStart',p,ally,{to:ally.id,duration:spec.r.duration,shield});return true;
  };
  for(const key of ['attack','move','navigate','summon','recall'])if(old[key])P[key]=function(p,...a){
    if(locked(this,p))return false;return old[key].call(this,p,...a);};
  P.intent=function(id,c,...a){
    const p=this.players.find(v=>v.id===id);
    if(isSkadi(p)&&c){
      if(locked(this,p)&&['skill','move','attack','navigate','summon','recall','point','vector','stop'].includes(c.type))return false;
      if(c.type==='skill'&&(c.target??c.target199)!=null)c={...c,p:{...c.p,target:c.target??c.target199}};
    }
    return old.intent.call(this,id,c,...a);
  };
  P.tick=function(...a){
    const previous=this.t,result=old.tick.apply(this,a);if(this.t<=previous)return result;
    for(const p of this.skadiRoster210||[]){
      const s=state(p);
      if(s.guard&&(!p.alive||s.guard<=this.t+EPS)){s.guard=0;this.stats(p);event(this,p,'qEnd');}
      if(s.chain&&(!p.alive||this.t>s.chain.until+EPS))finishChain(this,p);
      if(s.channel){
        const ally=this.players.find(v=>v.id===s.channel.id);
        if(!p.alive||!ally?.alive||ally.team!==p.team)endChannel(this,p,'death');
        else if(hard(this,p)||p.silence23>0||p.root23>0)endChannel(this,p,'control');
        else if(this.t+EPS>=s.channel.end)endChannel(this,p);
      }
    }return result;
  };
  P.ai=function(p,dt,...args){
    const result=old.ai.call(this,p,dt,...args);if(!isSkadi(p)||hard(this,p)||locked(this,p)||this.result)return result;
    const s=state(p);if(s.thinkAt>this.t)return result;s.thinkAt=this.t+.24;
    const ally=this.players.filter(u=>u!==p&&isOperator(u)&&u.alive&&u.team===p.team&&distance(p,u)>=9&&distance(p,u)<=config(this).r.range&&u.hp<.45*u.maxHp)
      .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
    if(ally&&this.skill(p,2,{...pos(ally),target:ally.id}))return result;
    const enemy=this.enemies(p,10).filter(u=>!['base','tower'].includes(u.kind)).sort((a,b)=>Number(b.kind==='hero')-Number(a.kind==='hero')||distance(p,a)-distance(p,b))[0];
    if(enemy){if(p.hp<.42*p.maxHp||distance(p,enemy)>config(this).e.radius)this.skill(p,0,pos(p));
      if(distance(p,enemy)<=config(this).e.radius)this.skill(p,1,pos(enemy));}
    return result;
  };
  P.snapshot=function(team,...args){
    const out=old.snapshot.call(this,team,...args);if(!this.skadiRoster210?.length)return out;
    const seen=new Set(out.units.map(r=>r.id)),byId=new Map(this.players.map(p=>[p.id,p]));
    for(const row of out.units){
      const p=byId.get(row.id);if(!p)continue;
      const shield=(p.skadiShields210||[]).reduce((sum,b)=>sum+(b.end>this.t+EPS?b.left:0),0);
      // Unit deltas merge keys, so an explicit zero removes the ring after expiry or a break.
      if(p.skadiShields210)row.skadiShield210=shield;
      if(shield>0)row.shield=Math.round((row.shield||0)+shield);
      if(!isSkadi(p))continue;const s=state(p),c=s.channel,e=s.chain;
      row.skadi210={qRemaining:Math.max(0,s.guard-this.t),eStage:e?.stage||0,eNextIn:Math.max(0,s.recovery-this.t),
        eWindowRemaining:e?Math.max(0,e.until-this.t):0,channelRemaining:c?Math.max(0,c.end-this.t):0,
        targetId:c&&(!team||team===p.team||seen.has(c.id))?c.id:null};
    }
    if(team){const sight=this.visionSources(team);
      out.events=out.events.filter(e=>e.type!=='skadi210'||e.team===team||
        seen.has(e.from)&&(!e.to||seen.has(e.to))&&[e,{x:e.tx,z:e.tz}].every(pt=>this.visible(team,{x:pt.x,z:pt.z,kind:'minion',team:e.team,alive:true},sight)));}
    return out;
  };
};
