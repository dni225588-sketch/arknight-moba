// Chen's base skin, matching the supplied reference video. Combat remains in
// lan-core; these adapters consume the authoritative windup and slash events.
const CHEN_VFX190 = { groups: new Set(), attacks: new Map(), trace: [], snapshot: null };
function chenTrace190(row) {
  CHEN_VFX190.trace.push({ ...row, clock: NATIVE10.clock });
  if (CHEN_VFX190.trace.length > 120) CHEN_VFX190.trace.shift();
}
function chenCap190(r) {
  return Math.max(1, Math.min(12, r.maxP || 36,
    Math.ceil(Math.max(0,r.rate || 0) * Math.max(.1,r.life?.max || 1)) +
    (r.bursts || []).reduce((n,b)=>n + Math.max(0,b.n || 0),0) || 2));
}
function chenTime190(r,factor,delay=(r.delay || 0)*factor) {
  return { ...r, delay, len:r.len*factor,
    life:{...r.life,min:r.life.min*factor,max:r.life.max*factor},
    bursts:(r.bursts || []).map(b=>({...b,t:b.t*factor})), maxP:chenCap190(r) };
}
function chenSpan190(rows) {
  return Math.max(0,...rows.map(r=>(r.delay || 0) + Math.max(.06,r.life?.max || 0) +
    (r.rate > 0 ? r.len : Math.max(0,...(r.bursts || []).map(b=>b.t)))));
}
function chenStop190(g,reason='finished') {
  if (!g?.chen190 || g.chen190.disposed) return;
  g.chen190.disposed=true;
  // The older Chen lifetime/cancel owner can have released this group first.
  // Its disposer empties g.systems; only retire our bookkeeping in that case.
  if(NATIVE10.groups.includes(g)||g.systems.length)chenRDispose153(g);
  else {chenGroups152.delete(g);chenRGroups153.delete(g);g.root.removeFromParent();}
  CHEN_VFX190.groups.delete(g);
  if(CHEN_VFX190.attacks.get(g.chenOwner153)===g)CHEN_VFX190.attacks.delete(g.chenOwner153);
  chenTrace190({action:'stop',key:g.chenKey153,owner:g.chenOwner153,reason});
}
function chenMask190(mat,a,b,radius) {
  const main=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  if(!main.test(mat.vertexShader)||!main.test(mat.fragmentShader))return false;
  mat.vertexShader='varying vec3 chenWorld190;\n'+mat.vertexShader.replace(main,'void chenVertex190(){')+
    '\nvoid main(){chenVertex190();chenWorld190=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;}';
  mat.fragmentShader='varying vec3 chenWorld190;uniform vec2 chenFrom190;uniform vec2 chenTo190;uniform float chenRadius190;\n'+
    mat.fragmentShader.replace(main,'void chenFragment190(){')+
    '\nvoid main(){chenFragment190();vec2 ab=chenTo190-chenFrom190;float u=clamp(dot(chenWorld190.xz-chenFrom190,ab)/max(.0001,dot(ab,ab)),0.,1.);'+
    'float d=distance(chenWorld190.xz,chenFrom190+u*ab);float cover=1.-smoothstep(chenRadius190,chenRadius190+.35,d);'+
    'cover*=1.-smoothstep(9.,10.,chenWorld190.y);gl_FragColor*=cover;if(gl_FragColor.a<.001)discard;}';
  mat.uniforms.chenFrom190={value:new THREE.Vector2(a.x,a.z)};
  mat.uniforms.chenTo190={value:new THREE.Vector2(b.x,b.z)};
  mat.uniforms.chenRadius190={value:radius};mat.needsUpdate=true;return true;
}
function chenPose190(g) {
  const d=g.chen190;
  g.root.quaternion.copy(camera.quaternion);
  if(d.line) {
    const a=worldToScreen(d.from.x,2.7,d.from.z),b=worldToScreen(d.to.x,2.7,d.to.z);
    const angle=Math.atan2(a.y-b.y,b.x-a.x);
    g.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),angle));
    g.root.scale.set(d.length,2.4,1);
  }
}
function chenNative190(p,key,rows,point,scale,event,snap,options={}) {
  if(!p?.alive||!rows.length||![point.x,point.z].every(Number.isFinite))return null;
  const age=chenRAge153(event,snap),span=chenSpan190(rows);
  if(age>=span)return null;
  const c=chenCtx152(p,options.attack?-1:2,point);
  if(!nAllowed10(c))return null;
  const reserved=NATIVE10.systems.reduce((n,s)=>n+s.cap,0),needed=rows.reduce((n,r)=>n+chenCap190(r),0);
  if(NATIVE10.systems.length+rows.length>NATIVE10.maxSystems||reserved+needed>Math.min(2200,NATIVE10.maxParticles||2200)) {
    chenTrace190({action:'budget',key,layers:rows.length});return null;
  }
  const root=new THREE.Group();root.name='Chen190 / '+key;
  root.position.set(point.x,options.attack?1.9:2.7,point.z);
  const direction=p.face || 1;root.scale.set(4.6*1.18*scale*direction,4.6*1.18*scale,4.6*1.18*scale);
  const g={root,c,phase:key.startsWith('rHit')?'hit':'cast',anchor:null,systems:[],scale,
    point:{x:point.x,z:point.z},stop:false,chenKey153:key,chenOwner153:p.id,
    chenExpires153:NATIVE10.clock+span-age+.04,
    chen190:{key,disposed:false,event:event?.id,attackId:event?.attack188Id,attack:!!options.attack,
      line:!!options.line,from:options.from||p,to:options.to||point,length:options.length||0,sourceLayers:rows.length} };
  chenPose190(g);fxArena.add(root);NATIVE10.groups.push(g);
  try {
    for(const row of rows) {
      const s=nNewSystem10({...row,maxP:chenCap190(row)},g,c,false);
      if(!s||!chenMask190(s.mat,options.from||point,options.to||point,options.radius||3))throw Error('Chen layer allocation failed');
      s.color=s.color.slice();s.mat.depthTest=false;s.mesh.renderOrder=25;
      if(rgbAlpha30(s.mat.uniforms.map10.value))s.mat.uniforms.rgbAlpha13.value=1;
      s.t=age;
      // Reconstruct already emitted particles for a delayed network snapshot.
      // Events older than the complete native span are discarded above.
      if(age>0)for(let j=0;j<(s.r.bursts||[]).length;j++) {
        const b=s.r.bursts[j],elapsed=age-(s.r.delay||0)-b.t;if(elapsed<0)continue;
        s.burst.add(j+':0');
        const first=s.particles.length;
        for(let n=0;n<Math.min(s.cap,b.n);n++)nSpawnParticle10(s);
        for(const a of s.particles.slice(first)){a.age=elapsed;if(!nMotionMove172(s,a,elapsed,a.age/a.life,2))a.p.addScaledVector(a.vel,elapsed);}
        s.particles=s.particles.filter(a=>a.age<a.life);
      }
    }
  }catch(error){chenStop190(g,'allocation-failed');chenTrace190({action:'error',message:String(error.message||error)});return null;}
  chenGroups152.add(g);if(!options.attack)chenRGroups153.add(g);CHEN_VFX190.groups.add(g);
  chenTrace190({action:'born',key,owner:p.id,event:event?.id,attackId:event?.attack188Id,age,
    layers:rows.length,delays:rows.map(r=>r.delay||0),from:[(options.from||point).x,(options.from||point).z],to:[(options.to||point).x,(options.to||point).z]});
  return g;
}

// All four attack layers remain in their original order. The delayed red arc
// now reaches the authoritative launch time, while the two leading glints
// stay at the beginning of the windup. Tail timing scales with attack speed.
function chenAttack190(p,e,snap,windup) {
  const current=CHEN_VFX190.attacks.get(p.id);
  if(current?.chen190.attackId===e.attack188Id)return current;
  if(current)chenStop190(current,'next-attack');
  if(p.attack188?.id!=null&&e.attack188Id!==p.attack188.id||p.attack188?.phase==='cancelled')return null;
  const tail=Math.max(.1,Math.min(.25,(1/Math.max(.25,p.as||1))*.24)),factor=tail/.25;
  const rows=chenAsset152.fx.extra.attackCast.filter(r=>windup||r.delay>=.6).map(r=>{
    // The main blade's original alpha ramps up until 34–39% of its lifetime.
    // Start that ramp before launch so its bright edge, rather than an empty
    // particle quad, coincides with the actual damage/OnAttack marker.
    const lead=r.tex==='chen152:daoguang_21'?r.life.max*factor*.37:0;
    return chenTime190(r,factor,windup?(r.delay>=.6?Math.max(0,e.windup188-lead):0):Math.max(0,(r.delay||0)-.62)*factor);
  });
  const target=snap.units.find(u=>u.id===e.to)||e;
  const delta={x:target.x-p.x,z:target.z-p.z},distance=Math.hypot(delta.x,delta.z)||1;
  const to={x:p.x+delta.x/distance*Math.min(distance,(p.range||4)+.5),z:p.z+delta.z/distance*Math.min(distance,(p.range||4)+.5)};
  const g=chenNative190(p,'attackCast190',rows,p,.68,e,snap,{attack:true,from:{x:p.x,z:p.z},to,radius:Math.max(3.5,(p.range||4)+.5)});
  if(g)CHEN_VFX190.attacks.set(p.id,g);return g;
}
const chenFxPrevious190=chenFx152;
chenFx152=function(p,slot,key,...rest){if(key==='attackCast')return null;return chenFxPrevious190(p,slot,key,...rest);};

// Restore the base-skin source records overwritten by the old nian skin block.
// The original base-skin textures/meshes are already included in ASSETS_CHEN152.
Object.assign(chenAsset152.fx.extra,CHEN_ORIGINAL_R190);
chenRFx153=function(p,key,point,scale,e,snap) {
  const source=CHEN_ORIGINAL_R190[key];if(!source?.length)return null;
  const factor=chenRInterval153()/.2,rows=source.map(r=>chenTime190(r,factor));
  if(!key.startsWith('rHit'))return chenNative190(p,key,rows,point,scale,e,snap,{radius:key==='rEnd'?3.8:3.2});
  const dx=point.x-p.x,dz=point.z-p.z,distance=Math.hypot(dx,dz),range=Math.max(1,Number(e.range)||HEROES.chen.mechanics152.r.range||18);
  const reach=Math.min(distance,range),to={x:p.x+(distance?dx/distance:0)*reach,z:p.z+(distance?dz/distance:1)*reach};
  const lines=rows.filter(r=>r.name.startsWith('baoci')&&r.renderMode===0).map(r=>{
    const max=Math.max(.01,Math.abs(r.sizeCurve?.max||1));
    return{...r,sizeCurve:{...r.sizeCurve,min:r.sizeCurve.min/max,max:r.sizeCurve.max/max}};
  });
  const impact=rows.filter(r=>!r.name.startsWith('baoci')||r.renderMode!==0);
  const hit=chenNative190(p,key,impact,point,e.final?.85:.7,e,snap,{radius:e.final?3.5:2.5});
  if(lines.length)chenNative190(p,key+'Line',lines,{x:(p.x+to.x)/2,z:(p.z+to.z)/2},1,e,snap,
    {line:true,from:{x:p.x,z:p.z},to,length:Math.max(2,reach+1.5),radius:1.7});
  return hit;
};
if(window.__CHEN_SKIN154){window.__CHEN_SKIN154.skin='原皮';window.__CHEN_SKIN154.skinId='char_010_chen';}
const chenSyncPrevious190=lanSync;
lanSync=function(snap) {
  const fresh=(snap.events||[]).filter(e=>e.id>LAN.lastEvent);CHEN_VFX190.snapshot=snap;
  const result=chenSyncPrevious190.apply(this,arguments);
  for(const e of fresh) {
    const p=snap.units.find(u=>u.id===e.from);if(p?.hero!=='chen')continue;
    if(e.type==='attackCancel188'||e.type==='skill') {
      const g=CHEN_VFX190.attacks.get(p.id);
      if(g&&(e.type==='skill'||g.chen190.attackId===e.attack188Id))chenStop190(g,'attack-cancel');
    }else if(p.alive&&combatAllowed({id:p.id})&&(e.type==='attackWindup188'||e.type==='attack'&&e.hero==='chen'))chenAttack190(p,e,snap,e.type==='attackWindup188');
  }
  return result;
};
const chenTickPrevious190=nTick10;
nTick10=function(dt) {
  const result=chenTickPrevious190.apply(this,arguments),snap=CHEN_VFX190.snapshot;
  for(const g of [...CHEN_VFX190.groups]) {
    const owner=snap?.units.find(u=>u.id===g.chenOwner153);
    if(!NATIVE10.groups.includes(g)||!g.systems.length)chenStop190(g,'finished');
    else if(!owner?.alive||NATIVE10.clock>=g.chenExpires153)chenStop190(g,'expired');
    else chenPose190(g);
  }
  return result;
};
const chenClearPrevious190=nClear10;
nClear10=function() {
  for(const g of [...CHEN_VFX190.groups])chenStop190(g,'clear');
  CHEN_VFX190.attacks.clear();CHEN_VFX190.snapshot=null;
  return chenClearPrevious190.apply(this,arguments);
};
window.__CHEN_VFX190={state:()=>({revision:190,skin:'原皮',groups:[...CHEN_VFX190.groups].map(g=>({
  key:g.chenKey153,owner:g.chenOwner153,attackId:g.chen190.attackId,line:g.chen190.line,
  position:g.root.position.toArray(),scale:g.root.scale.toArray(),quaternion:g.root.quaternion.toArray(),
  remaining:g.chenExpires153-NATIVE10.clock,layers:g.systems.map(s=>({name:s.r.name,tex:s.r.tex,delay:s.r.delay,t:s.t,live:s.mesh.count}))
})),trace:CHEN_VFX190.trace.slice()})};
