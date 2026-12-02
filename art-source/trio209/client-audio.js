// Each request is spatialized, muted, throttled and cancelled by the shared
// native combat audio mixer, with attacks keyed to authoritative launch IDs.
const trioSounds = {
  ray:{
    swing:'p_atk_sndshotgun_n',contact:null,
    actions:{rayDeploy:'p_atk_sndbstset',rayMimic:'p_atk_sndbstset',rayRecall:'p_atk_sndbstunset',rayRoll:'p_atk_sndbsttakebullet',
      rayAim:'p_atk_sndshotgun_sreload',rayFire:'p_atk_sndshotgun_s',rayHit:'p_imp_sndshotgun_s'}
  },
  magallan:{
    swing:'p_atk_icecamera_n',contact:'p_imp_icecamera_n',
    actions:{magFrost:'p_field_uavfreeze_n',magLaser:'p_atk_uavlaser_n',magBomb:'p_imp_uavvolley_n',
      magUltimate:e=>({frost:'p_field_uavfreeze_h',laser:'p_atk_uavlaser_h',armed:'p_imp_uavvolley_h'}[e.mode])}
  },
  lee:{
    swing:'p_atk_coinsword_n',contact:'p_imp_coinsword_n',
    actions:{leeCharm:e=>e.mode==='attach'?'p_imp_paper_s':'p_atk_paper_s',leeBurst:'p_skill_paperexplo',leeBlink:e=>e.mode==='land'?'p_imp_paperknockback_s':null,
      leeChannel:'p_skill_paperon',leeField:'p_skill_papercircle',leeWave:'p_imp_paper_s'}
  }
};
queueMicrotask(()=>{
  const audio=window.__HERO_AUDIO194, meta=window.__TRIO209_ASSETS;
  if(!audio || !meta?.audio) return;
  for(const [id, spec] of Object.entries(trioSounds)) {
    const clips={};
    for(const key of Object.keys(meta.audio)) {
      const owned=id==='ray'?/sndbst|sndshotgun/.test(key):id==='magallan'?/icecamera|uav/.test(key):/paper|coinsword/.test(key);
      if(owned)clips[key]={url:meta.audio[key]};
    }
    audio.register({hero:id, clips, basic:{swing:spec.swing,hit:spec.contact,volume:.31,hitVolume:.27},
      route(e,a,units) {
        if(e.type!=='trio209')return;
        const source=units.get(e.from);
        if(!source?.alive||source.visible===false)return;
        const action=spec.actions[e.action], clip=typeof action==='function'?action(e):action;
        if(!clips[clip])return;
        const impact=['rayHit','leeBurst','magBomb','leeField','leeBlink'].includes(e.action)||e.action==='leeCharm'&&e.mode==='attach';
        const pos=impact&&Number.isFinite(e.tx)&&Number.isFinite(e.tz)?{x:e.tx,z:e.tz}:e;
        a.request(clip,e,{at:pos,volume:impact?.27:.31,gap:.1,tag:[id,e.from,e.action,e.time].join(':')});
      }});
  }
});
