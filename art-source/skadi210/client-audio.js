queueMicrotask(()=>{
  const mixer=window.__HERO_AUDIO194,data=meta();
  if(!mixer||!data?.audio)return;
  const clips=Object.fromEntries(Object.entries(data.audio).map(([key,url])=>[key,{url}]));
  const byAction={qStart:'b_char_atkboost',eSlash:'p_atk_sword_n',eHit:'p_imp_skadi_h',rStart:'b_char_atkboost'};
  mixer.register({hero:'skadi',clips,basic:{swing:'p_atk_sword_n',hit:'p_imp_sword_n',volume:.32,hitVolume:.28},
    route(e,a,units){
      if(e.type!=='skadi210'||!visible(units.get(e.from)))return;
      const clip=byAction[e.action];
      if(!clips[clip])return;
      a.request(clip,e,{at:e,volume:e.action==='eHit'?.28:.32,gap:.075,
        tag:['skadi',e.from,e.action,e.stage||0,e.time].join(':')});
    }});
});
