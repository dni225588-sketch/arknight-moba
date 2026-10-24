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
