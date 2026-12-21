
// Query only what is visible in the authoritative snapshot. Fog of war must
// not be bypassed by aim assist or by the possession controller.
function dukePoint234(a){
  const me=LAN.me,s=me.duke234;
  if(a.i===1||a.i===0&&s?.controlled)return{x:me.x,z:me.z};
  if(a.moved)return mobileRangePoint149o(me,a.dx,a.dy,cameraBasis(),a.range,70);
  const id=a.i===2?s?.targetId:window.__FEEDBACK_TARGETING199?.manualTarget?.();
  let choice=null,best=Infinity;
  for(const u of LAN.snapshot?.units||[]){
    if(!theresisEligible233(u,me,a.i,false)||(a.i===2&&u.kind!=='hero'))continue;
    const d=Math.hypot(u.x-me.x,u.z-me.z);
    if(d>a.range+.001)continue;
    const value=(u.id===id?-1000:0)+(u.kind==='hero'?-100:0)+(a.i===2?u.hp/Math.max(1,u.maxHp):d);
    if(value<best){choice=u;best=value;}
  }
  return choice?{x:choice.x,z:choice.z}:mobileDefaultPoint149o(a.range,true);
}
function dukeMarks234(i,t,sk){
  let best=Infinity,first=null;
  const hits=[],me=LAN.me;
  if(!me)return hits;
  const dx=t.x-charX,dz=t.z-charZ,d=Math.hypot(dx,dz)||1;
  for(const u of LAN.snapshot?.units||[]){
    if(i===1){
      if(u.alive&&u.ownerId===me.id&&u.kind==='amber234'&&Math.hypot(u.x-charX,u.z-charZ)<=sk.range)hits.push(u);
      continue;
    }
    if(!theresisEligible233(u,me,i,false))continue;
    if(i===0){
      if(Math.hypot(u.x-t.x,u.z-t.z)<=sk.aoe)hits.push(u);
    }else if(u.kind==='hero'){
      const x=u.x-charX,z=u.z-charZ,k=(x*dx+z*dz)/d;
      if(k>=0&&k<=sk.range&&k<best&&Math.abs(x*dz-z*dx)/d<=sk.width/2){first=u;best=k;}
    }
  }
  if(first)hits.push(first);
  return hits;
}
// Possession retains player ID, team, input binding and interpolation history.
// Refresh only the actor's view, never re-enter selectHero (which resets the
// current game and is disabled during a live session).
function dukeSwap234(me){
  if(me?.duke234&&me.hero!==hero.key&&HEROES[me.hero]&&models[HEROES[me.hero].battleModel]){
    stopAim();
    if(MOBILE149O.aim){MOBILE149O.aim=null;MOBILE149O.root?.classList.remove('aiming149o','cancel149o');}
    hero=HEROES[me.hero];champ=hero.base;talents=hero.talents;skills=hero.skills;
    setupHeroCombat(hero);
    mode='';setMode('idle');
    tacticalTip=-1;
    if(tacticalUI)tacticalUI.tip.hidden=true;
  }
}
function dukeSwapRemote234(u){
  const v=LAN.views.get(u.id),spec=HERO_UNITS['hu_'+u.hero];
  if(!v?.isNet5||!spec||v.type.id===spec.id||!models[spec.modelKey])return;
  const index=enemies.indexOf(v);
  if(index>=0)enemies.splice(index,1);
  v.alive=false;
  LAN.views.delete(u.id);
}

