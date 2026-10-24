// Native Texas2 battle/iteration particles, original RGBA, mesh UV and Spine.
const TEXAS193=(()=>{
 const S={snapshot:null,units:new Map(),time:0,lastEvent:0,groups:new Set(),casts:new Map(),poses:new WeakMap(),textures:new Set(),pending:new Map(),generation:0,selectSerial:0,poseApplies:0,trace:[],hud:null};
 const baseMana=HEROES.texas2.skills.map(s=>s.mana),unit=id=>S.units.get(id),now=()=>S.time,FG=()=>window.__NATIVE_FOREGROUND193;
 HEROES.texas2.icons=TEXAS_NATIVE193.icons.slice();
 SKILL_VFX_DATA.texas2=HEROES.texas2.skills.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
 const log=row=>{S.trace.push({...row,time:now()});if(S.trace.length>150)S.trace.shift();};
 Object.assign(ORIGINAL_FX10.tex,TEXAS_NATIVE193.tex);Object.assign(ORIGINAL_FX10.meshes,TEXAS_NATIVE193.meshes);
 for(const k of TEXAS_NATIVE193.alphaFromRGB||[])if(!ORIGINAL_FX10.alphaFromRGB.includes(k))ORIGINAL_FX10.alphaFromRGB.push(k);
 const wrapNative=v=>v===1?THREE.ClampToEdgeWrapping:v===2?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
 function ensureTexture(key){
  if(!key||!TEXAS_NATIVE193.tex[key])return Promise.resolve();if(S.pending.has(key))return S.pending.get(key);if(NATIVE10.textures.has(key)){S.textures.add(key);return Promise.resolve();}
  const generation=S.generation,promise=new Promise((resolve,reject)=>{const t=new THREE.TextureLoader().load(TEXAS_NATIVE193.tex[key],()=>{if(generation!==S.generation)t.dispose();resolve();},undefined,error=>{if(NATIVE10.textures.get(key)===t)NATIVE10.textures.delete(key);S.textures.delete(key);t.dispose();reject(Error('Texas original texture failed: '+key));});const cfg=TEXAS_NATIVE193.textureSettings[key];t.wrapS=wrapNative(cfg?.wrapU);t.wrapT=wrapNative(cfg?.wrapV);t.needsUpdate=true;NATIVE10.textures.set(key,t);S.textures.add(key);}).finally(()=>{if(S.pending.get(key)===promise)S.pending.delete(key);});S.pending.set(key,promise);return promise;
 }
 const wait=()=>Promise.all(Object.keys(TEXAS_NATIVE193.tex).map(ensureTexture));
 const entities=createTexasMeshes193({db:TEXAS_NATIVE193,texture:key=>NATIVE10.textures.get(key),foreground:FG,unit,time:now,log});
 function stop(g,reason='finished'){if(!S.groups.has(g))return;for(const sys of [...g.systems]){const i=NATIVE10.systems.indexOf(sys);if(i>=0)NATIVE10.systems.splice(i,1);nDispose10(sys);}const at=NATIVE10.groups.indexOf(g);if(at>=0)NATIVE10.groups.splice(at,1);g.root.removeFromParent();S.groups.delete(g);log({action:'stop',key:g.texas193.key,owner:g.texas193.owner,reason});}
 function clear(dispose=true){S.generation++;entities.clear(dispose);for(const g of [...S.groups])stop(g,'clear');S.units.clear();S.casts.clear();S.poses=new WeakMap();S.snapshot=null;S.lastEvent=0;S.time=0;S.hud=null;document.getElementById('texasState193')?.setAttribute('hidden','');if(dispose){for(const k of S.textures){NATIVE10.textures.get(k)?.dispose();NATIVE10.textures.delete(k);}S.textures.clear();for(const k of Object.keys(TEXAS_NATIVE193.meshes)){NATIVE10.geometry.get(k)?.dispose();NATIVE10.geometry.delete(k);}FG()?.clearOwner('texas193');}S.pending.clear();}
 const disposeBase=nDispose10;nDispose10=function(sys){const owned=!!sys.g?.texas193;const result=disposeBase.apply(this,arguments);if(owned)FG()?.release(sys.mesh);return result;};
 const foregroundLayerFor=r=>r.shaderState?.zTest===0&&!/smoke|yan|dilie|lizi/i.test(r.name);
 const tagForeground=(owner,mesh)=>FG()?.tag('texas193',mesh);
 function material(sys){
  const r=sys.r,mat=sys.mat,f=r.mflt||{},name=r.shader||'',native=TEXAS_NATIVE193.meshes[r.mesh];
  // A disabled native mask does not need the shared global white texture in
  // the foreground context. Alias its already-owned main texture; maskOn10=0
  // retains exactly the same shader branch and source alpha.
  if(!r.texenv?._DissolveTex)mat.uniforms.mask10.value=mat.uniforms.map10.value;
  const colors=native?.color||Array.from({length:sys.geo.attributes.position.count},()=>[1,1,1,1]);
  sys.geo.setAttribute('texasColor193',new THREE.Float32BufferAttribute(colors.flat(),4));
  for(const key of ['texasCustom1193','texasCustom2193'])sys.geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(sys.cap*4),4));
  const kind=name.includes('/Disturb/')?1:name.includes('UVTween')?2:name.includes('VertexColor Major')?3:name.endsWith('/Dissolve(CustomData)')?4:0;
  const main=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  mat.vertexShader='attribute vec4 texasColor193;attribute vec4 texasCustom1193;attribute vec4 texasCustom2193;varying vec4 texasC1193;varying vec4 texasC2193;\n'+mat.vertexShader.replace(main,'void texasBaseVertex193(){')+'\nvoid main(){texasBaseVertex193();vColor10*=texasColor193;texasC1193=texasCustom1193;texasC2193=texasCustom2193;}';
  if(name==='Torappu/Particles/Additive'||name==='Torappu/Particles/AlphaBlend'){
   // Native Additive-p0-3 / AlphaBlend-p0-7: both double RGBA before
   // saturating alpha. AlphaBlend's enabled premultiply also doubles RGB.
   mat.uniforms.texasStandardPremul193={value:name.endsWith('/AlphaBlend')&&(f._PremultiplyAlpha??5)<1.5?1:0};
   mat.fragmentShader=`uniform sampler2D map10;uniform vec4 rect10;uniform vec2 flow10;uniform float clock10;uniform float channel10;uniform float texasStandardPremul193;varying vec2 vUv10;varying vec4 vColor10;
void main(){vec4 t=texture2D(map10,vUv10*rect10.xy+rect10.zw+flow10*clock10);if(channel10>.5){float c=channel10<1.5?t.r:channel10<2.5?t.g:channel10<3.5?t.b:t.a;t=vec4(c);}vec4 c=t*vColor10*2.;c.a=clamp(c.a,0.,1.);if(texasStandardPremul193>.5)c.rgb*=c.a*2.;if(c.a<.003)discard;gl_FragColor=c;}`;
  }
  if(kind){
   const st=r.texenv_st?._DissolveTex||{s:[1,1],o:[0,0]},tint=r.mcol?._TintColor||[1,1,1,1];
   // VertexColor Major does not tint particle RGB; CustomData multiplies Tint
   // RGB in the vertex stage and Tint alpha exactly once in the pixel stage.
   if(kind===3)sys.color=[1,1,1,1];else if(kind===4)sys.color=[...tint.slice(0,3),1];
   Object.assign(mat.uniforms,{texasKind193:{value:kind},texasBorder193:{value:Math.max(.0001,f._BorderWidth??.1)},texasMaskST193:{value:new THREE.Vector4(...st.s,...st.o)},texasMaskFlow193:{value:new THREE.Vector2(f._DissolveUSpeed||0,f._DissolveVSpeed||0)},texasTween193:{value:new THREE.Vector4(...r.mcol?._UVTween||[0,0,0,0])},texasMaskChannel193:{value:f._DissolvTexChannel||0},texasPremul193:{value:f._PremultiplyAlpha??5},texasTintAlpha193:{value:tint[3]??1},texasUseDissolve193:{value:f._UseDissolveTex??1},texasCustomOn193:{value:r.customData?.enabled&&f._HGCustomVertexStream>.5?1:0}});
   mat.fragmentShader=`uniform sampler2D map10;uniform sampler2D mask10;uniform float amount10;uniform float maskOn10;uniform vec4 rect10;uniform vec2 flow10;uniform float clock10;uniform float channel10;
uniform float texasKind193;uniform float texasBorder193;uniform vec4 texasMaskST193;uniform vec2 texasMaskFlow193;uniform vec4 texasTween193;uniform float texasMaskChannel193;uniform float texasPremul193;uniform float texasTintAlpha193;uniform float texasUseDissolve193;uniform float texasCustomOn193;
varying vec2 vUv10;varying vec4 vColor10;varying vec4 texasC1193;varying vec4 texasC2193;
float texasChannel193(vec4 t,float c){return c<.5?t.r:c<1.5?t.g:c<2.5?t.b:t.a;}
float texasDissolve193(float value,float amount,float border){return clamp((value-amount+border*(1.-floor(amount+.5)))/max(.0001,border),0.,1.);}
void main(){
 vec4 c1=texasC1193*texasCustomOn193,c2=texasC2193*texasCustomOn193;
 vec2 mainUV=vUv10*rect10.xy+rect10.zw+flow10*clock10+c1.xy;
 vec2 maskUV=vUv10*texasMaskST193.xy+texasMaskST193.zw+texasMaskFlow193*clock10;
 if(texasKind193>1.5&&texasKind193<2.5){mainUV=fract(mainUV+texasTween193.xy*clock10);maskUV=fract(maskUV+texasTween193.zw*clock10);}else maskUV+=(texasKind193>3.5?c1.zw:c2.zw);
 vec4 t=texture2D(map10,mainUV);
 if(channel10>.5){float channel=texasChannel193(t,channel10-1.);t=vec4(channel);}
 vec4 c=t*vColor10;float value=maskOn10>.5?texasChannel193(texture2D(mask10,maskUV),texasMaskChannel193):1.;
 float alpha;
 if(texasKind193>2.5&&texasKind193<3.5){float particleAlpha=vColor10.a;alpha=clamp((value-(1.-particleAlpha)+particleAlpha*texasBorder193)/texasBorder193,0.,1.)*t.a*texasTintAlpha193;}
 else{float amount=amount10+((texasKind193<1.5||texasKind193>3.5)?c2.x:0.);float border=clamp(texasBorder193+(texasKind193>3.5?c2.y:0.),.0001,1.);float dissolve=texasDissolve193(value,amount,border);if(texasKind193>3.5)dissolve=mix(1.,dissolve,texasUseDissolve193);alpha=dissolve*c.a*2.*(texasKind193>3.5?texasTintAlpha193:1.);}
 c.rgb*=2.;c.a=clamp(alpha,0.,1.);if(texasPremul193<1.5)c.rgb*=c.a*2.;if(c.a<.003)discard;gl_FragColor=c;
}`;
  }
  // Preserve the source per-material ZTest. Blade overlays explicitly use Off;
  // ground-aware layers with LessEqual retain terrain depth testing.
  mat.depthTest=r.shaderState?.zTest!==0;mat.depthWrite=false;mat.needsUpdate=true;
  if(foregroundLayerFor(r))tagForeground('texas193',sys.mesh);
 }
 const instanceObject=new THREE.Object3D(),instanceRotation=new THREE.Quaternion(),instanceScale=new THREE.Vector3(),instancePosition=new THREE.Vector3(),instanceEuler=new THREE.Euler(),instanceVelocity=new THREE.Vector3();
 function particles(sys){
  const r=sys.r,size=r.nativeSize3D,over=r.nativeSizeOverLife,rotation=r.nativeRotation3D;
  let count=0;
  for(let i=sys.particles.length-1;i>=0;i--){const p=sys.particles[i],t=p.age/p.life,x=p.size,y=size?.enabled?nValue10(size.y,0,p.random):x,z=size?.enabled?nValue10(size.z,0,p.random):x;
   const sx=over?.enabled?nValue10(over.x,t,p.random):1,sy=over?.enabled?nValue10(over.separateAxes?over.y:over.x,t,p.random):1,sz=over?.enabled?nValue10(over.separateAxes?over.z:over.x,t,p.random):1;
   instancePosition.copy(p.p);instanceScale.set(x*sx,y*sy,z*sz);instanceEuler.set(rotation?.enabled?nValue10(rotation.x,0,p.random):0,rotation?.enabled?nValue10(rotation.y,0,p.random):0,p.rot,'ZXY');instanceRotation.setFromEuler(instanceEuler);
   if(!r.mesh){
    instancePosition.applyMatrix4(sys.transform);instanceScale.multiply(sys.scale);
    if(r.renderMode===1){
     instanceVelocity.copy(p.vel).transformDirection(sys.transform);const angle=Math.atan2(instanceVelocity.y,instanceVelocity.x)-Math.PI/2;
     if(instanceVelocity.x**2+instanceVelocity.y**2>.0000001)instanceRotation.setFromAxisAngle(nAxis10,angle+p.rot);
     // Native stretched billboards use their Y size and lengthScale, rather
     // than a square of size X. The signed length also chooses the trail end.
     instanceScale.y*=r.lengthScale??1;instanceScale.y+=(r.velocityScale||0)*p.vel.length();
    }
   }
   instanceObject.position.copy(instancePosition);instanceObject.quaternion.copy(instanceRotation);instanceObject.scale.copy(instanceScale);instanceObject.updateMatrix();if(r.mesh)instanceObject.matrix.premultiply(sys.transform);sys.mesh.setMatrixAt(count,instanceObject.matrix);
   for(let stream=0;stream<2;stream++){const attr=sys.geo.attributes[stream?'texasCustom2193':'texasCustom1193'],native=r.customData?.streams?.[stream];for(let axis=0;axis<4;axis++)attr.array[count*4+axis]=r.customData?.enabled&&native?.mode===1?nValue10(native.curves[axis],t,p.random):0;}
   count++;
  }
  sys.mesh.instanceMatrix.needsUpdate=true;sys.geo.attributes.texasCustom1193.needsUpdate=sys.geo.attributes.texasCustom2193.needsUpdate=true;
 }
 // Unity emits along local +Z when Shape is disabled. The shared historical
 // fallback is +Y; under Jian's weapon transforms it sends streaks into ground.
 const spawnNative=nSpawnParticle10;nSpawnParticle10=function(sys){const before=sys.particles.length;const out=spawnNative.apply(this,arguments);if(sys.g?.texas193&&!sys.r.enabled.shape)for(const p of sys.particles.slice(before))p.vel.set(0,0,nValue10(sys.r.speed,0,p.random));return out;};
 // The original R uses world-Z falling billboards. Convert that authored drop
 // axis to the billboard's vertical screen axis; keep the real blade texture,
 // source lifetime, colours and shader channels, rather than drawing a beam.
 const spawnTexas=nSpawnParticle10;nSpawnParticle10=function(sys){const before=sys.particles.length,out=spawnTexas.apply(this,arguments);if(sys.g?.texas193?.key==='sword'&&/^(?:suduj|suduxian1)$/.test(sys.r.name)){for(const p of sys.particles.slice(before)){p.p.set((p.random-.5)*.28,1.3,0);p.vel.set(0,-5,0);p.size=sys.r.name==='suduj'?.715:.455;}sys.transform.makeTranslation(0,0,0);sys.scale.set(1,1,1);}return out;};
 function cap(r){return Math.max(1,Math.min(8,r.maxP||8,Math.ceil((r.rate||0)*Math.max(.1,r.life?.max||1))+(r.bursts||[]).reduce((n,b)=>n+b.n,0)||2));}
 // The projection only repositions the intact source particle group. Use the
 // real luminous blade bounds, not smoke/empty vertices, to fit path effects.
 function fitSource(g){
  if(!['slash','dash','dashSecond'].includes(g.texas193.key))return;const core=g.systems.filter(s=>g.texas193.key==='slash'?/^DG_/.test(s.r.name):s.r.name==='guangn_dm (3)'),lo=new THREE.Vector2(Infinity,Infinity),hi=new THREE.Vector2(-Infinity,-Infinity),matrix=new THREE.Matrix4();
  for(const sys of core){const m=TEXAS_NATIVE193.meshes[sys.r.mesh];if(!m)continue;const virtual={...sys,mesh:{setMatrixAt(i,m){matrix.copy(m);},instanceMatrix:{}},geo:{attributes:{texasCustom1193:{array:new Float32Array(4)},texasCustom2193:{array:new Float32Array(4)}}}};virtual.particles=[{p:new THREE.Vector3(),vel:new THREE.Vector3(),age:0,life:1,size:nValue10(sys.r.size,0,.5),rot:nValue10(sys.r.rot,0,.5),random:.5}];particles(virtual);for(let i=0;i<m.v.length;i++){if(m.color&&m.color[i][3]<.02)continue;const p=new THREE.Vector3(...m.v[i]).applyMatrix4(matrix);lo.min(new THREE.Vector2(p.x,p.y));hi.max(new THREE.Vector2(p.x,p.y));}}
  if(!Number.isFinite(lo.x)||hi.x-lo.x<.001||hi.y-lo.y<.001)return;const node=new THREE.Group();node.matrixAutoUpdate=false;g.root.add(node);for(const sys of g.systems)node.add(sys.mesh);g.fit193={node,lo,hi};fitWorld(g);
 }
 function fitWorld(g){const f=g.fit193;if(!f)return;const d=g.texas193,dx=d.to.x-d.from.x,dz=d.to.z-d.from.z,length=Math.max(.1,Math.hypot(dx,dz)),ux=dx/length,uz=dz/length,sx=length/(f.hi.x-f.lo.x),sy=d.width/(f.hi.y-f.lo.y),cx=(f.hi.x+f.lo.x)/2,cy=(f.hi.y+f.lo.y)/2;
  g.root.updateWorldMatrix(true,false);const origin=g.root.localToWorld(new THREE.Vector3()),view=camera.getWorldDirection(new THREE.Vector3()),project=p=>new THREE.Vector2(p.x-origin.x-(p.y-origin.y)*view.x/Math.min(-.01,view.y),p.z-origin.z-(p.y-origin.y)*view.z/Math.min(-.01,view.y)),bx=project(g.root.localToWorld(new THREE.Vector3(1,0,0))),by=project(g.root.localToWorld(new THREE.Vector3(0,1,0))),det=bx.x*by.y-by.x*bx.y;if(Math.abs(det)<.000001)return;const a=(by.y*ux-by.x*uz)*sx/det,b=(by.y*-uz-by.x*ux)*sy/det,c=(-bx.y*ux+bx.x*uz)*sx/det,e=(-bx.y*-uz+bx.x*ux)*sy/det;f.node.matrix.set(a,b,0,-a*cx-b*cy,c,e,0,-c*cx-e*cy,0,0,1,0,0,0,0,1);f.node.matrixWorldNeedsUpdate=true;d.fit={length,width:d.width};
 }
 function pose(g){g.root.quaternion.copy(camera.quaternion);g.root.scale.setScalar(g.texas193.scale*4.6);fitWorld(g);}
 function combatMask(sys,g){if(!['slash','dash','dashSecond'].includes(g.texas193.key))return;const d=g.texas193,m=sys.mat,main=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  m.vertexShader='varying vec3 texasWorld193;\n'+m.vertexShader.replace(main,'void texasVertex193(){')+'\nvoid main(){texasVertex193();texasWorld193=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;}';
  m.fragmentShader='varying vec3 texasWorld193;uniform vec2 texasFrom193;uniform vec2 texasTo193;uniform float texasWidth193;uniform float texasCone193;uniform vec3 texasView193;uniform float texasHeight193;\n'+m.fragmentShader.replace(main,'void texasFragment193(){')+'\nvoid main(){texasFragment193();vec2 ground=texasWorld193.xz-(texasWorld193.y-texasHeight193)*texasView193.xz/min(-.01,texasView193.y);vec2 ab=texasTo193-texasFrom193;float plen=max(.001,length(ab));vec2 dir=ab/plen;vec2 p=ground-texasFrom193;float forward=dot(p,dir),side=abs(p.x*dir.y-p.y*dir.x);float coverage;if(texasCone193>.5){coverage=(1.-smoothstep(plen,plen+.5,length(p)))*smoothstep(-.4,.2,forward)*smoothstep(-.05,.04,dot(normalize(p+vec2(.00001)),dir)-.5);}else{float u=clamp(forward,0.,plen);coverage=1.-smoothstep(texasWidth193*.5,texasWidth193*.5+.35,distance(p,dir*u));}gl_FragColor.a*=coverage;if(gl_FragColor.a<.001)discard;}';
  Object.assign(m.uniforms,{texasFrom193:{value:new THREE.Vector2(d.from.x,d.from.z)},texasTo193:{value:new THREE.Vector2(d.to.x,d.to.z)},texasWidth193:{value:d.width},texasCone193:{value:d.key==='slash'&&d.phase==='qSlash'?1:0},texasView193:{value:camera.getWorldDirection(new THREE.Vector3())},texasHeight193:{value:g.root.position.y}});m.needsUpdate=true;
 }
 function play(key,e,point,o={}){
  const owner=unit(e.from),rows=(TEXAS_NATIVE193.effects[key]||[]).map(r=>({...r,loop:false,maxP:cap(r),delay:(r.delay||0)+(key==='dashSecond'?.12:0)}));if(!owner?.alive||!rows.length)return null;
  const age=Math.max(0,now()-(e.time??now())),life=o.life||.65;if(age>life+.05)return null;const reserved=NATIVE10.systems.reduce((n,s)=>n+s.cap,0);if(NATIVE10.systems.length+rows.length>NATIVE10.maxSystems||reserved+rows.reduce((n,r)=>n+cap(r),0)>NATIVE10.maxParticles){log({action:'budget',key});return null;}
  for(const r of rows){ensureTexture(r.tex).catch(console.error);for(const k of Object.values(r.texenv||{}))ensureTexture(k).catch(console.error);}
  const context=context30('texas2',e.slot??0,o.to||point,owner);if(!context||!nAllowed10(context))return null;const g=nPlay10(context,'cast',point,null,rows,o.scale||1);if(!g)return null;
  g.root.position.y=o.y??2;g.texas193={key,owner:e.from,castId:e.castId,attackId:e.attack188Id,phase:e.phase,expires:NATIVE10.clock+life-age+.06,scale:o.scale||1,from:o.from||point,to:o.to||point,width:o.width||2,follow:!!o.follow,index:e.index};S.groups.add(g);pose(g);
  for(const sys of g.systems){material(sys);if(key==='sword'&&sys.r.name==='suduj')anchorMaterial(sys);combatMask(sys,g);sys.t=age;sys.mesh.renderOrder=26;}
  fitSource(g);log({action:'born',key,owner:e.from,phase:e.phase,castId:e.castId,layers:rows.length,point:{x:point.x,z:point.z},age});return g;
 }
 function anchorMaterial(sys){
  const r=sys.r,f=r.mflt,mat=sys.mat,st=r.texenv_st?._DisturTex||{s:[1,1],o:[0,0]},weight=r.texenv_st?._WeightTex||{s:[1,1],o:[0,0]};
  const mainAlpha=r.mcol?._MainColor?.[3]??1;
  Object.assign(mat.uniforms,{texasDisturb193:{value:nTexture10(r.texenv._DisturTex)||FX3_WHITE},texasWeight193:{value:nTexture10(r.texenv._WeightTex)||FX3_WHITE},texasDisturbST193:{value:new THREE.Vector4(...st.s,...st.o)},texasWeightST193:{value:new THREE.Vector4(...weight.s,...weight.o)},texasAnchor193:{value:new THREE.Vector4(f._AnchorU??.5,f._AnchorV??.5,f._IntensityU||0,f._IntensityV||0)},texasWeightAmount193:{value:f._Weight??0},texasUVTween193:{value:new THREE.Vector4(...r.mcol?._UVTween||[0,0,0,0])},texasMainAlphaCtrl193:{value:1+(f._MainColorACtrl??1)*(mainAlpha-1)}});
  // Native DXBC p0-7, the _WEIGHT_ON / Disturb2=0 / Dissolve=0 variant:
  // flow.r drives BOTH axes; weight.rg independently scales those axes.
  // Main ST follows displacement, then the complete RGBA gets source A-control.
  mat.fragmentShader=`uniform sampler2D map10;uniform sampler2D texasDisturb193;uniform sampler2D texasWeight193;uniform vec4 texasDisturbST193;uniform vec4 texasWeightST193;uniform vec4 texasAnchor193;uniform float texasWeightAmount193;uniform vec4 texasUVTween193;uniform float texasMainAlphaCtrl193;uniform vec4 rect10;uniform float clock10;varying vec2 vUv10;varying vec4 vColor10;
void main(){vec2 duv=vUv10*texasDisturbST193.xy+texasDisturbST193.zw+fract(texasUVTween193.zw*clock10);float flowR=texture2D(texasDisturb193,duv).r;vec2 weightRG=mix(vec2(1.),texture2D(texasWeight193,vUv10*texasWeightST193.xy+texasWeightST193.zw).rg,step(.5,texasWeightAmount193));vec2 uv=vUv10+(vec2(flowR)-texasAnchor193.xy)*texasAnchor193.zw*weightRG;uv=uv*rect10.xy+rect10.zw+fract(texasUVTween193.xy*clock10);vec4 c=texture2D(map10,uv)*vColor10*2.*texasMainAlphaCtrl193;if(c.a<.003)discard;gl_FragColor=vec4(c.rgb,clamp(c.a,0.,1.));}`;mat.needsUpdate=true;
 }
 function targets(e,key='skillHit'){for(const id of(e.hitTargets||[]).slice(0,4)){const t=unit(id);if(t)play(key,e,t,{scale:.65,life:.45});}}
 function rain(e,p){for(let i=0;i<7;i++){const a=(i*2.399963+(e.index||0)*.73),r=i===0?0:3.2+(i%2)*2.5;const point={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r};play('sword',e,point,{life:.72,scale:.9,y:2});entities.play('sword',e,point,{life:1.08});}}
 function event(e){const p=unit(e.from);if(p?.hero!=='texas2')return;
  if(e.type==='attackCancel188'){for(const g of [...S.groups])if(g.texas193.owner===e.from&&g.texas193.attackId===e.attack188Id)stop(g,'attack-cancel');return;}
  if(e.type==='hit'&&e.slot==null){const t=unit(e.to);if(t){const length=Math.min(p.range||8,Math.hypot(t.x-p.x,t.z-p.z)),dx=t.x-p.x,dz=t.z-p.z,n=Math.hypot(dx,dz)||1;play('slash',e,{x:p.x+dx/n*length*.5,z:p.z+dz/n*length*.5},{from:p,to:{x:p.x+dx/n*length,z:p.z+dz/n*length},width:Math.max(2,length*.7),life:.42,scale:.75});play('attackHit',e,t,{scale:.65,life:.4});}return;}
  if(e.type!=='texas193')return;const a=e.fromPoint||{x:e.ox??p.x,z:e.oz??p.z},b=e.toPoint||{x:e.x??p.x,z:e.z??p.z};
  if(e.phase==='cancel'){entities.cancel(e.from,e.castId);S.casts.delete(e.from);for(const g of [...S.groups])if(g.texas193.owner===e.from&&(e.castId==null||g.texas193.castId===e.castId))stop(g,'cancel');return;}
  if(['qStart','eDash','rDash'].includes(e.phase))S.casts.set(e.from,{slot:e.slot,at:e.time,until:e.time+(e.phase==='qStart'?.6:e.phase==='eDash'?.45:.6),castId:e.castId});
  if(e.phase==='qSlash'){play('slash',e,{x:(a.x+b.x)/2,z:(a.z+b.z)/2},{from:a,to:b,width:Math.sqrt(3)*10,life:.65});targets(e);}
  if(e.phase==='qDash'){play('vanish',e,a,{life:.3,scale:.65});}
  if(e.phase==='eDash'){const point={x:(a.x+b.x)/2,z:(a.z+b.z)/2};entities.play('dash',e,point,{from:a,to:b,width:e.width||3,life:.55});entities.play('dashSecond',e,point,{from:a,to:b,width:e.width||3,delay:.12,life:.67});play('dash',e,point,{from:a,to:b,width:e.width||3,life:.38});play('dashSecond',e,point,{from:a,to:b,width:e.width||3,life:.45});play('vanish',e,a,{scale:.7,life:.32});}
  if(e.phase==='eHit')targets(e);
  if(e.phase==='eReset')play('reset',e,p,{life:1,scale:.85,follow:true});
  if(e.phase==='rDash'){play('vanish',e,a,{scale:.8,life:.35});entities.play('vanish',e,a,{life:.8});}
  if(e.phase==='rImpact'){rain(e,b);play('rainAura',e,p,{scale:1,life:5,follow:true});targets(e);}
  if(e.phase==='rRainTick'){rain(e,p);targets(e);}
  if(e.phase==='rEnd')for(const g of [...S.groups])if(g.texas193.owner===e.from&&g.texas193.key==='rainAura')stop(g,'r-end');
  if(e.phase==='passiveReady')play('passive',e,p,{scale:.65,life:.6,follow:true});
  if(e.phase==='passiveHit')targets(e,'attackHit');
 }
 function snapshot(snap){if(S.snapshot&&snap.time<S.snapshot.time-1)clear(false);S.time=Math.max(S.time,Number(snap.time)||0);S.snapshot=snap;S.units=new Map(snap.units.map(u=>[u.id,u]));for(const e of snap.events||[])if(e.id>S.lastEvent){S.lastEvent=e.id;event(e);}}
 function nativePose(u){const a=u.attack188,c=S.casts.get(u.id),t=now();
  // A later real attack/move supersedes the fixed-duration cast record.
  if(a&&!String(a.phase).includes('cancel')&&t>=a.startedAt&&t<=a.endAt&&(!c||a.startedAt>=c.at)){const name=u.texas193?.rUntil>t?'Skill_3_Loop':'Attack',contact=.366667,duration=.933333;return{name,time:t<a.launchAt?(t-a.startedAt)/Math.max(.001,a.launchAt-a.startedAt)*contact:contact+Math.min(1,(t-a.launchAt)/Math.max(.001,a.endAt-a.launchAt))*(duration-contact),key:'attack:'+a.id};}
  const moving=!!(u.move||u.path?.length||u.action==='move'||u.anim==='move'||u.moving);if(c&&!moving&&t>=c.at&&t<c.until){const age=t-c.at;if(c.slot===0)return{name:'Attack',time:age<.22?age/.22*.366667:.366667+Math.min(1,(age-.22)/.38)*(.933333-.366667),key:c.castId};if(c.slot===1)return{name:'Start_2',time:.166667+Math.min(1,age/.45)*(.999999-.166667),key:c.castId};return{name:'Start_3',time:.133333+Math.min(1,age/.6)*(.999999-.133333),key:c.castId};}
  if(!moving&&u.texas193?.rUntil>t)return{name:'Skill_3_Idle',time:t%3,key:'rain:'+u.texas193.rUntil};return null;
 }
 function paint(sk){if(sk.data!==models.texas193?.data)return;let u=hero.key==='texas2'&&sk===battle?.skeleton?LAN.me:null;if(!u)for(const v of LAN.views.values())if(v.skeleton===sk){u=v.net;break;}if(!u?.alive)return;const p=nativePose(u);if(!p||!sk.data.findAnimation(p.name))return;let state=S.poses.get(sk);if(!state){state={state:new spine.AnimationState(new spine.AnimationStateData(sk.data)),key:''};S.poses.set(sk,state);}const key=p.key+':'+p.name;if(state.key!==key){state.state.setAnimation(0,p.name,false).mixDuration=0;state.key=key;}state.state.getCurrent(0).trackTime=Math.max(0,p.time);sk.setToSetupPose();state.state.apply(sk);sk.updateWorldTransform();S.poseApplies++;}
 const recast=()=>!!(LAN.active&&LAN.me?.hero==='texas2'&&LAN.me.alive&&LAN.me.texas193?.eRecastAvailable&&LAN.me.texas193.eRecastUntil>now());
 function hud(){
  let el=document.getElementById('texasState193'),p=LAN.me,s=p?.texas193,on=LAN.active&&p?.hero==='texas2'&&p.alive&&s;if(!el){el=document.createElement('div');el.id='texasState193';el.style.cssText='position:fixed;z-index:45;left:50%;transform:translateX(-50%);padding:5px 9px;border:1px solid #8c514f;background:#17141ce8;color:#f1e4df;pointer-events:none;white-space:nowrap;font-size:12px;';document.body.appendChild(el);}el.hidden=!on;if(!on){S.hud=null;return;}
  const free=recast(),activeR=s.rUntil>now(),desktopText=['强化普攻 '+s.stacks+'/2',free?'E 免费再施 '+(s.eRecastUntil-now()).toFixed(1)+'s':'E 双刃突袭',activeR?'R 剑雨 '+s.rTicks+'/5':'R 待施放'].join('　|　'),items=['剑术 '+s.stacks+'/2'];if(free)items.push('免费E '+Math.max(0,s.eRecastUntil-now()).toFixed(1)+'s');if(activeR)items.push('剑雨 '+s.rTicks+'/5');
  const layout=window.__MOBILE_STATUS193,mobile=layout?layout.isMobile():(MOBILE_BOOT177||typeof mobileDevice149o==='function'&&mobileDevice149o()),text=layout?layout.update(el,items,desktopText):mobile?items.join(' · '):desktopText;if(!layout)el.textContent=text;S.hud={...s,text};if(mobile&&layout)return;
  el.style.top='auto';el.style.fontSize=mobile?'10px':'12px';el.style.maxWidth=mobile?'240px':'none';el.style.maxHeight=mobile?'32px':'none';el.style.overflow=mobile?'hidden':'visible';const dock=document.getElementById('combatDock')?.getBoundingClientRect();el.style.bottom=mobile?'calc(env(safe-area-inset-bottom,0px) + 70px)':((dock?.top>0?Math.max(28,innerHeight-dock.top+10):228)+'px');
 }
 function calibrate(m){if(m.texasCalibration193)return;const sk=new spine.Skeleton(m.data),state=new spine.AnimationState(new spine.AnimationStateData(m.data));sk.setToSetupPose();state.setAnimation(0,'Idle',true);state.update(.2);state.apply(sk);sk.updateWorldTransform();let top=-Infinity,bottom=Infinity,slots=0;for(const slot of sk.slots){const name=slot.data.name,a=slot.attachment;if(!a||slot.color.a<=.001||a.color?.a<=.001||!a.computeWorldVertices)continue;const head=/^F_(?:Hair|Ear|Eye|Sclera|Brow)/.test(name),foot=/^F_Foot_[LR]$/.test(name);if(!head&&!foot)continue;let v;if(a.computeWorldVertices.length>=6){v=new Float32Array(a.worldVerticesLength);a.computeWorldVertices(slot,0,a.worldVerticesLength,v,0,2);}else{v=new Float32Array(8);a.computeWorldVertices(slot.bone,v,0,2);}for(let i=1;i<v.length;i+=2){if(head)top=Math.max(top,v[i]);if(foot)bottom=Math.min(bottom,v[i]);}slots++;}const chest=sk.findBone('F_Chest'),height=top-bottom;if(!chest||height<100||!Number.isFinite(height)||slots<5)throw Error('Texas native body/feet calibration failed');m.scale=TARGET_H/height;m.bottom=bottom;m.centerX=chest.worldX;m.height153={height,scale:m.scale,bottom,centerX:m.centerX,source:'texas193 native Idle .2 visible hair/ears and two foot soles'};m.texasCalibration193={height,top,bottom,centerX:m.centerX,scale:m.scale,slots};}
 async function prepare(){if(!models.texas193)models.texas193=await loadModel(MODELS.texas193);const m=models.texas193,h=HEROES.texas2;calibrate(m);h.atkAnim='Attack';h.walkAnim='Idle';h.skills.forEach((s,i)=>{s.animation=['Attack','Start_2','Start_3'][i];s.anim=s.animation;s.animEnd=[.933333,1,1][i];});return m;}
 const syncBase=lanSync;lanSync=function(snap){snapshot(snap);const out=syncBase.apply(this,arguments);hud();return out;};
 const frameBase=lanFrame;lanFrame=function(dt){if(LAN.active){const before=S.time,limit=(Number(LAN.snapshot?.time)||before)+.1;S.time=Math.max(before,Math.min(limit,before+Math.max(0,Math.min(.1,Number(dt)||0))*Math.max(0,Number(gameSpeed)||0)));}return frameBase.apply(this,arguments);};
 const drawBase=fxRenderer.drawSkeleton;fxRenderer.drawSkeleton=function(sk){paint(sk);return drawBase.apply(this,arguments);};
 const tickBase=nTick10;nTick10=function(dt){const out=tickBase.apply(this,arguments);entities.tick();for(const g of [...S.groups]){const u=unit(g.texas193.owner);if(!u?.alive||!NATIVE10.groups.includes(g)||!g.systems.length||NATIVE10.clock>=g.texas193.expires)stop(g,'expired');else{if(g.texas193.follow)g.root.position.set(u.id===LAN.id?charX:u.x,g.root.position.y,u.id===LAN.id?charZ:u.z);pose(g);for(const sys of g.systems)particles(sys);}}for(const[id,c]of S.casts)if(!unit(id)?.alive||now()>c.until)S.casts.delete(id);hud();return out;};
 const clearBase=nClear10;nClear10=function(){clear(true);return clearBase.apply(this,arguments);};
 const selectBase=selectHero;selectHero=function(key){const serial=++S.selectSerial;if(key!=='texas2'){clear(true);return selectBase.apply(this,arguments);}if(models.texas193?.data){prepare();const out=selectBase.apply(this,arguments);wait().catch(console.error);return out;}clear(true);const self=this,args=arguments,init=initializing23,match=local23,id=LAN.id,token=LAN.token;return prepare().then(()=>{if(serial!==S.selectSerial||local23!==match||LAN.id!==id||LAN.token!==token)return;const prev=initializing23;initializing23=prev||init;try{const out=selectBase.apply(self,args);wait().catch(console.error);return out;}finally{initializing23=prev;}});};
 const loadBase=loadModels23;loadModels23=async function(){await loadBase.apply(this,arguments);if(!MOBILE_BOOT177||MOBILE177.current==='texas2')await prepare();};
 const mobileBase=mobileLegacyHero177;mobileLegacyHero177=async function(h){if(h==='texas2'){await prepare();await wait();return;}return mobileBase.apply(this,arguments);};
 const attackBase=combatAttackVisual;combatAttackVisual=function(c,e){if(unit(e.from)?.hero==='texas2')return;return attackBase.apply(this,arguments);};
 const recastBase=tacticalRecast;tacticalRecast=function(i){return LAN.active&&hero.key==='texas2'&&i===1?recast():recastBase.apply(this,arguments);};
 const cooldownBase=tacticalCooldown;tacticalCooldown=function(i){return LAN.active&&hero.key==='texas2'&&i===1&&recast()?0:cooldownBase.apply(this,arguments);};
 const statusBase=tacticalStatus;tacticalStatus=function(i){if(LAN.active&&hero.key==='texas2'&&i===1&&recast())return'免费再次施放';return statusBase.apply(this,arguments);};
 const beginBase=beginAim;beginAim=function(i){if(!(LAN.active&&hero.key==='texas2'&&i===1&&recast()))return beginBase.apply(this,arguments);if(!LAN.me?.alive||!skillGate(i))return;if(SET21.scheme==='lol'){commitSkill(i,aimTargetFor(i));return;}if(aiming===i)commitSkill(i,aimTargetFor(i));else{aiming=i;updateIndicator();}};
 function freeHud(fn,self,args){if(hero.key!=='texas2'||!recast())return fn.apply(self,args);const s=HEROES.texas2.skills[1],mana=s.mana;s.mana=0;try{return fn.apply(self,args);}finally{s.mana=mana;}}
 const hudBase=tacticalHudUpdate;tacticalHudUpdate=function(){return freeHud(hudBase,this,arguments);};const mobileHudBase=mobileHud149o;mobileHud149o=function(){return freeHud(mobileHudBase,this,arguments);};const tooltipBase=tacticalTooltip;tacticalTooltip=function(){return freeHud(tooltipBase,this,arguments);};
 const skillBase=skillCdBase;skillCdBase=function(i){if(hero.key==='texas2'&&i===2)return[60,50,45][Math.max(0,Math.min(2,(skillLv[2]||1)-1))];return skillBase.apply(this,arguments);};
 const indicatorBase=indicatorSkill;indicatorSkill=function(i,key=hero.key){const s=indicatorBase.call(this,i,key);if(key==='texas2'&&i===2)s.aoe=7-reach(1);return s;};
 return{wait,clear,prepare,state:()=>({revision:193,time:now(),nativeMeshes:entities.state(),foreground:FG()?.state(),effects:S.groups.size,meshes:[...S.groups].reduce((n,g)=>n+g.systems.length,0),liveParticles:[...S.groups].reduce((n,g)=>n+g.systems.reduce((n,s)=>n+s.mesh.count,0),0),sharedTextures:S.textures.size,pending:S.pending.size,modelReady:!!models.texas193?.data,animations:[...S.units.values()].filter(u=>u.hero==='texas2').map(u=>({id:u.id,...nativePose(u)})),poseApplies:S.poseApplies,hud:S.hud,canonicalMana:HEROES.texas2.skills.map(s=>s.mana),groups:[...S.groups].map(g=>({...g.texas193,position:g.root.position.toArray(),layers:g.systems.map(s=>({name:s.r.name,tex:s.r.tex,live:s.mesh.count,t:s.t}))})),trace:S.trace.slice()})};
})();
window.__TEXAS193=Object.freeze({state:TEXAS193.state,wait:TEXAS193.wait,clear:TEXAS193.clear,prepare:TEXAS193.prepare});
