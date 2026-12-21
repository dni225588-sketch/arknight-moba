(function dukeHud234(){
  'use strict';
  const key='duke234',h=HEROES[key],spec=DUKE_SPEC234;
  Object.assign(h.base,spec.base);
  h.range=spec.range;
  spec.skills.forEach((s,i)=>Object.assign(h.skills[i],s));
  LAN_SKILLS[key]=h.skills.map(s=>s.desc);
  tacticalDescriptions[key]=LAN_SKILLS[key].slice();
  SKILL_VFX_DATA[key]=h.skills.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
  BUILDS17[key]={style:'血液代偿 · 战斗术士',tip:typeof spec.desc==='string'?spec.desc:spec.desc[0],start:['arena_1056','arena_2003'],items:spec.recommendedBuild149m||BUILDS17.eyja.items,why:[],situ:[]};
  SHOP_BUILDS160[key]={...BUILDS17[key]};
  const exportConfig=window.__EXPANSION.config;
  window.__EXPANSION.config=function(){
    const c=exportConfig.apply(this,arguments);c.heroes[key]=JSON.parse(JSON.stringify(spec));return c;
  };
  // This boss uses the uploaded NPC story portrait. No E2 illustration or
  // operator selection voice is supplied. Never promote the icon to full art.
  const portrait={portrait:DUKE_ART234.portrait,portraitPosition:'48% 0%',portraitOpacity:.75,
    skin:'剧情立绘',eye:[.466,.070],anchor:[.511,.32]};
  window.__DRAFT_PRESENTATION_RELEASE201.portraits[key]=portrait;
  DRAFT_PRESENTATION149V.heroes[key]={...portrait};
  const own=()=>LAN.active?LAN.me?.duke234:null;
  const blood=()=>hero.key===key&&!own()?.possessed;
  const forceSummon=()=>own()&&!LAN.snapshot?.units?.some(u=>u.kind==='amber234'&&u.ownerId===LAN.me.id&&u.alive&&Math.hypot(u.x-LAN.me.x,u.z-LAN.me.z)<=12);
  const costs=i=>spec.skills[i].blood[Math.max(0,(skillLv[i]||1)-1)]+(i===1&&forceSummon()?15:0);
  const cdRanks=[[14,13,12,11,10],[10,9,8,7,6],[120,100,80]];
  const lastCd=skillCdBase;
  skillCdBase=function(i){
    if(!blood()||!cdRanks[i])return lastCd.apply(this,arguments);
    return cdRanks[i][Math.max(0,(skillLv[i]||1)-1)];
  };
  const lastIndicator=indicatorSkill;
  indicatorSkill=function(i,id=hero.key){
    const sk=lastIndicator.apply(this,arguments);
    if(id!==key)return sk;
    if(i===0)return own()?.controlled?{...sk,self:true,shape:'selfCircle',range:4.5,aoe:4.5}:{...sk,self:false,shape:'circle',range:18,aoe:4.5};
    if(i===1)return {...sk,self:true,shape:'selfCircle',range:12,aoe:12};
    return {...sk,self:false,shape:'line',range:24,width:2.4};
  };
  const previousCharge=tacticalCharges,previousCD=tacticalCooldown;
  tacticalCharges=function(i){
    if(i===1&&blood()&&own())return skillLv[i]>0?own().charges:-1;
    return previousCharge.apply(this,arguments);
  };
  tacticalCooldown=function(i){
    if(i===1&&blood()&&own())return own().charges>0?0:own().nextIn;
    return previousCD.apply(this,arguments);
  };
  const lastStatus=tacticalStatus;
  tacticalStatus=function(i){
    const s=own();
    if(s?.possessed&&i===2)return '支配 '+s.remaining.toFixed(1)+'s';
    if(!s||!skillLv[i]||!blood()||aiming===i)return lastStatus.apply(this,arguments);
    if(i===1)return '×'+s.charges+'/2'+(s.charges<2?' '+s.nextIn.toFixed(1)+'s':'');
    if(i===2&&tacticalCooldown(i)<=.05)return s.unlocked?'可支配':'等待残血';
    if(i===0&&s.controlled&&tacticalCooldown(0)<=.05)return '立即解控';
    if(tacticalCooldown(i)<=.05&&s.blood<costs(i))return '生命代偿';
    return lastStatus.apply(this,arguments);
  };
  const tt=tacticalTooltip;
  tacticalTooltip=function(){
    const r=tt.apply(this,arguments),i=tacticalTip,tip=tacticalUI?.tip;
    if(i<0||!blood()||!spec.skills[i]||!tip||tip.hidden)return r;
    const line=tip.querySelector('small');
    if(line)line.innerHTML=line.innerHTML.replace(/法力\s*0/,'血液 '+costs(i)+(i===1&&forceSummon()?'（含强召 +15）':''));
    return r;
  };
  const baseBegin=beginAim,baseCommit=commitSkill,baseMobile=mobileAimStart149o;
  function blocked(i){
    const s=own();if(!s)return false;
    if(s.possessed&&i===2){notify21('支配期间可使用普攻、Q、E');return true;}
    if(blood()&&i===2&&skillLv[i]>0&&tacticalCooldown(i)<=0&&!s.unlocked){
      notify21('射程内需有生命低于'+(25+skillLv[i]*5)+'%的敌方干员');return true;
    }
    return false;
  }
  beginAim=function(i){
    if(blocked(i))return stopAim();
    if(blood()&&own()&&i===0&&own().controlled&&skillLv[0]>0&&tacticalCooldown(i)<=0)
      return commitSkill(i,{x:charX,z:charZ});
    return baseBegin.apply(this,arguments);
  };
  commitSkill=function(i,p){
    if(blocked(i))return stopAim();
    if(!own()||!blood())return baseCommit.apply(this,arguments);
    if(!LAN.me.alive||!skillLv[i]||tacticalCooldown(i)>0)return stopAim();
    if(i===1||i===0&&own().controlled)p={x:LAN.me.x,z:LAN.me.z};
    if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return stopAim();
    return baseCommit.call(this,i,{x:p.x,z:p.z});
  };
  mobileAimStart149o=function(e,kind,i,el){
    if(kind==='skill'&&blocked(i))return false;
    const r=baseMobile.apply(this,arguments);
    if(r&&kind==='skill'&&blood()&&own()){
      const a=MOBILE149O.aim;
      a.duke234=true;a.cx=e.clientX;a.cy=e.clientY;
      mobileAimRefresh149o(a);
    }
    return r;
  };
  const css=document.createElement('style');
  css.id='crimsonHud234';
  css.textContent=`
  /* The NPC's hairline sits at the top of the transparent story canvas. */
  html.ui221 #select#select #selDetail #uBanner221>#uArt221[src="${DUKE_ART234.portrait}"]{
    object-fit:contain!important;object-position:50% 0%!important;
    transform-origin:50% 0%!important;transform:translate(12%,5%) scale(2.55)!important}
  html.ui221.mobile149o #select#select #selDetail #uBanner221>#uArt221[src="${DUKE_ART234.portrait}"]{
    transform:translate(3%,6%) scale(2.16)!important}
  /* The mobile grid overrides the original collapsed state with two ID
     selectors. Restore it only while the locked roster is actually folded. */
  html.mobile149o #draftPanel149s#draftPanel149s.draftPoolCollapsed1518 .draftCenter149s{display:block!important}
  html.mobile149o #draftPanel149s#draftPanel149s.draftPoolCollapsed1518 .draftCenter149s>[aria-hidden=true]{display:none!important}
  html.mobile149o #draftPanel149s#draftPanel149s.draftPoolCollapsed1518 .draftCenter149s>.draftSelection149s{height:100%!important}
  html.mobile149o #draftPanel149s#draftPanel149s.draftPoolCollapsed1518 .draftSpineStage149s{width:38%!important;height:62%!important;top:53%!important;right:auto!important;bottom:auto!important}
  #matchDeployment#matchDeployment#matchDeployment .deployCard[data-hero=duke234] .deployPortrait{
    background:radial-gradient(circle closest-side at 50% 38%,#9d163b 0%,#5a0e28 74%,#d4ac85 74.7%,#501226 75.4%,transparent 90%),
      linear-gradient(122deg,transparent 22%,#eaa59a44 22.3%,transparent 22.6%,transparent 81%,#eaa59a44 81.3%,transparent 81.6%),
      linear-gradient(135deg,#241621,#65132c 55%,#1b1722)!important}
  #matchDeployment#matchDeployment#matchDeployment .deployCard[data-hero=duke234] .deployPortrait>img.deployArt164{
    transform:translateY(7%) scale(var(--art-zoom))!important}
  html.crimson234 body #combatDock .vital.mana #dockMpFill{display:block!important;height:100%!important;background:linear-gradient(90deg,#8c0c33,#e1264c 65%,#ff6583)!important;opacity:1!important}
  html.crimson234 #combatDock .vital.mana{background:#411222!important}
  html.crimson234 #combatDock #dockMp{color:white!important;text-shadow:0 1px 2px #340017!important}
  /* The legacy themed HUD uses important declarations in a named CSS layer.
     Keep the unlayered fallback above for WebViews without cascade layers. */
  @layer prtsHud223{
  html.crimson234 body #combatDock .vital.mana #dockMpFill{background:#dc204a linear-gradient(90deg,#8c0c33,#e1264c 65%,#ff6583)!important}
  html.crimson234 body #combatDock .vital.mana{background:#411222!important}
  html.crimson234 body #combatDock #dockMp{color:#fff!important;text-shadow:0 1px 2px #340017!important}
  }
  html.dukeLock234 #mobileSkill2 img,html.dukeLock234 #combatDock .dukeUlt234 img{filter:grayscale(1) brightness(.56)!important}
  html.dukeReady234 #mobileSkill2,html.dukeReady234 #combatDock .dukeUlt234{box-shadow:0 0 0 2px #fd6c82,0 0 12px #e61a48!important}
  html.dukeBody234 :is(#mobileSkill2,.dockAux,.mobileSummon149o,.dukeUlt234){opacity:.4!important;pointer-events:none!important}
  #bodyTime234{position:fixed;bottom:23%;left:50%;transform:translateX(-50%);font:700 14px/1.6 system-ui;letter-spacing:.04em;padding:3px 12px;pointer-events:none;color:#fff1de;border:1px solid #c3576c;background:#33111ee6;z-index:201}
  #bodyTime234[hidden]{display:none!important}`;
  document.head.appendChild(css);
  const banner=document.createElement('div');banner.id='bodyTime234';banner.hidden=true;document.body.appendChild(banner);
  let active=false;
  function paint(){
    const s=own(),body=!!s?.possessed,duke=!!s&&!body&&blood();
    if(!s&&!active)return;
    const ready=duke&&LAN.me.alive&&skillLv[2]>0&&tacticalCooldown(2)<=.05;
    const cls=document.documentElement.classList;
    cls.toggle('crimson234',duke);cls.toggle('dukeBody234',body);
    cls.toggle('dukeLock234',!!(ready&&!s.unlocked));cls.toggle('dukeReady234',!!(ready&&s.unlocked));
    if(tacticalUI?.slots[2])tacticalUI.slots[2].btn.classList.toggle('dukeUlt234',!!s);
    banner.hidden=!body;
    if(body)tacticalText(banner,'支配 · '+hero.name+'　'+s.remaining.toFixed(1)+' s');
    active=!!s;
    if(!duke)return;
    if(tacticalUI){
      const guard=s.guardRemaining>.01?'无敌':s.guardCd>0?'免死 '+Math.ceil(s.guardCd)+'s':s.blood>=20?'免死就绪':'血液不足';
      tacticalText(tacticalUI.mp,'血液 '+Math.floor(s.blood)+' / 100　'+guard);
      tacticalUI.mpFill.style.width=Math.min(100,Math.max(0,s.blood))+'%';
      for(let i=0;i<3;i++)tacticalText(tacticalUI.slots[i].cost,costs(i));
    }
    if(MOBILE149O.enabled){
      for(const i of [1,2]){
        const el=document.querySelector('#mobileSkill'+i+' .mobileState149o');
        if(el&&skillLv[i]>0)tacticalText(el,i===1?'×'+s.charges:ready?(s.unlocked?'可支配':'未达标'):'');
      }
    }
  }
  const hud=tacticalHudUpdate,phone=mobileHud149o;
  tacticalHudUpdate=function(force){
    const stamp=tacticalStamp,r=hud.apply(this,arguments);
    if(force||stamp!==tacticalStamp||!LAN.active)paint();
    return r;
  };
  mobileHud149o=function(){
    const stamp=MOBILE149O.lastHud,r=phone.apply(this,arguments);
    if(stamp!==MOBILE149O.lastHud)paint();
    return r;
  };
})();
