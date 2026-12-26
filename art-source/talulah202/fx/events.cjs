'use strict';
// Isolated integration prototype. Input MUST be the server-filtered snapshot for
// the current viewer. No access to unfiltered match state or gameplay mutation.
const defaultSpec = require('../spec.json');
const textures = Object.freeze({
  q: ['fire_29', 'star_21'], w: ['fire_29', 'star_56'],
  e: ['trail_05', 'star_56'], r: ['fire_29', 'smoke_26']
});
const finite = Number.isFinite;
const point = p => p && finite(p.x) && finite(p.z);
function direction(x,z) { const n=Math.hypot(x,z); return finite(n)&&n>1e-6 ? {x:x/n,z:z/n}:null; }
function boundary(origin,dir,map) {
  const hx=map?.halfX??map?.half, hz=map?.halfZ??map?.half;
  if (!point(origin)||!dir||!finite(hx)||!finite(hz)||hx<=0||hz<=0||Math.abs(origin.x)>hx||Math.abs(origin.z)>hz) return null;
  const a=[];if(Math.abs(dir.x)>1e-8)a.push(((dir.x>0?hx:-hx)-origin.x)/dir.x);if(Math.abs(dir.z)>1e-8)a.push(((dir.z>0?hz:-hz)-origin.z)/dir.z);
  return Math.max(0,Math.min(...a.filter(n=>n>=0)));
}
function createTalulahFx202({adapter,map,spec=defaultSpec,maxActive=48,maxSeen=2048}) {
  if(!adapter||typeof adapter.create!=='function'||typeof adapter.update!=='function'||typeof adapter.destroy!=='function')throw Error('FX adapter must implement create/update/destroy');
  if(!Number.isInteger(maxActive)||maxActive<1||maxActive>256)throw Error('invalid FX budget');
  if(!Number.isInteger(maxSeen)||maxSeen<1||maxSeen>16384)throw Error('invalid deduplication budget');
  const bounds={halfX:map?.halfX??map?.half,halfZ:map?.halfZ??map?.half};
  const rainGeometry=(origin,dir,source={})=>{const cap=Number(spec.r.length)||48,length=finite(source.length)&&source.length>0?Math.min(cap,source.length):cap;return{origin,dir,length,width:spec.r.width,columns:Number.isInteger(source.columns)&&source.columns===(Number(spec.r.columns)||7)?source.columns:(Number(spec.r.columns)||7),columnSlots:Number.isInteger(source.columnSlots)&&source.columnSlots===(Number(spec.r.columnSlots)||13)?source.columnSlots:(Number(spec.r.columnSlots)||13),bounds};};
  const live=new Map(),seen=new Map(),dash=new Map();let serial=0,lastTime=-Infinity,disposed=false;
  const destroy=id=>{const e=live.get(id);if(e){live.delete(id);adapter.destroy(e.handle);}};
  function spawn(type,geometry,now,duration,owner,key) {
    const sourceDuration=adapter.durationFor?.(type);if(finite(sourceDuration)&&sourceDuration>duration)duration=sourceDuration;
    if(!(duration>0)||!finite(now)||now+duration<=lastTime)return;
    if(key&&live.has(key))return;
    while(live.size>=maxActive){const values=[...live],expired=values.find(([,e])=>e.expires<=now),transient=values.find(([,e])=>['basicImpact','qImpact','wImpact','rImpact','basicBlade','qBlade','eTrail'].includes(e.type)),other=values.find(([,e])=>!['rWave','wShield'].includes(e.type));destroy((expired||transient||other||values[0])[0]);}
    const id=key||`fx-${++serial}`, data={type,geometry,textures:textures[type[0]]||[],owner,created:now,expires:now+duration};
    const handle=adapter.create(data);if(handle==null)return;
    live.set(id,{...data,handle});
  }
  function markSeen(id){if(id==null)return false;const k=String(id);if(seen.has(k))return false;seen.set(k,true);while(seen.size>maxSeen)seen.delete(seen.keys().next().value);return true;}
  function clear(){for(const k of [...live.keys()])destroy(k);seen.clear();dash.clear();lastTime=-Infinity;}
  function frame(snapshot){
    if(disposed)throw Error('FX controller disposed');
    const now=Number(snapshot?.time);if(!finite(now))throw Error('snapshot.time required, in server seconds');
    if(now<lastTime)clear();lastTime=now;
    const units=new Map((snapshot.units||[]).filter(u=>point(u)&&u.visible!==false).map(u=>[String(u.id),u]));
    const events=Array.isArray(snapshot.events)?snapshot.events:[];
    const qAttacks=new Set(events.filter(e=>e.type==='talulah202'&&e.phase==='qHit'&&e.attack188Id!=null).map(e=>`${e.from}:${e.attack188Id}`));
    // A hit has to contain its authoritative impact coordinates. A target's
    // current position or the Q caster position is not a reliable substitute.
    const orderedEvents=events.slice().sort((a,b)=>(Number(a.time)||now)-(Number(b.time)||now)||Number(!(a.type==='attack'&&a.attackLaunched188))-Number(!(b.type==='attack'&&b.attackLaunched188)));
    for(let i=0;i<orderedEvents.length;i++){
      const e=orderedEvents[i];
      if(e.hero==='talulah'&&e.attackLaunched188&&e.to!=null){
        const caster=units.get(String(e.from)),victim=units.get(String(e.to));
        const empowered=qAttacks.has(`${e.from}:${e.attack188Id}`);
        if(e.type==='attack'&&caster&&victim&&point(e)&&markSeen(e.id)){const dir=direction(e.x-caster.x,e.z-caster.z);if(dir)spawn(empowered?'qBlade':'basicBlade',{origin:{x:caster.x,z:caster.z},dir},finite(e.time)?Math.min(e.time,now):now,empowered?.32:.24,e.from);continue;}
        if(e.type==='hit'&&e.slot==null&&caster&&victim&&point(e)&&(Number(e.n)>0||Number(e.absorbed171)>0)&&markSeen(e.id)){if(!empowered)spawn('basicImpact',{origin:{x:e.x,z:e.z}},finite(e.time)?Math.min(e.time,now):now,.32,e.from);continue;}
      }
      if(e.type==='hit'&&e.hero==='talulah'&&(e.slot===1||e.slot===2)){if(!markSeen(e.id))continue;if(e.slot===1){const caster=units.get(String(e.from)),victim=units.get(String(e.to));if(caster&&victim&&point(e)&&(Number(e.n)>0||Number(e.absorbed171)>0))spawn('wImpact',{origin:{x:e.x,z:e.z}},finite(e.time)?Math.min(e.time,now):now,.55,e.from);}continue;}
      if(e.type!=='talulah202'||!markSeen(e.id))continue;
      const caster=units.get(String(e.from));if(!caster)continue;const when=finite(e.time)?Math.min(e.time,now):now;
      const origin=point(e)?{x:e.x,z:e.z}:null;
      // Use the actual Q impact captured by the authoritative server. The
      // orange arc is recomposed from the operator S1 prefab's own textures.
      if(e.phase==='qHit'&&finite(e.impactX)&&finite(e.impactZ)){
        const victim=units.get(String(e.to));if(victim){const target={x:e.impactX,z:e.impactZ};spawn('qImpact',{origin:target},when,.42,e.from);}
      } else if(e.phase==='rImpact'){
        const victim=units.get(String(e.to)),dir=direction(e.dirX,e.dirZ),rainOrigin={x:e.ox,z:e.oz};
        if(victim&&finite(e.impactX)&&finite(e.impactZ)&&finite(e.radius)&&Math.abs(e.radius-spec.r.impactRadius)<1e-7&&dir&&point(rainOrigin)&&e.width===spec.r.width&&e.length===spec.r.length)spawn('rImpact',{origin:{x:e.impactX,z:e.impactZ},radius:e.radius,wave:e.wave,column:e.column,slot:e.slot,area:rainGeometry(rainOrigin,dir,e)},when,.55,e.from);
      } else if(e.phase==='shield'){
        const target=units.get(String(e.to));if(target&&target.alive!==false)spawn('wShield',{target:String(e.to),origin:{x:target.x,z:target.z}},when,Math.min(Math.max(Number(e.duration)||0,0),5),e.from,`shield:${e.from}:${e.to}:${e.kind}`);
      } else if(e.phase==='wSlash'&&origin){const dir=direction(e.dirX,e.dirZ);if(dir)spawn('wBlade',{origin,dir,radius:spec.w.coneRange,angle:spec.w.coneAngle},when,.48,e.from);}
      else if(e.phase==='extraStart'&&origin)dash.set(String(e.from),{seq:e.seq,last:{x:caster.x,z:caster.z}});
      else if(e.phase==='extraEnd'){const d=dash.get(String(e.from));if(d&&d.seq===e.seq){const p={x:caster.x,z:caster.z};if(Math.hypot(p.x-d.last.x,p.z-d.last.z)>.01)spawn('eTrail',{from:d.last,to:p},now,.3,e.from);dash.delete(String(e.from));}}
      else if(e.phase==='rChannel'&&origin){const dir=direction(e.dirX,e.dirZ);if(dir)spawn('rChannel',rainGeometry(origin,dir,e),when,Math.min(Number(e.duration)||0,spec.r.channel),e.from,`channel:${e.from}`);}
      else if(e.phase==='rCancel'||e.phase==='rRelease')destroy(`channel:${e.from}`);
      else if(e.phase==='rEnd'){destroy(`channel:${e.from}`);for(const [id,fx]of live)if(fx.type==='rWave'&&fx.owner===e.from)destroy(id);}
      else if(e.phase==='rainWave'){
        const origin={x:e.ox,z:e.oz},dir=direction(e.dirX,e.dirZ),geometry=dir&&point(origin)?rainGeometry(origin,dir,e):null,length=geometry?.length;
        if(geometry&&finite(e.born)&&e.width===spec.r.width&&e.speed===spec.r.speed&&now>=e.born&&now<e.born+length/e.speed)
          spawn('rWave',{...geometry,speed:e.speed,born:e.born},now,e.born+length/e.speed-now,e.from,`wave:${e.from}:${e.life}:${e.born}`);
      }
    }
    // Rebuild only authoritative visible shield layers; absence removes them.
    // snapshot.time may be delayed spectator time; never consult wall clock.
    const shieldKeys=new Set();
    for(const u of units.values())for(const v of u.talulahShieldLayers202||[]){
      const owner=units.get(String(v.owner));if(!owner||owner.alive===false||u.alive===false||!['w','e'].includes(v.kind)||!finite(v.remaining)||v.remaining<=0||!finite(v.value)||v.value<=0)continue;
      const key=`shield:${v.owner}:${u.id}:${v.kind}`;shieldKeys.add(key);
      const remain=Math.min(v.remaining,5),item=live.get(key);
      if(item)item.expires=now+remain;else spawn('wShield',{target:String(u.id),origin:{x:u.x,z:u.z}},now,remain,v.owner,key);
    }
    for(const [id,e] of live)if(e.type==='wShield'&&!shieldKeys.has(id))destroy(id);
    // Burn is a server-aggregated status on an already-visible unit. It carries
    // no caster ID, so reconnecting or watching through fog cannot reveal one.
    const burnKeys=new Set();
    for(const u of units.values()){
      const b=u.talulahBurn202;if(u.alive===false||!b||!finite(b.remaining)||b.remaining<=0||!finite(b.stacks)||b.stacks<1)continue;
      const key=`burn:${u.id}`;burnKeys.add(key);const remain=Math.min(b.remaining,spec.extra.burnDuration),item=live.get(key);
      if(item)item.expires=now+remain;else spawn('burnAura',{target:String(u.id),origin:{x:u.x,z:u.z}},now,remain,u.id,key);
    }
    for(const [id,e] of live)if(e.type==='burnAura'&&!burnKeys.has(id))destroy(id);
    // Restore long-lived effects after reconnect from viewer-filtered rows.
    for(const u of units.values()){
      const s=u.talulah202;if(!s)continue;const id=String(u.id);
      if(s.dash&&!dash.has(id))dash.set(id,{seq:s.dash.seq,last:{x:u.x,z:u.z}});
      if(!s.dash)dash.delete(id);
      const c=s.channel,cd=c&&direction(c.dir?.x,c.dir?.z),cg=c&&cd&&point(c.origin)?rainGeometry(c.origin,cd,c):null;
      if(cg&&finite(c.end)&&c.end>now)spawn('rChannel',cg,now,c.end-now,u.id,`channel:${u.id}`);
      else destroy(`channel:${u.id}`);
      const r=s.rain,rd=r&&direction(r.dir?.x,r.dir?.z),rg=r&&rd&&point(r.origin)?rainGeometry(r.origin,rd,r):null,rl=rg?.length;
      if(rg&&r.width===spec.r.width&&r.speed===spec.r.speed)for(const wave of r.active||[])if(finite(wave.born)&&wave.born<=now&&now<wave.born+rl/r.speed)spawn('rWave',{...rg,speed:r.speed,born:wave.born},now,wave.born+rl/r.speed-now,u.id,`wave:${u.id}:${r.life}:${wave.born}`);
    }
    // Render trail segments only between already-observed positions. Never move
    // the entity, use the hidden target or predict through collision.
    for(const [id,d] of dash){const u=units.get(id);if(!u||u.alive===false){dash.delete(id);continue;}const p={x:u.x,z:u.z};if(Math.hypot(p.x-d.last.x,p.z-d.last.z)>0.01)spawn('eTrail',{from:d.last,to:p},now,.3,id);d.last=p;}
    for(const [id,e]of live){const owner=units.get(String(e.owner));if(now>=e.expires||!owner||owner.alive===false){destroy(id);continue;}if(e.type==='wShield'||e.type==='burnAura'){const u=units.get(e.geometry.target);if(!u||u.alive===false){destroy(id);continue;}e.geometry.origin={x:u.x,z:u.z};}if(e.type==='rWave')e.geometry.distance=Math.min(e.geometry.length,Math.max(0,(now-e.geometry.born)*e.geometry.speed));adapter.update(e.handle,{...e,age:now-e.created});}
    return {active:live.size,seen:seen.size,dashes:dash.size};
  }
  return {frame,clear,dispose(){if(!disposed){clear();disposed=true;}},stats:()=>({active:live.size,seen:seen.size,dashes:dash.size})};
}
module.exports={createTalulahFx202,boundary,textures};
