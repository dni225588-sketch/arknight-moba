/* THERESIS_AUDIO_20261024_BEGIN */
(function(){
 'use strict';
 const meta=__THERESIS_AUDIO_META__;
 // Share the existing combat AudioContext and its destination. The current
 // BGM volume switch is explicitly music-only; no new preference is invented.
 const S={buffers:new Map(),pending:new Map(),retryAt:new Map(),voices:new Set(),throttle:new Map(),cursor:0,time:-Infinity,epoch:0,connection:'',engaged:false,preloadPromise:null,preloadReady:false,preloadNext:0,played:[],skipped:[],errors:[],resetReason:'initial'};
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
  S.throttle.clear();if(!keepTimeline){S.cursor=0;S.time=-Infinity;S.connection='';}S.engaged=false;S.resetReason=reason;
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
 function request(key,e,units,at,tag,gap,volume){
  if(!meta.clips[key]?.scheduled)return;
  const location=audible(e,units,at);if(!location){trace(S.skipped,{id:e.id,key,reason:'inaudible'});return;}
  const time=Number.isFinite(e.time)?e.time:S.time,prior=S.throttle.get(tag)??-Infinity;
  if(time-prior<gap){trace(S.skipped,{id:e.id,key,reason:'coalesced'});return;}
  S.throttle.set(tag,time);if(S.throttle.size>768)S.throttle.delete(S.throttle.keys().next().value);
  const epoch=S.epoch,requested=performance.now(),position={...at};S.engaged=true;
  const play=buffer=>{
   if(!buffer||epoch!==S.epoch||performance.now()-requested>MAX_DELAY_MS)return;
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
   const voice={source,gain,key,own:now.own};S.voices.add(voice);source.onended=()=>dispose(voice);
   source.start();trace(S.played,{id:e.id,key,from:e.from,owner:e.owner,phase:e.phase,time,x:position.x,z:position.z,volume:gain.gain.value,rate:1,loop:false});
  };
  if(S.buffers.has(key))play(S.buffers.get(key));else load(key).then(play);
 }
 function observe(snap){
  if(!snap||!Array.isArray(snap.units))return;
  const identity=connection();if(snap.time<S.time||S.connection&&S.connection!==identity)reset('match-change');
  S.connection=identity;S.time=snap.time;
  if(snap.winner||!LAN.active||document.hidden){if(S.engaged)reset(snap.winner?'match-end':'inactive',true);return;}
  const units=new Map(snap.units.map(u=>[u.id,u]));
  if(!S.preloadReady&&audioCtx?.state==='running'&&snap.units.some(u=>u.hero==='theresis'))preload();
  for(const e of snap.events||[]){
   if(!Number.isFinite(e.id)||e.id<=S.cursor)continue;S.cursor=e.id;
   if(Number.isFinite(e.time)&&(snap.time-e.time>.7||e.time-snap.time>.1))continue;
   const actor=units.get(e.from),owner=e.owner||e.from;
   if(e.type==='theresisQ'&&e.phase==='hit'){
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
 }
 const sync=lanSync;lanSync=function(snap){const result=sync.apply(this,arguments);observe(snap);return result;};
 const start=lanStartView;lanStartView=function(){reset('start');return start.apply(this,arguments);};
 const select=selectHero;selectHero=function(){reset('select');return select.apply(this,arguments);};
 const clear=combatClear;combatClear=function(){reset('combat-clear',true);return clear.apply(this,arguments);};
 const frame=lanFrame;lanFrame=function(dt,now){
  if(S.engaged&&(!LAN.active||gameResult||document.hidden||now-LAN.lastRx>2500))reset('frame-exit',true);
  return frame.apply(this,arguments);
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
  status:()=>({version:1,loaded:[...S.buffers.keys()],pending:[...S.pending.keys()],preloadReady:S.preloadReady,voices:S.voices.size,epoch:S.epoch,lastEvent:S.cursor,resetReason:S.resetReason,played:S.played.slice(),skipped:S.skipped.slice(),errors:S.errors.slice(),unavailable:meta.unavailable,limits:{voices:MAX_VOICES,sameClip:MAX_SAME_CLIP,lateMs:MAX_DELAY_MS,retryMs:RETRY_MS}}),
  preload,reset
 };
})();
/* THERESIS_AUDIO_20261024_END */
