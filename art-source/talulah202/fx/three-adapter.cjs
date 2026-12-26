'use strict';
// Isolated artistic recomposition from traceable particle textures. Frame rate,
// placement and shaders below are authored approximations, not native timing.
// Texture objects belong to the caller; only per-effect geometry/material is ours.
function createThreeTalulahAdapter(THREE,scene,assets){
 if(!THREE||!scene||!assets)throw Error('THREE, scene and texture table required');
 const grids={fire_29:4,star_56:2,star_21:1,star_02:1,smoke_26:1,trail_05:1,amiya2_08:1,yato2_02:1,zuole_sale_17_03:1,enemy_bldbld_02:1,trail_420:1,star_294:1,flow_363:1,flow_365:1,fire_78:4};
 function material(texture,key,opacity,add){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,
   uniforms:{map:{value:texture},cell:{value:0},grid:{value:grids[key]},opacity:{value:opacity},direction:{value:new Float32Array([0,0])},travel:{value:0},tint:{value:new THREE.Color(key==='smoke_26'?0x88756c:0xffa568)}},
   vertexShader:'attribute float lag; uniform vec2 direction; uniform float travel; varying vec2 v; void main(){v=uv;vec3 p=position;p.xz-=direction*min(travel,lag);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform sampler2D map;uniform float cell;uniform float grid;uniform float opacity;uniform vec3 tint;varying vec2 v;void main(){vec2 c=vec2(mod(cell,grid),grid-1.-floor(cell/grid));vec4 s=texture2D(map,(v+c)/grid);float a=s.a*opacity;if(a<0.01)discard;gl_FragColor=vec4(s.rgb*tint,a);}'});
 }
 // Each entry is a bounded quad in local world XZ, merged by source texture.
 function plan(type,g){
  const q=[];const put=(key,x,z,size,rotation=0,opacity=.85,lag=0)=>q.push({key,x,z,size,rotation,opacity,lag});
  if(type==='basicBlade'){
   const a=Math.atan2(g.dir.z,g.dir.x);put('amiya2_08',g.dir.x*.85,g.dir.z*.85,2.2,a,.9);put('zuole_sale_17_03',g.dir.x*1.05,g.dir.z*1.05,1.8,a,.75);
  }else if(type==='basicImpact'){
   put('star_294',0,0,.95,0,.8);put('fire_78',0,0,.8,0,.75);
  }else if(type==='qBlade'){
   const a=Math.atan2(g.dir.z,g.dir.x);put('amiya2_08',g.dir.x*1.0,g.dir.z*1.0,3.1,a,.95);put('yato2_02',g.dir.x*1.3,g.dir.z*1.3,2.6,a,.9);put('fire_78',g.dir.x*1.5,g.dir.z*1.5,1.4,a,.85);
  }else if(type==='qImpact'){
   put('star_294',0,0,1.8,0,.95);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;put('fire_78',Math.cos(a)*.32,Math.sin(a)*.32,1.0,a,.9);}
  }else if(type==='wImpact'){
   // Only server-confirmed, viewer-visible hit locations receive the flash.
   put('star_21',0,0,1.5,0,.9);put('star_02',0,0,1.1,.3,.8);
   for(let i=0;i<4;i++){const a=i*Math.PI/2;put('fire_29',Math.cos(a)*.22,Math.sin(a)*.22,.7,a,.85);}
   put('smoke_26',0,0,1.2,0,.38);
  }else if(type==='rImpact'){
   // Brief impact glints at the server-reported hit point; visual only, no splash damage.
   put('star_294',0,0,2.0,0,.95);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;put('fire_78',Math.cos(a)*.45,Math.sin(a)*.45,1.1,a,.9);}
  }else if(type==='wBlade'){
   // Re-composed black-snake fire particles accompany the authored curved blade.
   const a=Math.atan2(g.dir.z,g.dir.x),r=Math.max(.1,g.radius),half=g.angle*Math.PI/360;
   for(let i=0;i<5;i++){const t=a+(i-2)*half*.18;put('fire_29',Math.cos(t)*r*.48,Math.sin(t)*r*.48,r*.23,t,.92);}
   for(let i=0;i<3;i++){const d=r*(.22+i*.1);put('fire_29',g.dir.x*d,g.dir.z*d,r*.12,a,.8);}
   put('smoke_26',g.dir.x*r*.42,g.dir.z*r*.42,r*.16,a,.48);
  }else if(type==='wShield'){
   if(g.nativeShield)return q; // source S2 rings/glints are supplied by native bridge
   // Open orbit of fire and glints surrounds the actual, visible shield target.
   for(let i=0;i<8;i++){const a=i*Math.PI/4;put(i%2?'star_56':'fire_29',Math.cos(a)*1.15,Math.sin(a)*.72,.9,a,.78);}
   put('star_02',0,0,2,0,.18);
  }else if(type==='burnAura'){
   // Small pulsing embers, target-bound and below unit/UI overlays.
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;put('fire_78',Math.cos(a)*.6,Math.sin(a)*.45,.68,a,.72);}
   put('star_294',0,0,1.0,0,.27);
  }else if(type==='eTrail'){
   // Segment between observed server positions only, never extrapolation.
   const dx=g.to.x-g.from.x,dz=g.to.z-g.from.z,n=Math.max(1,Math.min(7,Math.ceil(Math.hypot(dx,dz)/.65)));
   for(let i=0;i<n;i++){const a=(i+.5)/n;put('fire_78',dx*a,dz*a,.8,Math.atan2(dz,dx),.72);}
  }else if(type==='rChannel'){
   // Sparse flame buildup at the caster; no opaque line over the battlefield.
   for(let i=0;i<4;i++){const a=i*Math.PI/2;put('fire_29',Math.cos(a),Math.sin(a),.9,a,.65);}
  }else if(type==='rWave'){
   // R uses one billboard-head batch and one wake batch below. Avoid a second
   // carpet of ground sprites and per-bolt draw calls during overlapping waves.
  }
  return q;
 }
 // A short luminous crescent inspired by the user's 14.75–15.10 s BOSS
 // recording. It is original geometry rather than a claim of native VFX timing.
 function slashLayer(g){
  const geometry=new THREE.BufferGeometry(),positions=[],uv=[],offsets=[],pieces=[],segments=56,r=Math.max(.1,g.radius),front=r*.57,n={x:-g.dir.z,z:g.dir.x};
  // An upright arc across the forward axis makes the C silhouette readable at
  // the isometric camera. Every XZ vertex stays inside the W sector.
  function vertex(t,rad){const a=-Math.PI*.82+t*Math.PI*1.64,side=Math.sin(a)*r*rad,y=r*.51+Math.cos(a)*r*rad;positions.push(g.dir.x*front+n.x*side,y,g.dir.z*front+n.z*side);uv.push(t,(rad-.08)/.34);offsets.push(side);pieces.push(0);}
  for(let i=0;i<segments;i++){const a=i/segments,b=(i+1)/segments;vertex(a,.08);vertex(b,.08);vertex(b,.42);vertex(a,.08);vertex(b,.42);vertex(a,.42);}
  if(g.variant==='q'){for(let i=0;i<7;i++){const side=(i%2?-1:1)*r*(.16+(i%3)*.07),y=r*(.15+i*.105);for(const [dx,dy] of [[-.14,0],[.10,.08],[.26,.55]]){const sx=side+dx*r*.25;positions.push(g.dir.x*front+n.x*sx,y+dy*r*.3,g.dir.z*front+n.z*sx);uv.push(.5,.5);offsets.push(sx);pieces.push(1);}}}
  // Match the calibrated body height without widening the authoritative XZ
  // footprint. Keep the lowest arc point anchored rather than lifting it.
  const floorY=Math.min(...positions.filter((_,i)=>i%3===1)),verticalScale=g.variant==='q'?1.75:1.62;
  for(let i=1;i<positions.length;i+=3)positions[i]=floorY+(positions[i]-floorY)*verticalScale;
  geometry.setAttribute('piece',new THREE.Float32BufferAttribute(pieces,1));
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('sideOffset',new THREE.Float32BufferAttribute(offsets,1));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,
   uniforms:{sweep:{value:0},fade:{value:1},time:{value:0},isQ:{value:g.variant==='q'?1:0},rightDelta:{value:new Float32Array([0,0])}},
   vertexShader:'attribute float sideOffset;attribute float piece;uniform vec2 rightDelta;varying vec2 v;varying float shard;void main(){v=uv;shard=piece;vec3 p=position;p.xz+=rightDelta*sideOffset;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform float sweep;uniform float fade;uniform float time;uniform float isQ;varying vec2 v;varying float shard;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}void main(){if(shard>.5){gl_FragColor=vec4(.045,.008,.004,fade*.82);return;}float head=1.-smoothstep(sweep-.035,sweep+.035,v.x);float tail=smoothstep(sweep-1.05,sweep-.85,v.x);float n=noise(vec2(v.x*49.-time*9.,v.y*4.));float irregular=.10+.22*n;float edge=pow(max(0.,sin(v.y*3.14159)),.45) * smoothstep(0.,.13,v.x) * (1.-smoothstep(.84,1.,v.x));float filament=exp(-pow((v.y-(.29+.035*sin(v.x*36.-time*14.)))*16.,2.));float hot=max(exp(-pow((v.y-.72)*4.2,2.)),filament);float ember=smoothstep(.69,.90,n)*smoothstep(.50,.85,v.y);vec3 color=mix(vec3(.82,.035,.003),mix(vec3(1.,.76,.08),vec3(1.,.97,.74),isQ),hot);color=mix(color,vec3(1.,.97,.70),exp(-pow((v.y-.76)*15.,2.))*.92);color=mix(color,vec3(.055,.012,.004),ember*.8);float a=head*tail*edge*fade*(.92+.08*n);if(a<.01)discard;gl_FragColor=vec4(color,a);}'});
  material.forceSinglePass=true;const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=28;
  // The former attack-normal plane became edge-on for lateral strikes. The
  // bounded arc now faces the active camera without changing the hit region.
  // front=.57r, radius<=.42r keeps every possible camera orientation inside
  // the 100 degree W cone (asin(.42/.57)<50 degrees and .57+.42<1).
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{const m=camera.matrixWorld.elements,d=Math.hypot(m[0],m[2]);if(d>1e-6){material.uniforms.rightDelta.value[0]=m[0]/d-n.x;material.uniforms.rightDelta.value[1]=m[2]/d-n.z;}};
  return {geo:geometry,mat:material,key:'wSlashArc',mesh};
 }
 // Thin tapered wakes make each fireball read as a moving projectile on a
 // bright floor. World-space width is bounded by the server's R rectangle.
 function rainWakes(g){
  const geo=new THREE.BufferGeometry(),pos=[],uv=[],lag=[],n={x:-g.dir.z,z:g.dir.x},half=g.width*.034,length=g.width*.62;
  for(let i=0;i<5;i++){const across=(i-2)*g.width*.16,stagger=(i%3)*.9;for(const [end,side] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]){pos.push(n.x*(across+side*half),1.75,n.z*(across+side*half));uv.push(end,(side+1)/2);lag.push(stagger+end*length);}}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('lag',new THREE.Float32BufferAttribute(lag,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,uniforms:{direction:{value:new Float32Array([g.dir.x,g.dir.z])},travel:{value:0}},vertexShader:'attribute float lag;uniform vec2 direction;uniform float travel;varying vec2 v;void main(){v=uv;vec3 p=position;p.xz-=direction*min(travel,lag);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 v;void main(){float center=1.-abs(v.y*2.-1.);float taper=pow(1.-v.x,.65);float filament=.65+.35*sin(v.x*45.+v.y*13.);float alpha=pow(center,1.25)*taper*.91;vec3 c=mix(vec3(.75,.06,.005),vec3(1.,.53,.025),center);c=mix(c,vec3(1.,.96,.69),pow(center,7.)*taper*filament);if(alpha<.01)discard;gl_FragColor=vec4(c,alpha);}'});
  mat.forceSinglePass=true;const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=12;return{geo,mat,key:'rainWakes',mesh};
 }
 function rainHeads(g){
  const geo=new THREE.BufferGeometry(),pos=[],corner=[],uv=[],lag=[],n={x:-g.dir.z,z:g.dir.x};
  for(let i=0;i<5;i++){const across=(i-2)*g.width*.16;for(const [x,y,u,v]of[[-.5,-.5,0,0],[.5,-.5,1,0],[.5,.5,1,1],[-.5,-.5,0,0],[.5,.5,1,1],[-.5,.5,0,1]]){pos.push(n.x*across,1.8,n.z*across);corner.push(x,y);uv.push(u,v);lag.push((i%3)*.9);}}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('corner',new THREE.Float32BufferAttribute(corner,2));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('lag',new THREE.Float32BufferAttribute(lag,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,uniforms:{map:{value:assets.fire_78},cell:{value:3},travel:{value:0},direction:{value:new Float32Array([g.dir.x,g.dir.z])},cameraRight:{value:new Float32Array([1,0,0])},cameraUp:{value:new Float32Array([0,1,0])},size:{value:g.width*.25}},vertexShader:'attribute vec2 corner;attribute float lag;uniform vec2 direction;uniform float travel;uniform vec3 cameraRight;uniform vec3 cameraUp;uniform float size;varying vec2 v;void main(){v=uv;vec3 p=position;p.xz-=direction*min(travel,lag);p+=(cameraRight*corner.x+cameraUp*corner.y)*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform sampler2D map;uniform float cell;varying vec2 v;void main(){vec2 c=vec2(mod(cell,4.),3.-floor(cell/4.));vec2 local=(v-.5)*.80+.5;vec4 s=texture2D(map,(local+c)*.25);if(s.a<.01)discard;gl_FragColor=vec4(s.rgb*vec3(1.10,1.03,.90),s.a*.97);}'});
  mat.forceSinglePass=true;const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=14;mesh.onBeforeRender=(_renderer,_scene,camera)=>{const m=camera.matrixWorld.elements;mat.uniforms.cameraRight.value.set([m[0],m[1],m[2]]);mat.uniforms.cameraUp.value.set([m[4],m[5],m[6]]);};return{geo,mat,key:'rainHeads',mesh};
 }
 function impactMask(mat,g){const a=g.area,b=a.bounds;mat.uniforms.impactCenter202={value:new Float32Array([g.origin.x,g.origin.z,g.radius])};mat.uniforms.impactArea202={value:new Float32Array([a.origin.x,a.origin.z,a.dir.x,a.dir.z])};mat.uniforms.impactSize202={value:new Float32Array([a.width/2,a.length,b.halfX,b.halfZ])};mat.vertexShader='varying vec2 impactWorld202;\n'+mat.vertexShader.replace('gl_Position=','impactWorld202=(modelMatrix*vec4(p,1.)).xz;gl_Position=');mat.fragmentShader='uniform vec3 impactCenter202;uniform vec4 impactArea202,impactSize202;varying vec2 impactWorld202;\n'+mat.fragmentShader.replace('void main()','void impactSource202()')+'\nvoid main(){impactSource202();vec2 c=impactWorld202-impactCenter202.xy,p=impactWorld202-impactArea202.xy,d=impactArea202.zw;float along=dot(p,d),across=abs(p.x*d.y-p.y*d.x);if(dot(c,c)>impactCenter202.z*impactCenter202.z||along<0.||along>impactSize202.y||across>impactSize202.x||abs(impactWorld202.x)>impactSize202.z||abs(impactWorld202.y)>impactSize202.w)discard;}';mat.needsUpdate=true;}
 function create(e){
  if(e.type==='rImpact'&&(!Number.isFinite(e.geometry.radius)||e.geometry.radius<=0||!e.geometry.area))return null;
  const group=new THREE.Group(),batches=new Map();
  for(const p of plan(e.type,e.geometry)){
   const key=assets[p.key]?p.key:assets.fire_29?'fire_29':null;if(!key)continue;
   const k=key+':'+p.opacity;if(!batches.has(k))batches.set(k,{key,opacity:p.opacity,pos:[],uv:[],lag:[]});const b=batches.get(k),s=p.size/2,c=Math.cos(p.rotation),d=Math.sin(p.rotation);
   const corners=[[-s,-s],[s,-s],[s,s],[-s,s]].map(([x,z])=>[p.x+x*c-z*d,p.z+x*d+z*c]);
   for(const [i,u,v]of [[0,0,0],[1,1,0],[2,1,1],[0,0,0],[2,1,1],[3,0,1]]){b.pos.push(corners[i][0],.18,corners[i][1]);b.uv.push(u,v);b.lag.push(p.lag);}
  }
  const layers=[];
  // Short camera-facing flames remain visible beside the unit instead of being
  // hidden under its feet. Texture clones are owned and disposed per effect.
  if(e.type==='rWave'&&assets.fire_78){const layer=rainHeads(e.geometry);group.add(layer.mesh);layers.push(layer);}
  if(e.type==='burnAura'&&THREE.Sprite&&THREE.SpriteMaterial&&assets.fire_78?.clone){for(let i=0;i<2;i++){const tex=assets.fire_78.clone();tex.repeat.set(.25,.25);tex.offset.set(0,.75);tex.needsUpdate=true;const mat=new THREE.SpriteMaterial({map:tex,color:0xffc083,transparent:true,opacity:.9,depthWrite:false,blending:THREE.NormalBlending}),mesh=new THREE.Sprite(mat);mesh.position.set(i?1.2:-1.2,1.5+i*.35,0);mesh.scale.set(1.35,1.65,1);group.add(mesh);layers.push({mat,tex,key:'burnSprite'});}}
  if(e.type==='wBlade'&&THREE.Sprite&&THREE.SpriteMaterial&&assets.fire_29?.clone){const g=e.geometry,n={x:-g.dir.z,z:g.dir.x},r=g.radius;for(let i=0;i<3;i++){const a=(i-1)*.60,side=Math.sin(a)*r*.20,tex=assets.fire_29.clone();tex.repeat.set(.25,.25);tex.offset.set(0,.75);tex.needsUpdate=true;const mat=new THREE.SpriteMaterial({map:tex,color:0xffb34f,transparent:true,opacity:.72,depthWrite:false,depthTest:false,blending:THREE.NormalBlending}),mesh=new THREE.Sprite(mat);mesh.position.set(g.dir.x*r*.57+n.x*side,r*.51+Math.cos(a)*r*.31,g.dir.z*r*.57+n.z*side);mesh.scale.set(2.4,3.0,1);mesh.renderOrder=29;group.add(mesh);layers.push({mat,tex,mesh,key:'wFlameSprite'});}}
  if(['qImpact','wImpact','rImpact'].includes(e.type)&&THREE.Sprite&&THREE.SpriteMaterial&&(e.type==='wImpact'?assets.star_21:assets.star_294)){const mat=new THREE.SpriteMaterial({map:e.type==='wImpact'?assets.star_21:assets.star_294,transparent:true,opacity:.88,depthWrite:false,depthTest:false,blending:THREE.NormalBlending}),mesh=new THREE.Sprite(mat);mesh.position.set(0,2,0);mesh.scale.set(e.type==='rImpact'?e.geometry.radius*2:3.2,e.type==='rImpact'?e.geometry.radius*2:3.2,1);mesh.renderOrder=12;group.add(mesh);layers.push({mat,key:'impactSprite'});}
  if(e.type==='qImpact'&&THREE.Sprite&&THREE.SpriteMaterial&&assets.amiya2_08){const mat=new THREE.SpriteMaterial({map:assets.amiya2_08,color:new THREE.Color().setRGB(2.1,.82,.12),transparent:true,opacity:.95,depthWrite:false,depthTest:false,blending:THREE.NormalBlending}),mesh=new THREE.Sprite(mat);mesh.position.set(0,2.8,0);mesh.scale.set(2.2,5.8,1);mesh.renderOrder=29;group.add(mesh);layers.push({mat,key:'qImpactFlare'});}
  if(e.type==='wShield'&&THREE.SphereGeometry){
   const geo=new THREE.SphereGeometry(4.8,32,24),mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,uniforms:{fade:{value:1}},vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;uniform float fade;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(mix(vec3(.75,.27,.06),vec3(1.,.9,.65),rim),(.045+rim*.58)*fade);}' });
   const mesh=new THREE.Mesh(geo,mat);mesh.position.y=4.8;mesh.renderOrder=12;group.add(mesh);layers.push({geo,mat,key:'shieldBody'});

  }
  if(e.type==='rWave'){const layer=rainWakes(e.geometry);group.add(layer.mesh);layers.push(layer);}
  if(e.type==='wBlade'||e.type==='qBlade'){const layer=slashLayer(e.type==='qBlade'?{...e.geometry,radius:6.6,angle:100,variant:'q'}:e.geometry);group.add(layer.mesh);layers.push(layer);}
  for(const b of batches.values()){
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setAttribute('lag',new THREE.Float32BufferAttribute(b.lag,1));
   const mat=material(assets[b.key],b.key,b.opacity,b.key!=='smoke_26'),mesh=new THREE.Mesh(geo,mat);if(e.type==='rImpact')impactMask(mat,e.geometry);mesh.frustumCulled=false;
   if(['basicBlade','qBlade','qImpact','wBlade','wImpact','rImpact'].includes(e.type)){mat.depthTest=false;mesh.renderOrder=15;}
   group.add(mesh);layers.push({geo,mat,key:b.key});
  }
  if(!layers.length)return null;scene.add(group);return {group,layers,type:e.type};
 }
 function update(h,e){const g=e.geometry,p=g.origin||g.from;if(p){const d=h.type==='rWave'?g.distance||0:0;h.group.position.set(p.x+(g.dir?.x||0)*d,0,p.z+(g.dir?.z||0)*d);}for(const l of h.layers){if(l.key==='rainHeads'){l.mat.uniforms.cell.value=(Math.floor(e.age*12)+3)%16;l.mat.uniforms.travel.value=g.distance||0;continue;}if(l.key==='rainSprite'){const frame=(Math.floor(e.age*12)+3)%16;l.tex.offset.set((frame%4)*.25,.75-Math.floor(frame/4)*.25);const n={x:-g.dir.z,z:g.dir.x},trail=Math.min(g.distance||0,l.lag);l.mesh.position.set(n.x*l.across-g.dir.x*trail,1.8,n.z*l.across-g.dir.z*trail);continue;}if(l.key==='wFlameSprite'){const frame=(Math.floor(e.age*18)+3)%16;l.tex.offset.set((frame%4)*.25,.75-Math.floor(frame/4)*.25);l.mat.opacity=.8*Math.max(0,1-e.age/.48);continue;}if(l.key==='qImpactFlare'){l.mat.opacity=.95*Math.max(0,1-e.age/.42);continue;}if(l.key==='impactSprite'){l.mat.opacity=.88*Math.max(0,1-e.age/.5);continue;}if(l.key==='rainWakes'){l.mat.uniforms.travel.value=g.distance||0;continue;}if(l.key==='burnSprite'){const frame=(Math.floor(e.age*12)+3)%16;l.tex.offset.set((frame%4)*.25,.75-Math.floor(frame/4)*.25);continue;}if(l.key==='shieldBody'){l.mat.uniforms.fade.value=Number.isFinite(e.expires)&&Number.isFinite(e.created)?Math.min(1,Math.max(0,(e.expires-e.created-e.age)/.25)):1;continue;}if(l.key==='wSlashArc'){l.mat.uniforms.sweep.value=Math.min(1.25,Math.max(0,e.age/(h.type==='qBlade'?.15:.24)));l.mat.uniforms.fade.value=Math.max(0,Math.min(1,((h.type==='qBlade'?.32:.48)-e.age)/.15));l.mat.uniforms.time.value=e.age;continue;}const count=grids[l.key]**2;l.mat.uniforms.cell.value=count>1?Math.min(count-1,Math.floor(e.age*12)%count):0;if(h.type==='rWave'){l.mat.uniforms.direction.value[0]=g.dir.x;l.mat.uniforms.direction.value[1]=g.dir.z;l.mat.uniforms.travel.value=g.distance||0;}}}
 function destroy(h){scene.remove(h.group);for(const l of h.layers){l.geo?.dispose();l.mat.dispose();l.tex?.dispose();}}
 return {create,update,destroy};
}
module.exports={createThreeTalulahAdapter};
