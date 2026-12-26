function pose250(u,slot,action){
  const h=HEROES[u.hero],skill=api.skill(h,slot),model=u.id===LAN.id?battle:LAN.views.get(u.id);
  if(!skill||!model?.state||!model.skeleton||!u.alive||u.visible===false)return;
  const end={finish:'Skill_1_Charged',cut:'Skill_1_B',explode:'Skill_3_End',drop:'Skill_2_End',snow:'Skill_3_End'};
  const skeleton=model.skeleton.data,clip=skeleton.findAnimation(end[action]||skill.animation);
  if(!clip)return;
  const t=model.state.setAnimation(0,clip.name,false);
  const duration=Math.max(.22,Math.min(clip.duration||.45,slot===2?.88:.52));
  t.mixDuration=.03;t.timeScale=(clip.duration||duration)/duration;
  model.state.addAnimation(0,'Idle',true,0);
  ATTACK_ANIMATION149X.holds.set(u.id,{until:NATIVE10.clock+duration,animation:clip.name,duration,event:0});
  if(u.id===LAN.id)mode='attack';else{model.mode='attack';model.useWalk=false;}
}
const prevSnap=lanSync;
lanSync=function(snap){
  const first=LAN.lastEvent||0;
  const result=prevSnap.apply(this,arguments);
  if(!LAN.active||!snap||LAN.lastEvent<first)return result;
  for(const e of snap.events||[]){
    if(e.id<=first||!specs[e.hero]||!e.op250||!(e.type==='skill'||e.type==='op250'&&['finish','cut','explode','drop','snow'].includes(e.action)))continue;
    const u=snap.units.find(u=>u.id===e.from);
    if(u&&u.hero===e.hero)pose250(u,e.slot,e.action);
  }
  window.__OP250_SNAPSHOT?.(snap,first);
  return result;
};
const priorVisual250=combatAttackVisual;
combatAttackVisual=function(caster,event){
  if(specs[event?.hero])return;
  return priorVisual250.apply(this,arguments);
};
// Use the existing mute, actor visibility, subscription, cancellation and
// audio lifecycle checks. Throttle all skill lines per caster to avoid overlap.
for(const key of Object.keys(specs)){
  const lines=art.heroes[key].battleVoices;
  const clips=Object.fromEntries(lines.map((url,i)=>['voice'+i,{url}]));
  window.__HERO_AUDIO194.register({hero:key,clips,
    route(e,a,units){
      if(e.type!=='skill'||e.hero!==key||!e.op250||e.from!==LAN.id)return;
      const actor=units.get(e.from);
      if(!actor?.alive||actor.visible===false)return;
      // Long CN lines may outlast the normal cooldown, especially at high
      // simulation speed. The mixer tracks actual AudioBufferSource lifetimes.
      if(window.__HERO_AUDIO194.status(key).voices>0)return;
      const index=api.slotOrder(key).indexOf(e.slot);
      if(index<0)return;
      const line=e.slot===2?3:index;
      a.request('voice'+line,e,{at:actor,volume:.38,tag:'voice250:'+e.from,gap:4.2,maxDelay:550});
    }
  });
}
