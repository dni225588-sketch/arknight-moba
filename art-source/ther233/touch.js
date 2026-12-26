// THER-233: only the two directional phases share this helper. Enemy units
// come from the current visible snapshot; never consult offline simulation data.
function theresisPoint233(a) {
  const me=mobileMe149o(),range=a.range;
  if(a.moved)return mobileRangePoint149o(me,a.dx,a.dy,cameraBasis(),range,70);
  const locked=window.__FEEDBACK_TARGETING199?.manualTarget?.();
  let best=null,priority=Infinity,nearest=Infinity;
  for(const u of LAN.snapshot?.units||[]){
    if(!theresisEligible233(u,me,a.i,false))continue;
    const d=Math.hypot(u.x-me.x,u.z-me.z);
    if(!(d>=.001&&d<=range))continue;
    const rank=u.id===locked?0:u.kind==='hero'?1:2;
    if(rank<priority||(rank===priority&&d<nearest)){best=u;priority=rank;nearest=d;}
  }
  if(best)return{x:best.x,z:best.z};
  // No target. Keep free casting, not a stale lock or a building position.
  const last=MOBILE149O.lastDirection;
  return mobileRangePoint149o(me,last.x,last.y,cameraBasis(),range,Math.hypot(last.x,last.y));
}
function theresisDirectional233(kind,i){
  return kind==='skill'&&hero.key==='theresis'&&(i===0||(i===1&&tacticalRecast(1)));
}
