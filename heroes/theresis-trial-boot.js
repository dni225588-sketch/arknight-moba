/* THERESIS_TRIAL_BOOT_BEGIN */
(function theresisTrialBoot(){
 'use strict';
 // This primer runs before the existing URL/mobile automatic start. The full
 // trial UI installer remains after DEV101 initialization to avoid its TDZ.
 const base=window.__EXPANSION.config;
 window.__EXPANSION.config=function(){
  const c=base.apply(this,arguments);let unlocked=false;
  try{const s=JSON.parse(localStorage.getItem('ark-theresis-trial-v1')||'null');unlocked=s?.version===1&&s.unlocked===true;}catch{}
  c.theresisUnlocked=unlocked;
  if(c.heroes?.theresis)Object.assign(c.heroes.theresis,{lockedByDefault:true,excludeFromAIPool:true,trialUnlocked:unlocked});
  return c;
 };
})();
/* THERESIS_TRIAL_BOOT_END */
