// Native operator poses driven by the same viewer-filtered authoritative state
// as gameplay. This hook never changes movement, cooldowns or damage timing.
(()=>{
 const priorSync=lanSync,priorIdle=heroIdleAnim,qPoses=new Map(),wPoses=new Map();
 let lastScope=null;
 function idle(u,time){
  const c=u?.talulah202?.channel;
  if(c)return time-c.start<.6?'Skill_3_Begin':'Skill_3_Loop';
  if(u?.talulah202?.rain)return 'Skill_3_Loop';
  if((wPoses.get(u?.id)?.end||0)>time)return 'Skill_2_Attack';
  return u?.talulah202?.wRemaining>0?'Skill_2_Cambat':'Idle';
 }
 function attack(u,time){return u?.talulah202?.qCharges>0||(qPoses.get(u?.id)||0)>time?'Skill_1':u?.talulah202?.wRemaining>0?'Skill_2_Attack':'Attack';}
 function apply(u,time){
  const v=u.id===LAN.id?battle:LAN.views.get(u.id),a=attack(u,time);
  if(u.id===LAN.id&&hero?.key==='talulah')hero.atkAnim=a;
  if(v?.type){if(!v.talulahOwnType202){v.type={...v.type};v.talulahOwnType202=true;}v.type.attack=a;v.type.idle=idle(u,time);}
  const channel=u.talulah202?.channel,wPose=wPoses.get(u.id),slashing=wPose?.end>time&&!channel;
  if(!u.alive||!v?.state||(!channel&&u.anim!=='idle'))return;
  const name=idle(u,time),data=v.data||v.skeleton?.data;
  if(!data?.findAnimation(name))return;
  const current=v.state.getCurrent(0);
  if(!channel&&!slashing&&current&&!['Idle','Skill_2_Cambat','Skill_2_Attack','Skill_3_Begin','Skill_3_Loop'].includes(current.animation?.name))return;
  if(current?.animation?.name!==name){const t=v.state.setAnimation(0,name,name!=='Skill_3_Begin'&&name!=='Skill_2_Attack');if(channel)t.trackTime=Math.max(0,time-channel.start-(name==='Skill_3_Loop'?.6:0));else if(slashing)t.trackTime=Math.max(0,time-wPose.start);}
 }
 heroIdleAnim=function(){if(LAN.active&&LAN.me?.hero==='talulah')return idle(LAN.me,LAN.snapshot?.time||0);return priorIdle.apply(this,arguments);};
 lanSync=function(snap){
  const scope=local23||LAN.token||null;if(scope!==lastScope){qPoses.clear();wPoses.clear();lastScope=scope;}
  const time=snap.time,units=(snap.units||[]).filter(u=>u.hero==='talulah'&&u.visible!==false),ids=new Set(units.map(u=>u.id));
  for(const id of qPoses.keys())if(!ids.has(id)||qPoses.get(id)<=time)qPoses.delete(id);
  for(const id of wPoses.keys())if(!ids.has(id)||wPoses.get(id).end<=time)wPoses.delete(id);
  for(const e of snap.events||[])if(e.id>LAN.lastEvent&&e.type==='talulah202'&&ids.has(e.from)){
   if(e.phase==='qHit')qPoses.set(e.from,time+.7);
   if(e.phase==='wSlash'){
    const v=e.from===LAN.id?battle:LAN.views.get(e.from),data=v?.data||v?.skeleton?.data;
    const duration=data?.findAnimation('Skill_2_Attack')?.duration||.8;
    wPoses.set(e.from,{start:time,end:time+duration});
   }
  }
  for(const u of units)apply(u,time);
  const result=priorSync.apply(this,arguments);
  for(const u of units)apply(u,time);
  return result;
 };
})();
