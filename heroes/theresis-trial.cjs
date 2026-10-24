'use strict';

const HERO='theresis', MAP='prts-duel149h', KEY='theresisTrial';
const CHEST={hp:3000,armor:50,mr:30,period:120,source:'trap_066_rarebox'};
const copy=x=>JSON.parse(JSON.stringify(x));
function isTrialConfig(c){return c?.theresisTrial?.enabled===true&&c.map?.id===MAP&&(c.map.teamSize===1||c.map.mode==='duel')&&c.training176!==true&&c.devSandbox!==true;}
function validateTheresisTrialRoster(c,seats){
  if(!isTrialConfig(c))throw Error('试炼必须使用正常1V1地图，不能开启训练营或沙盒');
  const a=seats.filter(p=>p.team==='A'),e=seats.filter(p=>p.team==='E');
  if(seats.length!==2||a.length!==1||e.length!==1||a[0].bot===true||a[0].hero===HERO||e[0].hero!==HERO||e[0].bot!==true||a[0].id!==c.theresisTrial.playerId)throw Error('试炼阵容必须为已有干员对战AI特雷西斯');
  const h=c.heroes?.[a[0].hero];if(!h||h.previewOnly||h.disabled||h.implemented===false||h.lockedByDefault&&!a[0].theresisTrialUnlocked&&!c.theresisUnlocked)throw Error('请选择已解锁的可用干员');
  return true;
}
function assertTheresisAccess(c,seats){
  if(c?.theresisTrial?.enabled===true)return validateTheresisTrialRoster(c,seats);
  for(const p of seats||[])if(p.hero===HERO){
    if(p.bot===true)throw Error('普通对局AI不能选择特雷西斯');
    if(!(c?.theresisUnlocked===true||c?.theresisUnlocks?.includes(KEY)||p.theresisTrialUnlocked===true))throw Error('请先完成特雷西斯的试炼');
  }
  return true;
}
function humanPool(heroes,seats=[]){return (Array.isArray(heroes)?heroes:Object.keys(heroes||{})).filter(k=>{
  const h=Array.isArray(heroes)?{}:heroes[k];return !['weedy','texas2','amiya'].includes(k)&&h&&h.previewOnly!==true&&h.disabled!==true&&h.implemented!==false&&(k!==HERO||h.trialUnlocked===true||seats.some(p=>!p.bot&&p.theresisTrialUnlocked===true));
});}
function createTheresisTrialConfig(base,options={}){
  const selected=base.maps17?.[MAP]||{};const c={...base,...selected,map:copy(selected.map||base.map),solids:copy(selected.solids||base.solids||[])};
  if(c.map?.id!==MAP)throw Error('试炼地图尚未载入');
  delete c.training176;delete c.draftRoles163;c.devSandbox=false;c.balance149k={version:1,heroes:{}};
  c.theresisTrial={enabled:true,playerId:options.playerId||'local23',matchId:String(options.matchId||'theresis-'+Date.now().toString(36))};
  return c;
}

function installTheresisTrial(Match,SYSTEMS){
  const P=Match.prototype;if(P.theresisTrialInstalled)return;
  Object.defineProperty(P,'theresisTrialInstalled',{value:true});
  Match.theresisTrialRules={assertTheresisAccess,validateTheresisTrialRoster,createTheresisTrialConfig,humanPool};
  const O={};for(const k of ['base149k','damage','tick','snapshot','ai','intent','devAllowed101','applyBalance149k'])O[k]=P[k];
  function state(m){return m.theresisTrialState||(m.theresisTrialState={version:1,matchId:m.c.theresisTrial.matchId,playerId:m.c.theresisTrial.playerId,nextAt:120,spawnSeq:0,slots:[],rewards:{},initialized:false,completed:null,invalidated:null});}
  function valid(m){return isTrialConfig(m.c);}
  // Gate by the trial marker, even if a debug caller tries to flip sandbox flags.
  function trial(m){return m.c?.theresisTrial?.enabled===true;}
  P.devAllowed101=function(...args){return trial(this)?false:O.devAllowed101.apply(this,args);};
  P.applyBalance149k=function(...args){if(trial(this))throw Error('试炼中禁用数值调试');return O.applyBalance149k.apply(this,args);};
  function emit(m,phase,data={}){m.emit({type:'theresisTrial',phase,matchId:state(m).matchId,...data});}
  function inside(b,p){const dx=p.x-b.x,dz=p.z-b.z,c=Math.cos(b.a||0),s=Math.sin(b.a||0),x=dx*c+dz*s,z=-dx*s+dz*c;return x*x/(b.rx*b.rx)+z*z/(b.rz*b.rz)<=1+1e-7;}
  function setup(m){
    const s=state(m);if(s.initialized)return s;validateTheresisTrialRoster(m.c,m.players);
    const brushes=(m.map.brushes||[]).filter(b=>b.rx>0&&b.rz>0).slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
    const picks=[];
    for(const b of brushes){if(picks.length&&((b.z-b.x)*(picks[0].brush.z-picks[0].brush.x)>=0))continue;
      let pt=null;seek:for(const scale of [0,.2,.4,.6])for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const q={x:b.x+Math.cos(angle)*b.rx*scale,z:b.z+Math.sin(angle)*b.rz*scale};const r=m.nav.resolve(q.x,q.z);if(inside(b,r)){pt=r;break seek;}}
      if(pt)picks.push({brush:b,point:pt});if(picks.length===2)break;
    }
    if(picks.length!==2)throw Error('试炼中场两侧草丛没有安全刷点');
    s.slots=picks.map((v,i)=>({slot:i,brushId:v.brush.id,x:v.point.x,z:v.point.z,unitId:null}));s.initialized=true;emit(m,'started',{playerId:s.playerId,slots:s.slots.map(v=>({...v}))});return s;
  }
  function reward(m,source,u){
    if(u.trialRewarded)return;u.trialRewarded=true;u.trialDeathAt=m.t;
    const owner=m.heroOwner170?.(source)||(source?.kind==='hero'?m.players.find(p=>p===source):null);
    if(!owner||!['A','E'].includes(owner.team))return;
    const s=state(m),r=s.rewards[owner.id]||(s.rewards[owner.id]={killCount:0,hp:0,ad:0,armor:0,gold:0}),factor=Math.pow(1.2,r.killCount);
    const a={gold:Math.round(500*factor),hp:100*factor,ad:30*factor,armor:30*factor};r.killCount++;for(const k of ['hp','ad','armor','gold'])r[k]+=a[k];
    const hp=owner.hp,max=owner.maxHp;m.stats(owner);owner.hp=owner.alive?Math.min(owner.maxHp,hp+Math.max(0,owner.maxHp-max)):0;m.credit(owner,a.gold,u);
    emit(m,'chestReward',{to:owner.id,team:owner.team,chestId:u.id,slot:u.theresisTrialChest.slot,killCount:r.killCount,reward:a,bonus:{hp:r.hp,ad:r.ad,armor:r.armor}});
  }
  P.base149k=function(p,...args){const base=O.base149k.call(this,p,...args),r=valid(this)&&this.theresisTrialState?.rewards[p?.id];return r?{...base,hp:(base.hp||0)+r.hp,ad:(base.ad||0)+r.ad,armor:(base.armor||0)+r.armor}:base;};
  P.damage=function(source,u,...args){
    if(!valid(this))return O.damage.call(this,source,u,...args);
    const s=setup(this),alive=!!u?.alive,seq=this.eventSeq,result=O.damage.call(this,source,u,...args);
    if(alive&&u&&!u.alive&&u.hp<=0&&this.units.includes(u)){
      if(u.kind==='trialChest')reward(this,source,u);
      if(u.id==='baseE'&&u.kind==='base'&&u.team==='E'&&this.result==='A'&&!s.invalidated&&!s.completed){
        const owner=this.heroOwner170?.(source)||source,end=this.events.find(e=>e.id>seq&&e.type==='end'&&e.winner==='A');
        if(owner?.team==='A'&&end){s.completed={winner:'A',source:'baseDeath',baseId:'baseE',at:this.t,matchId:s.matchId,endEventId:end.id,playerId:s.playerId};emit(this,'completed',{completion:{...s.completed}});}
      }
    }
    return result;
  };
  P.tick=function(dt=.05){
    if(!valid(this))return O.tick.call(this,dt);const s=setup(this),out=O.tick.call(this,dt);
    if(!this.result&&this.t+1e-7>=s.nextAt){const scheduledAt=Math.floor((this.t+1e-7)/120)*120;s.nextAt=scheduledAt+120;
      for(const slot of s.slots){if(this.units.some(u=>u.id===slot.unitId&&u.alive))continue;
        const id='theresis-trial-chest-'+(++s.spawnSeq),u=this.add({id,kind:'trialChest',team:'N',name:'尖刺宝箱',x:slot.x,z:slot.z,home:{x:slot.x,z:slot.z},maxHp:3000,hp:3000,armor:50,mr:30,ad:0,speed:0,range:0,cd:999,atkCd:999,respawn:0,noBounty149f:true,items:[],buffs:{},target:null,theresisTrialChest:{slot:slot.slot,source:'trap_066_rarebox'}});slot.unitId=id;emit(this,'chestSpawn',{chestId:id,slot:slot.slot,scheduledAt,x:u.x,z:u.z});
      }
    }
    for(const u of this.units)if(u.kind==='trialChest'&&u.alive){u.x=u.home.x;u.z=u.home.z;u.target=null;u.dest=null;u.speed=0;}
    this.units=this.units.filter(u=>u.kind!=='trialChest'||u.alive||this.t-(u.trialDeathAt??this.t)<1);
    return out;
  };
  P.ai=function(p,dt,...rest){
    if(valid(this)&&p?.bot&&p.hp>p.maxHp*.35&&!this.players.some(q=>q.alive&&q.team!==p.team&&Math.hypot(q.x-p.x,q.z-p.z)<p.range+4)){
      const u=this.units.filter(q=>q.kind==='trialChest'&&q.alive&&Math.hypot(q.x-p.x,q.z-p.z)<25).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
      if(u){p.target=u.id;if(Math.hypot(u.x-p.x,u.z-p.z)>p.range||!this.visible(p.team,u)||!this.clearLine23(p,u))this.navigate(p,u,dt);else{p.goal=p.path=p.dest=p.pathGoal=null;p.input={x:0,z:0};p.inputTime=0;this.attack(p,u);}return;}
    }return O.ai.call(this,p,dt,...rest);
  };
  P.intent=function(id,c,...args){if(trial(this)&&['surrender','disconnect','leave','dev','training176','dev101','balance149k','level','gold','cooldown'].includes(c?.type)){state(this).invalidated=c.type;emit(this,'invalidated',{reason:c.type});if(['dev','training176','dev101','balance149k','level','gold','cooldown'].includes(c.type))return false;}return O.intent.call(this,id,c,...args);};
  P.snapshot=function(team){const out=O.snapshot.call(this,team);if(!valid(this))return out;const s=setup(this);
    out.theresisTrial={version:1,matchId:s.matchId,playerId:s.playerId,nextChestAt:s.nextAt,rewards:copy(s.rewards),slots:copy(s.slots),completion:s.completed?copy(s.completed):null,invalidated:s.invalidated};
    for(const row of out.units){const u=this.units.find(u=>u.id===row.id);if(u?.kind==='trialChest')row.theresisTrialChest={...u.theresisTrialChest};if(s.rewards[row.id])row.theresisTrialReward={...s.rewards[row.id]};}
    for(const row of out.roster||[])if(s.rewards[row.id])row.theresisTrialReward={...s.rewards[row.id]};return out;
  };
}
module.exports={installTheresisTrial,createTheresisTrialConfig,validateTheresisTrialRoster,assertTheresisAccess,humanPool,isTrialConfig,CHEST};
