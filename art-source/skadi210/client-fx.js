const effects=new Set(),auras=new Map(),seen=new Set(),recent=[],poses=new WeakMap(),channels=new Map(),textures=new Map();
let matchId=null,snapshotTime=-Infinity,bladeSamples=0;
const note=s=>{recent.push(s);if(recent.length>50)recent.shift();};
const meta=()=>window.__SKADI210_ASSETS;
const visible=u=>u?.alive&&u.visible!==false;
const position=u=>u.id===LAN.id?{x:charX,z:charZ,face}:LAN.views.get(u.id)||u;
const model=u=>u.id===LAN.id?battle:LAN.views.get(u.id);
function texture(key){
  const url=meta()?.fx?.[key];
  if(!url)return null;
  if(!textures.has(url))textures.set(url,new THREE.TextureLoader().load(url));
  return textures.get(url);
}
function sheetMaterial(key,map,color){
  const mat=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,color,blending:THREE.AdditiveBlending});
  if(key!=='channel'&&key!=='hitHeavy')return mat;
  // Both original particle prefabs use a 2x2 sheet. Offset belongs to
  // the instance; concurrent shields and hits may be on different frames.
  const local=map.clone();local.repeat.set(.5,.5);mat.map=local;
  mat.userData.sheet={map:local,source:map};
  sheetFrame(mat,0);
  return mat;
}
function sheetFrame(material,t){
  const sheet=material.userData.sheet;if(!sheet)return;
  if(sheet.source.image && sheet.map.image!==sheet.source.image){sheet.map.image=sheet.source.image;sheet.map.needsUpdate=true;}
  const n=Math.min(3,Math.max(0,Math.floor(t*4)));
  sheet.map.offset.set((n%2)*.5,n<2?.5:0);
}
function remove(o){
  o.removeFromParent();
  o.traverse(child=>{if(!child.isSprite)child.geometry?.dispose();child.material?.userData?.sheet?.map.dispose();child.material?.dispose();});
}
function retire(effect){effects.delete(effect);remove(effect.object);}
function effect(object,life,owner,update){
  if(effects.size>=48)retire(effects.values().next().value);
  scene.add(object);const row={object,owner,life,update,age:0};effects.add(row);update(0);
}
function burst(key,unit,x,z,size,life){
  const map=texture(key);if(!map||!Number.isFinite(x)||!Number.isFinite(z))return;
  const mat=sheetMaterial(key,map,0xa5e2f3);
  const sprite=new THREE.Sprite(mat);sprite.position.set(x,2.65,z);
  effect(sprite,life,unit.id,t=>{sheetFrame(mat,t);sprite.scale.setScalar(size*(.68+.5*t));mat.opacity=.78*(1-t);});
}
function pose(u,names,seconds,contact=false){
  const m=model(u),anim=names.map(n=>m?.skeleton?.data.findAnimation(n)).find(Boolean);
  if(!anim||!m?.state)return;
  const tr=m.state.setAnimation(0,anim.name,false);tr.mixDuration=.035;tr.trackTime=contact?Math.max(0,(meta()?.rigs?.skadi210?.contact||0)-.025):0;tr.timeScale=(anim.duration-tr.trackTime)/seconds;
  m.state.addAnimation(0,'Idle',true,0);
  ATTACK_ANIMATION149X.holds.set(u.id,{until:NATIVE10.clock+seconds,animation:anim.name,duration:seconds,event:0});
  if(u.id===LAN.id)mode='attack';else{m.mode='attack';m.useWalk=false;}
  return {model:m,track:tr,hold:ATTACK_ANIMATION149X.holds.get(u.id)};
}
function channelPose(u,remaining){
  const m=model(u),old=channels.get(u.id);
  if(!m?.state || old?.track===m.state.getCurrent(0))return;
  const row=pose(u,['Idle'],spec.mechanics210.r.duration);
  if(!row)return;
  row.track.trackTime=row.track.animation.duration*(1-remaining/spec.mechanics210.r.duration);
  row.hold.until=NATIVE10.clock+remaining;
  channels.set(u.id,row);
}
function releaseChannel(id){
  const row=channels.get(id);if(!row)return;
  if(ATTACK_ANIMATION149X.holds.get(id)===row.hold)ATTACK_ANIMATION149X.holds.delete(id);
  if(row.model.state.getCurrent(0)===row.track)row.model.state.setAnimation(0,'Idle',true).mixDuration=.09;
  channels.delete(id);
}
function worldAtScreen(x,y,ray,plane){
  ray.setFromCamera(new THREE.Vector2(x*2/fxCanvas.width,y*2/fxCanvas.height),camera);
  return ray.ray.intersectPlane(plane,new THREE.Vector3());
}
function bladeMount(u,m){
  const sk=m?.skeleton;
  if(!sk || !fxCanvas.width || !fxCanvas.height)return;
  const p=position(u);
  poseSkeleton(m,p.x,p.z,p.face||u.face||1,(h.sizeMul||1)*CHAR_SCALE);
  const mount=meta()?.heroes?.skadi?.mounts;
  const slotName=mount?.tip?.slot || 'F_weapon';
  const slot=sk.findSlot(slotName)||sk.slots.find(s=>s.attachment&&/sword|weapon/i.test(s.data.name));
  if(!slot)return;
  const a=slot.attachment, reg=a instanceof spine.RegionAttachment;
  if(!reg && !(a instanceof spine.MeshAttachment))return;
  const vertices=new Float32Array(reg?8:a.worldVerticesLength);
  if(reg)a.computeWorldVertices(slot.bone,vertices,0,2);else a.computeWorldVertices(slot,0,vertices.length,vertices,0,2);
  const bone=sk.findBone(mount?.hilt?.bone||slot.bone.data.name)||slot.bone;
  const grip={x:mount?.hilt?.x||0,y:mount?.hilt?.y||0};bone.localToWorld(grip);
  const tip=mount?.tip;
  let x,y;
  if(tip?.bone&&Number.isFinite(tip.x)&&Number.isFinite(tip.y)){
    const t={x:tip.x,y:tip.y};(sk.findBone(tip.bone)||slot.bone).localToWorld(t);x=t.x;y=t.y;
  }else{
    // Opposite long edge center avoids the alternating corners of a wide sprite.
    const points=[];
    for(let j=0;j<vertices.length;j+=2)points.push({x:vertices[j],y:vertices[j+1],d:(vertices[j]-grip.x)**2+(vertices[j+1]-grip.y)**2});
    points.sort((l,r)=>r.d-l.d);x=points[0].x;y=points[0].y;
    if(reg){x=(x+points[1].x)/2;y=(y+points[1].y)/2;}
  }
  const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-3);
  const end=worldAtScreen(x,y,ray,plane),start=worldAtScreen(grip.x,grip.y,ray,plane);
  if(!start||!end)return;
  return {tip:end,hilt:start.lerp(end,.72)};
}
function ribbon(u,current,previous,key){
  const dist=current.tip.distanceToSquared(previous.tip);
  if(dist<.008||dist>56)return;
  const verts=[];
  for(const v of [previous.hilt,previous.tip,current.hilt,current.tip])verts.push(v.x,v.y,v.z);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,0,1,1],2));geo.setIndex([0,1,2,2,1,3]);
  const mat=new THREE.MeshBasicMaterial({alphaMap:texture(key),color:0x98cddc,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  effect(new THREE.Mesh(geo,mat),.13,u.id,t=>{mat.opacity=.58*(1-t);});bladeSamples++;
}
function swing(u,key){
  const m=model(u),data=m?.skeleton?.data,rig=meta()?.rigs?.skadi210;
  if(!data||!rig||!skeletonInView1513(u.x,u.z))return;
  const clip=data.findAnimation(rig.attack);if(!clip)return;
  let probe=poses.get(data);
  if(!probe){probe=new spine.Skeleton(data);poses.set(data,probe);}
  const view={skeleton:probe,scale:m.scale,bottom:m.bottom,centerX:m.centerX};
  // The launch is authoritative even when a very fast attack (or a delayed
  // packet) skips the contact frames locally. Sample the original track on
  // a separate skeleton so recording its sword arc never reposes the actor.
  let previous=null;
  for(const offset of [-.18,-.14,-.10,-.06,-.02,.02]){
    probe.setToSetupPose();
    clip.apply(probe,0,Math.max(0,rig.contact+offset),false,[],1,spine.MixBlend.setup,spine.MixDirection.mixIn);
    const current=bladeMount(u,view);
    if(previous&&current)ribbon(u,current,previous,key);
    previous=current;
  }
}
const priorAttackVisual=combatAttackVisual;
combatAttackVisual=function(caster,e){
  if(e?.hero!=='skadi'||e.hexProjectile206)return priorAttackVisual.apply(this,arguments);
  if(e.silent)return;note('attack');const u=LAN.snapshot?.units.find(row=>row.id===e.from);if(visible(u))swing(u,'slash');
};
function sector(u,e){
  const angle=Number(e.angle);
  if(!Number.isFinite(angle))return;
  const points=[],radius=spec.mechanics210.e.radius,half=spec.mechanics210.e.halfAngle*Math.PI/180;
  for(let i=0;i<=28;i++){
    const a=angle-half+2*half*i/28;
    for(const r of [radius-.25,radius])points.push(e.x+Math.cos(a)*r,.24,e.z+Math.sin(a)*r);
  }
  const geo=new THREE.BufferGeometry(),idx=[];
  for(let i=0;i<28;i++)idx.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setIndex(idx);
  const mat=new THREE.MeshBasicMaterial({color:0x9ae6ee,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  effect(new THREE.Mesh(geo,mat),.21,u.id,t=>{mat.opacity=.72*(1-t);});
}
function aura(key,u,kind){
  let g=auras.get(key);
  if(!g){
    g=new THREE.Group();g.userData.id=u.id;g.userData.kind=kind;
    const isShield=kind==='shield',color=isShield?0x64bedc:0xace9ee;
    const ring=new THREE.Mesh(new THREE.RingGeometry(isShield?1.58:1.36,isShield?1.69:1.46,42),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.23;g.add(ring);
    if(isShield){
      const shell=new THREE.Mesh(new THREE.SphereGeometry(1,22,16),new THREE.MeshBasicMaterial({color:0x61c3df,transparent:true,opacity:.19,depthWrite:false}));
      shell.scale.set(1.9,2.35,1.9);shell.position.y=2.15;g.add(shell);
    }
    const map=texture(isShield?'channel':'surge');
    if(map){const mat=sheetMaterial(isShield?'channel':'surge',map,0xffffff);mat.opacity=isShield?.26:.45;const sprite=new THREE.Sprite(mat);
      sprite.scale.set(isShield?4:2.3,isShield?4:2.3,1);sprite.position.y=isShield?2.1:1.5;g.add(sprite);}
    auras.set(key,g);scene.add(g);
  }
  const p=position(u);g.position.set(p.x,0,p.z);
}
function reset(){
  for(const f of [...effects])retire(f);
  for(const o of auras.values())remove(o);
  for(const id of [...channels.keys()])releaseChannel(id);
  auras.clear();seen.clear();recent.length=0;bladeSamples=0;matchId=null;snapshotTime=-Infinity;
}
function syncSkadi(s){
  if(!LAN.active||!s)return;
  const actors=s.units||[];
  if(!actors.some(u=>u.hero==='skadi'||u.skadiShield210>0)){if(matchId!==null)reset();return;}
  const id=local23||LAN.room?.code||'live';
  if(matchId!==id||s.time<snapshotTime-.1){
    reset();
    for(const key of Object.keys(meta()?.fx||{}))texture(key);
  }
  matchId=id;snapshotTime=s.time;
  const visibleActors=new Map(actors.filter(visible).map(u=>[u.id,u]));
  const keep=new Set(),activeChannels=new Set();
  for(const u of visibleActors.values()){
    if(u.hero==='skadi'&&u.skadi210?.channelRemaining>0){activeChannels.add(u.id);channelPose(u,u.skadi210.channelRemaining);}
    if(u.skadiShield210>0){const k='shield/'+u.id;keep.add(k);aura(k,u,'shield');}
    if(u.hero==='skadi'&&u.skadi210?.qRemaining>0){const k='q/'+u.id;keep.add(k);aura(k,u,'q');}
  }
  for(const id of channels.keys())if(!activeChannels.has(id))releaseChannel(id);
  for(const [k,g] of auras)if(!keep.has(k)){remove(g);auras.delete(k);}
  for(const e of s.events||[]){
    const u=visibleActors.get(e.from);
    if(u?.hero!=='skadi'||seen.has(e.id)||!['skadi210','hit'].includes(e.type))continue;
    seen.add(e.id);if(seen.size>800)seen.delete(seen.values().next().value);
    if(s.time-e.time>.7)continue;
    const to=visibleActors.get(e.to);
    if(e.type==='hit'){
      if(to&&(e.slot??-1)<0){burst('hit',to,to.x,to.z,2.3,.16);note('basicHit');}
      continue;
    }
    note(e.action);
    if(e.action==='qStart'){if(u.anim!=='move')pose(u,['Attack_Begin'],.15);burst('surge',u,u.x,u.z,2.4,.3);}
    if(e.action==='eSlash'){
      pose(u,['Attack'],spec.mechanics210.e.recovery,true);
      swing(u,e.stage===3?'slashAlt':'slash');sector(u,e);
    }
    if(e.action==='eHit'&&to)burst(e.stage===3?'hitHeavy':'hit',to,to.x,to.z,2.6,.18);

    if(e.action==='rEnd'&&to)burst('channel',to,to.x,to.z,4.7,.45);
  }
}
const priorSync=lanSync;
lanSync=function(s){const out=priorSync.apply(this,arguments);syncSkadi(s);return out;};
const priorFrame=lanFrame;
lanFrame=function(dt){
  const out=priorFrame.apply(this,arguments);
  if(!LAN.active){if(matchId!==null)reset();return out;}
  if(matchId===null)return out;
  const actors=LAN.snapshot?.units||[],d=Math.max(0,Math.min(.12,dt||0))*(local23?Math.max(0,gameSpeed):1);

  for(const [key,g] of auras){
    const u=actors.find(a=>a.id===g.userData.id);if(!visible(u)){remove(g);auras.delete(key);continue;}
    const p=position(u);g.position.set(p.x,0,p.z);
    if(g.userData.kind==='shield')for(const child of g.children)if(child.isSprite)sheetFrame(child.material,((snapshotTime%1)+1)%1);
  }
  for(const f of effects){
    f.age+=d;
    if(f.age>=f.life || !actors.some(u=>u.id===f.owner&&visible(u)))retire(f);else f.update(f.age/f.life);
  }
  return out;
};
const priorClear=combatClear;combatClear=function(){reset();return priorClear.apply(this,arguments);};
const qa=new URLSearchParams(location.search).has('expTest');
window.__SKADI210_CLIENT=Object.freeze({status:()=>({hero:LAN.me?.hero,state:LAN.me?.skadi210||null,
  recent:recent.slice(),effects:effects.size,auras:[...auras.keys()],bladeSamples}),
  ...(qa?{screenPoint(id){const u=LAN.snapshot?.units.find(v=>v.id===id&&visible(v));if(!u)return null;
    const v=new THREE.Vector3(u.x,0,u.z).project(camera),b=renderer.domElement.getBoundingClientRect();
    return {x:b.left+(v.x+1)*b.width/2,y:b.top+(1-v.y)*b.height/2};}}:{})});
