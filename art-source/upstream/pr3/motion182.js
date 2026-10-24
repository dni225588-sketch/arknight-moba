/* LOCOMOTION182: drive walk cadence from rendered travel, including acceleration and stopping. */
const MOTION182={referenceSpeed:11.5,baseMultiplier:.9162636600470602,samples:new WeakMap(),lastSpeed:0,lastWalkRate:1,lastMode:'idle'};
function motionPose182(me,dt){
 const requested=schwarzFrameMode149m(me),gap=Math.hypot(me.x-charX,me.z-charZ);
 const rate=requested==='walk'?22:requested==='idle'?48:96;
 const blend=gap>6?1:1-Math.exp(-Math.max(0,dt)*rate);
 charX+=(me.x-charX)*blend;charZ+=(me.z-charZ)*blend;
 const remaining=Math.hypot(me.x-charX,me.z-charZ);
 if(requested==='idle'&&remaining<=.035){charX=me.x;charZ=me.z;}
 // Keep walking during the short visual deceleration instead of sliding in Idle.
 const next=requested==='idle'&&mode==='walk'&&remaining>.035?'walk':requested;
 MOTION182.lastMode=next;return next;
}
function motionWalkRate182(state,x,z,dt,walking,expectedSpeed=MOTION182.referenceSpeed){
 if(!state)return;const old=MOTION182.samples.get(state),entry=state.getCurrent(0);
 const distance=old?Math.hypot(x-old.x,z-old.z):0;
 const speed=old&&dt>0?distance/dt:Math.max(0,expectedSpeed);
 const sample={x,z,rate:old?.rate??1};MOTION182.samples.set(state,sample);
 if(!walking||!entry?.loop||!/move|walk|run/i.test(entry.animation?.name||''))return;
 // A teleport is not a footstep; do not turn its distance into animation speed.
 const travelSpeed=old&&distance>Math.max(3,expectedSpeed*Math.max(0,dt)*3)?expectedSpeed:speed;
 const target=travelSpeed<.05?0:Math.max(.2,Math.min(2.5,travelSpeed/MOTION182.referenceSpeed));
 sample.rate=target===0?0:sample.rate+(target-sample.rate)*(1-Math.exp(-Math.max(0,dt)*20));
 entry.timeScale=sample.rate;
 if(state===build.state){MOTION182.lastSpeed=travelSpeed;MOTION182.lastWalkRate=sample.rate;}
}
window.__MOTION182={status:()=>({referenceSpeed:MOTION182.referenceSpeed,baseMultiplier:MOTION182.baseMultiplier,actualSpeed:LAN.me?.speed||0,renderSpeed:MOTION182.lastSpeed,walkRate:MOTION182.lastWalkRate,mode:MOTION182.lastMode})};
/* LOCOMOTION182_END */
