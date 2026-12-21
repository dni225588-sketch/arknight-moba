/* DUKE_TRIAL234_CORE_BEGIN */
const DukeTrial234=module.exports.DukeTrial234=(()=>{
  const mapId='prts-duel149h',boss='duke234';
  function active(c){
    return c?.dukeTrial234?.enabled===true && c.map?.id===mapId && c.map.teamSize===1 &&
      !c.training176 && !c.devSandbox && !c.theresisTrial?.enabled && !c.hex206?.enabled;
  }
  function createConfig(base,{playerId='local23',matchId='duke-'+Date.now().toString(36)}={}){
    const duel=base.maps17?.[mapId] || base;
    if(duel.map?.id!==mapId || duel.map.teamSize!==1) throw Error('猩红长廊尚未载入');
    const c={...base,map:clone(duel.map),solids:clone(duel.solids || duel.map.solids23 || []),
      devSandbox:false,balance149k:{version:1,heroes:{}},hex206:{...base.hex206,enabled:false},
      dukeTrial234:{enabled:true,playerId,matchId}};
    delete c.training176;
    delete c.draftRoles163;
    delete c.theresisTrial;
    return c;
  }
  function validate(c,seats){
    if(!active(c)) throw Error('血魔大君的试炼仅支持普通单路对决');
    const a=seats.find(s=>s.team==='A'),e=seats.find(s=>s.team==='E');
    if(seats.length!==2 || !a || a.bot || a.id!==c.dukeTrial234.playerId ||
       !e || e.id===a.id || e.bot!==true || e.hero!==boss)
      throw Error('试炼需要一名玩家对战血魔大君');
    const h=c.heroes?.[a.hero];
    if(!h || h.implemented===false || h.disabled || h.previewOnly)
      throw Error('请选择已实装的可用干员');
  }
  // Called only at the stock four-unit lane wave site. Paid replacements,
  // summons and neutral units never enter this path. Keep role for rewards/AI.
  function lane(c,u){
    if(u.team!=='E' || !active(c))return u;
    const touch=u.role==='melee';
    u.dukeWave234=touch?'touch':'gift';
    u.name=touch?'大君之触':'大君之赐';
    u.maxHp=Math.round(u.maxHp*1.10);
    u.ad=Math.round(u.ad*1.08);
    return u;
  }
  return Object.freeze({active,createConfig,validate,lane});
})();
/* DUKE_TRIAL234_CORE_END */
