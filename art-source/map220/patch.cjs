'use strict';
const assert=require('node:assert/strict');
// Change the presentation only. The map catalog, map id, game rules and paths
// remain byte identical in lan-config and the shared simulation.
module.exports=function duelPatch220(original,art) {
  const from=original.indexOf('  const profiles = Object.freeze({',original.indexOf('VERDANT184_PROFILE_BEGIN'));
  const to=original.indexOf('  const valid = id =>',from);
  assert(from>0 && to>from && to-from<1800);
  const base=original.slice(from,to);
  const edits=[
    [base,`  const isDuel = MAP.id==='prts-duel149h' && !!MAP.duel149h;
  const profiles = isDuel ? Object.freeze({
    laterano216: Object.freeze({id:'laterano216',label:'拉特兰 · 天律长廊',description:'双圣堂之间的空中长廊，单路对决，保留原有塔位和草丛。'}),
    legacy183: Object.freeze({id:'legacy183',label:'原版 · 机关直道',description:'原有 PRTS 1V1 工业场地。'})
  }) : `+base.slice(base.indexOf('Object.freeze'))],
    ["const storageKey = 'ark-map-art184';","const storageKey = MAP.duel149h ? 'ark-duel-art220' : 'ark-map-art184';"],
    ["const active = override || savedAtBoot || 'verdant184';","const active = override || savedAtBoot || (isDuel?'laterano216':'verdant184');"],
    ["isNew: () => active === 'verdant184' || active === 'crown216' || active === 'laterano216',","isNew: () => !isDuel && (active === 'verdant184' || active === 'crown216' || active === 'laterano216'),"],
    ['function buildDuel149h(){',art+'\nfunction buildDuel149h(){\n if(duelActive220())return buildDuel220();'],
    ["if (!MAP.arena160 || !SENTINEL_TOWER183.ready)","if ((!MAP.arena160 && !duelActive220()) || !SENTINEL_TOWER183.ready)"],
    ["if (!MAP.arena160 || !SANCTUM_CORE183.ready)","if ((!MAP.arena160 && !duelActive220()) || !SANCTUM_CORE183.ready)"],
    ["if (crownActive216(MAP)) {\n    crownTower216(g","if (crownActive216(MAP) || duelActive220()) {\n    crownTower216(g"],
    ["const tex=own179.texture(fountainTexture166(MAP.art17))","const tex=own179.texture(duelActive220()?duelFont220(team):fountainTexture166(MAP.art17))"],
    ["const body=mat('#718680',true),stone=mat('#929a81');","const body=mat(duelActive220()?'#bfbca7':'#718680',true),stone=mat(duelActive220()?'#dbbb7c':'#929a81');"],
    ['+mapMini17(m)+"<span><small>AREA / 0"+(i+1)+"</small><b>"+m.name+', '+mapMini17(m)+"<span><small>AREA / 0"+(i+1)+"</small><b>"+duelTitle220(m)+'],
    ['if(title)title.textContent=MAP.name;const intro=row.querySelector','if(title)title.textContent=duelTitle220(MAP);const intro=row.querySelector'],
    ['function mapMiniDuel149h(m){','function mapMiniDuel149h(m){\n if(duelCard220(m))return duelMini220(m);']
  ];
  let runtime=original;
  for(const [a,b] of edits) {
    assert.equal(runtime.split(a).length,2,a.slice(0,94));
    runtime=runtime.replace(a,()=>b);
  }
  let back=runtime;
  for(const [a,b] of edits.reverse())back=back.replace(b,()=>a);
  assert(back===original,'unexpected changes outside MAP-220');
  return runtime;
};
