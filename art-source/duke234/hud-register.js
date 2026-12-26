{
  const h=JSON.parse(JSON.stringify(DUKE_SPEC234));
  const desc=typeof h.desc==='string'?h.desc:h.desc?.[0];
  Object.assign(h,{avatar:'duke234',icons:DUKE_ART234.icons.slice(),battleModel:'duke234',walkModel:'duke234',
    atkAnim:'A_Attack',atkEnd:2,atkScale:1.9,sizeMul:1,barY:8.2,
    desc:[desc,...h.talents.map(t=>t.name+' · '+t.desc),...h.skills.map(s=>s.label+' · '+s.name+'　'+s.desc)]});
  h.skills=h.skills.map((s,i)=>({...s,anim:['A_Skill_1','A_Skill_2','B_Skill_2_3'][i],animation:['A_Skill_1','A_Skill_2','B_Skill_2_3'][i],animEnd:.8,animScale:2,
    aoe:s.radius||0,self:i===1}));
  HEROES.duke234=h;
  AVATARS.duke234=DUKE_ART234.avatar;
}
