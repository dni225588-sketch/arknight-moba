'use strict';
const api=OP250_CLIENT, specs=OP250_SPEC, art=OP250_ART;
const oldExport=window.__EXPANSION.config;
window.__EXPANSION.config=function(){
  const cfg=oldExport.apply(this,arguments);
  Object.assign(cfg.heroes,JSON.parse(JSON.stringify(specs)));
  return cfg;
};
const roster=window.__DRAFT_PRESENTATION_RELEASE201, deployment=window.__DEPLOYMENT_E2203;
// Reuse the existing narrow-screen seat template including its 667px fallback.
const seats=document.getElementById('skadi210-mobile-lobby').textContent;
const selector250=Object.keys(specs).map(k=>'[data-portrait19="'+k+'"]').join(',');
const room250=document.createElement('style');
room250.id='op250-mobile-lobby';
room250.textContent=seats.slice(seats.indexOf('@media (orientation:landscape) and (max-height:540px){'))
  .replaceAll('[data-portrait19="duke234"],[data-portrait19="theresis"]',selector250);
// Keep all three/four skill icons clear of the bottom-right pool toggle after locking.
room250.textContent+='\n@layer encounter221 {html.ui221.mobile149o #draftPanel149s.draftPoolCollapsed1518 .draftSkillPreview149s{top:8px!important;bottom:auto!important}}';
document.head.appendChild(room250);
for(const [key,spec] of Object.entries(specs)) {
  const h=HEROES[key], src=art.heroes[key];
  // The legacy reach and mana multipliers ran between registration and startup.
  // Restore only these four authoritative 2.5.0 specifications.
  Object.assign(h.base,spec.base);
  h.range=spec.range;
  h.role=spec.role;
  for(const i of api.slotOrder(key)){
    const s=api.skill(h,i), orig=api.skill(spec,i);
    Object.assign(s,orig,{aoe:orig.radius||0});
  }
  const u=HERO_UNITS['hu_'+key];
  if(u)Object.assign(u,{range:h.range,ranged:false,attack:h.atkAnim,modelKey:h.battleModel,buildKey:h.walkModel,avatarKey:key});
  const entries=h.extraSkill202?[...h.skills,h.extraSkill202]:h.skills;
  LAN_SKILLS[key]=entries.map(s=>s.desc);
  tacticalDescriptions[key]=LAN_SKILLS[key].slice();
  SKILL_VFX_DATA[key]=entries.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
  const tips={
    qiubai:'先用留羽穿过兵线施印，承影追击目标，最后穿过残血干员收剑。',
    hellagur:'弦月挡住普攻后，用新月追击。低血量时用满月打出多段反击。',
    chongyue:'点击蓄势条决定是否强化下一招。拂尘起手，冲盈追击，归宗尽量抱向墙体。',
    crownslayer:'先隐身，再用吞咽苦厄接近目标。消耗三次强化攻击后再次按 Q 眩晕。'
  };
  const starter=key==='crownslayer'?BUILDS17.texas2:BUILDS17.chen;
  BUILDS17[key]={style:api.profile[key],tip:tips[key],start:['arena_1055','arena_2003'],items:spec.recommendedBuild149m||starter?.items?.slice()||BUILDS17.skadi.items.slice(),why:[],situ:[]};
  SHOP_BUILDS160[key]={...BUILDS17[key]};
  const portrait={...src.bp,portrait:MOBILE_BOOT177?src.mobile:src.pc,elite:2,eye:src.eye,anchor:src.bp?.anchor||src.eye,portraitOpacity:src.bp?.portraitOpacity||.55};
  roster.portraits[key]=portrait;
  roster.voices[key]=src.voice;
  DRAFT_PRESENTATION149V.heroes[key]={...portrait,voice:src.voice,skin:'精英二'};
  deployment.definitions[key]={elite:2,charId:src.charId,nativeCanvas:src.e2SourceSize,pc:src.pc,mobile:src.mobile,eye:src.eye,faceTarget:src.faceTarget,focus:src.focus};
  deployment.bpDefinitions[key]=portrait;
}
const panel250=buildSelectPanel;
buildSelectPanel=function(){
  const result=panel250.apply(this,arguments);
  const key=selHeroKey;
  if(!specs[key])return result;
  const panel=document.getElementById('selDetail');
  if(!panel)return result;
  const order=api.slotOrder(key);
  for(const row of panel.querySelectorAll('.ddLine')){
    const slot=order.find(i=>row.textContent.includes(api.skill(HEROES[key],i).name+'　'));
    if(slot===undefined||row.querySelector('img'))continue;
    const icon=document.createElement('img');
    icon.src=HEROES[key].icons[slot];icon.alt='';
    icon.style.cssText='display:inline-block;width:20px;height:20px;vertical-align:middle;margin:0 6px 1px 0;object-fit:contain';
    row.prepend(icon);
  }
  return result;
};
