for (const [id, definition] of Object.entries(TRIO209_SPECS)) {
  const colors = {ray:['#d9ba72','#b89567','#ffd582'], magallan:['#8ee0ea','#54c3ce','#ffd274'], lee:['#edc26d','#cfa458','#edc872']}[id];
  const h = JSON.parse(JSON.stringify(definition));
  Object.assign(h, {
    avatar:id, battleModel:id+'Trio209', walkModel:id+'WalkTrio209',
    atkAnim:'Attack', atkEnd:.88, atkScale:1.15, sizeMul:1, barY:8.2
  });
  h.skills = h.skills.map((s, i) => ({...s, color:s.color||colors[i], anim:s.anim||'Attack', animEnd:s.animEnd||.65, animScale:s.animScale||1}));
  if (!Array.isArray(h.desc)) h.desc = [h.talents.map(t => t.desc).join(' '), ...h.skills.map(s => s.desc)];
  HEROES[id] = h;
}
