(function installFeedbackTargetingClient199(){
 'use strict';
 const id=u=>u?.net?.id??u?.id;
 const current=lanCmd;
 lanCmd=function(c){
  if(c?.type==='attack'&&c.target!==undefined&&!(LAN.me?.hero==='silence2'&&LAN.me?.silence1512?.qRemaining>0)){
   const u=unitCandidates181().find(u=>id(u)===c.target);if(!u||!isVisible(u))return false;
   TARGETING181.hardLock200=u;TARGETING181.autoLock200=u;
   c={...c,autoAttack199:true,hardLock200:true,target199:c.target,p:{x:u.x,z:u.z}};delete c.target;
  }
  return current.call(this,c);
 };
 // Keep the selected identity across LAN snapshots, whose render-unit object
 // may be replaced. The existing ring still clears a dead or hidden target.
 const match=()=>typeof local23!=='undefined'&&local23||LAN.room?.code||LAN;
 const sync=lanSync;lanSync=function(){const target=id(TARGETING181.hardLock200),before=match(),hero=LAN.me?.hero,out=sync.apply(this,arguments);if(target&&before===match()&&hero===LAN.me?.hero){const u=unitCandidates181().find(u=>id(u)===target&&u.alive&&isVisible(u));TARGETING181.hardLock200=u||null;}return out;};
 window.__FEEDBACK_TARGETING199=Object.freeze({profiles:TARGETING_PROFILES199,select:()=>window.__ATTACK_TARGETING199.select(),manualTarget:()=>TARGETING181.hardLock200&&id(TARGETING181.hardLock200)});
})();
