'use strict';

module.exports=function combat253(once,replaceN){
 // A static UV transform is identical on each ordinary projectile. Retain
 // that atlas only for this match. Animated fire and M3 keep per-shot UVs.
 once('function shotCacheClear173(){',`let angelSheet253=null;
 function shotCacheClear173(){
  if(angelSheet253){angelSheet253.dispose();angelSheet253=null}`);
 once("p.atlas=nTexture10('special_object_angel2_05').clone();p.atlas.repeat.set(-.75,.116);p.atlas.offset.set(.89,.878);p.atlas.needsUpdate=true;p.sprite.material.map=p.atlas;",
 `const base253=nTexture10('special_object_angel2_05');
  if(p.fire||!base253.image?.width){
   p.atlas=base253.clone();p.atlas.repeat.set(-.75,.116);p.atlas.offset.set(.89,.878);p.atlas.needsUpdate=true;
  }else{
   if(!angelSheet253||angelSheet253.source!==base253.source){
    angelSheet253?.dispose();angelSheet253=base253.clone();
    angelSheet253.repeat.set(-.75,.116);angelSheet253.offset.set(.89,.878);angelSheet253.needsUpdate=true;
   }
   p.atlas=p.sharedAngel253=angelSheet253;
  }
  p.sprite.material.map=p.atlas;`);
 once('if(p.atlas)p.atlas.dispose()', 'if(p.atlas&&p.atlas!==p.sharedAngel253)p.atlas.dispose()');

 // Stream vectors contain at most eight consumed components. Do not
 // allocate two vector arrays and a packed array for every inactive stream.
 const prefix='ca=stream(a.custom?.enabled?a.custom.streams?.[0]:null,t,random),cb=stream(a.custom?.enabled?a.custom.streams?.[1]:null,t,random),';
 replaceN(prefix,'',4);
 replaceN('const packed=[];if(a.customOn)for(const v of a.custom.rendererStreams){if(v>=31&&v<=34)packed.push(...ca.slice(0,v-30));else if(v>=35&&v<=38)packed.push(...cb.slice(0,v-34));}for(let j=0;j<4;j++){av.array[count*4+j]=packed[j]||0;bv.array[count*4+j]=packed[j+4]||0;tint[count*4+j]=start[j]*over[j];}',
 `const base253=count*4;
  for(let j=0;j<4;j++){av.array[base253+j]=bv.array[base253+j]=0;tint[base253+j]=start[j]*over[j]}
  if(a.customOn){
   const ${prefix}streams=a.custom.rendererStreams;
   let at=0;
   for(const code of streams){
    if(at>=8)break;
    if(code<31||code>38)continue;
    const vector=code<=34?ca:cb,n=Math.min(vector.length,code-(code<=34?30:34));
    for(let j=0;j<n&&at<8;j++,at++){
     if(at<4)av.array[base253+at]=vector[j]||0;else bv.array[base253+at-4]=vector[j]||0;
    }
   }
  }`,4);
 // Two native registries use a fixed, already-bound material until
 // explicit bind/adopt. Property-driven ordinary meshes still rebind in full.
 replaceN('u.clock10.value=scalar(clock,NATIVE10.clock);s.mat.uniformsNeedUpdate=true;return true;',
 'a.bound253=p==null&&!a.ordinary?u:null;u.clock10.value=scalar(clock,NATIVE10.clock);s.mat.uniformsNeedUpdate=true;return true;',2);
 replaceN('av.needsUpdate=bv.needsUpdate=s.geo.attributes.tint10.needsUpdate=true;bind(s,null,NATIVE10.clock);return true;',
 `if(count)av.needsUpdate=bv.needsUpdate=s.geo.attributes.tint10.needsUpdate=true;
  if(a.bound253===s.mat.uniforms){a.bound253.clock10.value=NATIVE10.clock;s.mat.uniformsNeedUpdate=true}
  else bind(s,null,NATIVE10.clock);
  return true;`,4);
 once('s.mesh.count=count;s.mesh.instanceMatrix.needsUpdate=true;s.geo.attributes.tint10.needsUpdate=s.geo.attributes.frame10.needsUpdate=true;', 's.mesh.count=count;if(count){s.mesh.instanceMatrix.needsUpdate=true;s.geo.attributes.tint10.needsUpdate=s.geo.attributes.frame10.needsUpdate=true;}');

 // Optional tail of the existing local PC deployment pass. Submit only
 // decoded, nonresident images for the roster, never pull new network data.
 // Bound extra storage (RGBA8 including mip chain), count and wall clock.
 once('function status(){return{active:state.active,cleanupPending:state.jobs>0,',`const tex253={count:0,bytes:0,elapsed:0};
 function status(){return{batch253:{...tex253},active:state.active,cleanupPending:state.jobs>0,`);
 once('async function run(snap){\n  const j=window.__JIAN193?.performance204',`async function stageTextures253(actors,current,deadline,timeout){
  const started=performance.now(),end=Math.min(deadline-35,started+240);
  Object.assign(tex253,{count:0,bytes:0,elapsed:0});
  if(actors.length<4||typeof renderer.initTexture!=='function'||started>=end)return;
  const party=new Set(actors.map(a=>a.hero)),wanted=new Set(['control149x_star_12','control149x_ray_13']);
  for(const id of party){
   const shot=ORIGINAL_FX10.shots?.[id];if(shot)wanted.add(shot);
   for(const skill of Object.values(ORIGINAL_FX10.data[id]||{})){
    for(const rows of Object.values(skill?.phases||{}))if(Array.isArray(rows))for(const row of rows){
     if(row?.tex)wanted.add(row.tex);
     if(row?.mask)wanted.add(row.mask);
    }
   }
  }
  const actorKeys={jian193:'jian',gladiiaSkinFX171:'gladiia',kaltsit201pet:'kaltsit',kaltsit201scene:'kaltsit',kaltsit201operator:'kaltsit',talulah202native:'talulah','ew195-group1':'wisdel','ew195-group2':'wisdel'};
  const groups=new Map(),seen=new Set();
  for(const [id,tex] of NATIVE10.textures){
   if(typeof id!=='string'||!tex?.isTexture||seen.has(tex)||tex.isRenderTargetTexture||tex.isVideoTexture||tex.isCompressedTexture||tex.isDataTexture||!tex.image?.width||!tex.image?.height||tex.image.complete===false||tex.version<1||state.gpuTextures.has(tex))continue;
   const [prefix,hero]=id.split(':');
   let group=wanted.has(id)?'skill':prefix;
   if(group!=='skill'&&!party.has(actorKeys[prefix])&&!(prefix==='ranged194ordinary'&&party.has(hero))&&!['ranged194','melee194scene','support194','supportOrdinary194'].includes(prefix))continue;
   if(renderer.properties.get(tex)?.__webglInit)continue;
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(tex);seen.add(tex);
  }
  let slice=started;
  const queues=[...groups.values()];
  while(queues.length){
   for(let i=queues.length-1;i>=0;i--){
    if(!current()||performance.now()>=end||tex253.count>=152){tex253.elapsed=performance.now()-started;return}
    const tex=queues[i].pop();if(!queues[i].length)queues.splice(i,1);
    if(!tex.image?.width||!tex.image?.height||renderer.properties.get(tex)?.__webglInit)continue;
    const bytes=Math.ceil(tex.image.width*tex.image.height*4*(tex.generateMipmaps?1.34:1));
    if(bytes>1572864||tex253.bytes+bytes>32*1024*1024)continue;
    try{renderer.initTexture(tex)}finally{
     if(renderer.properties.get(tex)?.__webglInit){state.gpuTextures.add(tex);tex253.count++;tex253.bytes+=bytes}
    }
    if(performance.now()-slice>=6){await Promise.race([tick(),timeout]);slice=performance.now()}
   }
  }
  tex253.elapsed=performance.now()-started;
 }
 async function run(snap){
  const j=window.__JIAN193?.performance204`);
 once('}catch(e){if(current()){if(e===expired){state.timedOut++;',` if(current())await stageTextures253(participants,current,deadline,timeout);
  }catch(e){if(current()){if(e===expired){state.timedOut++;`);
};
