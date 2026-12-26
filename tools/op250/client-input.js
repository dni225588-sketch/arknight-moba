const ours=()=>LAN.active&&specs[hero.key]&&LAN.me?.hero===hero.key&&LAN.me?.op250;
const four=()=>!!(ours()&&specs[hero.key].extraSkill202);
const scheme=()=>SET21.scheme==='lol'?'lol':'prts';
const keyName=i=>i===1&&four()?(scheme()==='lol'?'W':'空格'):i===3?'E':api.skill(hero,i).label;
const rank=i=>i===3?ours()?.extraLv||0:skillLv[i]||0;
const chargeSlot=i=>hero.key==='hellagur'&&i===1||hero.key==='chongyue'&&i===0;
function recast(i,s=ours()){
  if(!s)return false;
  if(hero.key==='chongyue')return i===3&&s.activeE>0;
  return hero.key==='crownslayer'&&(i===0&&s.activeQ>0||i===2&&!!s.smoke);
}
function abilityCost(i){
  const skill=api.skill(specs[hero.key],i);
  return recast(i)?0:skill.manaRanks250?.[Math.max(0,rank(i)-1)]??skill.mana;
}
function cool(i,s=ours()){
  if(recast(i,s))return 0;
  if(i===3)return s.extraCd||0;
  const cd=skillCd[i]||0;
  return chargeSlot(i)&&!s.charges?Math.max(cd,s.chargeCd||0):cd;
}
function unavailable(i){
  if(!LAN.me?.alive||LAN.me.stun>0||LAN.me.silence23>0||LAN.me.suppress23>0)return '无法施放';
  if(!rank(i))return '未学习';
  if(cool(i)>.001)return '冷却中';
  if((champMana||0)<abilityCost(i))return '法力不足';
  if(api.skill(hero,i).shape==='target'&&ours().blind>0)return '失明中，无法锁定目标';
  return '';
}
const cdBefore=skillCdBase, chargesBefore=tacticalCharges, recastBefore=tacticalRecast;
const coolBefore=tacticalCooldown,statusBefore=tacticalStatus;
skillCdBase=function(i){
  if(!ours())return cdBefore.apply(this,arguments);
  const s=api.skill(specs[hero.key],i);
  if(hero.key==='qiubai'&&i===1&&ours().activeR>0)return 3;
  return s.cdRanks250[Math.max(0,rank(i)-1)]??s.cd;
};
tacticalCharges=function(i){return ours()&&chargeSlot(i)?ours().charges||0:chargesBefore.apply(this,arguments);};
tacticalRecast=function(i){return ours()?recast(i):recastBefore.apply(this,arguments);};
tacticalCooldown=function(i){return ours()?cool(i):coolBefore.apply(this,arguments);};
tacticalStatus=function(i){
  const s=ours();
  if(!s)return statusBefore.apply(this,arguments);
  if(!rank(i))return '未学习';
  if(aiming===i)return '瞄准中';
  if(recast(i,s))return i===0?'收刀 '+s.count+'/3':i===2?'引爆':'终结拳';
  if(chargeSlot(i))return '×'+s.charges+'/2'+(s.chargeCd>0?' · '+Math.ceil(s.chargeCd)+'s':'');
  if(hero.key==='qiubai'&&i===2&&s.activeR>0)return '问雪 '+s.activeR.toFixed(1);
  if(hero.key==='qiubai'&&i===1&&s.slashes?.length)return '剑痕 '+s.slashes.length+'/5';
  return unavailable(i)||'就绪';
};
const prevIndicator=indicatorSkill;
indicatorSkill=function(i,key=hero.key){
  if(!specs[key])return prevIndicator.apply(this,arguments);
  const sk={...api.skill(HEROES[key],i)},s=key===hero.key?ours():null;
  if(key===hero.key)sk.label=keyName(i);
  if(key==='chongyue'&&i===1&&s?.empower&&s.power>0)sk.range=8.05;
  if(key==='crownslayer'&&i===0&&!(s?.activeQ>0))sk.self=true;
  if(sk.self){sk.shape='selfCircle';if(key==='qiubai')sk.range=9;}
  return sk;
};
function eligible(u){
  return !!(u&&u.id!==LAN.id&&u.alive&&u.visible!==false&&u.team!==LAN.me.team&&!u.untargetable&&!u.invulnerable);
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function pickTarget(point,sk){
  const me=LAN.me;
  let winner=null,best=Infinity;
  for(const u of LAN.snapshot?.units||[]){
    if(!eligible(u))continue;
    const structure=u.kind==='tower'||u.kind==='base';
    if(structure&&hero.key!=='crownslayer')continue;
    if(dist(me,u)>(structure?me.range:sk.range)+.001)continue;
    const d=dist(point,u);
    if(d<best&&d<=Math.max(MOBILE149O.enabled?4:3,u.radius||0)){winner=u;best=d;}
  }
  return winner;
}
const prevTarget=aimTargetFor;
aimTargetFor=function(i){
  const point=prevTarget.apply(this,arguments);
  if(!ours())return point;
  const sk=indicatorSkill(i);
  if(sk.self)return {x:charX,z:charZ};
  if(sk.shape==='target'){
    const u=pickTarget(point,sk);
    if(u)return {x:u.x,z:u.z,target:u.id};
  }
  if(sk.shape==='line'&&hero.key!=='chongyue'){
    const d=Math.hypot(point.x-charX,point.z-charZ);
    if(d<.001)return {x:charX+face*sk.range,z:charZ};
    return {x:charX+(point.x-charX)*sk.range/d,z:charZ+(point.z-charZ)*sk.range/d};
  }
  return point;
};
api.targets=function(i,t,sk){
  if(sk.shape==='target'){const u=pickTarget(t,sk);return u?[u]:[];}
  if(sk.self&&!(hero.key==='qiubai'&&i===2||hero.key==='crownslayer'&&i===2))return [];
  const length=Math.hypot(t.x-charX,t.z-charZ);
  const nx=length>.001?(t.x-charX)/length:face,nz=length>.001?(t.z-charZ)/length:0;
  const candidates=[];
  for(const u of LAN.snapshot?.units||[]){
    if(!eligible(u)||u.kind==='tower'||u.kind==='base')continue;
    if(sk.shape==='line'){
      if(hero.key==='chongyue'&&i===2&&u.kind!=='hero')continue;
      const dx=u.x-charX,dz=u.z-charZ,a=dx*nx+dz*nz,b=Math.abs(dx*nz-dz*nx);
      const start=hero.key==='chongyue'&&i===0?length:0,end=hero.key==='chongyue'&&i===0?length+3:length;
      if(a<start||a>end||b>sk.width/2)continue;
    }else if(sk.shape==='cone'){
      if(!coneHit(charX,charZ,t.x,t.z,sk.angle,sk.range,u.x,u.z))continue;
    }else if(dist(u,t)>(sk.radius||sk.range))continue;
    candidates.push(u);
  }
  return candidates;
};
const oldCommit=commitSkill,oldAim=beginAim;
commitSkill=function(i,p){
  if(!ours())return oldCommit.apply(this,arguments);
  stopAim();
  const reason=unavailable(i);if(reason){tacticalNotice(reason);return;}
  const sk=indicatorSkill(i);
  let point=sk.self?{x:charX,z:charZ}:p;
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return;
  if(sk.shape==='target'){
    const u=pickTarget(point,sk);
    if(!u){tacticalNotice('请选择范围内可见的敌人');return;}
    point={x:u.x,z:u.z,target:u.id};
  }
  recallCancel('施法');
  return lanCmd({type:'skill',i,p:point});
};
beginAim=function(i){
  if(!ours())return oldAim.apply(this,arguments);
  const reason=unavailable(i);if(reason){tacticalNotice(reason);return;}
  if(indicatorSkill(i).self||scheme()==='lol'||aiming===i)return commitSkill(i,aimTargetFor(i));
  aiming=i;updateIndicator();
};
const canInput=()=>!gameResult&&!consoleOpen&&!LAN.spectator&&!LAN.replay&&!window.__REPLAY165?.active&&
  !window.__LOAD_UI?.blocking&&!window.__HUD003_SHARED?.blocked?.()&&!window.__HUD003_SHARED?.displayBlocked?.()&&
  !document.querySelector('#settings21:not([hidden]),#lanPanel:not([hidden]),#draftPanel149s:not([hidden]),#matchDeployment:not([hidden]),#shop.open');
api.key=function(e){
  if(!four()||e.isComposing||inputGuardEditable155(e))return false;
  const i=['KeyQ',scheme()==='lol'?'KeyW':'Space','KeyR','KeyE'].indexOf(e.code);
  if(i<0)return false;
  if(!canInput())return false;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat&&!e.altKey&&!e.metaKey){
    if(i!==3)skillKey14(i,e);
    else if(e.ctrlKey)notify21('E 在 1、5、9、13、17 级自动升级');
    else beginAim(i);
  }
  return true;
};
// Keep the existing touch capture/cancel path. The fourth action is not a
// learnable slot, so it must not be sent through skillTryLearn21(3).
const mobileStart=mobileAimStart149o;
function lightPunch250(i,range){
  if(hero.key!=='chongyue'||i!==0)return null;
  const me=mobileMe149o();
  // A tap acquires enemies throughout dash + punch range. Stop one unit
  // before the target where possible. An aimed drag retains manual distance.
  const targets=(LAN.snapshot?.units||[]).filter(u=>eligible(u)&&u.kind!=='tower'&&u.kind!=='base');
  const u=mobileClosest149o(targets,me,me,range+3,true);
  if(!u)return null;
  const d=dist(me,u),n=Math.min(range,Math.max(.01,d-1));
  return d<.001?{x:me.x,z:me.z}:{x:me.x+(u.x-me.x)*n/d,z:me.z+(u.z-me.z)*n/d};
}
const oldRefresh250=mobileAimRefresh149o;
mobileAimRefresh149o=function(a){
  if(a?.kind==='skill'&&!a.moved&&four()){
    const target=lightPunch250(a.i,a.range);
    if(target){
      a.p=target;mobileMouse149o(target);updateIndicator();
      const marker=document.getElementById('mobileAimPoint149o');if(marker)marker.hidden=true;
      return;
    }
  }
  return oldRefresh250.apply(this,arguments);
};
mobileAimStart149o=function(e,kind,i,el){
  if(kind!=='skill'||!four())return mobileStart.apply(this,arguments);
  if(!mobilePlayable149o()||MOBILE149O.aim||!canInput())return false;
  const reason=unavailable(i);
  if(reason){notify21(reason);return false;}
  const sk=indicatorSkill(i),range=sk.range,p=lightPunch250(i,range)||mobileDefaultPoint149o(range,sk.shape==='target');
  MOBILE149O.aim={id:e.pointerId,kind,i,cx:e.clientX,cy:e.clientY,range,p,cancel:false,moved:false};
  mobileMouse149o(p);aiming=i;updateIndicator();
  MOBILE149O.root.classList.add('aiming149o');mobileHint229(false);
  return true;
};
const mobileRelease=mobileAimRelease149o;
mobileAimRelease149o=function(e,cancelled=false){
  const a=MOBILE149O.aim;
  if(a&&a.id===e.pointerId&&a.kind==='skill'&&ours()&&!cancelled&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))mobileAimMove149o(e);
  return mobileRelease.apply(this,arguments);
};
