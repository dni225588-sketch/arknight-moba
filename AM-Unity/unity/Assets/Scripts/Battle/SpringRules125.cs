#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
namespace AshLan { internal static class SpringRules125 { internal const string Source=@"// UNITY-MIG-33-125 | Windows solo only. One installation per fresh solo match.
// Match/Core, shared config, web play, room orders and imported recordings are untouched.
(function springRide125(){
 const finish=ashFinishSolo87,project=ashLocalUnit;
 const travel=18, width=2.1, velocity=16, wait=5, ride=5, reach=16, guard=8, eps=1e-6;
 const allowed=new Set(['hero','minion','camp','crab','summon','spawn234','amber234']);
 const forbidden=new Set(['attack','summon','heal','recall','item160','hexCast206','hexActive206','extraSkill202','activate','spell','activeItem','attackMove']);
 const dxz=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 const coords=(u)=>({x:u.x,z:u.z});
 const inPlay=(m,p)=>p&&p.alive&&p.hp>0&&!m.result;
 const blocked=(m,p)=>!inPlay(m,p)||p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.timeEnd159F?.until>m.t||p.shop160?.stasis>m.t||p.court234?.body;
 const ok=(m,p,u)=>u?.alive&&u.hp>0&&u.team!==p.team&&allowed.has(u.kind)&&!u.chess23&&!(u.timeEnd159F?.until>m.t)&&!(u.shop160?.stasis>m.t)&&!m.schwarzUntargetable149m?.(u);
 const here=(m,x,z)=>{const at=m.nav.resolve(x,z);return Math.hypot(at.x-x,at.z-z)<.0005&&m.nav.walkClear24(x,z)};
 function trace(m,p,at){
   const v=at&&Number.isFinite(at.x)&&Number.isFinite(at.z)&&Math.abs(at.x)<1000&&Math.abs(at.z)<1000?at:null;
   if(at&&!v)return;
   let x=v?v.x-p.x:0,z=v?v.z-p.z:0,d=Math.hypot(x,z);
   if(d<.001){x=p.face<0?-1:1;z=0;d=1}
   x/=d;z/=d;
   let len=0;
   for(let i=1;i<=90;i++){
     const dist=i*.2;
     if(!here(m,p.x+x*dist,p.z+z*dist))break;
     len=dist;
   }
   if(len<.2)return;
   return {x:p.x+len*x,z:p.z+len*z,len,x1:p.x,z1:p.z,dx:x,dz:z};
 }
 function attackStop(m,p){
   p.target=null;p.attackUntil=0;p.attackMoveUntil153=0;
   const a=p.attack188;
   if(a?.phase==='windup'){
     a.phase='cancelled';a.reason='skill';a.cancelledAt=m.t;
     m.emit({type:'attackCancel188',from:p.id,hero:p.hero,attack188Id:a.id,reason:'skill',x:p.x,z:p.z});
   }
   p.attack188=null;
 }
 function bind(m){
  const heroes=m.players.filter(p=>p.hero==='eyja');
  if(!heroes.length||!m[ashContact87])return;
  const kit=m.c.heroes.eyja;
  m.c.heroes={...m.c.heroes,eyja:{...kit,skills:kit.skills.map((s,i)=>i===2?{...s,range:travel,self:false,shape:'line',radius:width,aggro170:'area'}:s)}};
  const states=new Map(),control=new Map(heroes.map(p=>[p.id,p]));
  const base={};for(const k of ['skill','tick','attack','move','damage','snapshot','intent','summon'])base[k]=m[k];
  const riding=p=>{const a=p&&states.get(p.id);return a?.phase===3&&a.end>m.t+eps&&p.alive?a:null};
  const launch=(s,kind,from,to,x,z)=>m.emit({type:kind,from:from.id,to:to?.id,team:s.team,slot:2,hero:'eyja',x,z,ox:from.x,oz:from.z});
  function drop(s){
   const unit=s.lamb;
   if(!unit)return;
   unit.alive=false;unit.hp=unit.respawn=0;
   const i=m.units.indexOf(unit);if(i!==-1)m.units.splice(i,1);
   for(const u of m.units)if(u.target===unit.id){u.target=null;u.attackUntil=0}
   s.lamb=null;
  }
  function end(s){
   if(s.phase===3&&s.owner.alive&&!m.result)launch(s,'springOff125',s.owner,null,s.owner.x,s.owner.z);
   drop(s);states.delete(s.owner.id);
  }
  function usable(s){
   return inPlay(m,s.owner)&&s.owner.team===s.team&&!s.owner.court234?.body&&
    (s.phase===3||inPlay(m,s.lamb)&&s.lamb.team===s.team&&m.units.includes(s.lamb))&&
    (s.phase===1||s.end>m.t+eps);
  }
  function mount(s){
   const p=s.owner,u=s.lamb;
   if(!usable(s)||s.phase!==2||blocked(m,p)||p.root23>0||p.charm23?.t>0||!here(m,u.x,u.z))return false;
   launch(s,'springBoard125',p,null,u.x,u.z);
   m.cancelRecall(p,'行动中断');attackStop(m,p);
   p.dest=p.path=p.pathGoal=null;p.destStall=p.pathTime=0;p.input={x:0,z:0};
   p.x=u.x;p.z=u.z;p.face=u.face;p.anim='idle';p.animUntil=m.t;
   if(p.buffs.eyja0){delete p.buffs.eyja0;m.clearEyja149f?.(p,0)}
   s.phase=3;s.at=m.t;s.end=m.t+ride;s.volley=0;s.next=m.t+.05;s.inFlight=null;
   drop(s);return true;
  }
  m.skill=function(p,i,at,...args){
   if(p?.hero!=='eyja'||control.get(p.id)!==p)return base.skill.call(this,p,i,at,...args);
   const current=states.get(p.id);
   if(current){
    if(!usable(current)){end(current);if(i===2)return false}
    else if(current.phase===3)return false;
    else if(i===2)return mount(current);
   }
   if(i!==2)return base.skill.call(this,p,i,at,...args);
   if(blocked(m,p)||p.skillLv[2]<1||p.skillCd[2]>eps)return false;
   const way=trace(m,p,at);if(!way)return false;
   const accepted=base.skill.call(this,p,2,{x:way.x,z:way.z},...args);
   if(!accepted||!p.buffs.eyja2)return accepted;
   // Keep the original skill event, rank cost, talent cooldown roll, Q cancellation
   // and any legal modifiers. Do not keep the old 10 second attack steroid.
   delete p.buffs.eyja2;
   const rank=Math.min(3,p.skillLv[2])-1,power=m.artsPower160(p),amount=.25+.05*rank;
   const unit=m.add({id:'springLamb125-'+ ++m.seq,kind:'summon',role:'costLamb',name:'温泉“淘气包”',
    team:p.team,owner:p.id,springLamb125:true,noBounty149f:true,x:p.x,z:p.z,
    maxHp:Math.round(420+170*rank+.20*(m.hexNativeAttribute208?.(p,'maxHp')??p.maxHp)),ad:50+25*rank+.32*power,
    armor:22,mr:22,range:guard,speed:velocity,atkCd:1.15,cd:0,buffs:{},respawn:0});
   unit.anim='move';unit.face=way.dx>=0?1:-1;
   const s={owner:p,team:p.team,lamb:unit,phase:1,rank,amount,at:m.t,end:m.t+way.len/velocity,way,
      hits:new Set(),dash:120+70*rank+.85*power,stun:.75+.15*rank,fired:0,next:0};
   states.set(p.id,s);
   launch(s,'springRush125',unit,null,way.x,way.z);
   return true;
  };
  m.intent=function(id,c,...args){
   const p=control.get(id);
   if(p&&c&&riding(p)&&(c.type==='skill'||forbidden.has(c.type)))return false;
   return base.intent.call(this,id,c,...args);
  };
  m.attack=function(p,u,...args){
   if(p?.springLamb125||riding(p))return false;
   return base.attack.call(this,p,u,...args);
  };
  m.summon=function(p,...a){return !riding(p)&&base.summon.call(this,p,...a)};
  m.move=function(p,x,z,dt,speed,...a){
   if(p?.springLamb125)return false;
   const s=riding(p);
   if(!s)return base.move.call(this,p,x,z,dt,speed,...a);
   // The hero branch re-derives movement from p.speed even when a speed argument is supplied.
   const original=p.speed;
   try{p.speed=original*(1+s.amount);return base.move.call(this,p,x,z,dt,(speed??original)*(1+s.amount),...a)}
   finally{p.speed=original}
  };
  m.damage=function(p,u,n,art,real,...args){
   const s=riding(u);
   const result=base.damage.call(this,p,u,s&&!real&&p&&p!==u&&p.team!==u.team&&n>0?n*(1-s.amount):n,art,real,...args);
   return result;
  };

  function hit(s,u,n,kind,source,stun){
   const p=s.owner,life=u.hp,before=u.shield||0;
   const x=u.x,z=u.z;
   m.damage(p,u,n,true,false,2);
   if(u.hp>=life&&(u.shield||0)>=before)return;
   if(stun&&u.alive&&!u.boss23&&!u.objective)m.control23(u,'stun',stun);
   launch(s,kind,source,u,x,z);
  }
  // Re-evaluate the live, visible roster for each pulse. The guard keeps its original nearest-after-hero policy.
  const priority=u=>u.kind==='hero'?0:u.kind==='minion'?1:u.kind==='camp'||u.kind==='crab'?u.boss23||u.objective||u.epic163?2:3:4;
  function targets(p,center,r,volcano=false) {
   return m.enemies(p,r,center).filter(u=>ok(m,p,u)).sort((a,b)=>
     (volcano?priority(a)-priority(b):(b.kind==='hero')-(a.kind==='hero'))||dxz(a,center)-dxz(b,center)||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  function advance(s) {
   const p=s.owner,u=s.lamb;
   if(s.phase===1){
    const a=s.way,len=Math.min(a.len,(m.t-s.at)*velocity);
    const prev=coords(u),x=a.x1+a.dx*len,z=a.z1+a.dz*len;
    const safe=here(m,x,z);
    if(safe){u.x=x;u.z=z}
    u.anim='move';u.animUntil=m.t+.06;
    for(const enemy of m.units.slice()){
      if(!ok(m,p,enemy)||s.hits.has(enemy.id)||lineDistance(enemy,prev,u)>width+eps)continue;
      s.hits.add(enemy.id);hit(s,enemy,s.dash,'springHit125',u,s.stun);
      if(!inPlay(m,p)||!inPlay(m,u))return;
    }
    if(safe&&len<a.len-eps)return;
    s.phase=2;s.at=m.t;s.end=m.t+wait;s.next=m.t+.32;s.x=u.x;s.z=u.z;
    u.anim='idle';u.animUntil=m.t;u.speed=0;
    launch(s,'springLand125',u,null,u.x,u.z);return;
   }
   if(s.phase===2){
    u.x=s.x;u.z=s.z;
    if(p.bot&&m.t>=s.at+.65&&(!blocked(m,p))&&targets(p,u,reach).length&&mount(s))return;
    if(u.stun>0||u.disarm23>0||u.timeEnd159F?.until>m.t||m.t+eps<s.next)return;
    const target=targets(p,u,guard)[0];if(!target){s.next=m.t+.1;return}
    s.next=m.t+u.atkCd;u.anim='attack';u.animUntil=m.t+.65;
    u.face=target.x>=u.x?1:-1;
    launch(s,'springBite125',u,target,target.x,target.z);
    s.bite={target,at:m.t+.33};return;
   }
   // 0.15s of flight. A lock is a unit reference, not a stale point or a transferable slot.
   // Each volley may hit a given unit once. Lost locks never spawn replacement hits.
   if(s.inFlight&&m.t+eps>=s.inFlight.at){
     const volley=s.inFlight;s.inFlight=null;
     for(const target of volley.list){
       if(!inPlay(m,p))break;
       if(ok(m,p,target)&&m.units.includes(target)&&m.visible(s.team,target))
         hit(s,target,volley.n,'springJet125',p,0);
     }
   }
   if(m.t+eps<s.next||s.volley>=10)return;
   const at=s.next+.15;
   s.volley++;s.next=s.at+.05+.5*s.volley;
   if(p.timeEnd159F?.until>m.t)return;
   const list=targets(p,p,reach,true).slice(0,4);
   if(list.length){
     s.inFlight={at,list,n:42+16*s.rank+.32*m.artsPower160(p)};
     for(const enemy of list)launch(s,'springFire125',p,enemy,enemy.x,enemy.z);
   }
  }
  m.tick=function(dt=.05){
   const t=this.t,ret=base.tick.call(this,dt);
   if(!states.size||this.t===t&&!this.result)return ret;
   for(const s of states.values()){
    if(!usable(s)){end(s);continue}
    const u=s.lamb;
    if(s.phase===2&&s.bite&&m.t+eps>=s.bite.at){
      const target=s.bite.target;s.bite=null;
      if(!u.stun&&!u.disarm23&&ok(m,s.owner,target)&&dxz(u,target)<=guard+eps&&m.visible(s.team,target))
        hit(s,target,u.ad,'springPop125',u,0);
    }
    if(usable(s))advance(s);
    if(!usable(s))end(s);
   }
   return ret;
  };
  m.snapshot=function(team,...args){
   const v=base.snapshot.call(this,team,...args);
   for(const row of v.units){
    if(row.visible===false||!row.alive)continue;
    if(row.kind==='hero'&&row.hero==='eyja'){
     const s=states.get(row.id),valid=s&&usable(s);
     if(valid&&s.phase===3)row.speed*=1+s.amount;
     if(!team||team===row.team||valid&&s.phase===3){
       row.spring125=valid?{phase:s.phase,start:s.at,end:s.end,rank:s.rank+1}:{phase:0};
     }
    }else if(row.kind==='summon'&&row.role==='costLamb'){
      for(const s of states.values())if(s.lamb?.id===row.id){
        row.spring125={phase:s.phase,start:s.at,end:s.end,face:s.lamb.face,dx:s.way.dx,dz:s.way.dz};
        row.anim=s.lamb.anim;row.face=s.lamb.face;break;
      }
    }
   }
   return v;
  };
 }
 ashFinishSolo87=function(reply,options){const ret=finish(reply,options);bind(battle);return ret};
 ashLocalUnit=function(u,units,side,now){
  const row=project(u,units,side,now);
  if(!u?.spring125||!row||!u.alive||u.visible===false||!units)return row;
  row.spring125=u.spring125;
  if(row.skill28&&u.hero==='eyja'&&side===u.team){
   const state=row.skill28,s=u.spring125;
   if(s.phase===2){state.delay[2]=0;state.cost[2]=0;state.recast|=4}
   if(s.phase===1)state.delay[2]=Math.max(.01,s.end-now);
   if(s.phase===3)for(let i=0;i<3;i++)state.delay[i]=Math.max(s.end-now,row.skillCd?.[i]||0);
  }
  return row;
 };
})()
;
// UNITY-MIG-33-126. Per-match tuning only, preserving LAN, recordings and shared catalog.
;(()=>{
 const balance=ashSoloBalance123, project=ashLocalUnit;
 ashSoloBalance123=function(config){
   balance(config);
   const hero=config.heroes.dionysus;
   if(!hero)return;
   const skills=hero.skills.slice(), q=skills[0];
   skills[0]={...q,range:16,desc:q.desc.replace(/(距离|长度|长)14/g,(_,prefix)=>prefix+'16')};
   const base={...hero.base,hp:820,ad:82,armor:26};
   config.heroes={...config.heroes,dionysus:{...hero,base,skills}};
 };
 ashLocalUnit=function(u,units,side,now){
   const row=project(u,units,side,now);
   if(row&&u?.hero==='dionysus'&&battle?.[ashContact87])
     row.dioReach126=battle.c.heroes.dionysus.skills[0].range;
   return row;
 };
})()
;
// UNITY-MIG-33-127. The regent's trial fallback still names items retired by the current shop.
// Restore the existing melee-fighter build for this bot only. Never hand it free gear or reveal its plan.
;(()=>{
 const balance=ashSoloBalance123;
 ashSoloBalance123=function(config){
   balance(config);
   if(!config.theresisTrial?.enabled||config.dukeTrial234?.enabled)return;
   const h=config.heroes.theresis;
   const buyable=new Set(config.items.filter(e=>!e.hidden160&&!e.needsSmite).map(e=>e.id));
   const valid=ids=>Array.isArray(ids)&&ids.length>0&&ids.every(id=>buyable.has(id));
   if(!h||valid(h.recommendedBuild149m))return;
   const kit=[config.heroes.skadi?.recommendedBuild149m,config.heroes.chen?.recommendedBuild149m].find(valid);
   if(kit)config.heroes={...config.heroes,theresis:{...h,recommendedBuild149m:kit.slice()}};
 };
})()
;
// UNITY-PC-256. Clone only edited fields: the lobby shares its catalog with non-solo and replay loaders.
function ashTuning256(c) {
 const roster = c.heroes={...c.heroes};
 c.pcOffline256=true;
 function edit(id,base,pairs) {
   const original=roster[id];
   if(!original)return;
   const update=text=>pairs.reduce((s,[a,b])=>s.split(a).join(b),text);
   const copy=sk=>({...sk,desc:update(sk.desc)});
   const h=roster[id]={...original,base:{...original.base,...base},
     skills:original.skills.map(copy),desc:original.desc.map(update)};
   if(original.extraSkill202)h.extraSkill202=copy(original.extraSkill202);
   return h;
 }
 edit('silence2',{},[['需要普攻指令，空A不恢复、移动时不普攻。','站定自动治疗受伤友方干员（含自身），普攻可指定目标，移动时暂停。']]);
 const knife=edit('crownslayer',{hp:1160,hpPer:88,ad:84,adPer:4.1,armor:32,mr:32},[
   ['24/28/32/36/40＋35%','28/33/38/43/48＋40%'],
   ['70/100/130/160/190＋80%','80/115/150/185/220＋90%'],
   ['15/20/25/30/35＋15%','18/23/28/33/38＋16%'],
   ['80/85/90/95/100%攻击力＋65%','85/90/95/100/105%攻击力＋73%'],
   ['200/350/500＋125%','230/400/570＋140%'],
   ['20/40/60/80/100＋75/85/95/105/115%攻击力＋35%','23/46/69/92/115＋80/90/100/110/120%攻击力＋40%']
 ]);
 if(knife)knife.solo256={
   bonus:[28,33,38,43,48],bonusRatio:.4,
   close:[80,115,150,185,220],closeRatio:.9,stack:[18,23,28,33,38],stackRatio:.16,
   jump:[.85,.9,.95,1,1.05],jumpBonus:.73,
   smoke:[230,400,570],smokeAP:1.4,
   edge:[23,46,69,92,115],edgeRatio:[.8,.9,1,1.1,1.2],edgeBonus:.4
 };
 const candle=edit('viviana',{hp:1270,hpPer:95,ad:78,adPer:4.2,armor:35,mr:33},[
   ['10/15/20/25/30+7%','12/18/24/30/36+8%'],
   ['60/85/110/135/160+35%','70/100/130/160/190+40%'],
   ['20/24/28/32/36+50%','24/29/34/39/44+58%'],
   ['200/300/400+80%','230/345/460+90%']
 ]);
 if(candle){
   const v=candle.mechanics196;
   candle.mechanics196={...v,base:{...v.base,...candle.base},
     q:{...v.q,damage:[12,18,24,30,36],ap:.08,finalDamage:[70,100,130,160,190],finalAP:.40},
     e:{...v.e,magicTotal:[24,29,34,39,44],magicAP:.58},
     r:{...v.r,damage:[230,345,460],ap:.90}};
 }
}

;(()=>{
 const balance=ashSoloBalance123,local=ashLocalUnit;
 ashSoloBalance123=function(c){balance(c);ashTuning256(c);};
 ashLocalUnit=function(u,units,side,now){
  const row=local(u,units,side,now);
  if(row && u?.hero==='silence2' && u.team===side && battle?.c?.pcOffline256 && u.silence1512?.qRemaining>0)
    row.healing128=true;
  return row;
 };
})()

// UNITY-FEEDBACK-257E/E-A. Windows solo only. No catalog mutation outside this match.
;(()=>{
 const inherited=ashSoloBalance123,project=ashHero;
 const peer={""jian"":""chen"",""talulah"":""surtr"",""kaltsit"":""mon3tr"",""qiubai"":""chen"",""hellagur"":""chen"",""chongyue"":""chen"",""crownslayer"":""mlynar""};
 function fallback(c,key){
   const source=peer[key],hero=c.heroes[key];
   if(!source||!hero)return;
   const usable=ids=>Array.isArray(ids)&&ids.length>0&&ids.length<=6&&
     module.exports.CustomBuild171.validate(ids,c.items).ok&&
     ids.every(id=>!c.items.find(it=>it.id===id)?.needsSmite);
   if(usable(hero.recommendedBuild149m))return;
   return [hero.recommendedBuild,c.recommendedBuilds171?.[key]?.items,
     c.heroes[source]?.recommendedBuild149m,c.heroes.chen?.recommendedBuild149m].find(usable);
 }
 // The battle shelf and its copy-to-preset command read this projected catalog.
 // Neither the raw settings nor a saved player plan is modified.
 ashHero=function(key,hero){
   const row=project(key,hero);
   const kit=fallback(settings,key);
   if(kit)row.build=kit.slice();
   return row;
 };
 ashSoloBalance123=function(c){
   inherited(c);
   // The legacy universal fighter fallback uses item IDs absent from this catalog.
   // Keep each existing plan, and clone the already shipped kit for a missing plan.
   for(const key of Object.keys(peer)){
     const kit=fallback(c,key);
     if(kit)c.heroes[key]={...c.heroes[key],recommendedBuild149m:kit.slice()};
   }
 };
 const P=module.exports.Match.prototype;
 const intent=P.intent,next=P.autoEquipNext171,update=P.autoEquipUpdate171,sell=P.sell;
 const manualSale=new WeakSet(),declined=new WeakSet(),paused=new WeakMap();
 const knife=(m,id)=>m.c.items.find(it=>it.id===id&&it.effects160?.jungle);
 const local=(m,p)=>m.c?.pcOffline256&&p?.id==='local'&&!p.bot;
 // Only an explicit, successful sell may remove the human's jungle item.
 // AI at 20 stacks keeps its existing six-slot replacement rule.
 P.sell=function(p,id,...args){
   if(local(this,p)&&!manualSale.has(p)&&knife(this,id))return false;
   return sell.call(this,p,id,...args);
 };
 P.intent=function(id,c,...args){
   if(!this.c?.pcOffline256||id!=='local'||(c?.type!=='sell'&&c?.type!=='autoEquip171'&&c?.type!=='customBuild171'))
     return intent.call(this,id,c,...args);
   const p=this.players.find(u=>u.id===id);
   if(!local(this,p))return intent.call(this,id,c,...args);
   if(c.type==='sell')manualSale.add(p);
   let ok;
   try{ok=intent.call(this,id,c,...args);}
   finally{if(c.type==='sell')manualSale.delete(p);}
   if(ok){
     if(c.type==='sell'){
       if(knife(this,c.id))declined.add(p);
       if(p.autoEquip171)paused.set(this,p);
     }else{
       // Applying a plan or explicitly toggling auto-buy resumes immediately.
       paused.delete(this);
       if(c.type==='autoEquip171'&&c.enabled)declined.delete(p);
     }
   }
   return ok;
 };
 P.autoEquipUpdate171=function(...args){
   const p=paused.get(this);
   if(p?.alive){
     // Keep manual control while brushing the rim. This uses the same map-aware
     // predicate as the core and does not expand the area in which trading is legal.
     const contains=module.exports.OpeningFountain171.contains;
     if(!contains(this.map,p.team,p)){
       const near=(dx,dz)=>contains(this.map,p.team,{x:p.x+dx,z:p.z+dz});
       if(!near(1.5,0)&&!near(-1.5,0)&&!near(0,1.5)&&!near(0,-1.5))paused.delete(this);
     }
   }
   return update.apply(this,args);
 };
 P.autoEquipNext171=function(p,...args){
   if(!local(this,p))return next.call(this,p,...args);
   if(paused.get(this)===p){
     // No id means no checkout. 'next' is the actual deferred product, never a fake item.
     const offer=next.call(this,p,...args);
     return offer.done?offer:{blocked:true,next:offer.id||offer.next||offer.target,cost:offer.cost};
   }
   const custom=p.customBuildHero171===p.hero&&Array.isArray(p.customBuild171);
   if(!custom&&!declined.has(p)&&p.summons?.includes('smite')&&
      (p.shop160?.jungle||0)<20&&p.items.length<6&&!p.items.some(id=>knife(this,id))){
     const starter=knife(this,'arena_1103');
     if(starter?.needsSmite&&module.exports.CustomBuild171.purchasable(starter)){
       const cost=Math.ceil(starter.cost*this.hexShopMultiplier206(p)),target=starter.id;
       // Only a proposal. The authoritative intent checks fountain, gold, group and slots.
       return p.gold+1e-8>=cost?{id:target,target,cost}:{saving:true,target,next:target,cost};
     }
   }
   return next.call(this,p,...args);
 };
})();
;
// Windows solo only. One planner per validated trial, never per prototype.
// Core still owns learning, purchases, CC, windups, aggro, hit checks and retreat.
(function installTrialAI257(){
 const finish=ashFinishSolo87;
 ashFinishSolo87=function(reply,options){
   const out=finish(reply,options), m=battle;
   if(options?.trial===true && !options.training && m?.[ashContact87] &&
      m.map.id==='prts-duel149h' && m.players.length===2){
     const duke=options.dukeTrial===true, tag=duke?m.c.dukeTrial234:m.c.theresisTrial;
     const rival=m.players.find(p=>p.id==='rival' && p.bot && p.team==='E');
     if(tag?.enabled && tag.playerId==='local' && m.players.some(p=>p.id==='local' && p.team==='A' && !p.bot) &&
        rival?.hero===(duke?'duke234':'theresis'))
       Object.defineProperty(m,'trialAI257',{value:planner(m,rival,duke)});
   }
   return out;
 };
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const point=u=>({x:u.x,z:u.z});
 function toward(a,b,length){
   const f=length/(dist(a,b)||1);
   return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f};
 }
 function planner(m,p,duke){
   const role=p.hero, skills=m.c.heroes[role].skills;
   const owns=u=>u===p && u.bot && u.hero===role && !u.court234?.body;
   const structure=(team,kind)=>m.units.find(u=>u.team===team && u.kind===kind);
   const tower=structure('A','tower'), core=structure('A','base');
   const ownTower=structure('E','tower'), home=structure('E','base');
   const blade=duke?null:m.theresisRules();
   let life=-1, last=-10, rethink=0, nextCast=0, nextSpawn=0, seen=null;
   let chest=null, boxPause=0, escapeUntil=0;
   function ready(i){return p.skillLv[i]>0 && p.skillCd[i]<=1e-6;}
   function fire(i,at){
     if(!m.skill(p,i,at))return false;
     nextCast=m.t+.48;
     if(duke && i===1)nextSpawn=m.t+2.6;
     return true;
   }
   // Predict from two *visible* samples only. A dash, blink or lost sight
   // discards velocity. The stored point can never follow a hidden opponent.
   function observe(u){
     const t=m.t, elapsed=seen?t-seen.t:0, now={...point(u),id:u.id,t,vx:0,vz:0};
     if(seen?.id===u.id && elapsed>.08 && elapsed<=.35 && dist(seen,u)<=(u.speed||12)*elapsed+1){
       now.vx=(u.x-seen.x)/elapsed;now.vz=(u.z-seen.z)/elapsed;
     }
     seen=now;
   }
   function aim(u,delay,cap){
     if(seen?.id!==u.id || seen.t!==m.t || u.stun>0 || u.root23>0)return point(u);
     const dt=Math.min(delay,cap/(Math.hypot(seen.vx,seen.vz)||1));
     return {x:u.x+seen.vx*dt,z:u.z+seen.vz*dt};
   }
   function regent(hero,wave){
     const s=p.theresis,d=hero?dist(p,hero):Infinity;
     if(!s || s.cast || p.silence23>0)return;
     const recast=s.eRecast?.ready && s.eRecast.until>m.t;
     if(recast){
       const u=d<=blade.e.range?hero:wave.find(v=>dist(p,v)<=blade.e.range);
       if(u && dist(p,u)>.1 && fire(1,u))return;
     }
     // Shield first under immediate pressure. Keep enough mana for at least one
     // converging slash before committing the shades.
     if(hero && !recast && !s.shield && ready(1) && p.mp>=blade.e.mana &&
        (d<=12 || d<=17 && (p.hp<p.maxHp*.7 || hero.range>=d-1)) && fire(1,p))return;
     if(d<=16 && ready(2) && !s.r?.active && p.skillLv[0] && p.mp>=blade.r.mana+blade.q.mana &&
        hero.hp>p.ad && fire(2,p))return;
     if(!p.skillLv[0] || s.qCharges<1 || s.qGapUntil>m.t+1e-6 || p.mp<blade.q.mana)return;
     if(d<=blade.q.range && d>.1)return fire(0,aim(hero,Math.min(.55,blade.q.windup+d/blade.q.speed),Math.min(2.6,d*.45)));
     // Only spend a spare charge on a line of at least three minions.
     if(hero || s.qCharges<2 || wave.length<3 || p.mp<blade.q.mana*2+blade.e.mana)return;
     for(const u of wave){
       const length=dist(p,u);
       if(length<.1 || length>blade.q.range)continue;
       const x=(u.x-p.x)/length,z=(u.z-p.z)/length;
       let hits=0;
       for(const v of wave){
         const a=v.x-p.x,b=v.z-p.z,along=a*x+b*z;
         if(along>0 && along<=blade.q.range && Math.abs(a*z-b*x)<=blade.q.width*.5)hits++;
       }
       if(hits>=3)return fire(0,u);
     }
   }
   function court(hero,wave){
     const s=p.court234,d=hero?dist(p,hero):Infinity;
     if(!s || s.castUntil>m.t)return;
     const cost=i=>skills[i].blood[p.skillLv[i]-1];
     const reserve=s.guard<=m.t?20:0;
     const threshold=(25+5*p.skillLv[2])/100;
     const rSoon=hero && ready(2) && !hero.court234?.body && hero.hp/hero.maxHp<threshold+.13;
     if(rSoon && hero.hp/hero.maxHp<threshold && d<=skills[2].range && p.mp>=cost(2)+reserve &&
        !(p.silence23>0) && fire(2,aim(hero,.25,1.7)))return;
     const keep=reserve+(rSoon?cost(2):0);
     // Q centres on self when cleansing. Don't spend it on a distant target then.
     const self=p.silence23>0 || p.root23>0 || p.slow>0 || p.disarm23>0 ||
                p.fear23>0 || p.taunt23>0 || p.knockback149y?.until>m.t;
     if(ready(0) && p.mp>=keep+cost(0)){
       if(self && (d<=4.5 || d<13 && (p.silence23>0 || p.root23>0) && p.hp<p.maxHp*.55)){
         if(fire(0,p))return;
       }else if(!self){
         if(d<=skills[0].range && fire(0,aim(hero,.16,1.3)))return;
         if(!hero && p.mp>=p.maxMp*.75 && wave.length>=3){
           const cluster=wave.find(u=>dist(p,u)<=skills[0].range && wave.filter(v=>dist(u,v)<=4.5).length>=3);
           if(cluster && fire(0,cluster))return;
         }
       }
     }
     if(!ready(1) || p.silence23>0 || !s.charges || m.t<nextSpawn)return;
     const r=skills[1].range;
     let amber=0,summons=0;
     for(const u of m.bloodCourt234.pets){
       if(!u.alive || u.ownerId!==p.id)continue;
       if(u.kind==='amber234' && dist(p,u)<=r)amber++;
       if(u.kind==='spawn234' && !u.fromColumn235)summons++;
     }
     if(summons>=8 || p.mp<keep+cost(1)+(amber?0:skills[1].forceBlood))return;
     if(d<=r && (amber || !summons || d<=7) ||
        !hero && s.charges===2 && amber>=2 && wave.filter(v=>dist(p,v)<=r).length>=3)
       fire(1,p);
   }
   function plan(label,goal,target){
     if(p.target!==(target?.id??null) || !goal || !p.goal || dist(goal,p.goal)>3){
       p.path=null;p.pathTime=0;
     }
     p.aiState=label;p.target=target?.id??null;p.attackUntil=target?m.t+.5:0;
     p.goal=goal?point(goal):null;
   }
   function engage(u,label,range=p.range-.6){
     const d=dist(p,u);
     const goal=!m.clearLine23(p,u)?u:d<=range?null:toward(u,p,range-.8);
     plan(label,goal,u);
   }
   // Slots and spawn identifiers are public in the trial view. In brush the bot
   // can check a known spawn point, but may lock only a visible, living chest.
   const checked=[];
   function seekChest(enemies){
     const status=duke?m.dukeChestState234:m.theresisTrialState;
     if(!status || m.t<boxPause || p.hp<p.maxHp*.55)return false;
     let slot,nearest=chest?32:25;
     for(const row of status.slots){
       if(!row.unitId || checked[row.slot]===row.unitId || chest && chest.id!==row.unitId)continue;
       const d=dist(p,row);
       if(d<nearest){slot=row;nearest=d;}
     }
     if(!slot){chest=null;return false;}
     const box=enemies.find(u=>u.kind==='trialChest' && u.id===slot.unitId);
     if(!chest)chest={id:slot.unitId,at:m.t,best:Infinity};
     if(box && nearest<=p.range && m.clearLine23(p,box)){
       chest.at=m.t;
       plan('争夺宝箱',null,box);return true;
     }
     if(nearest<chest.best-.4){chest.at=m.t;chest.best=nearest;}
     if(nearest<1.3 || m.t-chest.at>2){
       if(nearest<1.3)checked[slot.slot]=slot.unitId;
       chest=null;boxPause=m.t+4;return false;
     }
     plan('查探草丛',slot,null);return true;
   }
   function decide(){
     const enemies=m.enemies(p,34).filter(u=>u.hp>0 && !(u.shop160?.stasis>m.t ||
       u.timeEnd159F?.until>m.t || u.court234?.immune>m.t));
     const hero=enemies.find(u=>u.team==='A' && u.kind==='hero');
     const wave=enemies.filter(u=>u.team==='A' && u.kind==='minion').sort((a,b)=>dist(p,a)-dist(p,b));
     const side=enemies.find(u=>u.team==='A' && ['summon','spawn234','theresisClone'].includes(u.kind) && dist(p,u)<p.range+3);
     const d=hero?dist(p,hero):Infinity;
     if(hero)observe(hero);
     else if(seen)seen.vx=seen.vz=0;
     const objective=tower.alive?tower:core, range=objective.range, gap=dist(p,objective);
     const holding=gap<=range+.4;
     const marked=objective.aggro===p.id && objective.aggroUntil>m.t;
     const cover=!marked && m.units.some(u=>u.kind==='minion' && u.alive && u.team===p.team &&
       dist(u,objective)<=range-(holding ? .2 : 1.2) && u.hp>(holding?0:objective.ad*.4));
     const canSiege=cover && gap<33;
     const waiting=toward(objective,home,range+3.4);
     const danger=!cover && gap<range+1.4;
     if(danger)escapeUntil=m.t+1.2;
     if(danger || m.t<escapeUntil){
       chest=null;plan('避开塔火',gap<range+3?toward(objective,gap>.2?p:home,range+3.8):null,null);return;
     }
     // Never provoke aggro by casting at a defender while tanking the structure.
     const defend=ownTower.alive?ownTower:home;
     const homeThreat=m.units.find(u=>u.alive && u.team==='A' && (u.kind==='hero'||u.kind==='minion') &&
       m.visible(p.team,u) && dist(u,defend)<defend.range && !m.schwarzUntargetable149m?.(u));
     if(homeThreat && dist(p,homeThreat)>24 && d>15 && !canSiege){
       chest=null;plan('回防',homeThreat,null);return;
     }
     const under=hero && dist(hero,objective)<range+1;
     const push=canSiege && (holding || !hero || under) && (!wave.length || dist(p,wave[0])>p.range || holding);
     if(push){
       chest=null;engage(objective,objective===tower?'掩护推塔':'进攻核心');return;
     }
     if(m.t>=nextCast && !(p.attack188?.phase==='windup') && !m.attackMovementLocked153?.(p) &&
        !(p.stun>0 || p.suppress23>0 || p.air149y?.until>m.t || p.charm23?.t>0 ||
          p.shop160?.stasis>m.t || p.timeEnd159F?.until>m.t)){
       if(duke)court(hero,wave);
       else regent(hero,wave);
     }
     const close=wave.find(u=>u.alive && dist(p,u)<20);
     const fight=hero?.alive && d<=23 && (!under || d<=p.range);
     if(!fight && !side && !close && d>23 && !homeThreat && !canSiege && seekChest(enemies))return;
     chest=null;
     if(fight){
       // The caster maintains spacing instead of following the melee target into the tower.
       if(duke && d<6 && !holding && dist(p,home)>8)
         plan('拉开距离',toward(p,home,5),hero);
       else {
         const convert=duke && ready(1) && p.court234.charges>0 && p.mp>=54 && m.t>=nextSpawn && hero.stun>0;
         engage(hero,'交战推进',duke?(convert?skills[1].range-1:13):p.range-.5);
       }
     }else if(side || close){
       engage(side||close,'清理兵线');
     }else if(seen && m.t-seen.t<=1.25 && !hero && dist(p,seen)<20){
       plan('搜索视野',dist(p,seen)>1.3?seen:null,null);
     }else if(canSiege)engage(objective,objective===tower?'掩护推塔':'进攻核心');
     else plan(gap<=range+5?'等待兵线':'沿线推进',dist(p,waiting)>1?waiting:null,null);
     // A partial chase or last known point must not pull the boss under a live
     // tower. Don't sample a hidden target's current position between decisions.
     if(p.goal && dist(p.goal,objective)<range+2 && (!cover || fight)){
       plan('等待兵线',dist(p,waiting)>1?waiting:null,p.target&&fight&&d<=p.range?hero:null);
     }
   }
   function act(u,dt){
     if(!owns(u) || !p.alive || m.result)return false;
     if(life!==p.deaths || m.t-last>.65){
       if(life!==p.deaths){life=p.deaths;nextSpawn=nextCast=0;}
       seen=chest=null;rethink=escapeUntil=0;
     }
     last=m.t;
     if(m.t+1e-6>=rethink){
       rethink=m.t+.2;
       decide();
     }
     if(p.goal && dist(p,p.goal)>.55 && !m.attackMovementLocked153?.(p) &&
        !(p.theresis?.cast || p.court234?.castUntil>m.t))
       m.navigate(p,p.goal,dt);
     return true;
   }
   function cleanse(){
     // The stun fast path runs outside ai(). Use the same skill API so normal
     // costs, cast locks, cooldown, blood guard reserve and pacing still apply.
     const s=p.court234;
     if(!duke || !s || !ready(0) || p.stun<.3 || s.castUntil>m.t || m.t<nextCast ||
        p.mp<skills[0].blood[p.skillLv[0]-1]+(s.guard<=m.t?20:0))return false;
     return fire(0,p);
   }
   return {owns,act,cleanse};
 }
})();
;
(function(){
// PC post-match prototype. All writes stay on one eligible match. No history of
// player positions, item plans, fog state, or mid-game extra wire data.
function installReport257(score) {
  const start = ashFinishSolo87, seat = ashSeatFrame254, sessions = new WeakMap();
  const valid = n => Number.isFinite(n) && n > 0 ? n : 0;
  function startCounters(m, opt) {
    const solo = m.players.length === 2;
    const role = p => solo ? 'duel' : (m.c.draftRoles163?.[p.id] || p.draftRole163 ||
        (p.support38 ? 'support' : p.homeLane38 || p.lane || 'flex'));
    const records = new Map(m.players.map(p=>[p.id,{
      id:p.id,team:p.team,hero:p.hero,role:role(p), damage:0,taken:0,building:0,epic:0,
      heals:0,shields:0,control:0, lastCC:new Map()
    }]));
    // An individual hit is measured only after resistance, guard and shields.
    // The credited health loss cannot exceed the health left before the hit.
    const resolve = p => {
      if(!p)return null;
      let row = p.kind==='hero' ? records.get(p.id) : null;
      if(!row && !['minion','tower','base','camp','crab'].includes(p.kind)){
        const owner=m.heroOwner170(p);
        row=records.get(owner?.id);
        if(!row && p.kind==='spawn234' && p.ownerId)row=records.get(p.ownerId);
      }
      return row?.team===p.team ? row : null;
    };
    const health=m.trainingObserve176, heal=m.heal, protect=m.shield23, control=m.recordHeroImpact170;
    function loss(source,target,amount,absorbed,magic,truth){
      const ok=health.call(this,source,target,amount,absorbed,magic,truth);
      if(!valid(amount)||!target||source?.team===target.team)return ok;
      const victim=target.kind==='hero'?records.get(target.id):undefined;
      const structure=target.kind==='tower'||target.kind==='base';
      const epic=target.team==='N' && (target.epic163==='baron'||target.epic163==='dragon');
      if(!victim&&!structure&&!epic)return ok;
      const who=resolve(source);
      if(!who||who.id===target.id)return ok;
      if(victim && victim.team!==who.team){
        who.damage+=amount;
        victim.taken+=amount;
      }else if(structure && (target.team==='A'||target.team==='E'))who.building+=amount;
      else if(epic)who.epic+=amount;
      return ok;
    }
    function restore(target,amount,source,kind,...args){
      const out=heal.call(this,target,amount,source,kind,...args);
      if(source && target!==source && source.team===target?.team && target?.kind==='hero' &&
          records.has(target.id) && (kind===undefined || kind==='ability') && valid(out)){
        const who=resolve(source);
        if(who && who.id!==target.id)who.heals+=out;
      }
      return out;
    }
    function absorb(source,target,amount,seconds,...args){
      const before=valid(target?.shield);
      const out=protect.call(this,source,target,amount,seconds,...args);
      const gain=valid(target?.shield)-before;
      if(gain>0 && seconds>0 && target?.kind==='hero' && source?.team===target.team &&
          source!==target && target.alive && records.has(target.id)){
        const who=resolve(source);
        if(who && who.id!==target.id)who.shields+=gain;
      }
      return out;
    }
    function effect(source,target,kind,...args){
      const out=control.call(this,source,target,kind,...args);
      if(out && kind==='control' && target?.kind==='hero' && records.has(target.id)){
        const who=resolve(source);
        if(who && who.team!==target.team && m.t >= (who.lastCC.get(target.id)??-1)){
          who.lastCC.set(target.id,m.t+3);
          who.control++;
        }
      }
      return out;
    }
    Object.defineProperties(m,{
      trainingObserve176:{value:loss,writable:true,configurable:true},
      heal:{value:restore,writable:true,configurable:true},
      shield23:{value:absorb,writable:true,configurable:true},
      recordHeroImpact170:{value:effect,writable:true,configurable:true}
    });
    const mode=opt.trial?(opt.dukeTrial?'dukeTrial':'regentTrial'):solo?(m.c.hex206?.enabled?'hexDuel':'duel'):(m.c.hex206?.enabled?'hex':'standard');
    let complete;
    return function end(roster) {
      if(complete)return complete;
      if(!Array.isArray(roster)||roster.length!==records.size)return null;
      const prices=new Map(m.c.items.map(i=>[i.id,Math.floor(i.cost||0)]));
      const players=roster.map(p=>{
        const x=records.get(p.id);
        if(!x || p.team!==x.team || typeof p.hero!=='string')return null;
        const gold=Math.floor(p.gold);
        return {id:p.id,team:x.team,hero:x.hero,role:x.role,level:p.level,kills:p.kills,
          deaths:p.deaths,assists:p.assists,cs:p.cs,gold,
          worth:gold+(p.items||[]).reduce((n,key)=>n+(prices.get(key)||0),0),
          damage:Math.round(x.damage),taken:Math.round(x.taken),building:Math.round(x.building),
          epic:Math.round(x.epic),heals:Math.round(x.heals),shields:Math.round(x.shields),control:x.control};
      });
      if(players.some(x=>!x))return null;
      complete=score({mode,winner:m.result,seconds:Math.floor(m.t),players});
      return complete;
    };
  }
  ashFinishSolo87=function(reply,options){
    const out=start(reply,options),m=battle;
    if(options && !options.training && !options.seats?.length && !m?.c.training176 &&
       !m?.c.devSandbox && m?.[ashContact87] && m.c.pcOffline256 && !m.result &&
       (m.players.length===2||m.players.length===10) &&
       m.players.some(p=>p.id==='local' && !p.bot) &&
       ['trainingObserve176','heal','shield23','recordHeroImpact170','heroOwner170'].every(k=>typeof m[k]==='function') &&
       !sessions.has(m))sessions.set(m,startCounters(m,options));
    return out;
  };
  ashSeatFrame254=function(view,side,player){
    const frame=seat(view,side,player);
    if(!view.winner || player!=='local' || side!==perspective ||
       (view.winner!=='A'&&view.winner!=='E') || battle?.result!==view.winner || !sessions.has(battle))return frame;
    // Rating is optional: corrupt or incomplete data must never prevent exit, rewards or retry.
    try{
      const report=sessions.get(battle)(frame.roster);
      return report?{...frame,post257:report}:frame;
    }catch(_){
      sessions.delete(battle);
      return frame;
    }
  };
}

// PM-02. Pure whole-match score. Only complete, trusted solo results enter here.
// The integer score is in tenths. The result of each axis is already in 0..100.
function rate257(input) {
  const schema=1;
  if(!input || !['A','E'].includes(input.winner) || !Number.isSafeInteger(input.seconds) ||
      input.seconds<0 || input.seconds>86400 || !Array.isArray(input.players))return null;
  const solo=['duel','hexDuel','dukeTrial','regentTrial'].includes(input.mode);
  if(!solo && !['standard','hex'].includes(input.mode))return null;
  const rows=input.players, size=solo?2:10;
  const columns=['level','kills','deaths','assists','cs','gold','worth','damage','taken',
    'building','epic','heals','shields','control'];
  const key=x=>typeof x==='string' && x.length>0 && x.length<=96;
  if(rows.length!==size || rows.some(p=>!p || !key(p.id) || !key(p.hero) ||
      !['A','E'].includes(p.team) || columns.some(k=>!Number.isSafeInteger(p[k]) ||
        p[k]<0 || p[k]>1e9) || p.level<1 || p.level>18 || p.gold>p.worth) ||
     new Set(rows.map(p=>p.id)).size!==size || rows.filter(p=>p.team==='A').length!==size/2)return null;
  // Damage, cooperation (duel: exchanges), survival, objectives, resources.
  const weights={
    top:[23,19,27,17,14],jungle:[22,22,17,25,14],mid:[30,22,14,16,18],
    bot:[32,16,14,18,20],support:[12,40,28,12,8],flex:[23,23,20,18,16],
    duel:[29,19,19,21,12]
  };
  const time=Math.max(1,input.seconds/60);
  const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
  const band=v=>v>=95?'S+':v>=90?'S':v>=85?'S−':v>=80?'A+':v>=75?'A':v>=70?'A−':
    v>=65?'B+':v>=60?'B':v>=55?'B−':v>=50?'C+':v>=40?'C':'D';
  const total=(xs,f)=>xs.reduce((v,p)=>v+f(p),0);
  const mean=f=>total(rows,f)/size;
  const objective=p=>p.building+0.35*p.epic;
  const help=p=>p.heals+Math.min(0.35*p.shields,time*150)+250*p.control;
  const kd=p=>p.kills+p.assists;
  const kills={};
  for(const team of ['A','E'])kills[team]=total(rows.filter(p=>p.team===team),p=>p.kills);
  // The field mean gives context; a lower bound avoids maxing an axis on a tap.
  const scaled=(value,avg,floor)=>clamp(68*Math.sqrt(value/Math.max(avg,floor*time)));
  const damage=mean(p=>p.damage),incoming=mean(p=>p.taken),push=mean(objective);
  const worth=mean(p=>p.worth),cs=mean(p=>p.cs),helped=mean(help);
  const players=rows.map(p=>{
    const role=solo?'duel':typeof p.role==='string' &&
      Object.prototype.hasOwnProperty.call(weights,p.role) && p.role!=='duel'?p.role:'flex';
    const supp=role==='support',jungle=role==='jungle';
    const participation=solo||!kills[p.team]?-1:clamp(100*kd(p)/kills[p.team]);
    const output=scaled(p.damage,damage*(supp?0.65:1),supp?140:260);
    const utility=scaled(help(p),helped,100);
    const engagement=clamp(Math.max(0,participation)*1.6);
    const duel=clamp(50*p.damage/Math.max(p.taken,100*time)+16*(p.kills-p.deaths)/time+
      Math.min(15,10*p.control/time));
    const cooperation=solo?duel:supp?clamp(0.4*engagement+0.6*utility):
      clamp(0.6*engagement+0.4*Math.max(utility,engagement*0.75));
    const survival=100/(1+2.4*p.deaths/time);
    const pressure=scaled(p.taken,incoming,220);
    const defense=clamp(survival*(0.62+0.0038*pressure));
    const structure=scaled(objective(p),push*(supp?0.5:1),supp?30:60);
    const farm=scaled(p.cs,cs*(supp?0.35:jungle?0.75:1),supp?0.4:1.5);
    const value=scaled(p.worth,worth*(supp?0.7:1),140);
    const economy=clamp((supp?0.8:0.55)*value+(supp?0.2:0.45)*farm);
    // Passive gold, taking damage and CS alone cannot produce a grade. A thin
    // contribution also scales down the survival and wealth axes together.
    const impact=Math.max(p.damage+help(p)+objective(p),kd(p)*500);
    const factor=Math.min(1,impact/(time*150));
    const why=input.seconds<180?'short':impact<time*20?'inactive':'';
    const points=[output,cooperation,clamp(defense*factor),structure,clamp(economy*factor)];
    const w=weights[role];
    const score10=why?-1:clamp(total(points.map((v,i)=>v*w[i]),n=>n)/100);
    const row={id:p.id,team:p.team,hero:p.hero,role};
    for(const k of columns)row[k]=p[k];
    return {...row,participation,points,weights:w.slice(),score10,grade:why?'—':band(score10),
      why,rank:0,award:'',badges:[]};
  });
  if(!solo)for(const team of ['A','E']){
    const group=players.filter(p=>p.team===team && p.score10>=0);
    for(const p of group){
      p.rank=1+group.filter(q=>q.score10>p.score10).length;
      if(p.rank===1)p.award=team===input.winner?'MVP':'SVP';
    }
    for(const [name,f] of [['damage',p=>p.damage],['assist',p=>p.assists],['tank',p=>p.taken],
       ['siege',p=>p.building],['epic',p=>p.epic],['heal',p=>p.heals],['control',p=>p.control]]){
      const top=Math.max(0,...group.map(f));
      if(top>0)for(const p of group)if(f(p)===top)p.badges.push(name);
    }
  }
  return {schema,seconds:input.seconds,mode:input.mode,winner:input.winner,players};
}

installReport257(rate257);
})();
"; } }
#endif
