// Original Jian particles and native Spine clips, driven by authoritative events.
const JIAN193=(()=>{
 const S={snapshot:null,units:new Map(),lastEvent:0,time:0,groups:new Set(),poses:new WeakMap(),casts:new Map(),trace:[],textures:new Set(),pending:new Map(),generation:0,selectSerial:0,poseApplies:0,frames:0,rewinds:0,hud:null};
 const baseMana=HEROES.jian.skills.map(s=>s.mana),unit=id=>S.units.get(id),now=()=>S.time;
 if(JIAN_NATIVE193.icons?.length===3){HEROES.jian.icons=JIAN_NATIVE193.icons.slice();ASSETS_JIAN186.heroes.jian.icons=HEROES.jian.icons;}
 const log=row=>{S.trace.push({...row,time:now()});if(S.trace.length>100)S.trace.shift();};
 const originalRows=key=>JIAN_NATIVE193.effects[key]||Object.entries(JIAN_NATIVE193.effects).find(([k])=>k.endsWith(key))?.[1]||[];
 function selection(key){const picked=JIAN_NATIVE193.selection?.[key];if(picked)return picked.map(x=>typeof x==='string'?originalRows(x):x.rows||[]).flat();return originalRows(key);}
 function cap(r){return Math.max(1,Math.min(12,r.maxP||36,Math.ceil((r.rate||0)*Math.max(.1,r.life?.max||1))+(r.bursts||[]).reduce((n,b)=>n+b.n,0)||2));}
 function span(rows){return Math.max(.1,...rows.map(r=>(r.delay||0)+Math.max(.06,r.life?.max||0)+(r.rate>0?r.len||0:Math.max(0,...(r.bursts||[]).map(b=>b.t)))));}
 function retime(rows,phase){
  // Native streaks live .5-.8 sec; scaling all lifetimes to the longest smoke
  // (.55/1.6 for E) made the actual sword disappear at .17 sec. Keep source
  // particle clocks; the authoritative presentation window owns final cleanup.
  const firstContact=phase==='rDetonate'||phase==='rEnd'?.3:phase==='qSweep'?.15:0;
  return rows.map(r=>({...r,maxP:cap(r),loop:false,delay:Math.max(0,(r.delay||0)-(phase==='rCross'?r.native.groupDelayOffset||0:firstContact))}));
 }
 Object.assign(ORIGINAL_FX10.tex,JIAN_NATIVE193.tex);Object.assign(ORIGINAL_FX10.meshes,JIAN_NATIVE193.meshes);
 for(const k of JIAN_NATIVE193.alphaFromRGB||[])if(!ORIGINAL_FX10.alphaFromRGB.includes(k))ORIGINAL_FX10.alphaFromRGB.push(k);
 const wrapNative=value=>value===1?THREE.ClampToEdgeWrapping:value===2?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
 function sampler(texture,key){const native=JIAN_NATIVE193.textureSettings?.[key];if(native){texture.wrapS=wrapNative(native.wrapU);texture.wrapT=wrapNative(native.wrapV);}else texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.needsUpdate=true;return texture;}
 function ensureTexture(key){
  if(!key||!JIAN_NATIVE193.tex[key])return Promise.resolve();if(S.pending.has(key))return S.pending.get(key);if(NATIVE10.textures.has(key)){S.textures.add(key);return Promise.resolve();}
  const generation=S.generation;
  const promise=new Promise((resolve,reject)=>{const texture=new THREE.TextureLoader().load(JIAN_NATIVE193.tex[key],()=>{if(generation!==S.generation)texture.dispose();resolve();},undefined,error=>{if(NATIVE10.textures.get(key)===texture){NATIVE10.textures.delete(key);S.textures.delete(key);}texture.dispose();reject(Error('Jian original texture failed: '+key));});sampler(texture,key);NATIVE10.textures.set(key,texture);S.textures.add(key);}).finally(()=>{if(S.pending.get(key)===promise)S.pending.delete(key);});
  S.pending.set(key,promise);return promise;
 }
 function wait(){return Promise.all(Object.keys(JIAN_NATIVE193.tex).map(ensureTexture));}
 function stop(g,reason='finished'){if(!g||!S.groups.has(g))return;for(const sys of [...g.systems]){const i=NATIVE10.systems.indexOf(sys);if(i>=0)NATIVE10.systems.splice(i,1);nDispose10(sys);}const i=NATIVE10.groups.indexOf(g);if(i>=0)NATIVE10.groups.splice(i,1);g.root.removeFromParent();S.groups.delete(g);log({action:'stop',key:g.jian193.key,owner:g.jian193.owner,reason});}
 function clear(disposeShared=true){S.generation++;for(const g of [...S.groups])stop(g,'clear');S.casts.clear();S.units.clear();S.snapshot=null;S.lastEvent=0;S.time=0;S.poses=new WeakMap();S.hud=null;const el=document.getElementById('jianState193');if(el)el.hidden=true;if(disposeShared){for(const key of S.textures){NATIVE10.textures.get(key)?.dispose();NATIVE10.textures.delete(key);}S.textures.clear();for(const key of Object.keys(JIAN_NATIVE193.meshes)){NATIVE10.geometry.get(key)?.dispose();NATIVE10.geometry.delete(key);}clearForeground();}S.pending.clear();}
 // Spine uses a second canvas above the terrain renderer. Native ZTest Off
 // sword layers must be composited after that actor canvas, as in the source
 // video; changing Three renderOrder cannot cross the canvas boundary. Reuse
 // exact source meshes/materials/instances in an isolated transparent pass.
 const foreground={renderer:null,canvas:null,geometries:new Set(),entries:new Map(),created:0,disposed:0,contextLost:0,lastDisposedMemory:null},foregroundLayer=31;
 function tagForeground(owner,mesh){
  if(!mesh?.geometry||!mesh.layers)throw Error('Native foreground requires an actual source mesh');const geometry=mesh.geometry,materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  // A disabled mask is never sampled by the shader, but WebGL still uploads
  // its bound sampler. Bind the already-owned main texture to that unused
  // sampler instead of uploading global FX3_WHITE into a second context.
  // Source maskOn=1 materials and the global white texture remain untouched.
  for(const material of materials){const u=material?.uniforms;if(u?.maskOn10?.value===0&&u.mask10?.value===FX3_WHITE&&u.map10?.value&&u.map10.value!==FX3_WHITE)u.mask10.value=u.map10.value;}
  mesh.layers.set(foregroundLayer);foreground.entries.set(mesh,{owner,geometry});
  if(!foreground.geometries.has(geometry)){foreground.geometries.add(geometry);const disposed=()=>{foreground.geometries.delete(geometry);for(const[m,e]of foreground.entries)if(e.geometry===geometry)foreground.entries.delete(m);geometry.removeEventListener('dispose',disposed);};geometry.addEventListener('dispose',disposed);}
 }
 function releaseForeground(mesh){const row=foreground.entries.get(mesh);if(!row)return;foreground.entries.delete(mesh);if(![...foreground.entries.values()].some(e=>e.geometry===row.geometry))row.geometry.dispose();}
 function foregroundLayerFor(r){return r.shaderState?.zTest===0&&((r.mesh&&/^(?:light|dark|edge|edge_ab|line_[12])$/.test(r.name))||/^(?:fire_[12]|spike|spike_2|trail|blade|blade_2)$/.test(r.name)||(/_hit_/.test(r.path)&&/^(?:ray(?:_[12]|_dark)?|star(?: \(\d+\))?)$/.test(r.name)));}
 function ensureForeground(){
  if(foreground.renderer)return foreground.renderer;
  const canvas=document.createElement('canvas');canvas.id='jianForeground193';canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;';const actor=document.getElementById('fx');actor.after(canvas);
  const output=new THREE.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'high-performance'});output.setClearColor(0,0);output.outputEncoding=renderer.outputEncoding;foreground.canvas=canvas;foreground.renderer=output;foreground.created++;return output;
 }
 function renderForeground(){
  const live=[...foreground.entries.keys()].some(mesh=>mesh.parent&&mesh.visible&&mesh.geometry?.attributes.position?.count>0&&(!mesh.geometry.index||mesh.geometry.index.count>0)&&mesh.geometry.drawRange.count!==0&&(!mesh.isInstancedMesh||mesh.count>0));if(!live&&!foreground.renderer)return;
  const output=live?ensureForeground():foreground.renderer,rect=renderer.domElement.getBoundingClientRect(),ratio=renderer.getPixelRatio(),size=output.getSize(new THREE.Vector2());
  if(output.getPixelRatio()!==ratio)output.setPixelRatio(ratio);if(size.x!==rect.width||size.y!==rect.height)output.setSize(rect.width,rect.height,false);
  output.setRenderTarget(null);output.clear();if(!live)return;
  const layer=camera.layers.mask,background=scene.background;try{camera.layers.set(foregroundLayer);scene.background=null;output.render(scene,camera);}finally{camera.layers.mask=layer;scene.background=background;}
 }
 function clearForeground(owner='jian193'){
  for(const[mesh,row]of [...foreground.entries])if(row.owner===owner)releaseForeground(mesh);if(foreground.entries.size)return;
  const output=foreground.renderer;
  // Geometry can remain in the shared CPU pool. dispose invalidates buffers in
  // both contexts; Three uploads them again if that cached CPU geometry recurs.
  for(const geometry of [...foreground.geometries])geometry.dispose();foreground.geometries.clear();if(!output)return;output.renderLists.dispose();foreground.lastDisposedMemory={...output.info.memory};output.dispose();output.forceContextLoss();foreground.disposed++;foreground.contextLost++;foreground.canvas.remove();foreground.canvas=foreground.renderer=null;
 }
 function foregroundState(){const output=foreground.renderer;return{active:!!output,trackedGeometry:foreground.geometries.size,trackedGeometryCount:foreground.geometries.size,memory:output?{...output.info.memory}:{geometries:0,textures:0},render:output?{calls:output.info.render.calls,triangles:output.info.render.triangles}:{calls:0,triangles:0},canvasCount:document.querySelectorAll('#jianForeground193').length,width:foreground.canvas?.width||0,height:foreground.canvas?.height||0,pixelRatio:output?.getPixelRatio()||0,created:foreground.created,disposed:foreground.disposed,contextLost:foreground.contextLost,lastDisposedMemory:foreground.lastDisposedMemory};}
 const bloomBase=bloomRender;bloomRender=function(){const result=bloomBase.apply(this,arguments);renderForeground();return result;};
 // The native CPU pool may retain an expired instanced geometry. Its GPU
 // buffers do not need to remain in the foreground context between casts.
 const disposeNative=nDispose10;nDispose10=function(sys){const front=sys.g?.jian193&&sys.mesh.layers.isEnabled(foregroundLayer);const result=disposeNative.apply(this,arguments);if(front)releaseForeground(sys.mesh);return result;};
 window.__NATIVE_FOREGROUND193=Object.freeze({tag:tagForeground,release:releaseForeground,clearOwner:clearForeground,render:renderForeground,state:foregroundState});
 // This adapter is restricted to Jian's newly exported native rows. The shared
 // renderer remains unchanged. Native DXBC and semantic vertex-stream records
 // are retained beside native-data.json; these are restored source operations,
 // including COLOR alpha, Custom1 UV motion and the shader's explicit x2 gain.
 function material(sys){
  const r=sys.r,mat=sys.mat,f=r.mflt||{},name=r.shader||'',native=JIAN_NATIVE193.meshes[r.mesh];
  const colors=native?.color||Array.from({length:sys.geo.attributes.position.count},()=>[1,1,1,1]);
  sys.geo.setAttribute('jianColor193',new THREE.Float32BufferAttribute(colors.flat(),4));
  for(const key of ['jianCustom1193','jianCustom2193'])sys.geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(sys.cap*4),4));
  const kind=name.includes('/Disturb/')?1:name.includes('UVTween')?2:name.includes('VertexColor Major')?3:name.endsWith('/Dissolve(CustomData)')?4:0;
  const main=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  mat.vertexShader='attribute vec4 jianColor193;attribute vec4 jianCustom1193;attribute vec4 jianCustom2193;varying vec4 jianC1193;varying vec4 jianC2193;\n'+mat.vertexShader.replace(main,'void jianBaseVertex193(){')+'\nvoid main(){jianBaseVertex193();vColor10*=jianColor193;jianC1193=jianCustom1193;jianC2193=jianCustom2193;}';
  if(kind){
   const st=r.texenv_st?._DissolveTex||{s:[1,1],o:[0,0]},tint=r.mcol?._TintColor||[1,1,1,1];
   // VertexColor Major does not tint particle RGB; CustomData multiplies Tint
   // RGB in the vertex stage and Tint alpha exactly once in the pixel stage.
   if(kind===3)sys.color=[1,1,1,1];else if(kind===4)sys.color=[...tint.slice(0,3),1];
   Object.assign(mat.uniforms,{jianKind193:{value:kind},jianBorder193:{value:Math.max(.0001,f._BorderWidth??.1)},jianMaskST193:{value:new THREE.Vector4(...st.s,...st.o)},jianMaskFlow193:{value:new THREE.Vector2(f._DissolveUSpeed||0,f._DissolveVSpeed||0)},jianTween193:{value:new THREE.Vector4(...r.mcol?._UVTween||[0,0,0,0])},jianMaskChannel193:{value:f._DissolvTexChannel||0},jianPremul193:{value:f._PremultiplyAlpha??5},jianTintAlpha193:{value:tint[3]??1},jianUseDissolve193:{value:f._UseDissolveTex??1},jianCustomOn193:{value:r.customData?.enabled&&f._HGCustomVertexStream>.5?1:0}});
   mat.fragmentShader=`uniform sampler2D map10;uniform sampler2D mask10;uniform float amount10;uniform float maskOn10;uniform vec4 rect10;uniform vec2 flow10;uniform float clock10;uniform float channel10;
uniform float jianKind193;uniform float jianBorder193;uniform vec4 jianMaskST193;uniform vec2 jianMaskFlow193;uniform vec4 jianTween193;uniform float jianMaskChannel193;uniform float jianPremul193;uniform float jianTintAlpha193;uniform float jianUseDissolve193;uniform float jianCustomOn193;
varying vec2 vUv10;varying vec4 vColor10;varying vec4 jianC1193;varying vec4 jianC2193;
float jianChannel193(vec4 t,float c){return c<.5?t.r:c<1.5?t.g:c<2.5?t.b:t.a;}
float jianDissolve193(float value,float amount,float border){return clamp((value-amount+border*(1.-floor(amount+.5)))/max(.0001,border),0.,1.);}
void main(){
 vec4 c1=jianC1193*jianCustomOn193,c2=jianC2193*jianCustomOn193;
 vec2 mainUV=vUv10*rect10.xy+rect10.zw+flow10*clock10+c1.xy;
 vec2 maskUV=vUv10*jianMaskST193.xy+jianMaskST193.zw+jianMaskFlow193*clock10;
 if(jianKind193>1.5&&jianKind193<2.5){mainUV=fract(mainUV+jianTween193.xy*clock10);maskUV=fract(maskUV+jianTween193.zw*clock10);}else maskUV+=(jianKind193>3.5?c1.zw:c2.zw);
 vec4 t=texture2D(map10,mainUV);
 if(channel10>.5){float channel=jianChannel193(t,channel10-1.);t=vec4(channel);}
 vec4 c=t*vColor10;float value=maskOn10>.5?jianChannel193(texture2D(mask10,maskUV),jianMaskChannel193):1.;
 float alpha;
 if(jianKind193>2.5&&jianKind193<3.5){float particleAlpha=vColor10.a;alpha=clamp((value-(1.-particleAlpha)+particleAlpha*jianBorder193)/jianBorder193,0.,1.)*t.a*jianTintAlpha193;}
 else{float amount=amount10+((jianKind193<1.5||jianKind193>3.5)?c2.x:0.);float border=clamp(jianBorder193+(jianKind193>3.5?c2.y:0.),.0001,1.);float dissolve=jianDissolve193(value,amount,border);if(jianKind193>3.5)dissolve=mix(1.,dissolve,jianUseDissolve193);alpha=dissolve*c.a*2.*(jianKind193>3.5?jianTintAlpha193:1.);}
 c.rgb*=2.;c.a=clamp(alpha,0.,1.);if(jianPremul193<1.5)c.rgb*=c.a*2.;if(c.a<.003)discard;gl_FragColor=c;
}`;
  }
  // Preserve the source per-material ZTest. Blade overlays explicitly use Off;
  // ground-aware layers with LessEqual retain terrain depth testing.
  mat.depthTest=r.shaderState?.zTest!==0;mat.depthWrite=false;mat.needsUpdate=true;
  if(foregroundLayerFor(r))tagForeground('jian193',sys.mesh);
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
   for(let stream=0;stream<2;stream++){const attr=sys.geo.attributes[stream?'jianCustom2193':'jianCustom1193'],native=r.customData?.streams?.[stream];for(let axis=0;axis<4;axis++)attr.array[count*4+axis]=r.customData?.enabled&&native?.mode===1?nValue10(native.curves[axis],t,p.random):0;}
   count++;
  }
  sys.mesh.instanceMatrix.needsUpdate=true;sys.geo.attributes.jianCustom1193.needsUpdate=sys.geo.attributes.jianCustom2193.needsUpdate=true;
 }
 // Unity emits along local +Z when Shape is disabled. The shared historical
 // fallback is +Y; under Jian's weapon transforms it sends streaks into ground.
 const spawnNative=nSpawnParticle10;nSpawnParticle10=function(sys){const before=sys.particles.length;const out=spawnNative.apply(this,arguments);if(sys.g?.jian193&&!sys.r.enabled.shape)for(const p of sys.particles.slice(before))p.vel.set(0,0,nValue10(sys.r.speed,0,p.random));return out;};
 function sourceAngle(key){return key==='eVertical'?-Math.PI/2:0;}
 function rSlashBasis(g){
  if(!['rBlink','rCross'].includes(g.jian193.key))return null;
  const group=g.systems.find(s=>s.r.native?.loopGroup)?.r.native.loopGroup,rows=JIAN_NATIVE193.selection.rCross.flatMap(x=>x.rows),angle=n=>{const q=rows.find(r=>r.native.loopGroup===n&&r.name==='fire_2').transformChain.at(-2).r;return 2*Math.atan2(q[2],q[3]);},a=angle(1),b=angle(2);
  // Original fire_1/fire_2 are co-axial bright/dark layers. The X comes from
  // consecutive numbered groups (110 / -22 degrees), not from those two
  // textures. Normalize each source blade before fitting, then retain half
  // their actual unoriented 48-degree crossing angle around the cast axis.
  const crossing=Math.atan2(Math.sin(2*(b-a)),Math.cos(2*(b-a)))/2;
  return{group,sourceAngle:angle(group),targetAngle:group===1?-crossing/2:group===2?crossing/2:0,crossing};
 }
 function fitSource(g){
  const d=g.jian193;if(!['eHorizontal','eVertical','rBlink','rCross','rEnd','rDetonate'].includes(d.key))return;
  const slash=rSlashBasis(g),theta=-(slash?.sourceAngle??sourceAngle(d.key)),cs=Math.cos(theta),sn=Math.sin(theta),lo=new THREE.Vector2(Infinity,Infinity),hi=new THREE.Vector2(-Infinity,-Infinity),matrix=new THREE.Matrix4();
  // Fit the actual luminous sword body. The source's background light/spike
  // envelope is several times larger than its fire/line texture support; using
  // that decoration envelope shrank each native sword to 29 px in GPU review.
  const core=g.systems.filter(s=>d.key==='rDetonate'||d.key==='rEnd'?/\/dg_[123]\//.test(s.r.path):/^(?:fire_[12]|line_[12])$/.test(s.r.name));
  for(const sys of core){const r=sys.r,m=JIAN_NATIVE193.meshes[r.mesh]||{v:[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]]},times=new Set([0,.25,.5,.75,1]);
   for(const axis of ['x','y','z'])for(const t of r.nativeSizeOverLife?.[axis]?.curve?.t||[])times.add(t);
   const virtual={...sys,mesh:{setMatrixAt(i,m){matrix.copy(m);},instanceMatrix:{}},geo:{attributes:{jianCustom1193:{array:new Float32Array(4)},jianCustom2193:{array:new Float32Array(4)}}}};
   for(const t of times){virtual.particles=[{p:new THREE.Vector3(),vel:new THREE.Vector3(0,0,nValue10(r.speed,0,1)),age:t,life:1,size:nValue10(r.size,0,1),rot:nValue10(r.rot,0,.5),random:1}];particles(virtual);
    for(let i=0;i<m.v.length;i++){if(m.color&&m.color[i][3]<.02)continue;const p=new THREE.Vector3(...m.v[i]).applyMatrix4(matrix),q=new THREE.Vector2(cs*p.x-sn*p.y,sn*p.x+cs*p.y);lo.min(q);hi.max(q);}
   }
  }
  if(!Number.isFinite(lo.x)||hi.x-lo.x<.0001||hi.y-lo.y<.0001)return;
  const fit=new THREE.Group();fit.matrixAutoUpdate=false;g.root.add(fit);for(const sys of g.systems)fit.add(sys.mesh);
  g.fit193={node:fit,lo,hi,theta,slash};d.sourceBounds=[lo.toArray(),hi.toArray()];
  // The selected native blink was one of thirty layout groups. Place this one
  // on the actual dash, rather than leaving its original array anchor at A.
  if(['rBlink','rCross','rEnd'].includes(d.key)){g.root.position.x=(d.from.x+d.to.x)/2;g.root.position.z=(d.from.z+d.to.z)/2;}
  fitWorld(g);
 }
 function fitWorld(g){
  const f=g.fit193;if(!f)return;const d=g.jian193,dx=d.to.x-d.from.x,dz=d.to.z-d.from.z,distance=Math.hypot(dx,dz),ux=distance>.0001?dx/distance:1,uz=distance>.0001?dz/distance:0;
  const length=Math.max(.1,distance),width=f.slash?Math.min(d.radius*2,length*(f.hi.y-f.lo.y)/(f.hi.x-f.lo.x)):d.radius*2,sx=length/(f.hi.x-f.lo.x),sy=width/(f.hi.y-f.lo.y),cx=(f.hi.x+f.lo.x)/2,cy=(f.hi.y+f.lo.y)/2,turn=f.slash?.targetAngle||0,tx=ux*Math.cos(turn)-uz*Math.sin(turn),tz=ux*Math.sin(turn)+uz*Math.cos(turn);
  g.root.updateWorldMatrix(true,false);const origin=g.root.localToWorld(new THREE.Vector3()),view=camera.getWorldDirection(new THREE.Vector3()),project=p=>new THREE.Vector2(p.x-origin.x-(p.y-origin.y)*view.x/Math.min(-.01,view.y),p.z-origin.z-(p.y-origin.y)*view.z/Math.min(-.01,view.y));
  const bx=project(g.root.localToWorld(new THREE.Vector3(1,0,0))),by=project(g.root.localToWorld(new THREE.Vector3(0,1,0))),det=bx.x*by.y-by.x*bx.y;if(Math.abs(det)<.000001)return;
  // Invert the exact camera-plane -> combat-plane projection, then map the
  // unchanged source shape to this actual path segment. No radius hard cap,
  // exposure boost, procedural replacement, or original vertex edit is used.
  const a=(by.y*tx-by.x*tz)*sx/det,b=(by.y*-tz-by.x*tx)*sy/det,c=(-bx.y*tx+bx.x*tz)*sx/det,e=(-bx.y*-tz+bx.x*tx)*sy/det,cs=Math.cos(f.theta),sn=Math.sin(f.theta);
  f.node.matrix.set(a*cs+b*sn,-a*sn+b*cs,0,-a*cx-b*cy,c*cs+e*sn,-c*sn+e*cs,0,-c*cx-e*cy,0,0,1,0,0,0,0,1);f.node.matrixWorldNeedsUpdate=true;
  d.fit193={segmentLength:length,width:d.radius*2,bladeWidth:width,bladeAngle:turn,sourceCrossing:f.slash?.crossing||0,sourceExtent:[f.hi.x-f.lo.x,f.hi.y-f.lo.y]};
 }
 function mask(mat,a,b,radius,anchorY){
  const main=/void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;if(!main.test(mat.vertexShader)||!main.test(mat.fragmentShader))return;
  mat.vertexShader='varying vec3 jianWorld193;\n'+mat.vertexShader.replace(main,'void jianVertex193(){')+'\nvoid main(){jianVertex193();jianWorld193=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;}';
  mat.fragmentShader='varying vec3 jianWorld193;uniform vec2 jianFrom193;uniform vec2 jianTo193;uniform float jianRadius193;uniform float jianAnchorY193;uniform vec3 jianView193;\n'+mat.fragmentShader.replace(main,'void jianFragment193(){')+'\nvoid main(){jianFragment193();vec2 ground=jianWorld193.xz-(jianWorld193.y-jianAnchorY193)*jianView193.xz/min(-.01,jianView193.y);vec2 ab=jianTo193-jianFrom193;float u=clamp(dot(ground-jianFrom193,ab)/max(.0001,dot(ab,ab)),0.,1.);float d=distance(ground,jianFrom193+u*ab);float cover=1.-smoothstep(jianRadius193,jianRadius193+1.2,d);gl_FragColor.a*=cover;if(gl_FragColor.a<.001)discard;}';
  Object.assign(mat.uniforms,{jianFrom193:{value:new THREE.Vector2(a.x,a.z)},jianTo193:{value:new THREE.Vector2(b.x,b.z)},jianRadius193:{value:radius},jianAnchorY193:{value:anchorY},jianView193:{value:camera.getWorldDirection(new THREE.Vector3())}});mat.needsUpdate=true;
 }
 const poseAxis=new THREE.Vector3(0,0,1),poseRotation=new THREE.Quaternion();
 function poseGroup(g){const d=g.jian193,sa=worldToScreen(d.from.x,0,d.from.z),sb=worldToScreen(d.to.x,0,d.to.z),moving=Math.hypot(sb.x-sa.x,sb.y-sa.y)>.01;
  const source=sourceAngle(d.key),angle=moving?Math.atan2(sa.y-sb.y,sb.x-sa.x)-source:0;
  g.root.quaternion.copy(camera.quaternion).multiply(poseRotation.setFromAxisAngle(poseAxis,angle));g.root.scale.set(4.6*d.scale*(moving?1:d.face||1),4.6*d.scale,4.6*d.scale);
  for(const sys of g.systems)if(sys.mat.uniforms.jianView193)camera.getWorldDirection(sys.mat.uniforms.jianView193.value);
  fitWorld(g);
 }
 function play(key,e,point,options={}){
  const owner=unit(e.from),sourceKey=key==='rBlink'?'rCross':key==='rEnd'?'rDetonate':key,picked=selection(sourceKey).filter(r=>key==='rCross'?r.native.loopGroup===e.index+1:key==='rBlink'?r.native.loopGroup===options.nativeGroup:true),rows=retime(picked,key);if(!owner?.alive||!rows.length)return null;
  const life=options.life||span(rows),age=Math.max(0,now()-(e.time||now()));if(age>life+.04)return null;
  const count=NATIVE10.systems.length,reserved=NATIVE10.systems.reduce((n,s)=>n+s.cap,0);if(count+rows.length>NATIVE10.maxSystems||reserved+rows.reduce((n,r)=>n+cap(r),0)>NATIVE10.maxParticles){log({action:'budget',key,layers:rows.length});return null;}
  for(const row of rows){ensureTexture(row.tex).catch(error=>console.error(error));if(row.texenv?._DissolveTex)ensureTexture(row.texenv._DissolveTex).catch(error=>console.error(error));}
  const context=context30('jian',e.slot??0,options.to||point,owner);if(!context||!nAllowed10(context))return null;
  const g=nPlay10(context,'cast',point,null,rows,options.scale||1);if(!g)return null;
  g.root.position.y=options.y??2.7;g.jian193={key,owner:e.from,castId:e.castId,attackId:e.attack188Id,expires:NATIVE10.clock+life-age+.06,face:options.face??owner.face??1,scale:options.scale||1,from:options.from||point,to:options.to||point,radius:options.radius||4,layers:rows.length};poseGroup(g);S.groups.add(g);
  for(const sys of g.systems){material(sys);mask(sys.mat,g.jian193.from,g.jian193.to,options.radius||4,g.root.position.y);sys.t=age;sys.mesh.renderOrder=26;if(age>0)for(let i=0;i<(sys.r.bursts||[]).length;i++){const b=sys.r.bursts[i],elapsed=age-(sys.r.delay||0)-b.t;if(elapsed<0)continue;sys.burst.add(i+':0');const at=sys.particles.length;for(let j=0;j<Math.min(sys.cap,b.n);j++)nSpawnParticle10(sys);for(const p of sys.particles.slice(at)){p.age=elapsed;if(!nMotionMove172(sys,p,elapsed,p.age/p.life,2))p.p.addScaledVector(p.vel,elapsed);}sys.particles=sys.particles.filter(p=>p.age<p.life);}}
  fitSource(g);
  log({action:'born',key,owner:e.from,castId:e.castId,layers:rows.length,age});return g;
 }
 function event(e){
  const p=unit(e.from);if(p?.hero!=='jian')return;
  if(e.type==='attackCancel188'){for(const g of [...S.groups])if(g.jian193.owner===e.from&&g.jian193.attackId===e.attack188Id)stop(g,'attack-cancel');return;}
  if(e.type==='attackWindup188'){if(!(p.jian193?.qUntil>now()))play('attack_start_01',e,p,{life:Math.max(.2,(e.windup188||.25)+.2),radius:(p.range||8)+1});return;}
  if(e.type==='hit'){const target=unit(e.to);if(target&&e.slot==null)play('attack_hit_1',e,target,{life:.35,radius:2});return;}
  if(e.type!=='jian193')return;
  const a=e.fromPoint||{x:e.ox??p.x,z:e.oz??p.z},b=e.toPoint||{x:e.x??p.x,z:e.z??p.z},cast={slot:e.slot,at:e.time,until:e.time+.8,phase:e.phase,castId:e.castId};
  if(e.phase==='qReady'){play('skill_01_start_01',e,p,{life:.35,radius:3});}
  if(e.phase==='qSweep'){S.casts.set(e.from,{...cast,until:e.time+.45});play('qSweep',e,p,{life:.5,radius:e.range||13.34,scale:1.2,to:b});for(const id of e.targets||[]){const u=unit(id);if(u)play('skill_01_hit_01',e,u,{life:.35,radius:2});}}
  if(e.phase==='eDash'){S.casts.set(e.from,{...cast,until:e.time+.55});const sa=worldToScreen(a.x,0,a.z),sb=worldToScreen(b.x,0,b.z),vertical=Math.abs(sb.y-sa.y)>Math.abs(sb.x-sa.x);play(vertical?'eVertical':'eHorizontal',e,{x:(a.x+b.x)/2,z:(a.z+b.z)/2},{life:.55,from:a,to:b,radius:2.3,scale:1.1});play('skill_02_start_01',e,a,{life:.25,radius:3});if(e.reached)play('skill_02_start_05',e,b,{life:.55,radius:e.endRadius||8});}
  if(e.phase==='eSlash'){for(const id of e.targets||[]){const u=unit(id);if(u)play(e.index===2?'skill_02_hit_2':'skill_02_hit_1',e,u,{life:.35,radius:2,scale:.7});}}
  if(e.phase==='rBlink'){S.casts.set(e.from,{...cast,until:e.time+.8});for(const nativeGroup of [1,2,3])play('rBlink',e,a,{life:.5,from:a,to:b,radius:2.2,scale:1.2,nativeGroup});play('skill_03_start_03',e,b,{life:.4,radius:3});}
  if(e.phase==='rDetonate'){const point={x:(a.x+b.x)/2,z:(a.z+b.z)/2};play('rCross',e,point,{life:.6,from:a,to:b,radius:2.2,scale:1.1});if(e.index===2)play('rEnd',e,point,{life:.45,from:a,to:b,radius:2.2,scale:1.1});for(const id of e.targets||[]){const u=unit(id);if(u)play('skill_03_hit_1',e,u,{life:.35,radius:2,scale:.65});}}
 }
 function recast(){const p=LAN.me,s=p?.jian193;return!!(LAN.active&&p?.hero==='jian'&&p.alive&&s?.rRemaining>0&&s.rUntil>now());}
 // Keep canonical hero metadata stable across match/config construction. The
 // temporary free-recast label is scoped to a synchronous UI update below.
 function syncSkills(){HEROES.jian.skills[2].mana=baseMana[2];}
 function hud(){
  let el=document.getElementById('jianState193');const me=LAN.me,s=me?.jian193,on=LAN.active&&me?.hero==='jian'&&me.alive&&s;
  if(!el){el=document.createElement('div');el.id='jianState193';el.style.cssText='position:fixed;z-index:45;left:50%;transform:translateX(-50%);padding:5px 9px;border:1px solid #bfada1;background:#19151cdb;color:#eee8e2;pointer-events:none;white-space:nowrap;font-size:12px;';document.body.appendChild(el);}el.hidden=!on;if(!on){S.hud=null;return;}
  const q=s.qUntil>now(),gap=Math.max(0,s.eGapUntil-now()),r=recast(),desktopText=[q?'Q 横扫就绪 '+Math.max(0,s.qUntil-now()).toFixed(1)+'s':'Q 待强化','E '+s.eCharges+'/2'+(gap>0?' · 间隔 '+gap.toFixed(1)+'s':''),r?'R 再施放 '+s.rRemaining+' · '+Math.max(0,s.rUntil-now()).toFixed(1)+'s':'R 待施放'].join('　|　'),items=[];
  if(q)items.push('Q横扫 '+Math.max(0,s.qUntil-now()).toFixed(1)+'s');if(me.skillLv?.[1]>0)items.push('E '+s.eCharges+'/2');if(r)items.push('R再施 '+s.rRemaining+' · '+Math.max(0,s.rUntil-now()).toFixed(1)+'s');
  const layout=window.__MOBILE_STATUS193,mobile=layout?layout.isMobile():(MOBILE_BOOT177||typeof mobileDevice149o==='function'&&mobileDevice149o()),text=layout?layout.update(el,items,desktopText):mobile?items.join(' · '):desktopText;if(!layout)el.textContent=text;S.hud={...s,text};if(mobile&&layout)return;
  el.style.fontSize=mobile?'10px':'12px';el.style.maxWidth=mobile?'240px':'calc(100vw - 330px)';el.style.maxHeight=mobile?'32px':'none';el.style.overflow=mobile?'hidden':'visible';el.style.top='auto';const dock=document.getElementById('combatDock')?.getBoundingClientRect();el.style.bottom=mobile?'calc(env(safe-area-inset-bottom,0px) + 70px)':((dock?.top>0?Math.max(28,innerHeight-dock.top+10):228)+'px');
 }
 function snapshot(snap){if(S.snapshot&&snap.time<S.snapshot.time-1)clear(false);S.time=Math.max(S.time,Number(snap.time)||0);S.snapshot=snap;S.units=new Map(snap.units.map(u=>[u.id,u]));for(const e of snap.events||[])if(e.id>S.lastEvent){S.lastEvent=e.id;event(e);}syncSkills();}
 function nativePose(u){
  const cast=S.casts.get(u.id),age=cast?now()-cast.at:Infinity,a=u.attack188;
  if(cast&&age>=0&&now()<cast.until){if(cast.slot===1)return{name:'Skill_2',time:Math.min(2.166667,age/.55*2.166667),key:cast.castId};if(cast.slot===0)return{name:'Skill_1',time:.466667+Math.min(1,age/.45)*(1.333333-.466667),key:cast.castId};if(cast.slot===2){if(age<.18)return{name:'Skill_3_Begin',time:age/.18*.266667,key:cast.castId};if(age<.5)return{name:'Skill_3_Loop',time:(age-.18)/.32*1.0,key:cast.castId};return{name:'Skill_3_End',time:(age-.5)/.3*1.566667,key:cast.castId};}}
  if(a&&!String(a.phase).includes('cancel')&&now()>=a.startedAt&&now()<=a.endAt){const armed=u.jian193?.qUntil>now(),name=armed?'Skill_1':'Attack',contact=armed?.466667:.4,duration=armed?1.333333:1.3,t=now();return{name,time:t<a.launchAt?Math.max(0,(t-a.startedAt)/Math.max(.001,a.launchAt-a.startedAt))*contact:contact+Math.min(1,(t-a.launchAt)/Math.max(.001,a.endAt-a.launchAt))*(duration-contact),key:'attack:'+a.id};}return null;
 }
 function paint(sk){if(sk.data!==models.jian186?.data)return;let u=hero.key==='jian'&&(sk===battle?.skeleton)?LAN.me:null;if(!u)for(const v of LAN.views.values())if(v.skeleton===sk){u=v.net;break;}if(!u?.alive)return;const pose=nativePose(u);if(!pose||!sk.data.findAnimation(pose.name))return;let entry=S.poses.get(sk);if(!entry){entry={state:new spine.AnimationState(new spine.AnimationStateData(sk.data)),key:''};S.poses.set(sk,entry);}const key=pose.key+':'+pose.name;if(entry.key!==key){entry.state.setAnimation(0,pose.name,false).mixDuration=0;entry.key=key;}entry.state.getCurrent(0).trackTime=pose.time;sk.setToSetupPose();entry.state.apply(sk);sk.updateWorldTransform();S.poseApplies++;}
 const syncBase=lanSync;lanSync=function(snap){snapshot(snap);const out=syncBase.apply(this,arguments);syncSkills();hud();return out;};
 const frameBase=lanFrame;lanFrame=function(dt,time){if(LAN.active){const before=S.time,speed=Math.max(0,Number(gameSpeed)||0),limit=(Number(LAN.snapshot?.time)||before)+.1;S.time=Math.max(before,Math.min(limit,before+Math.max(0,Math.min(.1,Number(dt)||0))*speed));S.frames++;if(S.time<before)S.rewinds++;}return frameBase.apply(this,arguments);};
 const drawBase=fxRenderer.drawSkeleton;fxRenderer.drawSkeleton=function(sk){paint(sk);return drawBase.apply(this,arguments);};
 const tickBase=nTick10;nTick10=function(dt){const out=tickBase.apply(this,arguments);for(const g of [...S.groups]){if(!unit(g.jian193.owner)?.alive||!NATIVE10.groups.includes(g)||!g.systems.length||NATIVE10.clock>=g.jian193.expires)stop(g,'expired');else{poseGroup(g);for(const sys of g.systems)particles(sys);}}for(const[id,c]of S.casts)if(!unit(id)?.alive||now()>c.until)S.casts.delete(id);hud();return out;};
 const clearBase=nClear10;nClear10=function(){clear(true);return clearBase.apply(this,arguments);};
 const selectBase=selectHero;selectHero=function(key){
  const serial=++S.selectSerial;
  // View creation calls selectHero synchronously under initializing23. A texture
  // cache miss must never defer that call until after the initialization guard.
  if(key==='jian'&&models.jian186?.data&&models.jian186Walk?.data){const out=selectBase.apply(this,arguments);wait().catch(console.error);return out;}
  clear(true);if(key!=='jian')return selectBase.apply(this,arguments);
  const self=this,args=arguments,init=initializing23,match=local23,id=LAN.id,token=LAN.token;
  return loadJianModel186().then(()=>{if(serial!==S.selectSerial||local23!==match||LAN.id!==id||LAN.token!==token)return;const previous=initializing23;initializing23=previous||init;try{const out=selectBase.apply(self,args);wait().catch(console.error);return out;}finally{initializing23=previous;}});
 };
 const attackBase=combatAttackVisual;combatAttackVisual=function(c,e){if(unit(e.from)?.hero==='jian')return;return attackBase.apply(this,arguments);};
 const recastBase=tacticalRecast;tacticalRecast=function(i){return LAN.active&&hero.key==='jian'&&i===2?recast():recastBase.apply(this,arguments);};
 const chargesBase=tacticalCharges;tacticalCharges=function(i){if(LAN.active&&hero.key==='jian'){if(i===1)return LAN.me?.jian193?.eCharges??0;if(i===2&&recast())return LAN.me.jian193.rRemaining;}return chargesBase.apply(this,arguments);};
 const cooldownBase=tacticalCooldown;tacticalCooldown=function(i){if(LAN.active&&hero.key==='jian'){const s=LAN.me?.jian193;if(i===1&&s?.eCharges>0)return Math.max(0,s.eGapUntil-now());if(i===2&&recast())return Math.max(0,(s?.rLockUntil||0)-now());}return cooldownBase.apply(this,arguments);};
 const statusBase=tacticalStatus;tacticalStatus=function(i){if(LAN.active&&hero.key==='jian'&&skillLv[i]>0){const s=LAN.me?.jian193;if(i===0&&s?.qUntil>now())return'横扫就绪';if(i===1)return'E 储存 '+(s?.eCharges??0)+' / 2';if(i===2&&recast())return'免费再次施放 · '+s.rRemaining;}return statusBase.apply(this,arguments);};
 const beginBase=beginAim;beginAim=function(i){if(!(LAN.active&&hero.key==='jian'))return beginBase.apply(this,arguments);syncSkills();if(!LAN.me?.alive||!skillGate(i)||tacticalCooldown(i)>0||champMana<(i===2&&recast()?0:baseMana[i]))return;if(i===0||i===1){commitSkill(i,{x:charX,z:charZ});return;}if(SET21.scheme==='lol'){commitSkill(i,aimTargetFor(i));return;}if(aiming===i)commitSkill(i,aimTargetFor(i));else{aiming=i;updateIndicator();}};
 const commitBase=commitSkill;commitSkill=function(i,p){if(LAN.active&&hero.key==='jian'){syncSkills();if(!LAN.me?.alive||!skillGate(i)||tacticalCooldown(i)>0||champMana<(i===2&&recast()?0:baseMana[i]))return;}return commitBase.apply(this,arguments);};
 const learnBase=canLearn;canLearn=function(i){if(hero.key==='jian'&&(i===0||i===1)){const rank=skillLv[i]||0;return skillPts>0&&rank<6&&champ.level>=1+rank*2;}return learnBase.apply(this,arguments);};
 function withCaps(fn,self,args,freeMana=false){if(hero.key!=='jian')return fn.apply(self,args);const caps=SKILL_MAX.slice(),mana=HEROES.jian.skills[2].mana;SKILL_MAX.splice(0,3,6,6,3);if(freeMana&&recast())HEROES.jian.skills[2].mana=0;try{return fn.apply(self,args);}finally{SKILL_MAX.splice(0,3,...caps);HEROES.jian.skills[2].mana=mana;}}
 const hudBase=tacticalHudUpdate;tacticalHudUpdate=function(){return withCaps(hudBase,this,arguments,true);};
 const mobileHudBase=mobileHud149o;mobileHud149o=function(){return withCaps(mobileHudBase,this,arguments,true);};
 const tipBase=tacticalTooltip;tacticalTooltip=function(){return withCaps(tipBase,this,arguments,true);};
 const hintBase=skillLearnHint14;skillLearnHint14=function(){return withCaps(hintBase,this,arguments);};
 const panelBase=buildSkillPanel;buildSkillPanel=function(){return withCaps(panelBase,this,arguments);};
 const panelSyncBase=syncSkillPanel;syncSkillPanel=function(){return withCaps(panelSyncBase,this,arguments);};
 return{wait,clear,state:()=>({revision:193,foreground:foregroundState(),effects:S.groups.size,meshes:[...S.groups].reduce((n,g)=>n+g.systems.length,0),liveParticles:[...S.groups].reduce((n,g)=>n+g.systems.reduce((m,s)=>m+s.mesh.count,0),0),sharedTextures:S.textures.size,sharedMaterials:0,pending:S.pending.size,atlasTier:MOBILE_BOOT177?'mobile':'pc',animations:[...S.units.values()].filter(u=>u.hero==='jian').map(u=>({id:u.id,...nativePose(u)})),poseApplies:S.poseApplies,frames:S.frames,rewinds:S.rewinds,hud:S.hud,groups:[...S.groups].map(g=>({...g.jian193,position:g.root.position.toArray(),layers:g.systems.map(s=>({name:s.r.name,tex:s.r.tex,live:s.mesh.count,t:s.t}))})),trace:S.trace.slice()})};
})();
window.__JIAN193=Object.freeze({state:JIAN193.state,wait:JIAN193.wait,clear:JIAN193.clear});
