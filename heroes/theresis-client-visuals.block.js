/* THERESIS_VISUALS_20261023_BEGIN */
Object.assign(HEROES.theresis.base,THERESIS_BASE_20261023);
const THERESIS_VISUAL=(()=>{
 const originalSkills=HEROES.theresis.skills.map(s=>({...s}));
 const L={epoch:0,waiting:false,deployWaiting:false,promise:null,pending:null,starting:false,selectSerial:0,startPromise:null,error:null};
 const S={generation:0,lastEvent:0,time:0,units:new Map(),casts:new Map(),attacks:new Map(),effects:new Map(),shields:new Map(),cache:new Map(),pending:new Map(),pose:new WeakMap(),rawPose:new Map(),chests:new Set(),deaths:new Map(),modelPending:null,snapshot:null,display:null};
/* THERESIS_ATTACK_ANIMATION191_BEGIN */
 // This clock follows rendered elapsed time; network snapshots only anchor it
 // forward. Replacing every rendered dt with .016 made high-refresh screens
 // race ahead, hit the extrapolation cap, and rewind on every 20 Hz snapshot.
 const THERESIS_ANIMATION191={frameDelta:0,frames:0,poseApplies:0,rawApplies:0,clockRewinds:0};
 function resetAnimation191(){THERESIS_ANIMATION191.frameDelta=0;THERESIS_ANIMATION191.frames=0;THERESIS_ANIMATION191.poseApplies=0;THERESIS_ANIMATION191.rawApplies=0;THERESIS_ANIMATION191.clockRewinds=0;}
 function clockAnchor191(snap){
  if(S.snapshot&&snap.time<S.snapshot.time-1)clear();
  const t=Number(snap.time);if(Number.isFinite(t))S.time=Math.max(S.time,t);
 }
 // Called once on entering lanFrame, before the local simulation can publish
 // this frame's snapshot. Anchoring first and adding dt again double-counted
 // part of a 20 Hz tick at 30 Hz rendering. Entity refreshes never advance it.
 function clockStep191(dt){
  const before=S.time,delta=Math.max(0,Math.min(.1,Number(dt)||0));
  const speed=Number.isFinite(Number(gameSpeed))?Math.max(0,Number(gameSpeed)):1;
  const latest=Number(LAN.snapshot?.time),limit=(Number.isFinite(latest)?latest:before)+.1;
  S.time=Math.max(before,Math.min(limit,before+delta*speed));
  THERESIS_ANIMATION191.frames++;if(S.time<before)THERESIS_ANIMATION191.clockRewinds++;
 }
 function attackPoseTime(u){
  const a=u.attack188||S.attacks.get(u.id);
  if(!a||!u.alive||String(a.phase).includes('cancel'))return null;
  const start=Number(a.startedAt??a.launchAt),launch=Number(a.launchAt),end=Number(a.endAt??launch+.35),t=now();
  if(!Number.isFinite(start)||!Number.isFinite(launch)||!Number.isFinite(end)||t<start||t>end)return null;
  // Original Attack is 5.5 s with contact at 3.233333. Most of its real
  // sword swing is 3.0..3.333333: a linear 0..3.233333 windup squeezed the
  // visible cut into approximately ONE 60 Hz frame. Keep authoritative
  // contact unchanged, but give its last .233333 s 55% of visual windup.
  const contact=3.2333333492279053;
  if(t<launch){const p=Math.max(0,Math.min(1,(t-start)/Math.max(.001,launch-start)));return p<.45?p/.45*3:3+(p-.45)/.55*(contact-3);}
  // Follow-through, original held impact pose and return all complete inside
  // this attack's real recovery window, including high attack-speed builds.
  const p=Math.max(0,Math.min(1,(t-launch)/Math.max(.001,end-launch)));
  if(p<.14)return contact+p/.14*(3.3333332538604736-contact);
  if(p<.25)return 3.3333332538604736+(p-.14)/.11*.5;
  return 3.8333332538604736+(p-.25)/.75*(5.5-3.8333332538604736);
 }
 function poseSpec191(u){
  const model=visualModel(u);if(!u||!model?.data)return null;
  const q=S.casts.get(u.id)||u.theresis?.cast,age=q?now()-(q.startedAt??q.time??now()):Infinity,casting=q&&age>=0&&age<.9;
  let native=casting?(age<.45?age/.45*3.233333:Math.min(5.5,3.233333+(age-.45)/.35*2.266667)):attackPoseTime(u);
  let animation=native===null?(String(u.anim).toLowerCase()==='move'?'Move':'Idle'):'Attack';
  let key=casting?'cast:'+(q.castId??q.startedAt??q.time):native===null?animation:'attack:'+(u.attack188?.id??S.attacks.get(u.id)?.startedAt);
  if(isShade(u)){
   const suffix=shadeSuffix(q),actions=model.theresisActions||THERESIS_CLIENT_ASSETS.shade.actions;
   if(casting){if(native<actions.beginDuration)animation='Skill_1_Begin'+suffix;else{animation='Skill_1_End'+suffix;native-=actions.beginDuration;}}
   else{const spawnAge=now()-(u.theresisClone?.spawnAt??-100);if(spawnAge>=0&&spawnAge<1){animation='Start'+suffix;native=spawnAge;}else{animation='Idle'+suffix;native=now()%3;}key=animation;}
  }
  return{model,animation,native,key:key+':'+animation};
 }
 function rawPose(u){
  const spec=poseSpec191(u);if(!spec)return null;const{model,animation,native,key}=spec,data=model.data;
  let p=S.rawPose.get(u.id);if(!p||p.sk.data!==data){const sk=new spine.Skeleton(data),st=new spine.AnimationState(new spine.AnimationStateData(data));p={sk,st,animation:'',key:'',at:-Infinity};S.rawPose.set(u.id,p);}
  if(p.key!==key){const e=p.st.setAnimation(0,animation,native===null);e.mixDuration=0;p.animation=animation;p.key=key;p.at=-Infinity;}
  // Sword anchors can be requested by several FX layers in a single render.
  if(p.at!==now()){p.st.getCurrent(0).trackTime=native===null?now():native;p.sk.setToSetupPose();p.st.apply(p.sk);p.sk.updateWorldTransform();p.at=now();THERESIS_ANIMATION191.rawApplies++;}
  return{...p,native};
 }
 function paintPose(sk){
  if(sk.data!==models.theresis?.data&&sk.data!==models.theresisShade?.data)return;
  let u=null;if(hero.key==='theresis'&&(sk===battle?.skeleton||sk===build?.skeleton))u=LAN.me;else for(const v of LAN.views.values())if(v.skeleton===sk||v.wSkeleton===sk){u=v.net;break;}
  if(!u)return;const color=isShade(u)?THERESIS_CLIENT_ASSETS.shade.material.color:[1,1,1,1];sk.color.set(...color);
  // Read just timing here. Previously drawing evaluated a separate 84-bone
  // anchor skeleton and then evaluated the displayed skeleton again.
  const p=poseSpec191(u);if(!p||p.native===null)return;
  let state=S.pose.get(sk);if(!state){state={st:new spine.AnimationState(new spine.AnimationStateData(sk.data)),key:''};S.pose.set(sk,state);}
  if(state.key!==p.key){const e=state.st.setAnimation(0,p.animation,false);e.mixDuration=0;state.key=p.key;}
  state.st.getCurrent(0).trackTime=p.native;sk.setToSetupPose();state.st.apply(sk);sk.updateWorldTransform();THERESIS_ANIMATION191.poseApplies++;
 }
/* THERESIS_ATTACK_ANIMATION191_END */
 const vertex="uniform vec2 uSize;uniform vec2 uPivot;uniform float uRotation;uniform float uFlipX;uniform vec4 uRect;uniform vec4 uNextRect;varying vec2 vUv;varying vec2 vNextUv;void main(){vUv=uRect.xy+uv*uRect.zw;vNextUv=uNextRect.xy+uv*uNextRect.zw;vec2 p=(uv-uPivot)*uSize;p.x*=uFlipX;float c=cos(uRotation),s=sin(uRotation);p=mat2(c,s,-s,c)*p;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=p;gl_Position=projectionMatrix*mv;}";
 const fragment="precision mediump float;uniform sampler2D uTex;uniform float uOpacity;uniform float uFrameMix;varying vec2 vUv;varying vec2 vNextUv;void main(){vec4 a=texture2D(uTex,vUv);if(uFrameMix<.00001){gl_FragColor=vec4(a.rgb,a.a*uOpacity);return;}vec4 b=texture2D(uTex,vNextUv);vec4 c=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),uFrameMix);gl_FragColor=vec4(c.a>.00001?c.rgb/c.a:vec3(0.),c.a*uOpacity);}";
 const geometry=new THREE.PlaneGeometry(1,1);
 const unit=id=>S.units.get(id),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?p:null;
 const position=u=>u?.id===LAN.id?{x:charX,z:charZ}:LAN.views.get(u?.id)||u;
 const now=()=>S.time;
 const nativeScale=()=>Math.min(6,Math.max(1,(models.theresis?.scale||.011)*CHAR_SCALE/(.01*.27)));
 const isShade=u=>!!u&&(u.kind==='theresisClone'||!!u.theresisClone),visualModel=u=>isShade(u)?models.theresisShade:models.theresis;
 function disposeEffect(id){const e=S.effects.get(id);if(!e)return;for(const mesh of e.meshes)scene.remove(mesh);S.effects.delete(id);}
 function clear(release=true){S.generation++;resetAnimation191();for(const id of [...S.effects.keys()])disposeEffect(id);S.shields.clear();S.casts.clear();S.attacks.clear();S.rawPose.clear();S.units.clear();S.deaths.clear();S.lastEvent=0;S.time=0;
  for(const[id,v]of [...LAN.views])if(v.theresisCloneVisual||v.theresisChestVisual){const i=enemies.indexOf(v);if(i>=0)enemies.splice(i,1);LAN.views.delete(id);}S.chests.clear();S.snapshot=null;S.display=null;const hud=document.getElementById('theresisState2026');if(hud)hud.hidden=true;
  if(release){for(const c of S.cache.values()){c.alphaTexture.dispose();c.additiveTexture.dispose();c.alphaMaterial.dispose();c.additiveMaterial.dispose();}S.cache.clear();S.pending.clear();}
 }
 function loadTexture(src){return new Promise((resolve,reject)=>{new THREE.TextureLoader().load(src,t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;resolve(t);},undefined,reject);});}
 function material(texture,additive){return new THREE.ShaderMaterial({uniforms:{uTex:{value:texture},uSize:{value:new THREE.Vector2(1,1)},uPivot:{value:new THREE.Vector2(.5,.5)},uRotation:{value:0},uFlipX:{value:1},uNextRect:{value:new THREE.Vector4(0,0,1,1)},uFrameMix:{value:0},uRect:{value:new THREE.Vector4(0,0,1,1)},uOpacity:{value:1}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending});}
 function loadFx(key){
  if(S.cache.has(key))return Promise.resolve(S.cache.get(key));if(S.pending.has(key))return S.pending.get(key);
  const data=THERESIS_CLIENT_ASSETS.fx[key];if(!data)return Promise.resolve(null);const variant=data.variants[MOBILE_BOOT177?'mobile':'pc'],generation=S.generation;
  const promise=Promise.all([loadTexture(variant.alpha),loadTexture(variant.additive)]).then(([a,b])=>{if(generation!==S.generation){a.dispose();b.dispose();return null;}const c={data,variant,alphaTexture:a,additiveTexture:b,alphaMaterial:material(a,false),additiveMaterial:material(b,true)};S.cache.set(key,c);S.pending.delete(key);return c;}).catch(e=>{S.pending.delete(key);console.warn('Theresis native VFX unavailable',key,e);return null;});S.pending.set(key,promise);return promise;
 }
 function rotation(dir){if(!dir)return 0;const a=worldToScreen(dir.x,0,dir.z),b=worldToScreen(0,0,0);return Math.atan2(-(a.y-b.y),a.x-b.x);}
/* THERESIS_Q191_BEGIN */
 // Keep the native upright crescent facing the camera. Rolling the full sprite
 // through the screen-space travel angle makes a vertical slash lie on its side;
 // a dir×up world plane additionally collapses when moving toward the camera.
 // Mirror the authored +X crescent instead; its root still follows server motion.
 function qWaveDirection191(dir){const m=typeof camera!=="undefined"?camera.matrixWorldInverse?.elements:null;if(m)return dir.x*m[0]+dir.z*m[8]<-.001?-1:1;const a=worldToScreen(dir.x,0,dir.z),b=worldToScreen(0,0,0);return a.x-b.x<-.001?-1:1;}
 function qScale191(){return Math.min(3.2,Math.max(1.8,(models.theresis?.theresisCalibration?.worldHeight||8.8749)*.28));}
 function qFrame191(d,v,phase,loop){const f=Math.max(0,phase*d.fps),current=loop?Math.floor(f)%d.frameCount:Math.min(d.frameCount-1,Math.floor(f)),next=loop?(current+1)%d.frameCount:Math.min(d.frameCount-1,current+1);const rect=n=>{const px=(n%v.columns)*v.tileWidth+v.padding,py=Math.floor(n/v.columns)*v.tileHeight+v.padding;return[px/v.atlasWidth,1-(py+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight];};return{current,next,mix:d.interpolate?f-Math.floor(f):0,rect:rect(current),nextRect:rect(next)};}
 function endQ191(id,time){const e=S.effects.get(id);if(!e)return;e.options.fadeAt=time;e.options.fadeDuration=.09;e.options.life=Math.min(e.options.life??2,Math.max(0,time-(e.options.at??time))+.09);}
 function qDiagnostics191(){return[...S.effects.values()].filter(e=>e.key.startsWith('q-')).map(e=>({id:e.id,key:e.key,age:Math.max(0,now()-(e.options.at??now())),life:e.options.life,meshes:e.meshes.length,position:e.meshes[0]?{x:e.meshes[0].position.x,y:e.meshes[0].position.y,z:e.meshes[0].position.z}:null,scale:e.options.nativeScale??nativeScale()*(e.options.scale||1),upright:!!e.options.upright,frame:e.cache?qFrame191(e.cache.data,e.cache.variant,Math.max(0,now()-(e.options.at??now()))*(e.options.speed||1),!!e.options.loop):null}));}
/* THERESIS_Q191_END */
/* THERESIS_Q192_BEGIN */
 // The native image has transparent margins: a 2.50x travelling front reads
 // around two actor heights at the normal view. Keep the release more compact.
 function qWaveScale192(){return qScale191()*2.5;}
 function qReleaseScale192(){return qScale191()*1.5;}
/* THERESIS_Q192_END */
 function addFx(id,key,options={}){
  if(S.effects.has(id))return;const generation=S.generation;
  const placeholder={id,key,meshes:[],options};S.effects.set(id,placeholder);
  loadFx(key).then(c=>{if(!c||generation!==S.generation||S.effects.get(id)!==placeholder)return;if(now()-(options.at??now())>(options.life??2)&&!options.loop){S.effects.delete(id);return;}
   placeholder.cache=c;placeholder.meshes=[c.alphaMaterial,c.additiveMaterial].map((mat,index)=>{const mesh=new THREE.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.renderOrder=220+index;mesh.onBeforeRender=()=>{const e=placeholder,d=c.data,v=c.variant,age=Math.max(0,now()-(e.options.at??now())),phase=age*(e.options.speed||1),sample=Math.max(0,phase*d.fps),frame=e.options.loop?Math.floor(sample)%d.frameCount:Math.min(d.frameCount-1,Math.floor(sample)),next=e.options.loop?(frame+1)%d.frameCount:Math.min(d.frameCount-1,frame+1),px=(frame%v.columns)*v.tileWidth+v.padding,py=Math.floor(frame/v.columns)*v.tileHeight+v.padding,nx=(next%v.columns)*v.tileWidth+v.padding,ny=Math.floor(next/v.columns)*v.tileHeight+v.padding;
    mat.uniforms.uRect.value.set(px/v.atlasWidth,1-(py+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight);mat.uniforms.uNextRect.value.set(nx/v.atlasWidth,1-(ny+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight);mat.uniforms.uFrameMix.value=d.interpolate?sample-Math.floor(sample):0;const h=d.orthoSize*2,w=h*d.width/d.height,scale=e.options.nativeScale??nativeScale()*(e.options.scale||1);mat.uniforms.uSize.value.set(w*scale,h*scale);mat.uniforms.uPivot.value.set(.5-d.center[0]/w,.5-d.center[1]/h);mat.uniforms.uFlipX.value=e.options.upright?qWaveDirection191(e.options.dir):1;mat.uniforms.uRotation.value=e.options.upright?0:e.options.angle?.()??rotation(e.options.dir);let opacity=e.options.opacity??1;if(Number.isFinite(e.options.fadeAt))opacity*=Math.max(0,1-(now()-e.options.fadeAt)/(e.options.fadeDuration||.09));mat.uniforms.uOpacity.value=now()<(e.options.at??-Infinity)?0:opacity;mat.uniformsNeedUpdate=true;};scene.add(mesh);return mesh;});
  });
 }
 function shadeDirection(a,b){if(!a||!b)return'right';const p=worldToScreen(a.x,0,a.z),q=worldToScreen(b.x,0,b.z),dx=q.x-p.x,dy=q.y-p.y;if(Math.abs(dy)>Math.abs(dx))return dy<0?'up':'down';return dx<0?'left':'right';}
 function shadeSuffix(q){const d=shadeDirection(point(q?.fromPoint),point(q?.point)||point(q?.toPoint));return d==='up'?'_Up':d==='down'?'_Down':'';}
 function swordAnchor(id){const u=unit(id),p=position(u);if(!u||!p)return null;const pose=rawPose(u),bone=pose?.sk.findBone('F_Sword'),model=visualModel(u);if(!bone||!model)return{x:p.x,y:3,z:p.z};const right=cameraBasis().right,sign=(u.face||1),dx=(bone.worldX-model.centerX)*model.scale*CHAR_SCALE*sign,dy=(bone.worldY-model.bottom)*model.scale*CHAR_SCALE;return{x:p.x+right.x*dx,y:dy,z:p.z+right.z*dx};}
 function beginShadeDeath(id,v){if(!v?.theresisCloneVisual||S.deaths.has(id)||!isVisible(v))return;const st=new spine.AnimationState(new spine.AnimationStateData(v.skeleton.data));st.setAnimation(0,'Die',false);S.deaths.set(id,{v,st,at:now()});}
 function ensureSpecialViews(snap){
  const needed=snap.units.some(u=>u.hero==='theresis'||u.kind==='theresisClone');if(needed&&!models.theresis&&!S.modelPending){S.modelPending=loadTheresisModel().then(()=>{S.modelPending=null;if(S.snapshot)ensureSpecialViews(S.snapshot);}).catch(e=>{S.modelPending=null;console.warn(e);});}
  const boxes=snap.units.filter(u=>u.kind==='trialChest'||u.theresisTrialChest);if(boxes.length&&!models.theresisRarebox)loadTheresisChest().then(()=>{if(S.snapshot)ensureSpecialViews(S.snapshot);}).catch(console.warn);
  for(const u of snap.units){const clone=isShade(u),chest=boxes.includes(u);if((!clone&&!chest)||LAN.views.has(u.id)||!(chest?models.theresisRarebox:models.theresisShade))continue;
   const v=spawnEnemy(chest?'theresisRarebox':'theresisShade',u.x,u.z);v.data=v.skeleton.data;v.wData=v.wSkeleton?.data||v.data;v.isNet5=clone;v.theresisCloneVisual=clone;v.theresisChestVisual=chest;v.net=u;v.team=u.team===(unit(LAN.id)||LAN.me)?.team?'A':'E';v.type={...v.type,isHero:clone,name:chest?'尖刺宝箱':'尊主的残影',color:chest?'#d9af6b':v.team==='A'?'#78d7f2':'#f09b82'};LAN.views.set(u.id,v);if(chest)S.chests.add(u.id);
  }
  const live=new Set(snap.units.map(u=>u.id));for(const[id,v]of [...LAN.views]){if(v.theresisCloneVisual&&(unit(id)?.alive===false||(snap.events||[]).some(e=>e.id>S.lastEvent&&e.type==='theresisR'&&e.phase==='cloneEnd'&&e.cloneId===id)))beginShadeDeath(id,v);if((v.theresisCloneVisual||v.theresisChestVisual)&&!live.has(id)){v.alive=false;const i=enemies.indexOf(v);if(i>=0)enemies.splice(i,1);LAN.views.delete(id);S.rawPose.delete(id);S.chests.delete(id);}}
 }
 function onShadeQ(e,u){const id='q:'+e.from+':'+e.castId,a=point(e.fromPoint)||position(u),b=point(e.toPoint)||point(e.point),direction=shadeDirection(a,b);
  if(e.phase==='cast'){S.casts.set(e.from,{...e,startedAt:e.time});loadFx('shade-wave-'+direction);loadFx('shade-hit');loadFx(direction==='up'?'shade-release-up':'shade-release');addFx('cast:'+id,'shade-cast',{at:e.time,life:.55,anchor:()=>swordAnchor(e.from)});if(a){const p={x:a.x,y:0,z:a.z},dir=b?{x:b.x-a.x,z:b.z-a.z}:null;addFx('range:'+id,'shade-range',{at:e.time,life:.5,dir,anchor:()=>p});}}
  else if(e.phase==='launch'){if(!a||!b)return;const previous=S.casts.get(e.from);if(!previous||previous.castId!==e.castId)S.casts.set(e.from,{...e,startedAt:e.time-.45});const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,dir={x:dx/len,z:dz/len},speed=e.speed||36,distance=Math.min(e.range||22,len),baseAngle={right:0,left:Math.PI,up:Math.PI/2,down:-Math.PI/2}[direction];addFx('release:'+id,direction==='up'?'shade-release-up':'shade-release',{at:e.time,life:.65,dir,anchor:()=>({x:a.x,y:0,z:a.z})});addFx(id,'shade-wave-'+direction,{at:e.time,life:distance/speed+.12,angle:()=>rotation(dir)-baseAngle,anchor:()=>{const d=Math.min(distance,Math.max(0,now()-e.time)*speed);return{x:a.x+dir.x*d,y:1.35,z:a.z+dir.z*d};}});}
  else if(e.phase==='hit'){const p=point(e)||position(unit(e.to))||point(e.point);if(p)addFx('qhit:'+e.id,'shade-hit',{at:e.time,life:.65,anchor:()=>({...p,y:2.2})});}
  else if(e.phase==='end')disposeEffect(id);
 }
 function onEvent(e){
  const u=unit(e.from);if(e.type==='attack'&&u?.hero==='theresis'){const launch=e.launchAt188??e.time;S.attacks.set(e.from,{startedAt:launch,launchAt:launch,endAt:launch+.35});return;}
  if(e.type==='theresisQ'&&(e.clone||isShade(u))){onShadeQ(e,u);return;}
  if(e.type==='theresisQ'){
   const id='q:'+e.from+':'+e.castId;if(e.phase==='cast'){S.casts.set(e.from,{...e,startedAt:e.time});for(const key of ['q-wave','q-release','q-hit'])loadFx(key);addFx('cast:'+id,'q-cast',{at:e.time,life:.45,anchor:()=>swordAnchor(e.from),angle:()=>{const p=rawPose(unit(e.from)),b=p?.sk.findBone('F_Sword');return(b?.getWorldRotationX?.()||0)*Math.PI/180;},opacity:1});const p=point(e.fromPoint)||position(u);if(p){const a={x:p.x,y:0,z:p.z};addFx('ground:'+id,'q-ground',{at:e.time+.3/3.233333*.45,life:.55,anchor:()=>a,nativeScale:qScale191(),opacity:.85});}}
   else if(e.phase==='launch'){const a=point(e.fromPoint)||position(u),b=point(e.toPoint)||point(e.point);if(!a||!b)return;const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,dir={x:dx/len,z:dz/len},speed=e.speed||36,distance=Math.min(e.range||22,len);endQ191('cast:'+id,e.time);addFx('release:'+id,'q-release',{at:e.time+.0023,life:.35,dir,upright:true,nativeScale:qReleaseScale192(),opacity:1,anchor:()=>({x:a.x,y:1.35,z:a.z})});addFx(id,'q-wave',{at:e.time,life:distance/speed+.09,dir,upright:true,nativeScale:qWaveScale192(),opacity:1,anchor:()=>{const d=Math.min(distance,Math.max(0,now()-e.time)*speed);return{x:a.x+dir.x*d,y:1.35,z:a.z+dir.z*d};}});}
   else if(e.phase==='hit'){const p=point(e)||(position(unit(e.to)))||point(e.point);if(p)addFx('qhit:'+e.id,'q-hit',{at:e.time,life:.65,anchor:()=>({...p,y:2.2}),nativeScale:qScale191()*.8});}
   else if(e.phase==='end')endQ191(id,e.time);
  }
  if(e.type==='theresisE'){
   if(e.phase==='orbLaunch'){const a=point(e.fromPoint)||position(u),b=point(e.toPoint)||point(e.point);if(!a||!b)return;const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,speed=e.speed||22;addFx('orb:'+e.orbId,'e-orb',{at:e.time,life:len/speed+.1,anchor:()=>{const t=Math.min(1,Math.max(0,now()-e.time)*speed/len);return{x:a.x+dx*t,y:3,z:a.z+dz*t};}});}
   if(e.phase==='orbEnd')disposeEffect('orb:'+e.orbId);
   if(e.phase==='orbHit'){disposeEffect('orb:'+e.orbId);const target=unit(e.to||e.target),p=point(e)||position(target)||point(e.toPoint)||point(e.point);if(p){addFx('orbHit:'+e.id,'e-orb-hit',{at:e.time,life:.65,anchor:()=>({...p,y:3})});if(target&&target.team===unit(e.owner||e.from)?.team)addFx('orbBuff:'+e.id,'e-orb-buff',{at:e.time,life:1,anchor:()=>{const p=position(target);return p?{...p,y:0}:null;}});}}
  }
 }
 function onSnapshot(snap){clockAnchor191(snap);S.snapshot=snap;S.units=new Map(snap.units.map(u=>[u.id,u]));ensureSpecialViews(snap);
  for(const e of snap.events||[])if(e.id>S.lastEvent){S.lastEvent=Math.max(S.lastEvent,e.id);onEvent(e);}
  for(const u of snap.units){if(u.hero!=='theresis'||u.theresisClone)continue;const shield=u.theresis?.shield,id='shield:'+u.id;if(u.alive&&shield?.value>0&&shield.until>snap.time){if(!S.shields.has(id)){S.shields.set(id,u.id);addFx(id,'e-shield',{at:shield.until-8,loop:true,life:8,anchor:()=>{const p=position(unit(u.id));return p?{x:p.x,y:0,z:p.z}:null;}});}}else{disposeEffect(id);S.shields.delete(id);}}
  for(const[id,owner]of [...S.shields])if(!S.units.has(owner)){disposeEffect(id);S.shields.delete(id);}
 }
 function hud(){let el=document.getElementById('theresisState2026');const me=LAN.me,active=LAN.active&&me?.hero==='theresis';if(!active){if(el)el.hidden=true;return;}if(!el){el=document.createElement('div');el.id='theresisState2026';el.style.cssText='position:fixed;left:50%;bottom:148px;transform:translateX(-50%);z-index:31;max-width:90vw;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;pointer-events:none;font:12px Microsoft YaHei,sans-serif;color:#eee;background:#1a171bdf;border:1px solid #876d75;border-radius:5px;padding:6px 10px';document.body.appendChild(el);}el.hidden=false;const t=me.theresis;if(!t){el.hidden=true;S.display=null;return;}const q=t.qCharges||0,sh=t.shield||{},re=t.eRecast||{},r=t.r||{},off=Math.max(0,...(t.offense||[]).map(x=>x.stacks)),def=Math.max(0,...(t.defense||[]).map(x=>x.stacks)),cloneCount=r.active?[...S.units.values()].filter(x=>x.alive&&x.theresisClone?.owner===me.id&&x.theresisClone?.group===r.group).length:0;
  const desktopText='Q '+q+'/'+(q>2?3:2)+(q<2?' · '+Math.max(0,t.qRechargeRemaining||0).toFixed(1)+'s':'')+'　｜　盾 '+Math.ceil(sh.value||0)+(sh.value>0?' · '+Math.max(0,sh.until-now()).toFixed(1)+'s':'')+'　｜　E二段 '+(re.ready?Math.max(0,re.until-now()).toFixed(1)+'s':'未就绪')+'　｜　摄政 '+off+'/20 · 双生 '+def+'/20　｜　残影 '+cloneCount+(r.active?' · '+Math.max(0,r.until-now()).toFixed(1)+'s':'');
  const layout=window.__MOBILE_STATUS193,mobile=layout?layout.isMobile():(typeof mobileDevice149o==='function'?mobileDevice149o():MOBILE_BOOT177),items=[];if(me.skillLv?.[0]>0)items.push('Q '+q+'/'+(q>2?3:2));if(sh.value>0&&sh.until>now())items.push('盾 '+Math.ceil(sh.value)+' · '+Math.max(0,sh.until-now()).toFixed(1)+'s');if(re.ready&&re.until>now())items.push('E重施 '+Math.max(0,re.until-now()).toFixed(1)+'s');if(r.active&&r.until>now())items.push('R残影 '+cloneCount+' · '+Math.max(0,r.until-now()).toFixed(1)+'s');if(off>0)items.push('攻 '+off);if(def>0)items.push('守 '+def);
  const text=layout?layout.update(el,items,desktopText):mobile?items.join(' · '):desktopText;if(!layout&&el.textContent!==text)el.textContent=text;el.title=[...(t.offense||[]).map(x=>'目标 '+(unit(x.target)?.name||x.target)+'：'+x.stacks+'层 / '+(x.stacks*1.5).toFixed(1)+'%增伤'),...(t.defense||[]).map(x=>'来源 '+(unit(x.source)?.name||x.source)+'：'+x.stacks+'层 / '+(x.stacks*1.5).toFixed(1)+'%减伤')].join('\n');
  S.display={qCharges:q,qMax:t.qMax,qStoredCap:t.qStoredCap,qRechargeRemaining:t.qRechargeRemaining,qGapUntil:t.qGapUntil,shield:{...sh},eRecast:{...re},r:{...r,aliveCount:cloneCount,cloneIds:[...(r.cloneIds||[])]},offense:(t.offense||[]).map(x=>({...x})),defense:(t.defense||[]).map(x=>({...x})),text};
  const rank=Math.max(0,Math.min(4,(me.skillLv?.[1]||1)-1)),eShield=[30,35,40,45,50][rank],heal=[1,1.5,2,2.5,3][rank],restore=[12,14,16,18,20][rank],orbDamage=[100,120,140,160,180][rank],rRank=Math.max(0,Math.min(2,(me.skillLv?.[2]||1)-1));
  const descriptions=[HEROES.theresis.skills[0].desc,'获得'+eShield+'%最大生命护盾，持续8秒；存在时Q全真伤，每次本体有效攻击回复'+heal+'%最大生命。盾存在时本体击杀敌方干员解锁一次能量球；友方恢复'+restore+'%最大生命/法力并刷新最长剩余技能冷却，敌方承受'+orbDamage+'%攻击力真实伤害。','15秒召唤3个随动残影并恢复1次Q，最多临时储存3次。残影具有'+[30,35,40][rRank]+'%本体最大生命，同步Q造成'+[30,40,50][rRank]+'%本体攻击力物理伤害。本体Q击杀敌方干员在击杀位置生成固定残影；全部被击败则本体眩晕3秒。'];LAN_SKILLS.theresis=descriptions;tacticalDescriptions.theresis=descriptions;
 }
 function tick(dt){if(!LAN.active)return;for(const[id,e]of S.effects){const age=now()-(e.options.at??now());if(!e.options.loop&&age>(e.options.life??2)){disposeEffect(id);continue;}const p=e.options.anchor?.();if(!p){disposeEffect(id);continue;}for(const mesh of e.meshes)mesh.position.set(p.x,p.y||0,p.z);}for(const[id,c]of S.casts)if(!unit(id)||now()-(c.startedAt??c.time??0)>2)S.casts.delete(id);for(const[id,t]of S.attacks)if(!unit(id)||now()-(t.launchAt??t)>2)S.attacks.delete(id);for(const id of S.rawPose.keys())if(!unit(id))S.rawPose.delete(id);hud();}
 function placeHud(){const el=document.getElementById('theresisState2026');if(!el||el.hidden)return;const layout=window.__MOBILE_STATUS193,mobile=layout?layout.isMobile():(typeof mobileDevice149o==='function'?mobileDevice149o():MOBILE_BOOT177);if(layout&&layout.place(el))return;el.style.fontSize=mobile?'10px':'12px';el.style.padding=mobile?'2px 5px':'6px 10px';el.style.maxWidth=mobile?'240px':'calc(100vw - 360px)';el.style.maxHeight=mobile?'32px':'none';el.style.overflow=mobile?'hidden':'visible';el.style.top='auto';if(mobile){el.style.bottom='calc(env(safe-area-inset-bottom, 0px) + 70px)';}else{const rect=document.getElementById('combatDock')?.getBoundingClientRect?.(),height=Number(window.innerHeight)||800;el.style.bottom=(rect?.top>0?Math.max(28,height-rect.top+10):228)+'px';}}
 function recast(){const p=unit(LAN.id)||LAN.me,t=p?.theresis?.eRecast;return!!(LAN.active&&p?.hero==='theresis'&&t?.ready&&t.until>now());}
 function syncSkillUi(){const e=HEROES.theresis.skills[1],on=recast();Object.assign(e,on?{mana:0,self:false,shape:'line',kind:'line',range:18,width:1.8}:{mana:originalSkills[1].mana,self:true,shape:originalSkills[1].shape,kind:originalSkills[1].kind,range:originalSkills[1].range,width:originalSkills[1].width});}
 function needsTheresis(s){return[...(s?.roster||[]),...(s?.units||[])].some(u=>u.hero==='theresis'||u.kind==='theresisClone');}
 function needsChest(s){return(s?.units||[]).some(u=>u.kind==='trialChest'||u.theresisTrialChest);}
 function needsShade(s){return(s?.units||[]).some(isShade);}
 function modelsReady(s){return(!needsTheresis(s)||(!!models.theresis?.data&&!!models.theresisShade?.data))&&(!needsChest(s)||!!models.theresisRarebox?.data)&&(!MOBILE_BOOT177||mobileSnapshotReady177(s));}
 async function prepareModels(s){if(MOBILE_BOOT177)await mobilePrepareSnapshot177(s);else if(needsTheresis(s))await loadTheresisModel();if(needsTheresis(s)||needsShade(s))await loadTheresisShade();if(needsChest(s))await loadTheresisChest();}
 function queueSnapshot(snap,starting){L.pending=snap;L.starting=L.starting||starting;if(L.waiting)return L.promise;const epoch=++L.epoch,match=local23,id=LAN.id,token=LAN.token,room=LAN.room?.code;L.waiting=true;
  const valid=()=>epoch===L.epoch&&local23===match&&LAN.id===id&&LAN.token===token&&LAN.room?.code===room;
  L.promise=(async()=>{while(valid()&&L.pending&&!modelsReady(L.pending))await prepareModels(L.pending);if(!valid())return;const latest=L.pending,start=L.starting;L.pending=null;L.starting=false;L.waiting=false;if(!latest)return;if(start||!LAN.active){const init=initializing23;initializing23=true;try{await viewBase.call(null,latest);}finally{initializing23=init;}}if(valid())lanSync(latest);})().catch(error=>{L.error=String(error?.message||error);console.error('Theresis model preparation failed',error);}).finally(()=>{if(epoch===L.epoch){L.waiting=false;L.promise=null;}});return L.promise;
 }
 const recastBase=tacticalRecast;tacticalRecast=function(i){return LAN.active&&hero.key==='theresis'&&i===1?recast():recastBase.apply(this,arguments);};
 const chargesBase=tacticalCharges;tacticalCharges=function(i){return LAN.active&&hero.key==='theresis'&&i===0?LAN.me?.theresis?.qCharges??0:chargesBase.apply(this,arguments);};
 const cooldownBase=tacticalCooldown;tacticalCooldown=function(i){if(LAN.active&&hero.key==='theresis'){if(i===1&&recast())return 0;if(i===0){const t=LAN.me?.theresis;if(t?.qCharges>0)return Math.max(0,(t.qGapUntil||0)-now());return Math.max(0,t?.qRechargeRemaining||0);}}return cooldownBase.apply(this,arguments);};
 const statusBase=tacticalStatus;tacticalStatus=function(i){if(LAN.active&&hero.key==='theresis'&&skillLv[i]>0){if(i===1&&recast())return'能量球 · 免费再次施放';if(i===0)return'储存 '+tacticalCharges(0)+' / '+(tacticalCharges(0)>2?3:2);}return statusBase.apply(this,arguments);};
 const indicatorBase=indicatorSkill;indicatorSkill=function(i,k=hero.key){const sk=indicatorBase.apply(this,arguments);if(k==='theresis'){if(i===0){sk.shape='line';sk.width=3.2;sk.range=22;}if(i===1&&recast()){sk.shape='line';sk.width=1.8;sk.range=18;sk.self=false;sk.kind='line';}}return sk;};
 const beginBase=beginAim;beginAim=function(i){if(!(LAN.active&&hero.key==='theresis'))return beginBase.apply(this,arguments);syncSkillUi();if(!LAN.me?.alive||!skillGate(i))return;if(tacticalCooldown(i)>0){tacticalNotice('技能冷却中');return;}if(champMana<(i===1&&recast()?0:originalSkills[i].mana)){tacticalNotice('法力不足');return;}if((i===1&&!recast())||i===2){commitSkill(i,{x:charX,z:charZ});return;}if(SET21.scheme==='lol'){commitSkill(i,aimTargetFor(i));return;}if(aiming===i)commitSkill(i,aimTargetFor(i));else{aiming=i;updateIndicator();}};
 const commitBase=commitSkill;commitSkill=function(i,p){if(LAN.active&&hero.key==='theresis'){syncSkillUi();if(!LAN.me?.alive||!skillGate(i)||tacticalCooldown(i)>0||champMana<(i===1&&recast()?0:originalSkills[i].mana))return;}return commitBase.apply(this,arguments);};
 const syncBase=lanSync;lanSync=function(snap){if(L.waiting||!modelsReady(snap))return queueSnapshot(snap,false);onSnapshot(snap);syncSkillUi();const filtered=snap.events?.filter(e=>!((e.type==='heal'||e.type==='skill'||e.type==='skillPulse')&&(e.hero==='theresis'||unit(e.from)?.hero==='theresis')));return syncBase.call(this,filtered&&filtered.length!==snap.events.length?{...snap,events:filtered}:snap);};
 const viewBase=lanStartView;lanStartView=function(snap){if(L.waiting||!modelsReady(snap))return queueSnapshot(snap,true);return viewBase.apply(this,arguments);};
 const deployBase=offlineDeploy81;offlineDeploy81=function(snap,done){if(modelsReady(snap))return deployBase.apply(this,arguments);const match=local23,id=LAN.id,token=LAN.token;L.deployWaiting=true;return prepareModels(snap).then(()=>{L.deployWaiting=false;if(local23===match&&LAN.id===id&&LAN.token===token)return deployBase.call(this,snap,done);}).catch(error=>{L.error=String(error?.message||error);console.error('Theresis deployment preparation failed',error);}).finally(()=>{L.deployWaiting=false;});};
 const frameBase=lanFrame;lanFrame=function(dt,time){if(L.waiting||L.deployWaiting){LAN.lastRx=time;return;}THERESIS_ANIMATION191.frameDelta=dt;if(LAN.active)clockStep191(dt);return frameBase.apply(this,arguments);};
 const startBase=startLocal23;startLocal23=function(options={}){if(selHeroKey!=='theresis')return startBase.apply(this,arguments);if(L.startPromise)return L.startPromise;const wanted=selHeroKey,serial=++L.selectSerial;if(models.theresis?.data&&(!MOBILE_BOOT177||MOBILE177.heroReady.has(wanted))){const selected=selectBase.call(this,wanted);return selected?.then?selected.then(()=>startBase.call(this,options)):startBase.call(this,options);}L.startPromise=prepareModels({units:[{hero:wanted,kind:'hero'}]}).then(async()=>{if(serial!==L.selectSerial||selHeroKey!==wanted||local23||LAN.active)return false;await selectBase.call(this,wanted);return startBase.call(this,options);}).catch(error=>{L.error=String(error?.message||error);console.error('Theresis start preparation failed',error);}).finally(()=>{L.startPromise=null;});return L.startPromise;};
 const learnBase=canLearn;canLearn=function(i){if(hero.key==='theresis'&&(skillLv[i]||0)>=[5,5,3][i])return false;return learnBase.apply(this,arguments);};
 function withTheresisCaps(fn,self,args){if(hero.key!=='theresis')return fn.apply(self,args);const max=SKILL_MAX.slice();SKILL_MAX.splice(0,3,5,5,3);try{return fn.apply(self,args);}finally{SKILL_MAX.splice(0,3,...max);}}
 const hudBase=tacticalHudUpdate;tacticalHudUpdate=function(){return withTheresisCaps(hudBase,this,arguments);};
 const tipBase=tacticalTooltip;tacticalTooltip=function(){return withTheresisCaps(tipBase,this,arguments);};
 const learnHintBase=skillLearnHint14;skillLearnHint14=function(i){return withTheresisCaps(learnHintBase,this,arguments);};
 const entitiesBase=updateEntities23;updateEntities23=function(){const out=entitiesBase.apply(this,arguments);tick(THERESIS_ANIMATION191.frameDelta);THERESIS_ANIMATION191.frameDelta=0;placeHud();return out;};
 const drawBase=fxRenderer.drawSkeleton;fxRenderer.drawSkeleton=function(sk,pma,start,end){paintPose(sk);if(sk.data===models.theresisShade?.data)return drawBase.call(this,sk,THERESIS_CLIENT_ASSETS.shade.material.premultipliedAlpha,start??-1,end??-1);return drawBase.apply(this,arguments);};
 const overlayBase=renderOverlay;renderOverlay=function(){const out=overlayBase.apply(this,arguments);if(S.deaths.size&&LAN.active){fxRenderer.begin();try{for(const[id,d]of S.deaths){const age=now()-d.at;if(age>=1){S.deaths.delete(id);continue;}const v=d.v;poseSkeleton(v,v.x,v.z,v.face,(v.sizeMul||1)*CHAR_SCALE);v.skeleton.color.set(...THERESIS_CLIENT_ASSETS.shade.material.color);d.st.getCurrent(0).trackTime=Math.max(0,age);d.st.apply(v.skeleton);v.skeleton.updateWorldTransform();drawBase.call(fxRenderer,v.skeleton,THERESIS_CLIENT_ASSETS.shade.material.premultipliedAlpha);}}finally{fxRenderer.end();}}return out;};
 const selectBase=selectHero;selectHero=function(key){clear(true);const serial=initializing23?L.selectSerial:++L.selectSerial;if(key==='theresis'&&!models.theresis?.data)return prepareModels({units:[{hero:key,kind:'hero'}]}).then(()=>{if(serial===L.selectSerial&&(!LAN.active||initializing23))return selectBase.call(this,key);}).catch(error=>{L.error=String(error?.message||error);console.error('Theresis selection preparation failed',error);});return selectBase.apply(this,arguments);};
 const vfxBase=vfxContextFor;vfxContextFor=function(h){if(h==='theresis')return null;return vfxBase.apply(this,arguments);};
 const attackBase=combatAttackVisual;combatAttackVisual=function(c,e){if(unit(e.from)?.hero==='theresis')return;return attackBase.apply(this,arguments);};
 const spawnBase=spawnEnemy;spawnEnemy=function(key){const v=spawnBase.apply(this,arguments);if(key==='hu_theresis'||key==='theresisRarebox'||key==='theresisShade'){v.data=v.skeleton.data;v.skeletonData=v.data;v.wData=v.wSkeleton?.data||v.data;}return v;};
 const mobBaseTheresis=mobPlay;mobPlay=function(m,name,loop){if(m&&(m.theresisCloneVisual||m.theresisChestVisual||m.net?.hero==='theresis'||m.type?.modelKey==='theresis')){m.data=m.data||m.skeleton?.data;if(name==='Die'&&m.theresisChestVisual&&m.data?.findAnimation('Die')){if(m.anim!=='Die'){m.anim='Die';m.state.setAnimation(0,'Die',false);}return;}}return mobBaseTheresis.apply(this,arguments);};
 const candidatesBase=unitCandidates181;unitCandidates181=function(){const out=candidatesBase.apply(this,arguments);for(const v of LAN.views.values())if(v.theresisChestVisual&&v.alive&&!v.chess23&&isVisible(v)&&!out.includes(v))out.push(v);return out;};
 function cloneDiagnostics(){const m=models.theresisShade,views=[...LAN.views.values()].filter(v=>v.theresisCloneVisual||isShade(v.net));return{cloneModel:{key:'trap_761_skzthx',loaded:!!m?.data,animations:m?m.data.animations.map(a=>a.name):[],calibration:m?{...m.theresisCalibration}:null,material:JSON.parse(JSON.stringify(THERESIS_CLIENT_ASSETS.shade.material))},cloneViews:{expectedSource:'trap_761_skzthx',count:views.length,verifiedCount:m?.data?views.filter(v=>v.skeleton?.data===m.data).length:0,independentFromBody:!!m?.data&&m.data!==models.theresis?.data}};}
 return{clear,loadFx,debug:()=>({animation191:{...THERESIS_ANIMATION191,clock:S.time,snapshotTime:S.snapshot?.time},...cloneDiagnostics(),loaded:!!models.theresis,model:models.theresis?{key:'theresis',animations:models.theresis.data.animations.map(x=>x.name),calibration:{...models.theresis.theresisCalibration}}:null,chestLoaded:!!models.theresisRarebox,qVisual191:qDiagnostics191(),effects:S.effects.size,effectMeshes:[...S.effects.values()].reduce((n,e)=>n+e.meshes.length,0),sharedAtlasPairs:S.cache.size,sharedTextures:S.cache.size*2,sharedMaterials:S.cache.size*2,pending:S.pending.size,casts:S.casts.size,rawPoses:S.rawPose.size,generation:S.generation,preparing:{waiting:L.waiting,deployment:L.deployWaiting,start:!!L.startPromise,error:L.error},atlasTier:MOBILE_BOOT177?'mobile':'pc',units:[...S.units.values()].filter(u=>u.hero==='theresis'||u.theresisClone).length,display:S.display?JSON.parse(JSON.stringify(S.display)):null}),snapshot:onSnapshot,tick};
})();
registerTheresisUi();
PORTRAITS19.theresis={eye:[293,120],face:67,weight:.9,w:505,h:1003,src:THERESIS_CLIENT_ASSETS.portrait};
DRAFT_PRESENTATION149V.heroes.theresis={portrait:THERESIS_CLIENT_ASSETS.portrait,portraitPosition:'center 16%',portraitOpacity:.55,elite:2};
/* THERESIS_DEPLOYMENT192_BEGIN */
DEPLOY_FOCAL164.theresis=[72,0,1.4];
/* THERESIS_DEPLOYMENT192_END */
window.__THERESIS_CLIENT=Object.freeze({state:()=>THERESIS_VISUAL.debug()});
/* THERESIS_VISUALS_20261023_END */
