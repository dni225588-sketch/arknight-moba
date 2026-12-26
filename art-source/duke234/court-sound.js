 // BOSS-234-08. The attachment's info.json maps BloodFog and BloodFountain
 // to the same windup and separate releases. E uses the fountain release for
 // conversion. R, possession, return and ordinary hit feedback stay procedural.
 const courtCues234={
  attack:[['e_atk_bldmnrch',.82,0]],
  q:[['e_atk_bldmnrchmgc',.115,0],['e_atk_bldmnrchfgrls',.115,.24]],
  e:[['e_atk_bldmnrchmgc',.095,0],['e_atk_bldmnrchsarls',.15,.18]],
  amber:[['e_atk_bldcyst',.14,0]],
  spawn:[['e_atk_bldwrmbr',.12,0]]
 };
 const courtBank234=new Map(),courtLoading234=new Map(),courtRetry234=new Map();
 const courtKeys234=[...new Set(Object.values(courtCues234).flat().map(row=>row[0]))];
 const courtLog234={played:{},fallback:{},last:[],stalled:0};
 // If an audio sink stops advancing mid-cue, onended never arrives. Retire
 // stale voices instead of letting them queue up and play on device recovery.
 function trackCourtVoice234(src,node,action,delay=0){
  const stamp=audioAt[action],duration=src.buffer.duration+delay;
  const dispose=()=>{
   clearTimeout(deadline);src.onended=null;sources.delete(src);
   src.disconnect();node.disconnect();
  };
  const deadline=setTimeout(()=>{
   if(src.context.currentTime-stamp<duration){
    courtLog234.stalled++;
    if(audioAt[action]===stamp)delete audioAt[action];
   }
   try{src.stop()}catch{}
   dispose();
  },Math.ceil(1000*(duration+1.25)));
  sources.add(src);src.onended=dispose;
 }
 function courtSoundStatus234(){
  return {stalled:courtLog234.stalled,ready:[...courtBank234.keys()],pending:courtLoading234.size,failed:[...courtRetry234.keys()],
   played:{...courtLog234.played},fallback:{...courtLog234.fallback},last:courtLog234.last.slice()};
 }
 function resetCourtSound234(){
  // The enclosing reset stops the shared source set, including scheduled
  // releases. Pending fetches can populate the cache but never trigger audio.
  courtLog234.stalled=0;courtLog234.played={};courtLog234.fallback={};courtLog234.last.length=0;
  for(const key of Object.keys(audioAt))delete audioAt[key];
 }
 function warmCourtSound234(){
  const ctx=audioCtx;
  if(!ctx||ctx.state==='closed'||!files.sfx)return;
  for(const key of courtKeys234){
   const url=files.sfx[key];
   if(!url||courtBank234.has(key)||courtLoading234.has(key)||Date.now()<(courtRetry234.get(key)||0))continue;
   const pending=fetch(url).then(r=>{
    if(!r.ok)throw new Error('SFX '+r.status);
    return r.arrayBuffer();
   }).then(data=>ctx.decodeAudioData(data)).then(buf=>{
    courtBank234.set(key,buf);courtRetry234.delete(key);
   }).catch(()=>courtRetry234.set(key,Date.now()+5000)).finally(()=>courtLoading234.delete(key));
   courtLoading234.set(key,pending);
  }
 }
 function playCourtSound234(action,e){
  const cues=courtCues234[action],ctx=audioCtx;
  if(!cues)return false;
  if(!ctx||ctx.state!=='running'||window.document?.hidden)return true;
  const birth=action==='spawn'||action==='amber';
  const range=Math.hypot((birth?e.tx:e.x)-charX,(birth?e.tz:e.z)-charZ);
  const now=ctx.currentTime;
  // A single E may convert six summons in one snapshot. Play one birth.
  if(!(range<=55)||now-(audioAt[action]??-1)<(birth?.15:.06))return true;
  if(!cues.every(([key])=>courtBank234.has(key))){
   warmCourtSound234();
   courtLog234.fallback[action]=(courtLog234.fallback[action]||0)+1;
   return false;
  }
  // Keep headroom for R and its on-hit feedback even in crowded waves.
  if(sources.size+cues.length>8)return true;
  audioAt[action]=now;
  for(const [clip,level,delay] of cues){
   const src=ctx.createBufferSource(),node=ctx.createGain();
   const gain=level*(1-range/65);
   src.buffer=courtBank234.get(clip);node.gain.value=gain;
   src.connect(node);node.connect(ctx.destination);
   trackCourtVoice234(src,node,action,delay);
   src.start(now+delay);sounds++;
   courtLog234.last.push({action,clip,delay,duration:src.buffer.duration,gain});
   if(courtLog234.last.length>24)courtLog234.last.shift();
  }
  courtLog234.played[action]=(courtLog234.played[action]||0)+1;
  return true;
 }
 // Suppress the generic demo SFX only while playing the Duke. LAN combat
 // dispatches its own event, including the synthesized fallback on cold load.
 if(typeof playSfx==='function'&&typeof playCastSfx==='function'){
  const oldSfx=playSfx,oldCast=playCastSfx;
  playSfx=function(k){
   if(LAN.active&&hero?.key==='duke234'&&['attack','q','w','e','r'].includes(k))return;
   return oldSfx.apply(this,arguments);
  };
  playCastSfx=function(){
   if(LAN.active&&hero?.key==='duke234')return;
   return oldCast.apply(this,arguments);
  };
 }
