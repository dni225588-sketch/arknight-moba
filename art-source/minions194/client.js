/* MINIONS194_BEGIN */
(function installMinions194(){
 'use strict';
 const META=__MINIONS194_META__,place=__MINIONS194_PLACE__,bodyScale=Object.freeze(__MINIONS194_BODY_SCALE__),roles=new Set(['melee','ranged','siege']);
 const S={epoch:0,cacheEpoch:0,clock:0,cache:new Map(),pending:new Map(),instances:new Set(),seen:new Map(),corpses:[],rects:[],bars:[],errors:[],disposed:0,releasedTextures:[]};
 const identity=m=>META.teams[m.team==='A'?'A':'E']?.[m.role],mobile=()=>!!(typeof MOBILE_BOOT177!=='undefined'&&MOBILE_BOOT177);
 function asset(def){return{atlas:def.atlas.url,skel:def.skel.url,png:def.png.url};}
 function load(key){
  if(S.cache.has(key))return Promise.resolve(S.cache.get(key));if(S.pending.has(key))return S.pending.get(key);
  const def=META.models[key],epoch=S.cacheEpoch,p=loadModel(asset(def)).then(base=>{
   if(epoch!==S.cacheEpoch){base.atlas177?.dispose();S.disposed++;const e=Error('Native troop load cancelled');e.name='AbortError';throw e;}
   const probe=new spine.Skeleton(base.data),state=new spine.AnimationState(new spine.AnimationStateData(base.data));state.setAnimation(0,'Idle',true);state.update(.1);state.apply(probe);probe.updateWorldTransform();
   const off=new spine.Vector2,size=new spine.Vector2;probe.getBounds(off,size);if(!Number.isFinite(size.y)||size.y<1)throw Error('Native troop bounds '+key);
   base.scale=TARGET_H/size.y;base.bottom=off.y;base.centerX=off.x+size.x/2;
   for(const name of Object.values(def.animationMap))if(!base.data.findAnimation(name))throw Error('Missing native troop animation '+key+' '+name);
   S.cache.set(key,base);return base;
  }).catch(e=>{if(e?.name!=='AbortError')S.errors.push(String(e?.message||e));throw e;}).finally(()=>{if(S.pending.get(key)===p)S.pending.delete(key);});S.pending.set(key,p);return p;
 }
 function preload(){return Promise.all(Object.keys(META.models).map(load));}
 const play=mobPlay;mobPlay=function(m,name,loop){
  if(!m.minion194)return play.apply(this,arguments);if(!m.state||m.anim===name)return;
  const track=m.state.getCurrent(0);if(name==='Idle'&&m.anim==='Attack'&&track&&!track.isComplete())return;
  const chosen=META.models[m.minion194.key].animationMap[name]||name;if(!m.data.findAnimation(chosen))return;
  m.anim=name;const next=m.state.setAnimation(0,chosen,loop!==false);if(name==='Attack')next.timeScale=Math.max(1,next.animation.duration/Math.max(.2,m.type.atkCd||1.15));
 };
 function bind(m,key){
  const base=S.cache.get(key);if(!base||!S.instances.has(m)||!minions.includes(m))return false;
  if(m.mesh){scene.remove(m.mesh);disposeObj(m.mesh);m.mesh=null;}
  const instance=instanceMob(base);for(const name of['data','skeleton','stateData','state','scale','centerX','bottom'])m[name]=instance[name];
  m.sizeMul=bodyScale[m.role];m.barY=6*m.sizeMul+.5;m.anim='';m.minion194={key,code:META.models[key].code,epoch:S.epoch};
  m.skeleton.color.set(1,1,1,1);mobPlay(m,'Idle',true);return true;
 }
 const spawn=spawnMinion;spawnMinion=function(team,x,z,role='melee'){
  const m=spawn.apply(this,arguments);if(!m?.minion||!roles.has(role))return m;const key=identity(m),epoch=S.epoch;S.instances.add(m);
  if(!bind(m,key))load(key).then(()=>{if(epoch===S.epoch&&S.instances.has(m)&&minions.includes(m))bind(m,key);}).catch(()=>{});return m;
 };
 function corpse(m){
  const base=S.cache.get(m.minion194.key);if(!base)return;const instance=instanceMob(base),duration=base.data.findAnimation('Die').duration;
  instance.state.setAnimation(0,'Die',false);instance.state.apply(instance.skeleton);instance.skeleton.updateWorldTransform();instance.skeleton.color.set(1,1,1,1);
  S.corpses.push({...instance,x:m.x,z:m.z,face:m.face,sizeMul:m.sizeMul,age:0,duration,minion194:m.minion194});if(S.corpses.length>64)S.corpses.shift();
 }
 function sweep(){
  const current=new Set(minions.filter(m=>m.alive&&m.minion194));for(const[m,visible]of S.seen){if(current.has(m))continue;if(visible&&!gameResult)corpse(m);S.seen.delete(m);}
  for(const m of S.instances)if(!minions.includes(m))S.instances.delete(m);
  for(const m of current)S.seen.set(m,isVisible(m));
 }
 function clear(){S.seen.clear();S.corpses.length=S.rects.length=S.bars.length=0;for(const m of S.instances)if(!minions.includes(m))S.instances.delete(m);}
 function sceneReset(){S.epoch++;S.instances.clear();clear();}
 function dispose(){if(minions.some(m=>m.minion194&&m.alive))throw Error('Native troop cache disposal requires leaving the live scene');sceneReset();S.cacheEpoch++;S.pending.clear();for(const base of S.cache.values()){const handles=base.atlas177?.pages.map(p=>p.texture.texture)||[];base.atlas177?.dispose();S.releasedTextures.push(...handles.map(h=>!gl.isTexture(h)));if(S.releasedTextures.length>12)S.releasedTextures.splice(0,S.releasedTextures.length-12);S.disposed++;}S.cache.clear();}
 const combat=combatTick;combatTick=function(dt){for(let i=S.corpses.length-1;i>=0;i--){const c=S.corpses[i];c.age+=Math.max(0,dt);if(c.age>=c.duration){S.corpses.splice(i,1);continue;}c.state.update(dt);c.state.apply(c.skeleton);c.skeleton.updateWorldTransform();}S.clock+=Math.max(0,dt);return combat.apply(this,arguments);};
 const oldClear=combatClear;combatClear=function(){clear();return oldClear.apply(this,arguments);};
 const oldStart=lanStartView;lanStartView=function(){sceneReset();return oldStart.apply(this,arguments);};
 const oldBar=drawHealthBar;drawHealthBar=function(...args){const result=oldBar.apply(this,args);if(args[8]&&args[7]!==''){const p=worldToScreen(args[0],args[1],args[2]),ppw=pxPerWorld(args[0],args[2]),w=Math.max(44,Math.min(300,ppw*4.6));S.rects.push({x:p.x-w/2-2,y:p.y-25,w:w+4,h:30});}return result;};
 function draw(){
  sweep();const visible=[...minions.filter(m=>m.skeleton&&m.alive&&isVisible(m)),...S.corpses].filter(m=>skeletonInView1513(m.x,m.z));
  visible.sort((a,b)=>((b.x-camera.position.x)**2+(b.z-camera.position.z)**2)-((a.x-camera.position.x)**2+(a.z-camera.position.z)**2));
  for(const m of visible){poseSkeleton(m,m.x,m.z,m.face,m.sizeMul*CHAR_SCALE);fxRenderer.drawSkeleton(m.skeleton,false);}
 }
 function drawBar(m){
  if(!m.alive||!m.minion194)return;const p=worldToScreen(m.x,(m.barY||4.5)*CHAR_SCALE,m.z);if(p.x<0||p.x>cssW||p.y<3||p.y>cssH)return;
  const ppw=pxPerWorld(m.x,m.z),w=Math.max(mobile()?18:22,Math.min(mobile()?29:38,ppw*2.1)),h=mobile()?3:4,anchor={x:p.x,y:p.y-3},r=place(anchor,w,h,S.rects,{width:cssW,height:cssH},m._minion194BarRow);
  m._minion194BarRow=r.row;
  uctx.save();uctx.globalAlpha=1;uctx.globalCompositeOperation='source-over';if(r.distance>6){uctx.strokeStyle=m.team==='A'?'rgba(133,195,231,.42)':'rgba(225,126,118,.42)';uctx.lineWidth=.6;uctx.beginPath();uctx.moveTo(anchor.x,anchor.y+1);uctx.lineTo(r.x+w/2,r.y+h);uctx.stroke();}
  uctx.fillStyle='rgba(6,17,23,.92)';uctx.fillRect(r.x-1,r.y-1,w+2,h+2);uctx.fillStyle='#371b23';uctx.fillRect(r.x,r.y,w,h);
  const ratio=Math.max(0,Math.min(1,m.hp/Math.max(1,m.type.hp)));uctx.fillStyle=m.team==='A'?'#86c8f1':'#ee968b';uctx.fillRect(r.x,r.y,w*ratio,h);uctx.restore();
  S.rects.push({x:r.x-1,y:r.y-1,w:w+2,h:h+2});S.bars.push({id:m.net?.id||null,code:m.minion194.code,x:r.x,y:r.y,w,h,shift:r.distance,overlap:r.area,ratio});
 }
 window.__MINIONS194={preload,draw,drawBar,barsReset(){S.rects.length=S.bars.length=0;},clear,dispose,status(){return{version:194,loaded:[...S.cache.keys()],pending:[...S.pending.keys()],instances:minions.filter(m=>m.minion194&&m.skeleton).length,trackedInstances:[...S.instances].filter(m=>minions.includes(m)).length,corpses:S.corpses.length,cacheLimit:6,residentAtlases:S.cache.size,disposed:S.disposed,releasedTextures:[...S.releasedTextures],bars:S.bars.map(r=>({...r})),errors:[...S.errors],native:true,coordinateChanges:false,models:Object.fromEntries([...S.cache].map(([key,b])=>[key,{code:META.models[key].code,bones:b.data.bones.length,animations:b.data.animations.map(a=>a.name),textures:b.atlas177.pages.map(p=>!!gl.isTexture(p.texture.texture))}]))};}};
 preload().catch(()=>{});
})();
/* MINIONS194_END */
