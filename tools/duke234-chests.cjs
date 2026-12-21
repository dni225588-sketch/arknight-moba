'use strict';
// BOSS-234-20. Share the existing trial slot search, two-minute refill,
// rewards and AI pathing, but keep the two sessions and victory paths distinct.
const assert=require('node:assert/strict');

function apply(text,edits,strip){
  for(const [old,patched,count=1] of strip?[...edits].reverse():edits){
    const [a,b]=strip?[patched,old]:[old,patched];
    const pieces=text.split(a);
    assert.equal(pieces.length,count+1,'Chest patch mismatch: '+a.slice(0,90));
    text=pieces.join(b);
  }
  return text;
}

const core=[
  [`function state(m){return m.theresisTrialState||(m.theresisTrialState={version:1,matchId:m.c.theresisTrial.matchId,playerId:m.c.theresisTrial.playerId,nextAt:120,`,
   `function isDuke(m){return DukeTrial234.active(m.c);}
  function state(m){
    const duke=isDuke(m),trialConfig=duke?m.c.dukeTrial234:m.c.theresisTrial;
    const key=duke?'dukeChestState234':'theresisTrialState';
    return m[key]||(m[key]={version:1,matchId:trialConfig.matchId,playerId:trialConfig.playerId,nextAt:CHEST.period,`],
  ['function valid(m){return isTrialConfig(m.c);}',
   'function valid(m){return isTrialConfig(m.c)||isDuke(m);}'],
  ["m.emit({type:'theresisTrial',phase,matchId:state(m).matchId,",
   "m.emit({type:isDuke(m)?'dukeChest234':'theresisTrial',phase,matchId:state(m).matchId,"],
  ['if(s.initialized)return s;validateTheresisTrialRoster(m.c,m.players);',
   'if(s.initialized)return s;if(!isDuke(m))validateTheresisTrialRoster(m.c,m.players);'],
  // The Duke trial roster was already validated on construction. Its player
  // may meanwhile be possessing another unit, so don't validate it again.
  ['slot:u.theresisTrialChest.slot','slot:(u.dukeChest234||u.theresisTrialChest).slot'],
  ['r=valid(this)&&this.theresisTrialState?.rewards[p?.id]',
   'r=valid(this)&&(isDuke(this)?this.dukeChestState234:this.theresisTrialState)?.rewards[p?.id]'],
  ["if(u.id==='baseE'&&u.kind==='base'&&u.team==='E'&&this.result==='A'&&!s.invalidated",
   "if(!isDuke(this)&&u.id==='baseE'&&u.kind==='base'&&u.team==='E'&&this.result==='A'&&!s.invalidated"],
  ['const scheduledAt=Math.floor((this.t+1e-7)/120)*120;s.nextAt=scheduledAt+120;',
   `const scheduledAt=Math.floor((this.t+1e-7)/CHEST.period)*CHEST.period;s.nextAt=scheduledAt+CHEST.period;
      const duke=isDuke(this),hp=duke?Math.round(CHEST.hp*1.5):CHEST.hp;`],
  ["const id='theresis-trial-chest-'+(++s.spawnSeq)",
   "const id=(duke?'duke-trial-chest-':'theresis-trial-chest-')+(++s.spawnSeq)"],
  ['home:{x:slot.x,z:slot.z},maxHp:3000,hp:3000,armor:50,mr:30,',
   'home:{x:slot.x,z:slot.z},maxHp:hp,hp,armor:CHEST.armor,mr:CHEST.mr,'],
  ["theresisTrialChest:{slot:slot.slot,source:'trap_066_rarebox'}",
   "[duke?'dukeChest234':'theresisTrialChest']:{slot:slot.slot,source:CHEST.source}"],
  ["out.theresisTrial={version:1,matchId:s.matchId,playerId:s.playerId,nextChestAt:s.nextAt,rewards:copy(s.rewards),slots:copy(s.slots),completion:",
   `const duke=isDuke(this),chestKey=duke?'dukeChest234':'theresisTrialChest',rewardKey=duke?'dukeChestReward234':'theresisTrialReward';
    const summary={version:1,matchId:s.matchId,playerId:s.playerId,nextChestAt:s.nextAt,rewards:copy(s.rewards),slots:copy(s.slots)};
    if(duke)out.dukeChests234=summary;
    else out.theresisTrial={...summary,completion:`],
  ['row.theresisTrialChest={...u.theresisTrialChest}','row[chestKey]={...u[chestKey]}'],
  ['row.theresisTrialReward={...s.rewards[row.id]}','row[rewardKey]={...s.rewards[row.id]}',2]
];
// Start the existing rare-box model loader shortly before spawn. No extra
// deployment barrier; needsChest(s) remains the fallback for late snapshots.
const client=[
  ["function onSnapshot(snap){clockAnchor191(snap);S.snapshot=snap;",
   `function onSnapshot(snap){clockAnchor191(snap);S.snapshot=snap;
  const wave=snap.dukeChests234;
  if(wave&&!models.theresisRarebox&&wave.nextChestAt-snap.time<=10&&S.dukeChestWarm234!==wave.matchId){
    S.dukeChestWarm234=wave.matchId;loadTheresisChest().catch(console.warn);
  }
  `]
];

module.exports={
  patchChestCore:text=>apply(text,core,false),stripChestCore:text=>apply(text,core,true),
  patchChestClient:text=>apply(text,client,false),stripChestClient:text=>apply(text,client,true)
};
