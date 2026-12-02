const activeFx = new Set(), fields = new Map(), seals = new Map(), summons209 = new Map(), seen = new Set();
const mimicViews=new Map();
const sniperShots=new Map();
const requestedModels = new Map(), recent = [], sharedTex = new Map(), lastSealCast = new Map();
let stage = null, lastTime = -Infinity;
const colorById = {ray:0xf2bd64, magallan:0x79e6ec, lee:0xedae4d};
const isPoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
const at = (x,z,y=2.6) => new THREE.Vector3(x,y,z);
const body = u => u?.id === LAN.id ? {x:charX,z:charZ,face} : LAN.views.get(u?.id)||u;
const snapActors = s => new Map((s?.units||[]).filter(u => u.visible!==false).map(u => [u.id,u]));
const nativeMeta = () => window.__TRIO209_ASSETS;
function removeObj(mesh) {
  mesh.removeFromParent();
  mesh.traverse(o => {
    if(!o.isSprite)o.geometry?.dispose();
    if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
    else o.material?.dispose();
  });
}
function stopFx(fx) {
  if (!activeFx.delete(fx)) return;
  if(fx.shooter && sniperShots.get(fx.shooter)===fx)sniperShots.delete(fx.shooter);
  removeObj(fx.root);
}
function add(root, duration, step, owner) {
  if (!Number.isFinite(duration) || duration <= 0) return;
  if (activeFx.size >= 72) stopFx(activeFx.values().next().value);
  scene.add(root);
  const f={root,age:0,duration,step,owner};activeFx.add(f);
  step(0,0);
  return f;
}
function ring(x,z,radius,color,life=.4,width=.12) {
  if (![x,z,radius].every(Number.isFinite)) return;
  const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(.02,radius-width),radius,48),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.24,z);
  return add(m,life,t=>{m.material.opacity=(1-t)*.72;m.scale.setScalar(.68+.32*t);});
}
function segment(a,b,color,width=.09) {
  const len=a.distanceTo(b), m=new THREE.Mesh(new THREE.CylinderGeometry(width,width,len,5,1,false),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false}));
  m.position.copy(a).lerp(b,.5);
  if (len>1e-4) m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).multiplyScalar(1/len));
  return m;
}
function line(a,b,color,life,width) {
  if (a.distanceToSquared(b)<.001) return;
  const m=segment(a,b,color,width);
  add(m,life,t=>{m.material.opacity=(1-t)*.85;});
}
function nativeTexture(key) {
  const meta=nativeMeta(),url = meta?.fx?.[key] || meta?.textures?.[key];
  if (!url) return null;
  if (!sharedTex.has(url)) sharedTex.set(url,new THREE.TextureLoader().load(url));
  return sharedTex.get(url);
}
function nativeBurst(key,point,scale,life,angle=0,ground=false) {
  const map=nativeTexture(key);
  if(!map || !point) return;
  const material=ground?new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}):
    new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,rotation:angle});
  const object=ground?new THREE.Mesh(new THREE.PlaneGeometry(1,1),material):new THREE.Sprite(material);
  if(ground)object.rotation.x=-Math.PI/2;
  object.position.copy(point);
  add(object,life,t=>{object.scale.setScalar(scale*(.85+.28*t));material.opacity=(1-t*t)*.84;});
}
function shot(start,end,id,life,targetId,textureKey) {
  if (!start || !end) return;
  const group=new THREE.Group(), tex=nativeTexture(textureKey), color=colorById[id];
  if (tex) {
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffffff,transparent:true,depthWrite:false}));
    sprite.scale.set(2.1,1.25,1);group.add(sprite);
  } else if (id==='lee') {
    // One paper seal with printed vermilion strokes; its normal faces the view.
    const paper=new THREE.Mesh(new THREE.PlaneGeometry(.52,1.06),new THREE.MeshBasicMaterial({color:0xffda77,side:THREE.DoubleSide}));
    const stripe=new THREE.Mesh(new THREE.PlaneGeometry(.10,.66),new THREE.MeshBasicMaterial({color:0x9e3b2f,side:THREE.DoubleSide}));
    stripe.position.z=.014;paper.add(stripe);group.add(paper);
  } else {
    const shaft=segment(new THREE.Vector3(0,-.68,0),new THREE.Vector3(0,.68,0),color,.07);
    const tip=new THREE.Mesh(new THREE.OctahedronGeometry(id==='magallan'?.26:.16),new THREE.MeshBasicMaterial({color:0xeefbff}));tip.position.y=.68;
    group.add(shaft,tip);
  }
  let endpoint=end.clone();
  return add(group,Math.max(.09,Math.min(1.1,life)),t=>{
    const u=targetId && (LAN.snapshot?.units||[]).find(v=>v.id===targetId&&v.alive&&v.visible!==false);
    if(u){const p=body(u);endpoint.set(p.x,end.y,p.z);}
    group.position.copy(start).lerp(endpoint,t);
    if(id==='lee'&&!tex) {group.quaternion.copy(camera.quaternion);group.rotateZ(-.36+t*1.9);}
    else if(!tex) {
      const dir=endpoint.clone().sub(start);
      if(dir.lengthSq()>.0001) group.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    } else if (group.children[0].isSprite) {
      const view=camera.matrixWorldInverse.elements,d=endpoint.clone().sub(start);
      group.children[0].material.rotation=Math.atan2(view[1]*d.x+view[5]*d.y+view[9]*d.z,view[0]*d.x+view[4]*d.y+view[8]*d.z);
    }
  });
}
const muzzleDefaults = {
  ray:['F_Muzzle'], magallan:['F_Muzzle'], lee:['Sword','F_Sword']
};
function mount(u, part='tip') {
  const view=u.id===LAN.id?battle:LAN.views.get(u.id), p=body(u);
  if(!view?.skeleton||!p)return null;
  const meta=nativeMeta()?.heroes?.[u.hero], authored=meta?.mounts?.[part];
  const names=authored?.bone?[authored.bone]:(muzzleDefaults[u.hero]||[]);
  const sk=view.skeleton, bone=names.map(n=>sk.findBone(n)).find(Boolean);
  if(!bone)return null;
  // projectNorm and poseSkeleton share the Spine canvas transform. Rebuild
  // that exact pose first so a pan or a facing change cannot move the muzzle.
  const size=(HEROES[u.hero]?.sizeMul||1)*CHAR_SCALE;
  poseSkeleton(view,p.x,p.z,p.face||u.face||1,size);
  const offset={x:authored?.x??(part==='hilt'?0:bone.data.length||0),y:authored?.y||0};
  bone.localToWorld(offset);
  if(u.hero==='lee' && part==='tip' && !authored) {
    // Lee's Sword attachment follows the active coin blade. F_Muzzle is an
    // unused placeholder below the floor, so it is never a Lee attack anchor.
    const slot=sk.findSlot(bone.data.name),attachment=slot?.attachment;
    if(attachment instanceof spine.RegionAttachment || attachment instanceof spine.MeshAttachment) {
      const verts=new Float32Array(attachment instanceof spine.RegionAttachment?8:attachment.worldVerticesLength);
      if(attachment instanceof spine.RegionAttachment) attachment.computeWorldVertices(slot.bone,verts,0,2);
      else attachment.computeWorldVertices(slot,0,verts.length,verts,0,2);
      let far=0;
      for(let i=0;i<verts.length;i+=2) {
        const dist=(verts[i]-bone.worldX)**2+(verts[i+1]-bone.worldY)**2;
        if(dist>far){far=dist;offset.x=verts[i];offset.y=verts[i+1];}
      }
    }
  }
  const ndc=new THREE.Vector2(offset.x*2/fxCanvas.width,offset.y*2/fxCanvas.height);
  const ray=new THREE.Raycaster();ray.setFromCamera(ndc,camera);
  return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-3),new THREE.Vector3());
}
function blade(u) {
  const strip=new THREE.Group();let previous=null;
  add(strip,.18,(t,dt)=>{
    const point=mount(u);
    if(!point) return;
    if(previous&&dt>0&&previous.distanceToSquared(point)>.004&&previous.distanceToSquared(point)<36) {
      const m=segment(previous,point,0xffcb64,.075);
      strip.add(m);if(strip.children.length>9)removeObj(strip.children[0]);
    }
    for(const m of strip.children)m.material.opacity=.66*(1-t);
    previous=point;
  },u.id);
}
function record(key) {if (recent.length >= 35) recent.shift();recent.push(key);}
const priorAttack=combatAttackVisual;
combatAttackVisual=function(caster,e) {
  if(!trioIds.includes(e?.hero)||e.hexProjectile206) return priorAttack.apply(this,arguments);
  if(e.silent)return;
  const actors=snapActors(LAN.snapshot),u=actors.get(e.from);
  if(!u||!u.alive)return;
  record(u.hero+':attack');
  const field=u.trio209?.field;
  if(u.hero==='lee'&&(!field || Math.hypot(u.x-field.x,u.z-field.z)>(field.r||8))) {
    blade(u);
    const tip=mount(u);
    if(tip)nativeBurst('leeSlash',tip,2.5,.17,u.face<0?Math.PI:0);
    return;
  }
  const target=actors.get(e.to),point=body(target)||{x:e.x,z:e.z};
  if(!isPoint(point))return;
  const from=mount(u);
  if(!from)return;
  const end=at(point.x,point.z,3);
  if(u.hero!=='lee')nativeBurst(u.hero+'Fire',from,1.7,.16,u.face<0?Math.PI:0);
  shot(from,end,u.hero,e.flight40||e.flight||Math.max(.12,from.distanceTo(end)/55),target?.id,u.hero==='lee'?'leeSword':u.hero+'Projectile');
};

function originalPose(unit, styles) {
  const model=unit.id===LAN.id?battle:LAN.views.get(unit.id);
  if(!model?.state)return;
  const selected=styles.find(k=>model.skeleton?.data.findAnimation(k));
  if(!selected)return;
  const track=model.state.setAnimation(0,selected,false);
  track.mixDuration=.07;
  if(model.skeleton.data.findAnimation('Idle'))model.state.addAnimation(0,'Idle',true,0);
  const duration=Math.min(.8,track.animation.duration);
  ATTACK_ANIMATION149X.holds.set(unit.id,{until:NATIVE10.clock+duration,animation:selected,duration,event:0});
  if(unit.id===LAN.id)mode='attack';
  else {model.mode='attack';model.useWalk=false;}
}
function droneContact(event) {
  const v=summons209.get(event.actor)||[...summons209.values()].find(v=>v.s.kind==='drone'&&v.s.owner===event.from&&
    v.s.mode===event.mode&&Math.hypot(v.s.x-event.x,v.s.z-event.z)<.15);
  const clip=v?.rig.data.findAnimation('Attack');
  if(!clip)return;
  const t=v.rig.state.setAnimation(0,clip.name,false);
  const marker=clip.timelines.flatMap(row=>row.events||[]).find(e=>e.data?.name==='OnAttack')?.time||0;
  // The core publishes the committed hit. Join at the animation's actual
  // contact rather than starting its wind-up after the projectile has left.
  t.trackTime=marker;t.mixDuration=.025;v.anim=clip.name;
  v.shootUntil=lastTime+Math.max(.12,clip.duration-marker);
  v.rig.state.addAnimation(0,'Idle',true,0);
}
function drawField(field,u) {
  let m=fields.get(u.id);
  if(!m) {
    const radius=field.r||8, group=new THREE.Group();
    for(const [r,w,a] of [[radius,.08,.72],[radius-.32,.035,.35]]) {
      const band=new THREE.Mesh(new THREE.RingGeometry(r-w,r,80),new THREE.MeshBasicMaterial({color:colorById.lee,transparent:true,opacity:a,side:THREE.DoubleSide,depthWrite:false}));
      band.rotation.x=-Math.PI/2;group.add(band);
    }
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4,v=at(Math.cos(a)*(radius-.33),Math.sin(a)*(radius-.33),0);
      const tick=segment(v,v.clone().multiplyScalar(.94),0xd68e4e,.06);
      group.add(tick);
    }
    const map=nativeTexture('leeCircle');
    if(map){
      const seal=new THREE.Mesh(new THREE.PlaneGeometry(radius*2,radius*2),new THREE.MeshBasicMaterial({
        map,transparent:true,opacity:.46,color:0xffd393,side:THREE.DoubleSide,depthWrite:false,
        blending:THREE.AdditiveBlending
      }));
      seal.rotation.x=-Math.PI/2;seal.position.y=.015;group.add(seal);
    }
    scene.add(group);m=group;fields.set(u.id,m);
  }
  m.position.set(field.x,.22,field.z);
}
function syncSeals(actors) {
  const present=new Set();
  for(const u of actors.values()){
    const count=u.alive?(u.trioMarks209||[]).filter(m=>m.remaining>0).length:0;
    if(!count)continue;
    present.add(u.id);
    let group=seals.get(u.id);
    if(!group){
      const map=nativeTexture('leeTalisman');
      if(!map)continue;
      group=new THREE.Group();seals.set(u.id,group);scene.add(group);
      for(let i=0;i<3;i++){
        const mark=new THREE.Sprite(new THREE.SpriteMaterial({map,color:0xffcf66,transparent:true,opacity:.95,depthWrite:false}));
        mark.scale.setScalar(1.15);mark.position.y=i*.18;
        group.add(mark);
      }
    }
    const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    group.children.forEach((m,i)=>{m.visible=i<count;m.position.copy(right).multiplyScalar((i-(Math.min(count,3)-1)*.5)*.53);m.material.rotation=(i-1)*.14;});
  }
  for(const [id,g] of seals)if(!present.has(id)){removeObj(g);seals.delete(id);}
}
function eventFx(e, actors) {
  const u=actors.get(e.from);
  if(!u||!trioIds.includes(u.hero))return;
  if(e.type==='hit' && (e.slot??-1)<0) {
    const t=actors.get(e.to);
    if(t && isPoint(t)) nativeBurst(u.hero+'Hit',at(t.x,t.z),2.8,.21);
    return;
  }
  if(e.type!=='trio209')return;
  const origin=isPoint(e)?e:body(u),target=actors.get(e.to),end=Number.isFinite(e.tx)&&Number.isFinite(e.tz)?{x:e.tx,z:e.tz}:target||origin;
  if(!isPoint(origin)||!isPoint(end))return;
  const a=at(origin.x,origin.z),b=at(end.x,end.z),ink=colorById[u.hero];
  record(e.action);
  switch(e.action) {
    case 'rayDeploy':case 'rayMimic':case 'magDeploy':
      originalPose(u,u.hero==='ray'?['Skill_1_Begin']:['Skill']);
      ring(end.x,end.z,1.6,ink,.48);break;
    case 'rayRecall':case 'magRecall':
      if(a.distanceToSquared(b)>.1)line(at(origin.x,origin.z,.28),at(end.x,end.z,.28),ink,.33,.04);
      break;
    case 'rayRoll':
      ring(origin.x,origin.z,1.05,ink,.28);ring(end.x,end.z,1.2,ink,.35);break;
    case 'leeBlink':
      if(e.mode==='leave')ring(origin.x,origin.z,1.05,ink,.28);
      else ring(end.x,end.z,3,ink,.35);break;
    case 'rayBite':
      ring(end.x,end.z,1.15,0xd28244,.28);break;
    case 'rayAim':
      originalPose(u,['Skill_3_Begin','Skill_3_Idle']);
      ring(end.x,end.z,1.45,ink,.6,.1);break;
    case 'rayFire':{
      const from=mount(u)||a;
      originalPose(u,['Skill_3_Loop']);
      const previous=sniperShots.get(e.from);
      if(previous)stopFx(previous);
      const effect=shot(from,b,'ray',from.distanceTo(b)/48,null,'raySniper');
      effect.shooter=e.from;sniperShots.set(e.from,effect);break;
    }
    case 'rayHit':
      if(sniperShots.has(e.from))stopFx(sniperShots.get(e.from));
      nativeBurst('raySniperHit',b,4,.34);break;
    case 'magFrost':
      ring(origin.x,origin.z,e.radius||8,0x9ee6fc,.65,.16);
      nativeBurst('magallanFrost',at(origin.x,origin.z,.31),(e.radius||8)*1.8,.62,0,true);break;
    case 'magLaser':
      droneContact(e);
      nativeBurst('magallanLaser',a,2.2,.2);line(a,b,0x76e2f1,.23,.11);line(a,b,0xe3fcff,.14,.04);break;
    case 'magBomb':
      droneContact(e);
      shot(a,b,'magallan',.18,null,'');nativeBurst('magallanSplash',b,3,.38);break;
    case 'magUltimate':
      originalPose(u,['Skill']);
      ring(origin.x,origin.z,3, e.mode==='armed'?0xffac60:0x88d8ef,.48);break;
    case 'leeCharm':
      if(e.mode==='attach'){nativeBurst('leeTalisman',b,1.15,.3);break;}
      if(lastSealCast.get(e.from)!==e.time){lastSealCast.set(e.from,e.time);originalPose(u,['Skill_2_Start']);}
      shot(mount(u,'hilt')||a,b,'lee',Math.max(.1,a.distanceTo(b)/36),null,'leeTalisman');break;
    case 'leeBurst':
      nativeBurst('leeBurst',b,3.6,.4);break;
    case 'leeChannel':
      originalPose(u,['Skill_3_Start']);
      ring(origin.x,origin.z,2.4,ink,.6);break;
    case 'leeField':
      nativeBurst('leeCircle',at(end.x,end.z,.28),16,.9,0,true);break;
    case 'leeWave':
      line(a,b,0xf6ca79,.2,.08);break;
  }
}
function summonModel(s) {
  if(s.kind==='mimic' && s.camp) {
    const base=mobBase(s.camp);
    if(base)return base;
    if(mobKey(s.camp)){ensureMob(s.camp);return null;}
  }
  const key=s.kind==='drone'?'magallanDrone'+({frost:1,laser:2,armed:3}[s.mode]||1)+'Trio209':'raySandTrio209';
  if(models[key])return models[key];
  const bridge=window.__TRIO209_PRESENTATION;
  if(!requestedModels.has(key)&&bridge?.loadModel) {
    const task=Promise.resolve().then(()=>bridge.loadModel(key)).catch(err=>{
      console.warn('Trio summon model', key, err.message);
      requestedModels.delete(key);
    });
    requestedModels.set(key,task);
  }
  return null;
}
function drawSummons() {
  if(!LAN.active)return;
  for(const {rig,s} of summons209.values()) {
    if(!rig||!skeletonInView1513(s.x,s.z))continue;
    poseSkeleton(rig,s.x,s.z,s.face||1,CHAR_SCALE*(s.kind==='mimic'?.82:1));
    fxRenderer.drawSkeleton(rig.skeleton,false);
  }
}
function syncSummons(list) {
  const ids=new Set();
  for(const s of list||[]) {
    if(s.visible===false||!isPoint(s))continue;
    ids.add(s.id);
    const model=summonModel(s);
    if(!model)continue;
    let v=summons209.get(s.id);
    if(!v || v.rig.data!==model.data) {
      if(v)v.rig.state.clearTracks();
      const rig=instanceMob(model);
      v={s,rig,anim:null};summons209.set(s.id,v);
    }
    const moved=v.s && Math.hypot(s.x-v.s.x,s.z-v.s.z)>.045;
    const wanted = s.target&&!s.returning?['Attack','Skill','Idle']:moved||s.returning?['Move','Idle']:['Idle'];
    const name=wanted.find(k=>v.rig.data.findAnimation(k));
    if(name&&name!==v.anim&&!(v.shootUntil>lastTime)) {v.rig.state.setAnimation(0,name,true).mixDuration=.08;v.anim=name;}
    v.s=s;
  }
  for(const [id,v] of summons209)if(!ids.has(id)){v.rig.state.clearTracks();summons209.delete(id);}
}
function reset() {
  for(const f of [...activeFx])stopFx(f);
  for(const m of fields.values())removeObj(m);
  for(const m of seals.values())removeObj(m);
  for(const v of summons209.values())v.rig.state.clearTracks();
  for(const [id,v] of mimicViews) releaseMimic(id,v);
  fields.clear();seals.clear();summons209.clear();seen.clear();lastSealCast.clear();recent.length=0;lastTime=-Infinity;stage=null;
}
function releaseMimic(id,v){
  if(LAN.views.get(id)===v)LAN.views.delete(id);
  for(const collection of [MAP_OBJS,enemies]){const ix=collection.indexOf(v);if(ix!==-1)collection.splice(ix,1);}
  if(v.ring){v.ring.removeFromParent();retireCampRings1955([v.ring]);v.ring=null;}
  if(v.mesh){v.mesh.removeFromParent();disposeObj(v.mesh);v.mesh=null;}
  v.state?.clearTracks();mimicViews.delete(id);
}
function sync(snap) {
  if(!LAN.active||!snap)return;
  const disguises=(snap.units||[]).filter(u=>u.kind==='camp'&&String(u.id).includes(':trio209:'));
  if(!snap.trioSummons209?.length && !disguises.length && !(snap.units||[]).some(u=>u.trio209||u.trioMarks209?.length)) {
    if(stage!==null)reset();
    return;
  }
  const next=local23||LAN.room?.code||'match';
  if(stage!==next||snap.time<lastTime-.1)reset();
  stage=next;lastTime=snap.time;
  for(const u of disguises){const v=LAN.views.get(u.id);if(v)mimicViews.set(u.id,v);}
  for(const [id,v] of mimicViews)if(!disguises.some(u=>u.id===id))releaseMimic(id,v);
  const actors=snapActors(snap),present=new Set();
  for(const u of actors.values()) {
    if(u.alive&&u.hero==='lee'&&u.trio209?.field?.remaining>0) {
      drawField(u.trio209.field,u);present.add(u.id);
    }
  }
  for(const [id,m] of fields)if(!present.has(id)){removeObj(m);fields.delete(id);}
  syncSummons(snap.trioSummons209);
  syncSeals(actors);
  for(const e of snap.events||[]) {
    if(!trioIds.includes(e.hero)||!['hit','trio209'].includes(e.type)||seen.has(e.id))continue;
    seen.add(e.id);if(seen.size>1200)seen.delete(seen.values().next().value);
    if(!Number.isFinite(e.time)||snap.time-e.time<=.75)eventFx(e,actors);
  }
}
const prevSync=lanSync;
lanSync=function(s){const r=prevSync.apply(this,arguments);sync(s);return r;};
const prevFrame=lanFrame;
lanFrame=function(dt) {
  const r=prevFrame.apply(this,arguments);
  if(!LAN.active){if(stage!==null)reset();return r;}
  const d=Math.min(.12,Math.max(0,Number(dt)||0))*(local23?Math.max(0,gameSpeed):1);
  for(const [id,g] of seals) {
    const p=id===LAN.id?{x:charX,z:charZ}:LAN.views.get(id);
    g.visible=!!p;
    if(p)g.position.set(p.x,3.25,p.z);
  }
  for(const v of summons209.values()) {v.rig.state.update(d);v.rig.state.apply(v.rig.skeleton);}
  for(const f of activeFx) {
    f.age+=d;
    if(f.age>=f.duration||f.owner&&!LAN.snapshot?.units?.some(u=>u.id===f.owner&&u.alive&&u.visible!==false)){stopFx(f);continue;}
    f.step(f.age/f.duration,d);
  }
  return r;
};
const prevClear=combatClear;
combatClear=function(){reset();return prevClear.apply(this,arguments);};
window.__TRIO209_CLIENT=Object.freeze({drawSummons,
  status:()=>({effects:activeFx.size,fields:fields.size,summons:[...summons209.values()].map(v=>({id:v.s.id,kind:v.s.kind,animation:v.anim})),recent:recent.slice(),hero:LAN.me?.hero,state:LAN.me?.trio209||null})});
