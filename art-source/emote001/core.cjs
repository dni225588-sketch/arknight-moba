'use strict';

// Cosmetic authority only. The transport authenticates the player id and owns
// room phases; this module never changes combat, movement, vision or events.
function installEmote001(Match) {
 const P=Match.prototype;
 if(Object.prototype.hasOwnProperty.call(P,'emote001Installed'))return;
 const duration=2.5,cooldown=5,states=new WeakMap();
 const now=m=>Number.isFinite(m.t)&&m.t>=0?m.t:null;
 const parse=value=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<6?value:typeof value==='string'&&/^[0-5]$/.test(value)?Number(value):null;
 function prune(m,s,time) {
  if(!s)return;
  if(m.result||time===null){s.slots.clear();return;}
  for(const[id,slot]of s.slots){
   const p=m.players.find(p=>p.id===id);
   if(!p||p!==slot.player||!m.units.includes(p)){s.slots.delete(id);continue;}
   if(!p.alive||p.bot||p.connected===false||Number(p.deaths||0)!==slot.deaths||slot.active&&time>=slot.active.end)slot.active=null;
   if(!slot.active&&time>=slot.readyAt)s.slots.delete(id);
  }
 }
 const intent=P.intent;
 P.intent=function(id,c){
  if(c?.type!=='emote001')return intent.apply(this,arguments);
  const value=parse(c.id),time=now(this),p=this.players.find(p=>p.id===id);
  if(value===null||time===null||this.result||!p||p.kind!=='hero'||p.bot||p.connected===false||!p.alive||!this.units.includes(p))return false;
  let state=states.get(this);
  if(!state){state={slots:new Map(),seq:0};states.set(this,state);}
  prune(this,state,time);
  if((state.slots.get(id)?.readyAt||0)>time)return false;
  state.slots.set(id,{player:p,deaths:Number(p.deaths||0),readyAt:time+cooldown,active:{id:value,seq:++state.seq,start:time,end:time+duration}});
  return true;
 };
 const tick=P.tick;
 P.tick=function(){const result=tick.apply(this,arguments);prune(this,states.get(this),now(this));return result;};
 const snapshot=P.snapshot;
 P.snapshot=function(team){
  const state=states.get(this),time=now(this);prune(this,state,time);
  const result=snapshot.apply(this,arguments);
  if(!result||!Array.isArray(result.units))return result;
  for(const row of result.units){
   if(row.kind!=='hero')continue;
   // Explicit null/zero are required: the existing delta codec updates current
   // keys, so omitting a field would keep the previous bubble on a client.
   row.emote001=null;row.emote001ReadyAt=0;
   const p=this.players.find(p=>p.id===row.id),slot=state?.slots.get(row.id);
   if(!p||!slot||this.result||time===null||row.visible===false||team&&!this.visible(team,p,result.vision))continue;
   row.emote001ReadyAt=Math.max(time,slot.readyAt)>time?slot.readyAt:0;
   if(p.alive&&!p.bot&&p.connected!==false&&slot.active&&slot.active.start<=time&&slot.active.end>time)row.emote001={...slot.active};
  }
  return result;
 };
 Object.defineProperty(P,'emote001Installed',{value:true});
 Object.defineProperty(P,'emote001Spec',{value:Object.freeze({duration,cooldown,ids:Object.freeze([0,1,2,3,4,5])})});
}

module.exports={installEmote001};
