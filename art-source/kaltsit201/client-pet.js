const KALTSIT_PET201=(()=>{
 'use strict';
 const views=new Map(),corpses=new Map(),seen=new Set();let scope=null,lastTime=-1,pending=false,created=0,released=0;
 function body(base){const skeleton=new spine.Skeleton(base.data),stateData=new spine.AnimationStateData(base.data),state=new spine.AnimationState(stateData);state.setAnimation(0,'Idle',true);state.apply(skeleton);skeleton.updateWorldTransform();return{skeleton,stateData,state,data:base.data,scale:base.scale,centerX:base.centerX,bottom:base.bottom};}
 function create(u){const base=models.kaltsitMon3tr201;if(!base)return null;const own=LAN.me?.team||LAN.snapshot?.units?.find(q=>q.id===LAN.id)?.team||'A';
  const v={...body(base),id:u.id,net:u,mesh:new THREE.Group(),ring:null,x:u.x,z:u.z,face:u.face||1,hp:u.hp,alive:!!u.alive,team:u.team===own?'A':'E',isObj:false,isMob:false,isHero:false,kaltsitPetView201:true,noBar23:true,sizeMul:1,barY:base.kaltsitCalibration201.worldHeight/CHAR_SCALE+.65,dieT:0,anim:'Idle',type:{isHero:false,hp:u.maxHp,ad:u.ad,armor:u.armor,mr:u.mr,name:'Mon3tr',color:u.team===own?'#84d4c4':'#e69b85',barY:base.kaltsitCalibration201.worldHeight/CHAR_SCALE+.65},kaltsitBusyUntil201:0};
  scene.add(v.mesh);enemies.push(v);LAN.views.set(u.id,v);views.set(u.id,v);created++;return v;
 }
 function release(id,death=false){const v=views.get(id);if(!v)return;views.delete(id);LAN.views.delete(id);const n=enemies.indexOf(v);if(n>=0)enemies.splice(n,1);if(v.mesh){scene.remove(v.mesh);disposeObj(v.mesh);v.mesh=null;}
  if(death&&v.data.findAnimation('Die')){v.state.clearTracks();v.state.setAnimation(0,'Die',false);v.corpseAge201=0;v.corpseDuration201=Math.min(1.5,v.data.findAnimation('Die').duration);v.corpseUntil201=lastTime+v.corpseDuration201;corpses.set(id,v);while(corpses.size>4){const first=corpses.keys().next().value;corpses.get(first)?.state.clearTracks();corpses.delete(first);}}
  else{v.state.clearTracks();v.state.clearListeners?.();}released++;
 }
 function play(v,name,time,windup,contact){const data=v?.data||v?.skeleton?.data;if(!data?.findAnimation(name))return;const e=v.state.setAnimation(0,name,false);e.mixDuration=.08;e.timeScale=windup>0&&contact>0?Math.max(.5,Math.min(3.5,contact/windup)):1;v.state.addAnimation(0,'Idle',true,0);v.anim=name;v.kaltsitBusyUntil201=time+e.animation.duration/e.timeScale;}
 function actor(id){if(id===LAN.id&&LAN.me?.hero==='kaltsit'){const m=mode==='walk'?build:battle;return{unit:LAN.me,model:m,skeleton:m.skeleton,state:m.state,x:charX,z:charZ,face,sizeMul:hero.sizeMul||1,local:true};}const v=views.get(id)||corpses.get(id)||LAN.views.get(id);if(!v?.skeleton)return null;const model=v.useWalk&&v.wSkeleton?{skeleton:v.wSkeleton,state:v.wState,scale:v.wScale,centerX:v.wCenterX,bottom:v.wBottom}:v;return{unit:v.net,model,skeleton:model.skeleton,state:model.state,x:v.x,z:v.z,face:v.face||1,sizeMul:v.sizeMul||1,view:v,local:false};}
 function events(snap){for(const e of snap.events||[]){if(e.type!=='kaltsit201'||e.id==null||seen.has(e.id))continue;seen.add(e.id);if(seen.size>1024)seen.delete(seen.values().next().value);if(!Number.isFinite(e.time)||snap.time-e.time>1||e.time-snap.time>.1)continue;
  const id=e.actor||e.from,v=views.get(id),a=actor(id),owner=snap.units.find(u=>u.id===(e.owner||e.from)),petR=e.meltdown===true||e.empowered===true||(owner?.kaltsit201?.rRemaining||0)>0;
  if(e.action==='healStart'&&a&&a.unit?.hero==='kaltsit'){const model=a.local?battle:(a.view||a.model);play(model,'Attack',snap.time,e.windup||SPEC_KALTSIT201.doctor.windup,ASSETS_KALTSIT201.attackContact.doctor);}
  if(e.action==='petAttack'&&v)play(v,petR?'Skill_2':'Attack',snap.time,e.windup||(petR?SPEC_KALTSIT201.pet.meltdownWindup:SPEC_KALTSIT201.pet.windup),petR?ASSETS_KALTSIT201.attackContact.petMeltdown:ASSETS_KALTSIT201.attackContact.pet);
  if(e.action==='eCast'&&v&&e.mode!=='deploy'&&e.mode!=='recall')play(v,'Skill',snap.time,0,0);
  if(e.action==='petDeath'&&v)release(id,true);
 }}
 function sync(snap){const next=(typeof local23!=='undefined'&&local23)||LAN.room?.code||'preview';if(scope!==next||snap.time<lastTime-.1){clear();scope=next;}lastTime=snap.time;
  const rows=(snap.units||[]).filter(u=>u.kaltsitPet201===true&&u.alive&&u.visible!==false),ids=new Set(rows.map(u=>u.id));
  if(rows.length&&!models.kaltsitMon3tr201&&!pending){pending=true;loadKaltsitModels201().then(()=>{if(LAN.active&&LAN.snapshot)sync(LAN.snapshot);}).catch(e=>console.warn('Kaltsit pet model',e)).finally(()=>pending=false);}
  for(const u of rows)if(!views.has(u.id))create(u);
  // Absent/hidden pets disappear immediately; only an actual visible death event gets a corpse.
  const dying=new Set((snap.events||[]).filter(e=>e.type==='kaltsit201'&&e.action==='petDeath'&&Number.isFinite(e.time)&&snap.time-e.time<.5).map(e=>e.actor||e.from));
  for(const id of [...views.keys()])if(!ids.has(id))release(id,dying.has(id));
 }
 const oldMob=mobPlay;mobPlay=function(v){if(v?.kaltsitPetView201)return;return oldMob.apply(this,arguments);};
 const oldSync=lanSync;lanSync=function(snap){sync(snap);const out=oldSync.apply(this,arguments);for(const u of snap.units||[]){const v=views.get(u.id);if(!v)continue;v.net=u;v.alive=u.alive&&u.visible!==false;v.hp=u.hp;v.type.hp=u.maxHp;if(snap.time>=v.kaltsitBusyUntil201&&v.anim!=='Idle'){v.anim='Idle';v.state.setAnimation(0,'Idle',true);}}events(snap);return out;};
 const oldFrame=lanFrame;lanFrame=function(dt){for(const[id,v]of corpses){v.corpseAge201+=Math.max(0,dt);if(v.corpseAge201>=v.corpseDuration201||(LAN.snapshot?.time??lastTime)>=v.corpseUntil201){v.state.clearTracks();v.state.clearListeners?.();corpses.delete(id);}else{v.state.update(dt);v.state.apply(v.skeleton);v.skeleton.updateWorldTransform();}}return oldFrame.apply(this,arguments);};
 function drawCorpses(){for(const v of corpses.values()){if(!skeletonInView1513(v.x,v.z))continue;poseSkeleton(v,v.x,v.z,v.face,CHAR_SCALE);fxRenderer.drawSkeleton(v.skeleton,false);}}
 function drawBars(){if(!LAN.active)return;for(const v of views.values()){if(!v.alive||!isVisible(v)||!skeletonInView1513(v.x,v.z))continue;const p=worldToScreen(v.x,v.barY*CHAR_SCALE,v.z),w=Math.max(MOBILE149O.enabled?27:32,Math.min(58,pxPerWorld(v.x,v.z)*2.6)),h=MOBILE149O.enabled?3:4;if(p.x<0||p.x>cssW||p.y<4||p.y>cssH)continue;const x=p.x-w/2,y=p.y-4,f=Math.max(0,Math.min(1,v.hp/Math.max(1,v.type.hp)));uctx.save();uctx.globalAlpha=.92;uctx.fillStyle='#102124';uctx.fillRect(x-1,y-1,w+2,h+2);uctx.fillStyle='#442b30';uctx.fillRect(x,y,w,h);uctx.fillStyle=v.team==='A'?'#81d7c5':'#e69b85';uctx.fillRect(x,y,w*f,h);const shield=Math.min(1-f,Math.max(0,v.net?.shield||0)/Math.max(1,v.type.hp));if(shield>0){uctx.fillStyle='#e9eee4';uctx.fillRect(x+w*f,y,w*shield,h);}uctx.restore();}}
 const oldDraw=drawUI;drawUI=function(){const out=oldDraw.apply(this,arguments);drawBars();return out;};
 function clear(){for(const id of [...views.keys()])release(id);for(const v of corpses.values()){v.state.clearTracks();v.state.clearListeners?.();}corpses.clear();seen.clear();lastTime=-1;}
 const oldClear=combatClear;combatClear=function(){clear();return oldClear.apply(this,arguments);};
 const oldStart=lanStartView;lanStartView=function(){clear();return oldStart.apply(this,arguments);};
 const oldMapClear=clearMapObjs;clearMapObjs=function(){clear();return oldMapClear.apply(this,arguments);};
 window.addEventListener('pagehide',clear,{once:true});
 return Object.freeze({actor,clear,drawCorpses,status:()=>({views:views.size,corpses:corpses.size,created,released,models:['kaltsit201','kaltsitWalk201','kaltsitMon3tr201'].map(k=>({key:k,ready:!!models[k],calibration:models[k]?.kaltsitCalibration201})),petViews:[...views.values()].map(v=>({id:v.id,owner:v.net?.owner,x:v.x,z:v.z,hp:v.hp,animation:v.state.getCurrent(0)?.animation?.name,scale:v.scale,bottom:v.bottom}))})});
})();
