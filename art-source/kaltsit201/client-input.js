const KALTSIT_INPUT201=(()=>{
 'use strict';
 const own=()=>LAN.active&&LAN.me?.hero==='kaltsit'&&LAN.me?.id===LAN.id;
 const playable=()=>own()&&LAN.me.alive&&!gameResult&&!consoleOpen&&!window.__LOAD_UI?.blocking&&!window.__REPLAY165?.active&&!window.__CLOUD_LOBBY199?.status?.().watching&&!document.querySelector('#shop.open')&&!(document.getElementById('lanPanel')?.hidden===false)&&!(document.getElementById('draftPanel149s')?.hidden===false);
 const ident=u=>u?.net?.id??u?.id,raw=u=>u?.net||u;let locked=null,enemyOrder=null,gesture=null,stick=null,lastClick=-Infinity,heldSkill=null;
 function self(){return{id:LAN.id,net:LAN.me,x:charX,z:charZ,alive:LAN.me?.alive,team:'A',type:{isHero:true,barY:hero.barY||8.2}};}
 function healable(u,injured=false){const n=raw(u);return!!(u?.alive&&n&&n.visible!==false&&n.team===LAN.me?.team&&(n.kind==='hero'||n.kaltsitPet201&&n.owner===LAN.id)&&(!injured||n.hp<n.maxHp-1e-6)&&Math.hypot(u.x-LAN.me.x,u.z-LAN.me.z)<=SPEC_KALTSIT201.doctor.range+.01&&isVisible(u));}
 function allies(injured=false){return[...LAN.views.values(),self()].filter(u=>healable(u,injured));}
 const oldCandidates=unitCandidates181;
 const enemiesForDoctor=()=>oldCandidates().filter(u=>u.alive&&raw(u).team!==LAN.me?.team&&raw(u).visible!==false&&isVisible(u));
 // The generic auto enemy-focus/ring must not turn a healing attack into damage.
 // Other heroes retain their exact candidate function and target rules.
 unitCandidates181=function(){return own()?[]:oldCandidates.apply(this,arguments);};
 function targetAt(x,y,rows=[...allies(),...enemiesForDoctor()]){return rows.map(u=>{const b=targetBounds181(u),score=Math.hypot((x-b.x)/Math.max(18,b.rx),(y-b.y)/Math.max(22,b.ry));return{u,score};}).filter(r=>r.score<1.3).sort((a,b)=>a.score-b.score)[0]?.u||null;}
 function chooseHeal(){const rows=allies(true),explicit=locked&&rows.find(u=>ident(u)===locked);if(explicit)return explicit;locked=null;return rows.find(u=>raw(u).kaltsitPet201&&raw(u).owner===LAN.id)||rows.filter(u=>ident(u)!==LAN.id).sort((a,b)=>raw(a).hp/raw(a).maxHp-raw(b).hp/raw(b).maxHp)[0]||rows.find(u=>ident(u)===LAN.id)||null;}
 function issue(unit,manual=false){if(!playable())return false;const u=unit||chooseHeal();if(!u)return false;const n=raw(u),friendly=healable(u);if(!friendly&&!enemiesForDoctor().includes(u))return false;if(manual){locked=friendly?ident(u):null;enemyOrder=friendly?null:ident(u);TARGETING181.miniGoal=null;lolMoveTarget21=null;lanCmd({type:'move',x:0,z:0});}return lanCmd({type:'attack',target199:ident(u),p:{x:u.x,z:u.z},[friendly?'kaltsitHeal201':'kaltsitPetOrder201']:true});}
 function attack(){const manual=enemyOrder&&enemiesForDoctor().find(u=>ident(u)===enemyOrder);return issue(manual||chooseHeal(),true);}
 const controller=createKaltsitInput201({ready:playable,skillReady:i=>playable()&&!!(skillLv[i]>0)&&(i===2?LAN.me.kaltsit201?.rCanCast:i===0?LAN.me.kaltsit201?.qCanCast:LAN.me.kaltsit201?.eCanCast)!==false&&tacticalCooldown(i)<=.05&&champMana>=(skills[i].mana||0),deployed:()=>LAN.me?.kaltsit201?.petMode==='deployed',actor:()=>({x:LAN.me?.x??charX,z:LAN.me?.z??charZ}),send:c=>{recallCancel(c.type==='skill'?'施法':'指挥Mon3tr');return lanCmd(c);},attack});
 const oldCommand=lanCmd;lanCmd=function(c){
  if(own()&&c?.type==='attack'){
   const id=c.target199??c.target,u=id!=null?[...LAN.views.values(),self()].find(v=>ident(v)===id):null;
   if(u){const friendly=healable(u);if(!friendly&&!enemiesForDoctor().includes(u))return false;c={...c,target199:id,p:{x:u.x,z:u.z},kaltsitHeal201:friendly,kaltsitPetOrder201:!friendly};delete c.target;delete c.autoAttack199;delete c.hardLock200;}
   else if(c.kaltsitHeal201||c.kaltsitPetOrder201)return false;
  }
  return oldCommand.apply(this,[c]);
 };
 const oldHover=hoverTarget181;hoverTarget181=function(){return own()?targetAt((mouseNDC.x*.5+.5)*cssW,(1-(mouseNDC.y*.5+.5))*cssH):oldHover.apply(this,arguments);};
 const oldIssue=issueAttack181;issueAttack181=function(now=performance.now()){if(!own())return oldIssue.apply(this,arguments);if(!playable()||(LAN.me.basicAttackCd199??LAN.me.cd)>.32||LAN.me.attack188?.phase==='windup')return null;const u=chooseHeal();if(u){issue(u);TARGETING181.lastAttack=now;}return u;};
 window.__TARGETING181.attack=issueAttack181;
 const oldMobile=mobileAttack149o;mobileAttack149o=function(){if(!own())return oldMobile.apply(this,arguments);return attack();};
 function world(e){const r=mapCanvas.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),ray=new THREE.Raycaster(),hit=new THREE.Vector3();ray.setFromCamera(v,camera);return ray.ray.intersectPlane(groundPlane,hit)?{x:hit.x,z:hit.z}:null;}
 function mobilePoint(e,g){return mobileRangePoint149o(LAN.me,e.clientX-g.x,e.clientY-g.y,cameraBasis(),SPEC_KALTSIT201.pet.deployRange,70);}
 const stop=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
 function capture(e,g){gesture=g;try{e.target.setPointerCapture(e.pointerId);}catch{}}
 const oldAimStart=mobileAimStart149o;mobileAimStart149o=function(e,kind,i,el){const out=oldAimStart.apply(this,arguments);if(out&&own()&&kind==='skill'&&i<2){const a=MOBILE149O.aim;a.kaltsit201=true;controller.beginSkill(i,e.pointerId,e.clientX,e.clientY,a.p);aiming=-1;indicatorGroup.visible=false;}return out;};
 const oldAimMove=mobileAimMove149o;mobileAimMove149o=function(e){const out=oldAimMove.apply(this,arguments),a=MOBILE149O.aim;if(a?.kaltsit201)controller.moveSkill(e.pointerId,e.clientX,e.clientY,a.p);return out;};
 const oldAimRelease=mobileAimRelease149o;mobileAimRelease149o=function(e,canceled=false){const a=MOBILE149O.aim;if(!a?.kaltsit201)return oldAimRelease.apply(this,arguments);if(a.id!==e.pointerId)return;controller.moveSkill(e.pointerId,e.clientX,e.clientY,a.p);MOBILE149O.aim=null;MOBILE149O.root.classList.remove('aiming149o','cancel149o');document.getElementById('mobileAimPoint149o')?.setAttribute('hidden','');stopAim();controller.endSkill(e.pointerId,canceled||a.cancel||!playable());};
 window.addEventListener('pointerdown',e=>{
  if(!playable()||e.pointerType==='mouse'&&e.button!==0)return;
  const stickEl=e.target.closest?.('#mobileStick149o');if(stickEl&&e.pointerType!=='mouse'){stick={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),travel:0};return;}
  if(gesture){if(e.target.closest?.('#mobileAttack149o,.mobileSkill149o'))stop(e);return;}
  const atk=e.target.closest?.('#mobileAttack149o');if(atk&&MOBILE149O.enabled){if(controller.beginAttack(e.pointerId,e.clientX,e.clientY,mobileDefaultPoint149o(SPEC_KALTSIT201.pet.deployRange,false))){MOBILE149O.attack=null;capture(e,{kind:'attack',id:e.pointerId,x:e.clientX,y:e.clientY,mobile:true});stop(e);}return;}
  const index=[0,1].find(i=>{const b=MOBILE149O.enabled?document.getElementById('mobileSkill'+i):tacticalUI?.slots?.[i]?.btn;return b&&(e.target===b||b.contains(e.target));});
  if(index!==undefined){const b=MOBILE149O.enabled?document.getElementById('mobileSkill'+index):tacticalUI.slots[index].btn;if(!(skillLv[index]>0))return;if(MOBILE149O.enabled){if(!mobileAimStart149o(e,'skill',index,b))return;}else if(!controller.beginSkill(index,e.pointerId,e.clientX,e.clientY,{x:mouseWorld.x,z:mouseWorld.z}))return;capture(e,{kind:'skill',id:e.pointerId,index,mobile:MOBILE149O.enabled});stop(e);return;}
  if(e.target.tagName==='CANVAS'&&e.button===0&&!MOBILE149O.enabled){if(controller.beginAttack(e.pointerId,e.clientX,e.clientY,world(e))){capture(e,{kind:'attack',id:e.pointerId,x:e.clientX,y:e.clientY,mobile:false});stop(e);}}
  else if(e.target.tagName==='CANVAS'&&MOBILE149O.enabled){const u=targetAt(e.clientX,e.clientY);if(u){capture(e,{kind:'select',id:e.pointerId,x:e.clientX,y:e.clientY,target:ident(u),mobile:true});stop(e);}}
 },{capture:true,passive:false});
 window.addEventListener('pointermove',e=>{
  if(stick?.id===e.pointerId)stick.travel=Math.max(stick.travel,Math.hypot(e.clientX-stick.x,e.clientY-stick.y));
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  if(g.kind==='select'){g.travel=Math.max(g.travel||0,Math.hypot(e.clientX-g.x,e.clientY-g.y));}
  else if(g.kind==='skill'){if(g.mobile)mobileAimMove149o(e);else controller.moveSkill(e.pointerId,e.clientX,e.clientY,world(e));}
  else controller.moveAttack(e.pointerId,e.clientX,e.clientY,g.mobile?mobilePoint(e,g):world(e));
  stop(e);
 },{capture:true,passive:false});
 function finish(e,cancelled){if(stick?.id===e.pointerId){const s=stick;stick=null;if(!cancelled&&playable())controller.stickTap(e.clientX,e.clientY,performance.now()-s.at,s.travel);}
  const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;lastClick=performance.now();
  if(g.kind==='select'){if(!cancelled&&(g.travel||0)<14){const u=[...allies(),...enemiesForDoctor()].find(u=>ident(u)===g.target);if(u)issue(u,true);}}
  else if(g.kind==='skill'){if(g.mobile)mobileAimRelease149o(e,cancelled);else{controller.moveSkill(e.pointerId,e.clientX,e.clientY,world(e));controller.endSkill(e.pointerId,cancelled);}}
  else{controller.moveAttack(e.pointerId,e.clientX,e.clientY,g.mobile?mobilePoint(e,g):world(e));const short=controller.state().attack&&!controller.state().attack.held;if(!g.mobile&&short&&!cancelled){const target=targetAt(e.clientX,e.clientY);if(target){locked=healable(target)?ident(target):null;enemyOrder=healable(target)?null:ident(target);}}controller.endAttack(e.pointerId,cancelled);}
  document.getElementById('mobileAttack149o')?.classList.remove('kaltsitDeploy201');stop(e);
 }
 window.addEventListener('pointerup',e=>finish(e,false),{capture:true,passive:false});window.addEventListener('pointercancel',e=>finish(e,true),{capture:true,passive:false});window.addEventListener('lostpointercapture',e=>finish(e,true),{capture:true,passive:false});
 window.addEventListener('click',e=>{const button=e.target.closest?.('.skillAction'),skill=button&&[0,1].some(i=>tacticalUI?.slots?.[i]?.btn===button),mobile=e.target.closest?.('#mobileSkill0,#mobileSkill1,#mobileAttack149o');if(own()&&performance.now()-lastClick<600&&(e.target.tagName==='CANVAS'||skill||mobile)){stop(e);}},{capture:true,passive:false});
 // Generic combat200 right-click targeting sees no enemy candidates for this healer.
 window.addEventListener('mousedown',e=>{if(!playable()||MOBILE149O.enabled||e.button!==2||e.target.tagName!=='CANVAS')return;const u=targetAt(e.clientX,e.clientY);if(!u)return;if(ident(u)===LAN.id){if(heldSkill!=null)controller.skillOrder(heldSkill,'recall',LAN.me);else if(!controller.selfRight(e.clientX,e.clientY))issue(u,true);}else issue(u,true);stop(e);},{capture:true,passive:false});
 window.addEventListener('keydown',e=>{if(!playable()||MOBILE149O.enabled||inputGuardEditable155(e)||inputGuardComposing155(e))return;const i=[0,1].find(i=>e.code===actionKey21('skill'+i));if(i===undefined){if(e.code==='Escape')reset();return;}if(e.ctrlKey||e.altKey||e.metaKey||!(skillLv[i]>0))return;if(e.repeat){stop(e);return;}heldSkill=i;if(e.shiftKey)controller.skillOrder(i,'deploy',mouseWorld);else controller.tap(i,LAN.me);stop(e);},true);
 window.addEventListener('keyup',e=>{if(heldSkill!=null&&e.code===actionKey21('skill'+heldSkill))heldSkill=null;},true);
 function reset(){controller.reset();gesture=stick=null;heldSkill=locked=enemyOrder=null;MOBILE149O.attack=null;if(MOBILE149O.aim?.kaltsit201){MOBILE149O.aim=null;MOBILE149O.root?.classList.remove('aiming149o','cancel149o');}document.getElementById('mobileAttack149o')?.classList.remove('kaltsitDeploy201');}
 const oldReset=mobileReset149o;mobileReset149o=function(){if(own())reset();return oldReset.apply(this,arguments);};
 const oldClear=combatClear;combatClear=function(){reset();return oldClear.apply(this,arguments);};
 const sync=lanSync;lanSync=function(){const previous=LAN.me?.hero,out=sync.apply(this,arguments);if(previous!==LAN.me?.hero||!LAN.me?.alive)reset();if(locked&&!allies().some(u=>ident(u)===locked))locked=null;if(enemyOrder&&!enemiesForDoctor().some(u=>ident(u)===enemyOrder))enemyOrder=null;return out;};
 const render=bloomRender;bloomRender=function(){if(own()){const ring=scene.getObjectByName('persistent-target-ring-200');if(ring)ring.visible=false;}return render.apply(this,arguments);};
 const draw=drawUI;drawUI=function(){const out=draw.apply(this,arguments);if(!own())return out;const s=controller.state(),p=s.skill?.moved?s.skill.p:s.attack?.held?s.attack.p:null;document.getElementById('mobileAttack149o')?.classList.toggle('kaltsitDeploy201',!!s.attack?.held);if(!p)return out;const me=LAN.me,r=SPEC_KALTSIT201.pet.deployRange;uctx.save();uctx.strokeStyle=Math.hypot(p.x-me.x,p.z-me.z)<=r+.01?'#9bdcc2':'#de947b';uctx.lineWidth=1.25;uctx.setLineDash([5,5]);uctx.beginPath();for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,q=worldToScreen(me.x+r*Math.cos(a),.17,me.z+r*Math.sin(a));i?uctx.lineTo(q.x,q.y):uctx.moveTo(q.x,q.y);}uctx.closePath();uctx.stroke();const q=worldToScreen(p.x,.18,p.z);uctx.setLineDash([]);uctx.beginPath();uctx.arc(q.x,q.y,7,0,Math.PI*2);uctx.stroke();uctx.restore();return out;};
 window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});window.addEventListener('pagehide',reset,{once:true});
 return Object.freeze({recall:()=>playable()&&controller.recall(),reset,state:()=>({...controller.state(),locked,enemyOrder,gesture:gesture&&{...gesture}}),attack:()=>issueAttack181(),select:id=>{const u=[...allies(),...enemiesForDoctor()].find(u=>ident(u)===id);return u?issue(u,true):false;}});
})();
window.__KALTSIT_INPUT201=KALTSIT_INPUT201;
