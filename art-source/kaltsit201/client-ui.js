const KALTSIT_UI201=(()=>{
 'use strict';
 const h=HEROES.kaltsit,meta=ASSETS_KALTSIT201,framing=meta.portraitFraming;
 // Older generic normalizers apply another range multiplier: these are already world units.
 h.range=SPEC_KALTSIT201.doctor.range;for(const i of[0,1]){h.skills[i].range=SPEC_KALTSIT201.doctor.range;h.skills[i].radius=i===0?SPEC_KALTSIT201.doctor.range:SPEC_KALTSIT201.e.coneRange;}if(HERO_UNITS.hu_kaltsit)HERO_UNITS.hu_kaltsit.range=h.range;
 LAN_SKILLS.kaltsit=h.skills.map(s=>s.desc);tacticalDescriptions.kaltsit=LAN_SKILLS.kaltsit;
 SKILL_VFX_DATA.kaltsit=h.skills.map((s,i)=>({name:s.name,color:s.color||['#85cfb3','#78bdb1','#e8bf71'][i],shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
 PORTRAITS19.kaltsit={src:meta.portrait,w:framing.width,h:framing.height,eye:framing.eye,face:framing.faceWidth};
 DRAFT_PRESENTATION149V.heroes.kaltsit={...(DRAFT_PRESENTATION149V.heroes.kaltsit||{}),portrait:meta.portrait,skin:'初始外观'};
 const focal=deploymentFocal179;deploymentFocal179=function(key){return key==='kaltsit'?[49.1,15.1,1.04]:focal.apply(this,arguments);};
 BUILDS17.kaltsit={style:'医师协同 · 召唤战士',tip:'普攻治疗友军与M3；点按Q/E原地指令，拖拽或Shift+技能键部署。双击自身右键、摇杆双点或M3状态按钮召回。',start:['arena_1056','arena_2003'],items:['arena_3115','arena_3116','arena_3152','arena_3065','arena_3157','arena_3089'],why:['攻速与法强协同治疗和兽形普攻','生命与持续控制','短程主动机动','治疗及耐久','主动凝滞保护本体','后期法强成长'],situ:['arena_3102','arena_3135','arena_3001']};
 const config=window.__EXPANSION.config;window.__EXPANSION.config=function(){const c=config.apply(this,arguments);c.heroes.kaltsit=JSON.parse(JSON.stringify(h));return c;};
 const own=()=>LAN.active&&LAN.me?.hero==='kaltsit',state=()=>own()?LAN.me.kaltsit201:null;let chip=null,writes=0,last='';
 function button(i){const p=LAN.me,s=state();if(!s)return null;const lv=p.skillLv?.[i]||0,cd=Math.max(0,p.skillCd?.[i]||0),can=[s.qCanCast,s.eCanCast,s.rCanCast][i],active=i===0?s.qRemaining>0:i===2?s.rRemaining>0:false;
  return{active,canCast:can!==false,cd,text:!lv?'未学习':s.petMode==='dead'&&i>0?'等待重构':active?(i===2?'熔毁 ':'加固 ')+Math.ceil(i===2?s.rRemaining:s.qRemaining)+'s':cd>.05?'冷却中':can===false?'暂不可用':'就绪'};
 }
 function mount(){const dock=document.getElementById('dockResources');if(!dock)return;if(!chip||!chip.isConnected){chip=document.createElement('button');chip.id='kaltsitPetStatus201';chip.type='button';chip.className='kaltsitPetStatus201';chip.hidden=true;chip.innerHTML='<i aria-hidden="true"></i><span></span><b aria-hidden="true">↶</b>';chip.setAttribute('aria-label','召回Mon3tr至跟随状态');let touchAt=-Infinity;chip.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')return;e.preventDefault();e.stopPropagation();touchAt=performance.now();window.__KALTSIT_INPUT201?.recall();});chip.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(performance.now()-touchAt>600)window.__KALTSIT_INPUT201?.recall();});dock.append(chip);}}
 function paint(){mount();const s=state();if(!chip)return;chip.hidden=!s;if(!s){last='';return;}const pet=LAN.snapshot?.units?.find(u=>u.id===s.petId&&u.kaltsitPet201&&u.alive),dead=s.petMode==='dead',label=dead?'M3 重构 '+Math.ceil(s.rebuildRemaining||0)+'s':'M3 '+(s.petMode==='deployed'?'驻守':'跟随')+(pet?' '+Math.ceil(pet.hp/Math.max(1,pet.maxHp)*100)+'%':'')+(s.rRemaining>0?' · R '+Math.ceil(s.rRemaining)+'s':''),sig=label+'|'+dead+'|'+!!LAN.me.alive;
  if(sig!==last){last=sig;chip.querySelector('span').textContent=label;chip.disabled=dead||!LAN.me.alive;chip.classList.toggle('rebuilding201',dead);chip.title=dead?'Mon3tr重构中':(pet?'Mon3tr '+Math.ceil(pet.hp)+' / '+Math.ceil(pet.maxHp)+' · ':'')+'点击召回。Q/E点按原地指令，拖拽部署；双击技能召回。';writes++;}
  for(let i=0;i<3;i++){const b=button(i),slot=tacticalUI?.slots?.[i];for(const el of[slot?.btn,document.getElementById('mobileSkill'+i)])if(el){el.classList.toggle('kaltsitUnavailable201',!b.canCast);el.classList.toggle('kaltsitActive201',b.active);el.setAttribute('aria-label',['Q','E','R'][i]+' '+h.skills[i].name+' · '+b.text);}if(slot)tacticalText(slot.state,b.text);}
 }
 const status=tacticalStatus;tacticalStatus=function(i){return own()?button(i)?.text||status.apply(this,arguments):status.apply(this,arguments);};
 const hud=tacticalHudUpdate;tacticalHudUpdate=function(){const out=hud.apply(this,arguments);paint();return out;};
 const mobile=mobileHud149o;mobileHud149o=function(){const out=mobile.apply(this,arguments);paint();return out;};
 const clearBase=combatClear;combatClear=function(){if(chip)chip.hidden=true;last='';return clearBase.apply(this,arguments);};
 return Object.freeze({paint,button,state:()=>({active:own(),visible:!!chip&&!chip.hidden,label:chip?.querySelector('span')?.textContent||'',writes,placement:'existing dock resource row; no overhead pet status panel'})});
})();
window.__KALTSIT201=Object.freeze({...KALTSIT_PET201,ui:KALTSIT_UI201});
