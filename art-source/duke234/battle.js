/* BOSS-234. A court belongs to one Match. No cross-game objects or client-side combat decisions. */
(function installCourt234(Match){
 'use strict';
 const P=Match.prototype,old={};
 for(const k of ['stats','damage','tick','intent','skill','snapshot','ai','emit','levelUp'])old[k]=P[k];
 const hero='duke234',near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const ordinary=u=>['hero','camp','crab','minion'].includes(u.kind)&&!u.noBounty149f&&!u.kaltsitPet201&&!u.ewShadow195&&!u.chess23;
 const valid=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z)&&Math.abs(q.x)<10000&&Math.abs(q.z)<10000;
 const active=(m,p)=>p?.alive&&p.hero===hero&&!m.result;
 const control=(m,p)=>['stun','root23','slow','silence23','disarm23','fear23','taunt23','suppress23'].some(k=>p[k]>0)||
   ['air149y','charm23','knockback149y','push149y','displacement149y'].some(k=>(p[k]?.until??(m.t+(p[k]?.t||0)))>m.t);
 const magicBlocked=(m,p)=>p.stun>0||p.silence23>0||p.suppress23>0||p.air149y?.until>m.t||p.charm23?.t>0;
 const hittable=(m,p,u)=>u.alive&&p.team!==u.team&&!u.chess23&&!m.schwarzUntargetable149m?.(u)&&!(u.shop160?.stasis>m.t||u.timeEnd159F?.until>m.t||u.court234?.immune>m.t);
 const level=p=>clamp((p.level-1)/17,0,1);
 function gain(p,n){if(!p?.court234)return;const d=p.court234.body?.saved||p;d.mp=clamp(d.mp+n,0,100);}
 function effect(m,p,action,to=p,duration=.45,radius=0,origin=p){
   m.emit({type:'duke234',action,team:p.team,from:p.id,to:to.id||null,x:origin.x,z:origin.z,tx:to.x,tz:to.z,duration,radius});
 }
 function prey(m,p){
   const lv=p.skillLv[2];if(!lv||p.court234.body||!p.alive)return null;
   let best=null,ratio=(25+lv*5)/100;
   for(const u of m.players){
     if(!hittable(m,p,u)||u.court234?.body||near(p,u)>24||u.hp/u.maxHp>=ratio||!m.visible(p.team,u))continue;
     ratio=u.hp/u.maxHp;best=u;
   }return best;
 }
 P.dukeInit234=function(){
   const owners=this.players.filter(p=>p.hero===hero);
   if(!owners.length)return;
   this.bloodCourt234={owners,seq:0,zones:[],bolts:[],pets:[],marks:[],breaks:[],fogged:new Set()};
   for(const p of owners){
     p.court234={charges:2,chargeDue:0,guard:0,immune:0,body:null,castUntil:0};
     p.maxMp=p.mp=100;
   }
 };
 P.stats=function(p,...a){
   const v=old.stats.call(this,p,...a);
   if(p.hero===hero&&p.kind==='hero'){p.ap+=this.c.heroes[hero].base.ap;p.maxMp=100;p.mp=clamp(p.mp??100,0,100);}
   if(p.court234?.body)bodyStats(p);
   return v;
 };
 P.dukeProtect234=function(u,dmg){
   const s=u.court234;
   if(!s)return false;
   if(s.immune>this.t)return true;
   if(dmg<u.hp||dmg<=0)return false;
   if(s.body){s.body.broken=true;return true;}
   if(s.guard>this.t||u.mp<20||this.surtrForceDeath170||this.fountainPulseTarget199===u.id)return false;
   s.guard=this.t+150-60*level(u);s.immune=this.t+1;u.mp=0;effect(this,u,'guard',u,1);return true;
 };
 P.damage=function(p,u,...a){
   if(u?.court234?.immune>this.t||u?.court234?.body?.broken)return;
   const r=old.damage.call(this,p,u,...a);
   if(u?.court234?.body?.broken)release(this,u);
   return r;
 };
 P.dukeBasic234=function(p,u,n){
   if(!active(this,p)||!hittable(this,p,u))return;
   const hp=u.hp,shield=u.shield||0;
   this.damage(p,u,n,true);
   if(!(u.hp<hp||(u.shield||0)<shield)||!ordinary(u)||!p.alive)return;
   effect(this,p,'hit',u);
   this.heal(p,p.maxHp*(.008+.008*level(p))*(u.kind==='hero'?1:.3),p,'ability');
   if(!u.alive)return;
   const c=this.bloodCourt234;let b=c.marks.find(b=>b.p===p&&b.u===u&&b.end>this.t);
   if(!b){b={p,u,stacks:0,next:this.t+1};c.marks.push(b);}
   b.stacks=Math.min(5,b.stacks+1);b.end=this.t+4;
 };
 P.emit=function(e){
   const r=old.emit.call(this,e);
   if(e.type==='attack'&&e.hero===hero&&this.bloodCourt234){
     const p=this.bloodCourt234.owners.find(v=>v.id===e.from);
     if(p)effect(this,p,'attack',{id:e.to,x:e.x,z:e.z},e.flight40||.25);
   }return r;
 };
 function pets(m,p,kind){return m.bloodCourt234.pets.filter(u=>u.alive&&u.ownerId===p.id&&u.kind===kind);}
 function summon(m,p,at,lv){
   const c=m.bloodCourt234,amber=!lv,hp=amber?120+20*p.level:60+40*lv+p.maxHp*.06+p.ap*.25;
   const u=m.add({id:'court234-'+(++c.seq),kind:amber?'amber234':'spawn234',ownerId:p.id,name:amber?'血珀':'新生血裔',
     x:at.x,z:at.z,team:p.team,maxHp:Math.round(hp),armor:amber?40+3*p.level:22+2*lv,mr:amber?35+2*p.level:24+lv,
     range:amber?0:2.4,ad:amber?0:7+5*lv+p.ap*.12+p.maxHp*.008,cd:0,atkCd:1,speed:amber?0:1.4*p.speed,
     spawnRank234:lv,created234:m.t,expires234:m.t+(amber?25:10),noBounty149f:true,buffs:{},items:[]});
   c.pets.push(u);effect(m,p,amber?'amber':'spawn',u);return u;
 }
 P.dukeDeath234=function(u,killer){
   const c=this.bloodCourt234;
   if(u.kind==='amber234'){
     // The dead unit leaves the snapshot before the generic hit event can
     // reach clients. Remember who saw it now, without naming the attacker.
     const seen=this.visible(u.team==='A'?'E':'A',u);
     const event={type:'duke234',action:'amberBreak',team:u.team,from:u.id,x:u.x,z:u.z,tx:u.x,tz:u.z,duration:.45};
     this.emit(event);
     c.breaks.push({event,seen});return;
   }
   if(u.kind==='spawn234'){
     const owner=c.owners.find(p=>p.id===u.ownerId&&p.alive);
     if(owner){
       const body=owner.court234.body;
       if(!body)this.heal(owner,owner.maxHp*.02,owner,'ability');
       gain(owner,4);effect(this,owner,'drain',owner,.4,0,u);
     }return;
   }
   if(!ordinary(u))return;
   for(const p of c.owners){
     if(killer===p)gain(p,u.kind==='hero'?35:u.kind==='minion'?5:u.epic163==='dragon'||u.epic163==='baron'?60:3);
     else if(u.kind==='hero'&&killer?.team===p.team&&this.t-(u.damageBy?.[p.id]??-999)<10)gain(p,20);
     if(p===u||!active(this,p)||p.court234.body||near(p,u)>12)continue;
     const list=pets(this,p,'amber234');if(list.length>=15)list[0].alive=false;
     summon(this,p,u,0);
   }
 };
 function convert(m,p,lv,available,n){
   for(let i=0;i<n;i++){
     const a=available[i];if(a)a.alive=false;
     const t=i*2.399,at=a||m.nav.resolve(p.x+Math.cos(t)*.8,p.z+Math.sin(t)*.8);
     summon(m,p,at,lv);
   }
   effect(m,p,'e',p,.6,12);
 }
 function tickPet(m,u,dt){
   if(!u.alive)return;
   if(m.t>=u.expires234-1e-7){u.alive=false;return;}
   if(u.kind==='amber234'){u.hp-=u.maxHp*.04*dt;if(u.hp<=0)u.alive=false;return;}
   const p=m.bloodCourt234.owners.find(p=>p.id===u.ownerId);
   if(!p?.alive){u.alive=false;return;}
   let target=m.units.find(v=>v.id===u.target);
   if(!(u.think234>m.t)||u.target&&!target?.alive){
     u.think234=m.t+.2;
     let cost=Infinity;target=null;
     const sight=m.visionSources(p.team);
     for(const v of m.units){
       if(!ordinary(v)||!hittable(m,u,v))continue;
       const d=near(u,v);if(d>18||!m.visible(p.team,v,sight))continue;
       const score=d+20*(v.kind==='hero'?0:v.kind==='minion'?1:v.epic163?2:3);
       if(score<cost){cost=score;target=v;}
     }u.target=target?.id||null;
   }
   if(u.stun>0||!target||!hittable(m,u,target)||!m.visible(p.team,target))return;
   if(near(u,target)>u.range){m.navigate(u,target,dt,u.speed);return;}
   if(u.cd>0)return;
   u.cd=1;u.anim='attack';u.animUntil=m.t+.4;u.face=target.x>=u.x?1:-1;
   effect(m,u,'hit',target,.25);
   const hp=target.hp;
   m.damage(p,target,u.ad,false,false,1);
   if(target.alive&&hp>target.hp&&!target.epic163&&!m.skadiGuard210(target)){
     const lv=u.spawnRank234,slow=.75+lv*.25;
     target.slowPct23=Math.max(target.slow>0?(target.slowPct23??.4):0,.12+.03*lv);
     target.slow=Math.max(target.slow||0,slow);m.recordHeroDebuff170(p,target,slow,1);
   }
 }
 // The original seat stays connected, and the victim stays on the normal death clock.
 // Swap the actor, keeping a separate copy of the owner's cooldowns and health.
 function bodyStats(p){
   const b=p.court234.body;
   Object.assign(p,b.stats);
   p.hp=Math.min(p.maxHp,p.hp);
 }
 const persistent=['id','name','team','lane','aiRole167','routeIndex','bot','connected','kills','assists','deaths','cs','gold','goldCarry','incomePending','incomeAt','deathStreak','summons','sumCd','healCd','court234','hex206','hexState206'];
 function transfer(from,to,keys){for(const k of keys)if(Object.hasOwn(from,k))to[k]=from[k];}
 function morph(p,next){for(const k of Object.keys(p))delete p[k];Object.assign(p,next);}
 function possess(m,p,u,lv){
   const s=p.court234;if(!active(m,p)||!s||u.court234?.body)return;
   const saved={...p},factor=.6+.2*lv;
   const stats={maxHp:u.maxHp,maxMp:u.maxMp,ad:u.ad*factor,ap:u.ap*factor};
   s.body={saved,stats,until:m.t+5,id:u.id,hero:u.hero,takeXP:u.xp,broken:false,borrowed:{charges:2,chargeDue:0,castUntil:0}};
   const next={kind:'hero',hero:u.hero,level:u.level,points:0,passiveLv:u.passiveLv||0,
     hp:Math.round(u.maxHp*(.25+.15*lv)),mp:u.maxMp,alive:true,items:[...u.items],xp:u.xp,
     skillLv:[u.skillLv[0],u.skillLv[1],0],skillCd:[0,0,0],zlQCharges:2,buffs:{},
     input:{x:0,z:0},aiThink:0,cd:0,attackUntil:0,stun:0,slow:0,
     x:u.x,z:u.z,face:u.face,anim:'idle',...stats};
   transfer(p,next,persistent);morph(p,next);m.stats(p);
   effect(m,p,'take',u,5,0,saved);
 }
 // Keep experience earned during the takeover for the caster. Never spend
 // the victim's XP or grant a level twice when the temporary body expires.
 P.levelUp=function(p,...a){
   if(p.court234?.body)return;
   return old.levelUp.call(this,p,...a);
 };
 function release(m,p){
   const s=p.court234,b=s?.body;if(!b)return;
   const q=m.nav.resolve(p.x,p.z),saved=b.saved;
   transfer(p,saved,persistent);
   const earned=p.xp-b.takeXP;
   s.body=null;s.immune=m.t+.5;
   Object.assign(saved,{x:q.x,z:q.z,target:null,dest:null,path:null,anim:'idle',input:{x:0,z:0},attackUntil:0,cd:0,aiThink:0});
   morph(p,saved);
   if(earned>0){const hp=p.hp;p.xp+=earned;m.levelUp(p);p.hp=Math.min(p.maxHp,hp);}
   effect(m,p,'return',p,.55);
 }
 function bolt(m,b){
   const {p,lv,start,end}=b;if(!active(m,p)||p.court234.body)return;
   const ux=(end.x-start.x)/24,uz=(end.z-start.z)/24;
   let best=null,distance=Infinity;
   for(const u of m.players){
     if(!hittable(m,p,u)||u.court234?.body||!m.visible(p.team,u))continue;
     const dx=u.x-start.x,dz=u.z-start.z,along=ux*dx+uz*dz;
     if(along<0||along>24||along>=distance||Math.abs(uz*dx-ux*dz)>1.2)continue;
     best=u;distance=along;
   }
   if(!best)return;
   const n=75+175*lv+(.6+.2*lv)*p.ap+(.05+.05*lv)*(best.maxHp-best.hp);
   const kills=p.kills;effect(m,p,'rHit',best,.4,1.2,start);
   m.damage(p,best,n,true,false,2);
   if(!best.alive&&p.kills>kills&&p.alive)possess(m,p,best,lv);
   else effect(m,p,'hit',best);
 }
 function updateFog(m,c){
   for(const u of c.fogged)delete u.fogPenalty234;
   c.fogged.clear();
   for(const z of c.zones){
     const {p,lv,at}=z;
     if(!active(m,p)||p.court234.body!==z.body){z.done=true;continue;}
     const pulse=m.t+1e-7>=z.next;
     if(pulse){z.count++;z.next+=.5;}
     const pulseDamage=pulse?(15+lv*10+.15*p.ap)*.5*(1+2*(z.count-1)/9):0;
     for(const u of m.units){
       const amber=u.kind==='amber234';
       if((!amber&&!ordinary(u))||!hittable(m,p,u)||near(u,at)>4.5){z.entry.delete(u);continue;}
       // Opposing blood amber takes the same pulses, without crowd control.
       if(amber){
         if(pulse)m.damage(p,u,pulseDamage,true,false,0);
         continue;
       }
       if(!z.entry.has(u))z.entry.set(u,m.t);
       u.fogPenalty234=Math.max(u.fogPenalty234||0,.08+.02*lv);
       c.fogged.add(u);
       if(!u.epic163&&!z.stunned.has(u)&&m.t-z.entry.get(u)>=2-1e-7&&!m.skadiGuard210(u)){
         z.stunned.add(u);
         const duration=.7+lv*.1;u.stun=Math.max(u.stun||0,duration);m.recordHeroDebuff170(p,u,duration,0);
         m.cancelRecall(u,'血雾眩晕');effect(m,p,'stun',u,duration);
       }
       if(pulse)m.damage(p,u,pulseDamage,true,false,0);
     }
     if(z.count===10)z.done=true;
   }
   c.zones=c.zones.filter(z=>!z.done);
 }
 function cast(m,p,i,q){
   const s=p.court234.body?.borrowed||p.court234,lv=p.skillLv[i],c=m.bloodCourt234;
   if(!active(m,p)||!Number.isInteger(i)||i<0||i>2||!lv||p.skillCd[i]>1e-6||s.castUntil>m.t+1e-7||
      p.shop160?.stasis>m.t||p.timeEnd159F?.until>m.t||i!==0&&magicBlocked(m,p))return false;
   let cost=m.c.heroes[hero].skills[i].blood[lv-1],at=p,list,count;
   const cleanse=i===0&&control(m,p);
   if(i===0&&!cleanse){
     if(!valid(q))return false;
     const scale=Math.min(1,18/(near(p,q)||1));at={x:p.x+(q.x-p.x)*scale,z:p.z+(q.z-p.z)*scale};
   }
   if(i===1){
     if(!s.charges)return false;
     list=pets(m,p,'amber234').filter(u=>near(p,u)<=12).sort((a,b)=>near(p,a)-near(p,b));
     count=Math.min(8-pets(m,p,'spawn234').length,list.length?Math.min(lv+1,list.length):Math.ceil(lv/2));
     if(count<=0)return false;
     if(!list.length)cost+=15;
   }
   if(i===2){
     const target=prey(m,p);
     if(!target||q!=null&&!valid(q))return false;
     const aim=q&&near(p,q)>.12?q:target,len=near(p,aim);
     at=len?{x:p.x+(aim.x-p.x)*24/len,z:p.z+(aim.z-p.z)*24/len}:{x:p.x+24,z:p.z};
   }
   const hpCost=Math.ceil(Math.max(0,cost-p.mp)*p.maxHp*.005-1e-8);
   if(hpCost>=p.hp)return false;
   p.hp-=hpCost;p.mp=Math.max(0,p.mp-cost);
   m.cancelRecall(p,'行动中断');
   const cd=(i===0?15-lv:i===1?11-lv:140-20*lv)*100/(100+Math.max(0,p.haste||0));
   p.anim='skill';p.animUntil=m.t+.35;s.castUntil=m.t+(i===2?.35:.15);
   if(i===0){
     if(cleanse)m.nearlCleanse167(p);
     p.skillCd[0]=cd;
     const entry=new Map();
     for(const u of m.units)if(ordinary(u)&&hittable(m,p,u)&&near(at,u)<=4.5)entry.set(u,m.t);
     c.zones.push({p,lv,body:s===p.court234?null:p.court234.body,at:{x:at.x,z:at.z},entry,stunned:new Set(),count:0,next:m.t+.5});
     effect(m,p,'q',at,5,4.5);
   }else if(i===1){
     if(s.charges===2)s.chargeDue=m.t+cd;
     if(--s.charges===0)p.skillCd[1]=Math.max(0,s.chargeDue-m.t);
     convert(m,p,lv,list,count);
   }else{
     p.skillCd[2]=cd;
     c.bolts.push({p,lv,start:{x:p.x,z:p.z},end:at,due:m.t+.35});
     effect(m,p,'r',at,.35,1.2);
   }
   return true;
 }
 P.skill=function(p,i,q,...rest){
   if(!p?.court234)return old.skill.call(this,p,i,q,...rest);
   if(!p.court234.body)return cast(this,p,i,q);
   if(i!==0&&i!==1||!p.skillLv[i])return false;
   if(p.hero===hero)return cast(this,p,i,q);
   return old.skill.call(this,p,i,q,...rest);
 };
 P.intent=function(id,cmd,...a){
   if(this.bloodCourt234){
     const p=this.bloodCourt234.owners.find(p=>p.id===id);
     if(p?.court234.body){
       if(!['move','moveTo','attack','skill'].includes(cmd?.type)||cmd.type==='skill'&&![0,1].includes(cmd.i))return false;
     }else if(p&&cmd?.type==='skill'){
       if(p.bot||this.result)return false;
       const ok=this.skill(p,cmd.i,cmd.p);if(ok){p.dest=null;p.path=null;}return ok;
     }
   }
   return old.intent.call(this,id,cmd,...a);
 };
 P.ai=function(p,dt){
   if(p.court234&&!p.court234.body&&!(p.brain234>this.t)){
     p.brain234=this.t+.25;
     const kill=prey(this,p);
     const foe=kill||this.players.find(u=>hittable(this,p,u)&&near(p,u)<18&&this.visible(p.team,u));
     if(foe){
       if(!(kill&&this.skill(p,2,kill))&&!this.skill(p,0,foe)&&p.mp>=25)this.skill(p,1,p);
     }
   }
   return old.ai.call(this,p,dt);
 };
 function step(m,c,dt){
   for(const p of c.owners){
     const s=p.court234,b=s.body,d=b?.saved||p;
     if(b){
       for(let i=0;i<3;i++)d.skillCd[i]=Math.max(0,d.skillCd[i]-dt);
       if(m.t>=b.until-1e-7||m.result)release(m,p);
     }
     if(p.alive)gain(p,dt*1.5);
     if(b&&p.hero===hero&&b.borrowed.charges<2&&m.t>=b.borrowed.chargeDue-1e-7){
       const e=b.borrowed;e.charges++;p.skillCd[1]=0;
       e.chargeDue=e.charges===2?0:m.t+(11-p.skillLv[1])*100/(100+Math.max(0,p.haste||0));
     }
     if(s.charges<2&&m.t>=s.chargeDue-1e-7){
       s.charges++;d.skillCd[1]=0;
       s.chargeDue=s.charges===2?0:m.t+(11-d.skillLv[1])*100/(100+Math.max(0,d.haste||0));
     }else if(!s.charges)d.skillCd[1]=s.chargeDue-m.t;
     if(p.bot&&!b&&p.alive&&p.stun>0&&p.skillLv[0])cast(m,p,0,p);
   }
   for(const b of c.bolts)if(b.due<=m.t+1e-7){b.done=true;bolt(m,b);}
   c.bolts=c.bolts.filter(b=>!b.done);
   updateFog(m,c);
   c.marks=c.marks.filter(b=>{
     const {p,u}=b;
     if(!active(m,p)||!u.alive)return false;
     if(m.t+1e-7>=b.next&&b.next<=b.end+1e-7){
       b.next++;m.damage(p,u,(10+level(p)*35+p.ap*.1)*(1+.2*(b.stacks-1)),true,false,3);
     }
     return u.alive&&m.t<b.end-1e-7;
   });
   for(const u of c.pets)tickPet(m,u,dt);
   while(c.breaks.length&&m.t-c.breaks[0].event.time>=1.2)c.breaks.shift();
   if(c.pets.some(u=>!u.alive)){
     c.pets=c.pets.filter(u=>u.alive);m.units=m.units.filter(u=>u.alive||!['amber234','spawn234'].includes(u.kind));
   }
 }
 P.tick=function(dt=.05){
   if(this.result)return;
   const out=old.tick.call(this,dt);
   if(this.bloodCourt234)step(this,this.bloodCourt234,dt);
   return out;
 };
 P.snapshot=function(team,...args){
   const snap=old.snapshot.call(this,team,...args),c=this.bloodCourt234;
   if(!c)return snap;
   const rows=new Map(snap.units.map(u=>[u.id,u]));
   for(const p of c.owners){
     const row=rows.get(p.id);if(!row)continue;
     const s=p.court234,b=s.body,own=!team||p.team===team,target=own&&prey(this,p);
     const live=b&&p.hero===hero?b.borrowed:s;
     row.duke234={blood:(b?.saved||p).mp,charges:live.charges,nextIn:Number.isFinite(live.chargeDue)?Math.max(0,live.chargeDue-this.t):0,
       guardCd:Math.max(0,s.guard-this.t),guardRemaining:Math.max(0,s.immune-this.t),controlled:control(this,p),
       unlocked:!!target,targetId:target?.id||null,possessed:b?.hero||null,remaining:b?Math.max(0,b.until-this.t):0,bodyId:b?.id||null};
   }
   for(const u of c.pets)if(rows.has(u.id))rows.get(u.id).ownerId=u.ownerId;
   for(const b of c.marks){const row=rows.get(b.u.id);if(row)row.badBlood234=Math.max(row.badBlood234||0,b.stacks);}
   if(team)snap.events=snap.events.filter(e=>e.type!=='duke234'||team===e.team||rows.has(e.from)&&(!e.to||rows.has(e.to)));
   if(c.breaks.length){
     // Replace any pre-cleanup copies too. One visible event per shard,
     // ordered by the same sequence cursor used by network clients.
     snap.events=snap.events.filter(e=>e.type!=='duke234'||e.action!=='amberBreak');
     for(const {event,seen} of c.breaks){
       if(this.t-event.time<1.2&&(!team||team===event.team||seen))snap.events.push({...event});
     }
     snap.events.sort((a,b)=>a.id-b.id);
   }
   return snap;
 };
})(Match);
/* BOSS-234 END */
