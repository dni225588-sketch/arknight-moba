'use strict';
const h=HEROES.skadi, spec=SKADI210_SPEC;
Object.assign(h.base,spec.base);
h.range=spec.range;
spec.skills.forEach((s,i)=>Object.assign(h.skills[i],s));
const unitEntry=HERO_UNITS.hu_skadi;
if(unitEntry)Object.assign(unitEntry,{range:h.range,ranged:false,attack:h.atkAnim});
LAN_SKILLS.skadi=h.skills.map(s=>s.desc);
tacticalDescriptions.skadi=LAN_SKILLS.skadi.slice();
SKILL_VFX_DATA.skadi=h.skills.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
BUILDS17.skadi={style:'深海猎人 · 战士',tip:'用猎人的无畏穿过交火，跃浪击之间可以移动调整方向；潮涌悲歌可传送到队友身边。',
  start:['arena_1055','arena_2003'],items:spec.recommendedBuild149m?.length?spec.recommendedBuild149m:['arena_3047','arena_3078','arena_3053','arena_3065','arena_3748','arena_3026'],why:[],situ:[]};
const exportConfig=window.__EXPANSION.config;
window.__EXPANSION.config=function(){const c=exportConfig.apply(this,arguments);c.heroes.skadi=JSON.parse(JSON.stringify(spec));return c;};
const own=()=>LAN.active&&hero.key==='skadi'&&LAN.me?.alive?LAN.me.skadi210:null;
const inCombo=s=>s?.eStage>0&&s.eWindowRemaining>0;
const nextSlash=s=>inCombo(s)&&!(s.eNextIn>.001);
const previousStatus=tacticalStatus;
tacticalStatus=function(i){
  const s=own();
  if(s&&skillLv[i]>0){
    if(i===0&&s.qRemaining>0)return '无畏 '+s.qRemaining.toFixed(1)+'s';
    if(i===1&&inCombo(s))return (nextSlash(s)?'续斩 ':'收势 ')+(s.eStage+1)+'/3';
    if(i===2&&s.channelRemaining>0)return '引导 '+s.channelRemaining.toFixed(1)+'s';
  }
  return previousStatus.apply(this,arguments);
};
const previousRecast=tacticalRecast;
tacticalRecast=function(i){return i===1&&nextSlash(own())||previousRecast.apply(this,arguments);};
const previousIndicator=indicatorSkill;
indicatorSkill=function(i,id=hero.key){
  const base=previousIndicator.apply(this,arguments);
  if(id!=='skadi')return base;
  if(i===0)return {...base,self:true,shape:'selfCircle'};
  if(i===1)return {...base,self:false,shape:'cone',range:6,angle:110};
  return {...base,self:false,shape:'circle',range:42,aoe:1.7};
};
function allies(){
  const me=LAN.me;
  return (LAN.snapshot?.units||[]).filter(u=>u.kind==='hero'&&u.alive&&u.visible!==false&&u.team===me.team&&u.id!==me.id&&Math.hypot(u.x-me.x,u.z-me.z)<=42.001);
}
const priorCommit=commitSkill;
commitSkill=function(i,p){
  const s=own();
  if(!s || !skillLv[i])return priorCommit.apply(this,arguments);
  if(s.channelRemaining>0 || i===1&&inCombo(s)&&!nextSlash(s))return;
  if(i===2){
    if(!p)return;
    const dist=t=>Math.hypot(t.x-p.x,t.z-p.z);
    const t=allies().sort((a,b)=>dist(a)-dist(b))[0];
    if(!t||dist(t)>3.4){tacticalNotice('请选择范围内的其他友方干员');return;}
    stopAim();recallCancel('施法');
    return lanCmd({type:'skill',i,target:t.id,p:{x:t.x,z:t.z,target:t.id}});
  }
  if(i===1&&nextSlash(s)){
    if(!p)return;
    stopAim();recallCancel('施法');
    return lanCmd({type:'skill',i,p:{x:p.x,z:p.z}});
  }
  return priorCommit.apply(this,arguments);
};
const priorAim=beginAim;
beginAim=function(i){
  const s=own();
  if(!s||!skillLv[i])return priorAim.apply(this,arguments);
  if(s.channelRemaining>0 || i===1&&inCombo(s)&&!nextSlash(s))return;
  if(i===0)return commitSkill(i,{x:charX,z:charZ});
  if(i===1&&nextSlash(s)){
    if(SET21.scheme==='lol')return commitSkill(i,mouseWorld);
    if(aiming===i)return commitSkill(i,aimTargetFor(i));
    aiming=i;updateIndicator();return;
  }
  return priorAim.apply(this,arguments);
};
const priorMobile=mobileAimRefresh149o;
mobileAimRefresh149o=function(a){
  const result=priorMobile.apply(this,arguments);
  if(own()&&a?.kind==='skill'&&a.i===2&&!a.moved){
    const choices=allies().sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp||Math.hypot(x.x-charX,x.z-charZ)-Math.hypot(y.x-charX,y.z-charZ));
    if(choices.length){a.p={x:choices[0].x,z:choices[0].z};mobileMouse149o(a.p);updateIndicator();}
  }
  return result;
};
