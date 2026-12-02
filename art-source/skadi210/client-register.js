{
  const h=JSON.parse(JSON.stringify(SKADI210_SPEC));
  Object.assign(h,{avatar:'skadi',battleModel:'skadi210',walkModel:'skadiWalk210',
    atkAnim:'Attack',atkEnd:.88,atkScale:1,sizeMul:1,barY:8.2});
  const colors=['#7ed0ea','#92deee','#619bc8'];
  h.skills=h.skills.map((s,i)=>({...s,color:s.color||colors[i],anim:s.anim||'Attack',
    animEnd:s.animEnd||.62,animScale:s.animScale||1}));
  if(!Array.isArray(h.desc))h.desc=[h.talents.map(t=>t.desc).join(' '),...h.skills.map(s=>s.desc)];
  HEROES.skadi=h;
}
