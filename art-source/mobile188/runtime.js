/* MOBILE_CONTROLS188_BEGIN */
// Input owns a pointer, not the whole touchscreen. Combat timing stays in CORE23.
function mobileResize188() {
 const next={portrait:innerHeight>innerWidth,width:innerWidth,height:innerHeight},old=window.__mobileViewport188;
 window.__mobileViewport188=next;
 if(old&&old.portrait!==next.portrait)mobileReset149o();
 // Address-bar / keyboard height changes are layout changes, not a finger-up.
 document.documentElement.style.setProperty('--m-vh188',Math.round(window.visualViewport?.height||innerHeight)+'px');
}
window.__mobileResize188=mobileResize188;
const mobileResetBase188=mobileReset149o;
mobileReset149o=function(send=true){
 for(const el of document.querySelectorAll('#mobileControls149o [data-pointer-owner188]'))el.__mobilePointerBinding188?.cancel();
 return mobileResetBase188.apply(this,arguments);
};
// MOBILE1511 used to immobilise the joystick and send move(0,0) on every attack.
// A movement command now reaches the authority normally, including during windup.
const mobileMoveBase188=lolMoveDir21;
lolMoveDir21=function(){
 if(!MOBILE149O.enabled)return mobileMoveBase188.apply(this,arguments);
 if(!mobilePlayable149o())return{x:0,z:0};
 return mobileWorldVector149o(MOBILE149O.vector.x,MOBILE149O.vector.y,cameraBasis());
};
const mobileAttackBase188=mobileAttack149o;
mobileAttack149o=function(){
 if(!MOBILE149O.enabled)return mobileAttackBase188.apply(this,arguments);
 if(!mobilePlayable149o())return;
 const me=mobileMe149o(),p=mobileDefaultPoint149o((me.range||ATTACK_RANGE)+1,true);
 mobileMouse149o(p);lanCmd({type:'attack',p});
};
mobileResize188();
window.visualViewport?.addEventListener('resize',mobileResize188);

// Observe authoritative stages without consuming or changing original attack
// events. Their projectile, hit effect, sound and damage handlers still run.
const WALK_CLIENT188={poses:new Map(),windups:0,launchesSkipped:0,cancelled:0};
function walkClearPose188(id){
 const pose=WALK_CLIENT188.poses.get(id),hold=ATTACK_ANIMATION149X.holds.get(id);
 WALK_CLIENT188.poses.delete(id);
 if(pose&&hold?.attack188Id===pose.attackId)ATTACK_ANIMATION149X.holds.delete(id);
}
function walkPose188(u,event){
 if(!u?.alive||attackBlocked149x(u))return;
 let clip=attackClip149x(u);
 if(u.hero==='surtr'&&u.surtr170?.rRemaining>0){
  const v=u.id===LAN.id?battle:LAN.views.get(u.id),a=(v?.data||v?.skeleton?.data)?.findAnimation('Skill_3_Loop');
  if(a)clip={v,a};
 }
 if(!clip?.v?.state)return;
 const {v,a}=clip,now=Number(LAN.snapshot?.time)||0,windup=Math.max(.01,Number(event.windup188)||.2);
 const start=Number(event.launchAt)-windup,launch=Number(event.launchAt),end=Number(event.endAt);
 if(!Number.isFinite(start)||!Number.isFinite(end)||now>=end)return;
 const marker=a.timelines?.filter(t=>t.events).flatMap(t=>t.events).find(e=>e.data?.name==='OnAttack')?.time;
 const point=marker>0&&marker<a.duration?marker:Math.max(.01,a.duration*.35);
 // The new authoritative attack supersedes an older attack-only pose. These
 // maps never contain skill clips; cancellation below only clears our own id.
 if(typeof DIONYSUS_ATTACK156!=='undefined')DIONYSUS_ATTACK156.poses.delete(u.id);
 if(typeof SURTR_RECOVERY171!=='undefined')SURTR_RECOVERY171.poses.delete(u.id);
 const entry=v.state.setAnimation(0,a.name,false);entry.mixDuration=.04;
 const pose={attackId:event.attack188Id,event:event.id,start,launch,end,entry,v,a,point};
 WALK_CLIENT188.poses.set(u.id,pose);walkPoseTime188(pose,now);
 ATTACK_ANIMATION149X.holds.set(u.id,{until:NATIVE10.clock+Math.max(0,end-now),event:event.id,animation:a.name,duration:end-now,attack188Id:event.attack188Id});
 if(u.id===LAN.id)mode='attack';else{v.mode='attack';v.useWalk=false;}
 WALK_CLIENT188.windups++;
}
function walkPoseTime188(pose,now){
 const recovering=now>=pose.launch,span=recovering?pose.end-pose.launch:pose.launch-pose.start;
 const rate=(recovering?pose.a.duration-pose.point:pose.point)/Math.max(.01,span);
 pose.entry.timeScale=rate;
 pose.entry.trackTime=Math.max(0,Math.min(pose.a.duration-1e-6,recovering?pose.point+(now-pose.launch)*rate:(now-pose.start)*rate));
}
const attackStartBase188=attackStart149x;
attackStart149x=function(u,event){
 const pose=WALK_CLIENT188.poses.get(u?.id);
 if(event?.attackLaunched188&&(pose?.attackId===event.attack188Id||event.attack188Id!=null&&u?.attack188?.id!=null&&u.attack188.id!==event.attack188Id||u?.anim==='move'||u?.attack188?.phase==='cancelled')){
  WALK_CLIENT188.launchesSkipped++;return;
 }
 return attackStartBase188.apply(this,arguments);
};
const walkSyncBase188=lanSync;
lanSync=function(snap){
 const fresh=(snap.events||[]).filter(e=>e.id>LAN.lastEvent),windups=fresh.filter(e=>e.type==='attackWindup188');
 // A delayed packet can cancel and restart more than once. Process its ordered
 // transitions before old launch hooks, then play only the snapshot's latest id.
 for(const e of fresh){
  if(e.type==='attackWindup188'){
   const p=WALK_CLIENT188.poses.get(e.from);
   if(p?.attackId!==e.attack188Id){walkClearPose188(e.from);WALK_CLIENT188.poses.set(e.from,{attackId:e.attack188Id,pending:true});}
  }else if(e.type==='attackCancel188'){
   const p=WALK_CLIENT188.poses.get(e.from);if(p?.attackId===e.attack188Id){walkClearPose188(e.from);WALK_CLIENT188.cancelled++;}
  }else if(e.type==='skill'){
   // The existing synchronizer installs this skill's native clip. A windup
   // earlier in the same packet must not overwrite it after that returns.
   walkClearPose188(e.from);
  }
 }
 for(const u of snap.units||[]){
  const p=WALK_CLIENT188.poses.get(u.id);
  if(p&&(!u.alive||u.anim==='move'||u.attack188?.phase==='cancelled'||u.attack188?.id!=null&&u.attack188.id!==p.attackId))walkClearPose188(u.id);
 }
 const result=walkSyncBase188.apply(this,arguments);
 for(const e of windups){
  const u=snap.units.find(u=>u.id===e.from),p=WALK_CLIENT188.poses.get(e.from);
  if(p?.pending&&p.attackId===e.attack188Id&&u?.attack188?.id===e.attack188Id&&u.attack188.phase!=='cancelled'&&u.anim!=='move')walkPose188(u,e);
 }
 const live=new Set((snap.units||[]).map(u=>u.id));
 for(const [id,p]of WALK_CLIENT188.poses){
  const u=snap.units.find(u=>u.id===id);
  if(!live.has(id)||!u?.alive||u.anim==='move'||!p.pending&&(Number(snap.time)>=p.end||p.v.state.getCurrent(0)!==p.entry))walkClearPose188(id);
  else if(!p.pending)walkPoseTime188(p,Number(snap.time)||0);
 }
 return result;
};
const walkClearBase188=nClear10;
nClear10=function(){WALK_CLIENT188.poses.clear();return walkClearBase188.apply(this,arguments);};
window.__MOBILE_CONTROLS188={
 state:()=>({version:188,stick:MOBILE149O.stick?.id??null,attack:MOBILE149O.attack,vector:{...MOBILE149O.vector},commandVector:lolMoveDir21(),owners:[...document.querySelectorAll('[data-pointer-owner188]')].map(el=>({id:el.id,pointer:el.__mobilePointerBinding188?.owner()})),walk:{windups:WALK_CLIENT188.windups,launchesSkipped:WALK_CLIENT188.launchesSkipped,cancelled:WALK_CLIENT188.cancelled,poses:WALK_CLIENT188.poses.size}})
};
/* MOBILE_CONTROLS188_END */
