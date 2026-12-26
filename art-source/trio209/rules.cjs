'use strict';
module.exports=function installTrio209(Match,ray,magallan,lee) {
  const P=Match.prototype;
  if(P.trioIs209)return;
  const old={};
  for(const k of ['tick','stats','emit','damage','attack','visible','visionSources','snapshot','ai','move','navigate','intent','baseRange149k'])old[k]=P[k];
  const is=p=>!!p&&p.kind==='hero'&&['ray','magallan','lee'].includes(p.hero)&&!p.trainingDummy176;
  const pos=u=>({x:u.x,z:u.z}), point=u=>Number.isFinite(u?.x)&&Number.isFinite(u?.z)&&Math.abs(u.x)<1000&&Math.abs(u.z)<1000;
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), eps=1e-6;
  const mobile=u=>u?.alive&&!['base','tower','sentry','trioMimic'].includes(u.kind)&&!u.chess23&&!u.noTarget201;
  const clear=(m,p)=>p.alive&&!(p.stun>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t);
  const legal=(m,p,u)=>mobile(u)&&u.team!==p.team&&!m.schwarzUntargetable149m?.(u);
  const rank=(p,i)=>p.skillLv[i]||0, haste=(p,n)=>n*100/(100+Math.max(-90,p.haste||0));
  const bonus=(m,p)=>{const b=m.base149k(p);return Math.max(0,p.ad-b.ad-(p.level-1)*b.adPer);};
  const select=(m,p,q,valid)=>{if(!point(q))return null;const id=q.target??q.to??q.id;
    if(id!=null)return m.units.find(u=>u.id===id&&valid(u))||null;
    return m.units.filter(u=>valid(u)&&d(u,q)<=3).sort((a,b)=>d(a,q)-d(b,q))[0]||null;};
  function segment(u,a,b,r){const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz;
    if(n<eps)return d(u,a)<=r?0:Infinity;
    const t=((u.x-a.x)*dx+(u.z-a.z)*dz)/n;
    if(t<0||t>1||Math.hypot(u.x-a.x-t*dx,u.z-a.z-t*dz)>r)return Infinity;return t;}
  function toward(a,b,n,angle=0){const t=Math.atan2(b.z-a.z,b.x-a.x)+angle;return{x:a.x+Math.cos(t)*n,z:a.z+Math.sin(t)*n};}
  function land(m,p,q,max){if(!point(q)||d(p,q)>max+eps||!m.nav.walkClear24(q.x,q.z))return null;const v=m.nav.resolve(q.x,q.z);return d(q,v)<1?pos(v):null;}
  function displace(m,u,goal,cross=false){const a=pos(u),n=Math.max(1,Math.ceil(d(a,goal)/.4));
    if(cross&&m.nav.walkClear24(goal.x,goal.z)){u.x=goal.x;u.z=goal.z;}
    else for(let i=1;i<=n;i++){const x=a.x+(goal.x-a.x)*i/n,z=a.z+(goal.z-a.z)*i/n;if(!m.nav.walkClear24(x,z))break;u.x=x;u.z=z;}
    u.dest=u.path=u.goal=null;}
  const find=(m,id)=>m.units.find(u=>u.id===id);
  function event(m,p,action,a=p,b=a,more={}){m.emit({type:'trio209',hero:p.hero,action,from:p.id,...(a.owner===p.id?{actor:a.id}:{}),team:p.team,x:a.x,z:a.z,tx:b.x,tz:b.z,...(b.id&&b!==p?{to:b.id}:{}),...more});}
  const control=(m,p,u,k,t)=>{if(u.alive&&!u.boss23&&!u.objective)m.withHeroSource170(p,()=>m.control23(u,k,t));};
  const slow=(m,p,u,f,t)=>{if(!u.alive||u.boss23||u.objective)return;u.slowPct23=u.slow>0?Math.max(u.slowPct23||0,f):f;u.slow=Math.max(u.slow||0,t);m.recordHeroDebuff170?.(p,u,t,f);};
  const hit=(m,p,u,n,magic,i)=>{if(!legal(m,p,u))return false;const hp=u.hp,sh=u.shield||0;m.damage(p,u,n,magic,false,i);return u.hp<hp||(u.shield||0)<sh;};
  function spend(m,p,i,mana,cooldown){if(p.mp+eps<mana||p.skillCd[i]>eps)return false;p.mp-=mana;p.skillCd[i]=haste(p,cooldown);m.cancelRecall(p,'施法');return true;}
  const mod={};
  function S(p){return p.trioState209||(p.trioState209={...mod[p.hero].init(),summons:[],serial:0,alive:p.alive!==false});}
  function summon(m,p,kind,q,more){const s=S(p),unit={id:p.id+':trio209:'+ ++s.serial,owner:p.id,kind,team:p.team,face:p.face||1,x:q.x,z:q.z,...more};s.summons.push(unit);return unit;}
  const api={S,rank,eps,pos,point,d,mobile,clear,legal,haste,bonus,select,segment,toward,land,displace,find,event,control,slow,hit,spend,summon};
  Object.assign(mod,{ray:ray(api),magallan:magallan(api),lee:lee(api)});
  P.trioIs209=is;
  P.trioMarkPriority209=function(p,u){const owners=u?.trioLeeMarks209;if(!owners)return 0;return this.players.some(v=>v.hero==='lee'&&v.team===p.team&&v.alive&&owners[v.id]>this.t)?3:0;};
  P.trioAutoPick209=function(p,targets){return targets.find(u=>this.trioMarkPriority209(p,u)>0)||targets[0];};
  P.trioSkill209=function(p,i,q){
    if(!is(p)||this.result||!Number.isInteger(i)||i<0||i>2||!rank(p,i)||!clear(this,p)||p.silence23>0)return false;
    return mod[p.hero].skill(this,p,i,q)===true;
  };
  P.trioBasicReady209=function(p,u){return !mod[p.hero].attackBlocked?.(this,p,u);};
  P.baseRange149k=function(p,...a){const r=old.baseRange149k.call(this,p,...a);return is(p)?mod[p.hero].range?.(this,p,r)??r:r;};
  P.stats=function(p,...a){const r=old.stats.call(this,p,...a);if(is(p))mod[p.hero].stats?.(this,p);return r;};
  P.attack=function(p,u,...a){if(is(p)&&!this.trioBasicReady209(p,u))return false;return old.attack.call(this,p,u,...a);};
  P.emit=function(e){const result=old.emit.call(this,e);
    if(e.type==='attack'&&e.hero&&mod[e.hero]&&!e.silent){const p=this.players.find(v=>v.id===e.from),u=find(this,e.to);if(is(p)&&u)mod[p.hero].shot?.(this,p,u);}
    return result;};
  P.damage=function(p,u,n,magic=false,trueDmg=false,slot=null,fixed=false,...a){
    if(!u?.alive)return old.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...a);
    if(u.kind==='trioMimic'){const owner=this.players.find(v=>v.id===u.owner);if(owner&&p.team!==u.team)mod.ray.contact(this,owner,u,p);return 0;}
    if(is(u)&&mod[u.hero].avoid?.(this,u,p,magic,trueDmg,fixed))return 0;
    const wasAlive=u.alive,hp=u.hp,shield=u.shield||0;
    if(is(p)&&!fixed)n=mod[p.hero].outgoing?.(this,p,u,n,slot)??n;
    const r=old.damage.call(this,p,u,n,magic,trueDmg,slot,fixed,...a);
    if(wasAlive&&(u.hp<hp||(u.shield||0)<shield)){
      if(is(p))mod[p.hero].dealt?.(this,p,u);
      if(is(u))mod[u.hero].taken?.(this,u,p);
      if(!u.alive&&is(u))clearOnDeath(this,u);
    }
    return r;
  };
  function clearOnDeath(m,p){const s=S(p);if(!s.alive)return;s.alive=false;mod[p.hero].death?.(m,p);s.summons=[];s.serial++;}
  P.tick=function(dt=.05,...a){const was=this.t,r=old.tick.call(this,dt,...a),step=this.t-was;if(step<=0)return r;
    for(const p of this.players){if(!is(p))continue;const s=S(p);
      if(!p.alive){clearOnDeath(this,p);continue;}
      if(!s.alive){s.alive=true;mod[p.hero].respawn?.(this,p);}
      mod[p.hero].tick(this,p,step);
    }return r;};
  P.ai=function(p,dt,...a){if(!is(p))return old.ai.call(this,p,dt,...a);
    // Preserve map objectives, shop, learning and the established retreat policy.
    const r=old.ai.call(this,p,dt,...a),s=S(p);if(!clear(this,p)||p.silence23>0||this.t<(s.thinkAt||0))return r;
    s.thinkAt=this.t+.3;mod[p.hero].ai(this,p);return r;};
  P.visionSources=function(team,...a){const base=old.visionSources.call(this,team,...a),roster=this.trioRoster209||(this.trioRoster209=this.players.filter(is));
    if(!roster.length)return base;const out=base.slice();
    for(const p of roster){if(p.team!==team||!p.alive)continue;
      for(const v of S(p).summons)if(!v.returning){const sight=p.hero==='ray'?6:6;out.push({x:v.x,z:v.z,r:sight,detectR:p.hero==='ray'?6:0,kind:'trio209'});}}
    return out;};
  P.visible=function(team,u,sources,...a){if(team&&u?.team!==team&&u.trioBlinkUntil209>this.t)return false;
    if(team&&u?.team!==team&&u.trioStealthUntil209>this.t&&(u.revealed?.[team]||0)<=this.t){const src=sources||this.visionSources(team);if(!src.some(s=>s.detectR>0&&d(s,u)<=s.detectR))return false;}
    return old.visible.call(this,team,u,sources,...a);};
  for(const k of ['navigate','move'])P[k]=function(p,...a){if(is(p)&&mod[p.hero].immobile?.(this,p))return false;return old[k].call(this,p,...a);};
  P.intent=function(id,c,...a){const p=this.players.find(h=>h.id===id);if(is(p)&&c?.type==='skill'&&c.p&&typeof(c.target??c.target199)==='string')c={...c,p:{...c.p,target:c.target??c.target199}};
    if(is(p)&&p.hero==='ray'&&!p.bot&&p.alive&&!this.result&&c?.type==='attack'&&S(p).selectUntil>this.t)
      return this.skill(p,2,{...c.p,target:c.target199??c.target});
    return old.intent.call(this,id,c,...a);};
  P.snapshot=function(team,...a){const out=old.snapshot.call(this,team,...a),ids=new Set(out.units.map(v=>v.id)),byId=new Map(this.players.map(v=>[v.id,v]));
    out.trioSummons209=[];const sources=team?this.visionSources(team):[];
    for(const p of this.players){if(!is(p)||!p.alive)continue;for(const u of S(p).summons){
      if(team&&team!==p.team&&(u.kind==='mimic'||!this.visible(team,{...u,kind:'minion',alive:true},sources)||u.stealthEnd>this.t&&!sources.some(s=>s.detectR>0&&d(s,u)<=s.detectR)))continue;
      out.trioSummons209.push({id:u.id,owner:!team||ids.has(p.id)?p.id:null,team:p.team,kind:u.kind,mode:u.mode,face:u.face,returning:!!u.returning,x:u.x,z:u.z,...(u.camp?{camp:u.camp}:{}),...(ids.has(u.target)?{target:u.target}:{})});}}
    out.units=out.units.filter(row=>{
      if(row.kind!=='trioMimic')return true;
      if(!team||row.team===team)return false;
      row.kind='camp';row.team='N';return true;
    });
    for(const row of out.units){const p=byId.get(row.id);if(is(p))row.trio209=mod[p.hero].view(this,p);
      const marks=[];for(const owner of this.trioRoster209||this.players){if(owner.hero!=='lee'||!owner.alive)continue;
        for(const v of S(owner).marks)if(v.id===row.id&&v.end>this.t)marks.push({owner:!team||ids.has(owner.id)?owner.id:null,remaining:v.end-this.t,amp:v.amp});}
      if(marks.length)row.trioMarks209=marks;}
    out.events=out.events.filter(e=>{if(e.type!=='trio209'||!team||e.team===team)return true;
      if(['magDeploy','rayMimic'].includes(e.action)||e.actor&&!out.trioSummons209.some(o=>o.id===e.actor))return false;
      return ids.has(e.from)&&(!e.to||ids.has(e.to))&&[pos(e),{x:e.tx,z:e.tz}].every(v=>this.visible(team,{...v,kind:'minion',team:e.team,alive:true},sources));});
    return out;};
};