/* THERESIS_AUDIO_20261024_BEGIN */
(function(){
 'use strict';
 const meta=__THERESIS_AUDIO_META__;
 // Share the existing combat AudioContext and its destination. The current
 // BGM volume switch is explicitly music-only; no new preference is invented.
 const S={buffers:new Map(),pending:new Map(),retryAt:new Map(),voices:new Set(),throttle:new Map(),attacks:new Map(),cursor:0,time:-Infinity,epoch:0,connection:'',engaged:false,preloadPromise:null,preloadReady:false,preloadNext:0,played:[],skipped:[],errors:[],resetReason:'initial'};
 const MAX_VOICES=8,MAX_SAME_CLIP=3,MAX_DELAY_MS=700,RETRY_MS=5000;
 const SCHEDULED=Object.keys(meta.clips).filter(k=>meta.clips[k].scheduled);
 const trace=(list,row)=>{list.push(row);if(list.length>160)list.shift();};
 const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)?{x:p.x,z:p.z}:null;
 const connection=()=>[LAN.token||'',LAN.room?.code||'',LAN.id||''].join('|');
 function dispose(v,stop=false){
  if(!S.voices.delete(v))return;
  if(stop)try{v.source.stop();}catch{}
  try{v.source.disconnect();}catch{}try{v.gain.disconnect();}catch{}
 }
 function reset(reason='manual',keepTimeline=false){
  S.epoch++;for(const v of [...S.voices])dispose(v,true);
  S.throttle.clear();S.attacks.clear();if(!keepTimeline){S.cursor=0;S.time=-Infinity;S.connection='';}S.engaged=false;S.resetReason=reason;
 }
 function load(key){
  const clip=meta.clips[key];if(!clip||!ensureAudio())return Promise.resolve(null);
  if(S.buffers.has(key))return Promise.resolve(S.buffers.get(key));
  if(performance.now()<(S.retryAt.get(key)||0))return Promise.resolve(null);
  if(!S.pending.has(key)){
   const promise=(async()=>{
    try{
     // Reuse mobile's serialized fetch/decode cache when it is installed.
     let buffer;if(typeof MOBILE_BOOT177!=='undefined'&&MOBILE_BOOT177&&typeof mobileDecodeAudio177==='function')buffer=await mobileDecodeAudio177(clip.url);
     else{const response=await fetch(clip.url);if(!response.ok)throw Error('Original audio fetch '+response.status);buffer=await audioCtx.decodeAudioData(await response.arrayBuffer());}
     if(buffer){S.buffers.set(key,buffer);S.retryAt.delete(key);}return buffer;
    }catch(error){S.retryAt.set(key,performance.now()+RETRY_MS);trace(S.errors,{key,message:String(error?.message||error)});return null;}
    finally{S.pending.delete(key);}
   })();S.pending.set(key,promise);
  }
  return S.pending.get(key);
 }
 function preload(){
  if(S.preloadReady)return Promise.resolve(true);if(S.preloadPromise)return S.preloadPromise;
  if(performance.now()<S.preloadNext)return Promise.resolve(false);S.preloadNext=performance.now()+RETRY_MS;
  S.preloadPromise=Promise.all(SCHEDULED.map(load)).then(buffers=>(S.preloadReady=buffers.every(Boolean))).finally(()=>{S.preloadPromise=null;});
  return S.preloadPromise;
 }
 function audible(row,units,at){
  if(document.hidden||!LAN.active||gameResult||!at)return null;
  // The server filters snapshot units by team vision. Never infer a hidden
  // enemy from its event position alone, and never require dead clones alive.
  const actor=units.get(row.from),own=row.from===LAN.id||row.owner===LAN.id;
  if(!own&&!actor)return null;
  const distance=Math.hypot(at.x-charX,at.z-charZ);if(distance>55)return null;
  return{own,distance,attenuation:Math.max(.12,1-distance/60)};
 }
 function request(key,e,units,at,tag,gap,volume,attackKey=null){
  if(!meta.clips[key]?.scheduled)return;
  const location=audible(e,units,at);if(!location){trace(S.skipped,{id:e.id,key,reason:'inaudible'});return;}
  const time=Number.isFinite(e.time)?e.time:S.time,prior=S.throttle.get(tag)??-Infinity;
  if(time-prior<gap){trace(S.skipped,{id:e.id,key,reason:'coalesced'});return;}
  S.throttle.set(tag,time);if(S.throttle.size>768)S.throttle.delete(S.throttle.keys().next().value);
  const epoch=S.epoch,requested=performance.now(),position={...at},deadline=attackKey?(key==='attackSwing'?120:180):MAX_DELAY_MS;S.engaged=true;
  const play=buffer=>{
   if(!buffer||epoch!==S.epoch||performance.now()-requested>deadline)return;
   // A decode must never resurrect a cancelled windup or a dead caster.
   if(attackKey){const a=S.attacks.get(attackKey),actor=(LAN.snapshot?.units||[]).find(u=>u.id===e.from);if(!a||a.cancelled||(!a.launched&&actor?.alive===false))return;}
   // Snapshot visibility can change while a lazy decode is pending.
   const current=new Map((LAN.snapshot?.units||[]).map(u=>[u.id,u]));
   const now=audible(e,current,position);if(!now||!audioCtx||audioCtx.state!=='running')return;
   const same=[...S.voices].filter(v=>v.key===key);
   if(same.length>=MAX_SAME_CLIP)dispose(same[0],true);
   if(S.voices.size>=MAX_VOICES){
    const older=[...S.voices].find(v=>!v.own)||[...S.voices][0];
    if(!now.own&&older?.own){trace(S.skipped,{id:e.id,key,reason:'concurrency'});return;}
    if(older)dispose(older,true);
   }
   const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();
   source.buffer=buffer;source.loop=false;source.playbackRate.value=1;
   gain.gain.value=volume*now.attenuation;source.connect(gain);gain.connect(audioCtx.destination);
   const voice={source,gain,key,own:now.own,attackKey};S.voices.add(voice);source.onended=()=>dispose(voice);
   source.start();trace(S.played,{id:e.id,key,from:e.from,owner:e.owner,phase:e.phase,time,renderClock:window.__THERESIS_CLIENT?.state?.().animation191?.clock??LAN.snapshot?.time,attack188Id:e.attack188Id??null,x:position.x,z:position.z,volume:gain.gain.value,rate:1,loop:false});
  };
  if(S.buffers.has(key))play(S.buffers.get(key));else load(key).then(play);
 }
 function attackKey(e){return e.from+':'+e.attack188Id;}
 function cancelAttack(key){const a=S.attacks.get(key);if(a)a.cancelled=true;for(const v of[...S.voices])if(v.attackKey===key&&v.key==='attackSwing')dispose(v,true);}
 function body(u){return u?.hero==='theresis'&&u.kind==='hero';}
 function swing(a,units){if(a.played||a.cancelled)return;a.played=true;request('attackSwing',a.event,units,point(units.get(a.event.from)),a.key+':swing',.01,.36,a.key);}
 function attackFrame(){
  const snap=LAN.snapshot;if(!snap||!LAN.active||document.hidden)return;
  const units=new Map((snap.units||[]).map(u=>[u.id,u]));
  // Exactly the clock that drives Attack's native 3.0..3.233333 main cut.
  const rendered=window.__THERESIS_CLIENT?.state?.().animation191?.clock;
  const now=Number.isFinite(rendered)?rendered:snap.time;
  for(const[key,a]of S.attacks){const u=units.get(a.event.from);if(!a.launched&&(!u||u.alive===false||u.attack188?.id===a.event.attack188Id&&String(u.attack188.phase).includes('cancel')))cancelAttack(key);if(!a.cancelled&&now>=a.swingAt&&now<=a.launchAt+.12)swing(a,units);if(now-a.launchAt>2)S.attacks.delete(key);}
 }
 function observe(snap){
  if(!snap||!Array.isArray(snap.units))return;
  const identity=connection();if(snap.time<S.time||S.connection&&S.connection!==identity)reset('match-change');
  S.connection=identity;S.time=snap.time;
  if(snap.winner||!LAN.active||document.hidden){if(S.engaged)reset(snap.winner?'match-end':'inactive',true);return;}
  const units=new Map(snap.units.map(u=>[u.id,u]));
  if(!S.preloadReady&&audioCtx?.state==='running'&&snap.units.some(u=>u.hero==='theresis'))preload();
  // Cancellation wins over an earlier windup included in the same packet.
  for(const e of snap.events||[])if(e.type==='attackCancel188'&&e.id>S.cursor)cancelAttack(attackKey(e));
  for(const e of snap.events||[]){
   if(!Number.isFinite(e.id)||e.id<=S.cursor)continue;S.cursor=e.id;
   if(Number.isFinite(e.time)&&(snap.time-e.time>.7||e.time-snap.time>.1))continue;
   const actor=units.get(e.from),owner=e.owner||e.from;
   if(e.type==='attackWindup188'&&body(actor)&&e.attack188Id!=null){
    const key=attackKey(e),cancelled=(snap.events||[]).some(c=>c.type==='attackCancel188'&&c.from===e.from&&c.attack188Id===e.attack188Id),launchAt=Number(e.launchAt),windup=Number(e.windup188);
    if(!Number.isFinite(launchAt)||!Number.isFinite(windup))continue;
    S.attacks.set(key,{key,event:e,launchAt,swingAt:launchAt-windup*.55,cancelled,launched:false,played:false});
   }else if(e.type==='attackCancel188')cancelAttack(attackKey(e));
   else if(body(actor)&&e.attack188Id!=null&&e.attackLaunched188&&(e.type==='attack'||e.type==='hit'&&e.slot==null&&e.n>0)){
    const key=attackKey(e);let a=S.attacks.get(key);
    if(!a){a={key,event:e,launchAt:e.launchAt188??e.time,swingAt:e.time,cancelled:false,launched:true,played:false};S.attacks.set(key,a);}
    a.launched=true;if(a.cancelled)continue;swing(a,units);
    // A launch/float alone is not contact. Only the real basic damage event
    // can produce impact; split damage and packet retries coalesce by attack.
    if(e.type==='hit'&&e.slot==null&&e.n>0)request('attackHit',e,units,point(e)||point(units.get(e.to)),key+':hit',.08,.31,key);
   }else if(e.type==='theresisQ'&&e.phase==='hit'){
    const clone=!!e.clone||actor?.kind==='theresisClone',key=clone?'shadeHit':'qHit';
    const at=point(e)||point(units.get(e.to));
    // Three synchronized shades share a castId. Coalesce their contact layer,
    // while preserving the distinct body projectile timbre at a bounded gain.
    request(key,e,units,at,owner+':'+e.castId+':'+key,.07,clone?.19:.28);
   }else if(e.type==='theresisE'){
    const at=point(e)||point(e.fromPoint)||point(actor);
    if(e.phase==='orbLaunch')request('orbLaunch',e,units,at,owner+':orbLaunch:'+e.orbId,.01,.43);
    else if(e.phase==='orbHit')request('orbHit',e,units,at,owner+':orbHit:'+e.orbId,.01,.28);
    else if(e.phase==='orbEnd'&&e.reason==='range')request('orbReach',e,units,at,owner+':orbReach:'+e.orbId,.01,.28);
   }else if(e.type==='theresisR'){
    const at=point(e)||point(units.get(e.cloneId))||point(actor);
    if(e.phase==='cloneSpawn')request('shadeBorn',e,units,at,owner+':born:'+e.group,.08,.34);
    else if(e.phase==='cloneEnd'&&e.reason==='defeated')request('shadeDead',e,units,at,owner+':dead:'+e.group,.08,.28);
   }
  }
  attackFrame();
 }
 const sync=lanSync;lanSync=function(snap){const result=sync.apply(this,arguments);observe(snap);return result;};
 const start=lanStartView;lanStartView=function(){reset('start');return start.apply(this,arguments);};
 const select=selectHero;selectHero=function(){reset('select');return select.apply(this,arguments);};
 const clear=combatClear;combatClear=function(){reset('combat-clear',true);return clear.apply(this,arguments);};
 const frame=lanFrame;lanFrame=function(dt,now){
  if(S.engaged&&(!LAN.active||gameResult||document.hidden||now-LAN.lastRx>2500))reset('frame-exit',true);
  const result=frame.apply(this,arguments);attackFrame();return result;
 };
 // Only the legacy demo route can still fall back to Ulpian's generic clips.
 // Match hit events/float numbers and other heroes/summoner sounds stay intact.
 const sfx=playSfx;playSfx=function(key){if(hero?.key==='theresis'&&['attack','q','w','e'].includes(key))return;return sfx.apply(this,arguments);};
 const cast=playCastSfx;playCastSfx=function(){if(hero?.key==='theresis')return;return cast.apply(this,arguments);};
 const unlock=()=>{if(LAN.snapshot?.units?.some(u=>u.hero==='theresis')||hero?.key==='theresis')preload();};
 document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset('hidden',true);});
 window.addEventListener('pagehide',()=>reset('pagehide',true));
 window.__THERESIS_AUDIO={
  status:()=>({version:193,loaded:[...S.buffers.keys()],pending:[...S.pending.keys()],preloadReady:S.preloadReady,voices:S.voices.size,attacks:S.attacks.size,epoch:S.epoch,lastEvent:S.cursor,resetReason:S.resetReason,played:S.played.slice(),skipped:S.skipped.slice(),errors:S.errors.slice(),unavailable:meta.unavailable,limits:{voices:MAX_VOICES,sameClip:MAX_SAME_CLIP,lateMs:MAX_DELAY_MS,retryMs:RETRY_MS}}),
  preload,reset
 };
})();
/* THERESIS_AUDIO_20261024_END */
