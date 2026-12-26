{
  Object.assign(profession234,{qiubai:'guard',hellagur:'guard',chongyue:'guard',crownslayer:'specialist'});
  Object.assign(jobAlias234,{qiubai:'Qiu Bai 仇白 领主',hellagur:'Hellagur 老爷子 武者',chongyue:'Chongyue 朔 大哥 斗士',crownslayer:'Crownslayer 柳德米拉 处决者'});
  const clone=v=>JSON.parse(JSON.stringify(v));
  const profiles={
    qiubai:'领主 · 上路　追击、定身、混合伤害',
    hellagur:'武者 · 上路　格挡、反击、残血续战',
    chongyue:'斗士 · 上路　连拳、浮空、擒抱',
    crownslayer:'处决者 · 打野 / 游走辅助　隐匿、切入、失明'
  };
  OP250_CLIENT.profile=profiles;
  OP250_CLIENT.slotOrder=k=>OP250_SPEC[k].extraSkill202?[0,1,3,2]:[0,1,2];
  OP250_CLIENT.skill=(h,i)=>i===3?h.extraSkill202:h.skills[i];
  for (const [key,spec] of Object.entries(OP250_SPEC)) {
    const h=clone(spec), src=OP250_ART.heroes[key], model=key+'250', rig=OP250_ART.rigs[model];
    const order=OP250_CLIENT.slotOrder(key);
    Object.assign(h,{avatar:key,battleModel:model,walkModel:key+'Walk250',icons:[],atkAnim:rig.attack,atkEnd:rig.duration,atkScale:1,sizeMul:1,barY:8.2});
    const description=[profiles[key]];
    order.forEach((slot,i)=>{
      const s=OP250_CLIENT.skill(h,slot), anim=src.motions[i];
      Object.assign(s,{anim,animation:anim,animEnd:rig.timing?.[anim]?.duration||.8,animScale:1.3,aoe:s.radius||0});
      h.icons[slot]=src.icons[i];
      const prefix=slot===3?'E · 自动成长':s.label==='空格'?'空格 / W':s.label;
      const cd=s.cdRanks250.join('/'),mp=s.manaRanks250?.join('/')||s.mana;
      description.push(prefix+'　'+s.name+'　'+s.desc+'　'+((key==='hellagur'&&slot===1||key==='chongyue'&&slot===0)?'每层充能 ':'冷却 ')+cd+' 秒'+(mp?'，法力 '+mp:'')+'。');
    });
    if(h.extraSkill202)description.push('E 在干员 1、5、9、13、17 级自动升级，仍需手动施放。');
    h.desc=description;
    HEROES[key]=h;
    AVATARS[key]=src.avatar;
  }
}
