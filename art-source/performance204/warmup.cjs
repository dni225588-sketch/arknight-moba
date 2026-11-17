'use strict';
// Isolated authoring transform. No game files are opened or written here.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PERFORMANCE204_WARMUP_BEGIN */',END='/* PERFORMANCE204_WARMUP_END */';
const ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const RET='return{wait,clear,state:()=>({revision:193,';
const RET_PATCH='return{wait,clear,performance204:{play,stop,S,ensureForeground},state:()=>({revision:193,';
const EXPOSE='state:JIAN193.state,wait:JIAN193.wait,clear:JIAN193.clear';
const EXPOSE_PATCH='state:JIAN193.state,wait:JIAN193.wait,clear:JIAN193.clear,performance204:JIAN193.performance204';
const BRIDGES=[
 ['return{preload,clear,releaseGroup,hasLive:', 'return{performance204:{db:MELEE_SCENE194,factory:()=>scene,releaseGroup},preload,clear,releaseGroup,hasLive:'],
 ['return{wait,clear,status:()=>({created,released,active:groups.size', 'return{performance204:{db,factory,releaseGroup:g=>{for(const h of [...groups])if(h.g===g)retire(h);}},wait,clear,status:()=>({created,released,active:groups.size']
];
function installWarmup204(){
 const maxLeases=48,budgetMs=6000,keys=['attack_start_01','qSweep','eHorizontal'],baseUncovered=['custom operator factories not registered below','Jian other prefabs','Gladiia rLoop/rMesh separate factory','online and Android'],state={active:false,jobs:0,covered:[],uncovered:baseUncovered.slice(),queue:0,leases:new Map(),programKeys:new Set(),gpuTextures:new Set(),cancelled:0,timedOut:0,errors:[],misses:'unmeasured',contextCreated:false};let epoch=0,activeResume=null;
 const tick=()=>new Promise(r=>requestAnimationFrame(r));
 function release(){for(const [material,dispose] of state.leases){for(const [key,m] of NATIVE_CACHE173.materials)if(m===material)NATIVE_CACHE173.materials.delete(key);material.dispose=dispose;try{dispose.call(material);}catch(e){state.errors.push(String(e));}}state.leases.clear();state.programKeys.clear();for(const texture of state.gpuTextures)try{texture.dispose();}catch(e){state.errors.push(String(e));}state.gpuTextures.clear();}
 function cancel(resume=true){epoch++;if(state.active)state.cancelled++;state.active=false;state.queue=0;release();const fn=activeResume;activeResume=null;if(resume)fn?.();}
 function status(){return{active:state.active,cleanupPending:state.jobs>0,covered:state.covered.slice(),uncovered:state.uncovered.slice(),queue:state.queue,leases:state.leases.size,ownedGpuTextures:state.gpuTextures.size,maxLeases,budgetMs,cancelled:state.cancelled,timedOut:state.timedOut,errors:state.errors.slice(),firstUseMisses:state.misses,foregroundCreated:state.contextCreated};}
 async function run(snap){
  const j=window.__JIAN193?.performance204,participants=[...new Map((local23?.players||[]).filter(u=>u.alive!==false).map(u=>[u.hero,u])).values()],owner=participants.find(u=>u.hero==='jian');
  if(MOBILE_BOOT177||!local23||LAN.token||!j){state.uncovered.push('unsupported runtime');return;}
  const match=local23,mine=++epoch,current=()=>mine===epoch&&local23===match&&!LAN.token;state.active=true;state.jobs++;state.covered=[];state.uncovered=baseUncovered.slice();state.queue=owner?keys.length:0;let mainTarget,g,front,timer,lastYield=performance.now()-8;
  const expired=new Error('performance preparation budget exceeded'),deadline=performance.now()+budgetMs,timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(expired),budgetMs);});
  async function draw(mesh){
   if(!current())return false;if(performance.now()>=deadline)throw expired;
   const oldMask=mesh.layers.mask,oldCount=mesh.count,oldCulled=mesh.frustumCulled,oldCamera=camera.layers.mask,visibility=[],lights=[],materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];let firstMatrix;
   for(let p=mesh;p&&p!==scene;p=p.parent){visibility.push([p,p.visible]);p.visible=true;}
   // The renderer derives USE_SHADOWMAP from the lights accepted by the active
   // camera layers, even for these native ShaderMaterials. Keep every actual
   // light in this isolated draw so its program key matches normal battle.
   scene.traverse?.(object=>{if(object.isLight&&object.layers)lights.push([object,object.layers.mask]);});
   try{
    mesh.frustumCulled=false;if(mesh.isInstancedMesh){firstMatrix=new Float32Array(mesh.instanceMatrix.array.subarray(0,16));mesh.count=1;mesh.setMatrixAt(0,new THREE.Matrix4());mesh.instanceMatrix.needsUpdate=true;}
    const contexts=[];if(oldMask&1)contexts.push(['main',renderer,bloomOn?mainTarget:null]);if(oldMask&(1<<31)){front=front||j.ensureForeground();state.contextCreated=true;contexts.push(['foreground',front,null]);}if(!contexts.length)return false;let warmed=true;
    for(const[tag,output,target]of contexts){
     if(!current())return false;if(performance.now()>=deadline)throw expired;
     const previous=output.getRenderTarget(),background=scene.background,style=target===null?output.domElement.style:null,oldVisibility=style?.getPropertyValue('visibility'),oldPriority=style?.getPropertyPriority('visibility'),textures=new Set(),fresh=[],resident=texture=>{const p=output.properties.get(texture);return p?.__webglInit===true&&p.__webglTexture!=null;};
     // Texture.dispose invalidates renderer GPU storage only; the original
     // Texture/source/image stays in native caches and can upload next match.
     // Own only real samplers newly resident because of this main-pass draw.
     // Installed native bind callbacks change scalars/vectors/clock only; their
     // sampler references are already final in the original make/adopt call.
     if(output===renderer){const visited=new Set(),visit=value=>{if(!value||typeof value!=='object'||visited.has(value))return;visited.add(value);if(value.isTexture){if(!value.isRenderTargetTexture)textures.add(value);return;}if(ArrayBuffer.isView(value)||value instanceof ArrayBuffer)return;for(const item of Object.values(value))visit(item);};for(const material of materials){for(const uniform of Object.values(material.uniforms||{}))visit(uniform?.value);for(const value of Object.values(material))if(value?.isTexture||Array.isArray(value))visit(value);}for(const texture of textures)if(state.gpuTextures.has(texture)||!resident(texture))fresh.push(texture);}
     try{
      if(style)style.setProperty('visibility','hidden','important');if(tag==='foreground')scene.background=null;
      const actualMask=tag==='main'?oldCamera:1<<31;for(const[light,mask]of lights)light.layers.mask=mask&actualMask?mask|(1<<30):mask&~(1<<30);
      mesh.layers.set(30);camera.layers.set(30);output.setRenderTarget(target);
      if(tag==='main')performanceRender167.call(output,scene,camera);else output.render(scene,camera);
      if(!current())return false;
      const signatures=[];for(const material of materials){const programs=output.properties.get(material)?.programs;if(!programs?.size){warmed=false;continue;}signatures.push([tag,[...programs.keys()].sort()]);}
      const signature=JSON.stringify(signatures);if(warmed&&!state.programKeys.has(signature)){for(const material of materials)if(!state.leases.has(material)){if(state.leases.size>=maxLeases){warmed=false;break;}const dispose=material.dispose;material.dispose=function(){};state.leases.set(material,dispose);}if(warmed)state.programKeys.add(signature);}
     }finally{
      if(output===renderer)for(const texture of fresh)if(resident(texture)){if(current())state.gpuTextures.add(texture);else try{texture.dispose();}catch(e){state.errors.push(String(e));}}
      // This installed Three r150 forces non-XR FBO programs to LinearEncoding regardless of
      // target.texture.encoding. Foreground and bloom-off main must therefore
      // warm their REAL canvas backbuffer, hidden behind the deployment mask.
      try{if(style){output.setRenderTarget(null);output.clear(true,true,true);}}
      finally{scene.background=background;for(const[light,mask]of lights)light.layers.mask=mask;if(style){if(oldVisibility)style.setProperty('visibility',oldVisibility,oldPriority);else style.removeProperty('visibility');}output.setRenderTarget(previous);}
     }
    }
    return warmed;
   }finally{if(firstMatrix){mesh.instanceMatrix.array.set(firstMatrix,0);mesh.instanceMatrix.needsUpdate=true;mesh.count=oldCount;}mesh.layers.mask=oldMask;mesh.frustumCulled=oldCulled;camera.layers.mask=oldCamera;for(const[p,v]of visibility)p.visible=v;for(const[light,mask]of lights)light.layers.mask=mask;if(performance.now()-lastYield>=8){await Promise.race([tick(),timeout]);lastYield=performance.now();}}
  }
  try{
   if(owner)await Promise.race([window.__JIAN193.wait(),timeout]);if(!current())return;
   if(bloomOn){mainTarget=new THREE.WebGLRenderTarget(4,4);mainTarget.texture.encoding=THREE.LinearEncoding;}
   for(const key of owner?keys:[]){
    if(!current())return;const point={x:owner.x,z:owner.z},event={from:owner.id,time:j.S.time,slot:key==='eHorizontal'?1:0};
    // Offline authority supplies hidden opponents; do not modify public snapshots or vision.
    // Allow only this temporary creation synchronously, then restore the actual gate/map.
    const had=j.S.units.has(owner.id),old=j.S.units.get(owner.id),allowed=combatAllowed;
    try{j.S.units.set(owner.id,owner);combatAllowed=function(o){return o?.id===owner.id?true:allowed.apply(this,arguments);};g=j.play(key,event,point,{life:3,to:{x:point.x+3,z:point.z},from:point,radius:4});}
    finally{combatAllowed=allowed;if(had)j.S.units.set(owner.id,old);else j.S.units.delete(owner.id);}
    if(!g){if(mine===epoch){state.uncovered.push('jian/'+key+': factory unavailable');state.queue=Math.max(0,state.queue-1);}continue;}
    const rows=g.systems.slice(),visibility=rows.map(sys=>sys.mesh.visible);if(g.root)g.root.visible=false;
    // Warm-only groups remain drawable but are not ticked by battle systems while we yield.
    j.S.groups.delete(g);let gi=NATIVE10.groups.indexOf(g);if(gi>=0)NATIVE10.groups.splice(gi,1);
    for(const sys of rows){const at=NATIVE10.systems.indexOf(sys);if(at>=0)NATIVE10.systems.splice(at,1);}
    let warmed=0;
    try{for(const sys of rows){
     if(!current()||state.leases.size>=maxLeases)break;
     if(performance.now()>=deadline)throw expired;
     for(const other of rows)other.mesh.visible=false;
     if(await draw(sys.mesh))warmed++;
    }}finally{for(let i=0;i<rows.length;i++)rows[i].mesh.visible=visibility[i];j.S.groups.add(g);j.stop(g,'performance-warmup');g=null;}
    if(mine===epoch){if(warmed===rows.length&&rows.length)state.covered.push('jian/'+key);else state.uncovered.push('jian/'+key+': '+warmed+'/'+rows.length+' layers retained');state.queue=Math.max(0,state.queue-1);}
   }
   if(!current())return;
   // The final installed nPlay10/nNewSystem10 chain owns the actual particle
   // shader adapters. Resolve live registries, including selected skins, rather
   // than compiling approximate shaders or reading an obsolete source table.
   const sources=[],seenRows=new Set(),add=(actor,slot,phase,list,label)=>{if(!Array.isArray(list))return;for(const row of list){const key=[actor.hero,slot,phase,row.path||row.effect+'|'+row.name].join('|');if(seenRows.has(key))continue;seenRows.add(key);sources.push({actor,slot,phase,row,label});}};
   if(typeof ORIGINAL_FX10!=='undefined')for(const actor of participants){if(['wisdel','jian','talulah','kaltsit'].includes(actor.hero))continue;const data=ORIGINAL_FX10.data[actor.hero];if(!data)continue;for(const phase of ['cast','attack','hit','loop','end','field','bomb'])for(let slot=0;slot<data.length;slot++)add(actor,slot===3?-1:slot,phase,data[slot]?.phases?.[phase],'registry/'+actor.hero+'/'+slot+'/'+phase);}
   const gladiia=participants.find(u=>u.hero==='gladiia');if(gladiia&&typeof GLADIIA_FX171!=='undefined')for(const[key,list]of Object.entries(GLADIIA_FX171.extra||{}))if(!['rLoop','rMesh'].includes(key))add(gladiia,key.startsWith('q')?0:key.startsWith('e')?1:2,key.toLowerCase().includes('hit')?'hit':'cast',list,'gladiia/'+key);
   const nearl=participants.find(u=>u.hero==='nearl2');if(nearl&&typeof NATIVE167!=='undefined')for(const[key,list]of Object.entries(NATIVE167.fx?.extra||{}))add(nearl,key.startsWith('q')?0:key.startsWith('e')?1:2,key.toLowerCase().includes('hit')?'hit':'cast',list,'nearl2/'+key);
   state.queue+=sources.length;
   for(const item of sources){if(!current())return;if(state.leases.size>=maxLeases)break;if(performance.now()>=deadline)throw expired;
    const{actor,slot,phase,row,label}=item,point={x:actor.x+3,z:actor.z},context=context30(actor.hero,slot,point,actor),beforeGroups=new Set(NATIVE10.groups),beforeEvents=NATIVE10.events.slice(),allowed=combatAllowed;let made=[];
    try{
     try{combatAllowed=function(o){return (o?.id||o?.net?.id)===actor.id?true:allowed.apply(this,arguments);};nPlay10(context,phase,actor,null,[row]);}
     finally{combatAllowed=allowed;made=NATIVE10.groups.filter(group=>!beforeGroups.has(group));NATIVE10.events.splice(0,NATIVE10.events.length,...beforeEvents);}
     let count=0,total=0;for(const group of made){group.root.visible=false;let at=NATIVE10.groups.indexOf(group);if(at>=0)NATIVE10.groups.splice(at,1);for(const sys of group.systems){at=NATIVE10.systems.indexOf(sys);if(at>=0)NATIVE10.systems.splice(at,1);total++;if(await draw(sys.mesh))count++;}}
     if(mine===epoch){const key='particle/'+label+'/'+(row.path||row.name);if(count===total&&total)state.covered.push(key);else state.uncovered.push(key+': '+count+'/'+total+' layers retained');}
    }finally{for(const group of made){nStop10(group);for(const api of [window.__MELEE_ORDINARY194,window.__SUPPORT_ORDINARY194])api?.performance204?.releaseGroup?.(group);for(const sys of group.systems.slice()){const at=NATIVE10.systems.indexOf(sys);if(at>=0)NATIVE10.systems.splice(at,1);nDispose10(sys);}group.root.removeFromParent();const at=NATIVE10.groups.indexOf(group);if(at>=0)NATIVE10.groups.splice(at,1);}if(mine===epoch)state.queue=Math.max(0,state.queue-1);}
   }
   if(mine===epoch&&state.queue>0)state.uncovered.push('particle preparation stopped at material lease bound; '+state.queue+' rows remain');
   // Use the already installed ordinary factories and their original rows. These
   // roots are preparation-only owners, never authoritative entities or events.
   for(const api of [window.__MELEE_ORDINARY194,window.__SUPPORT_ORDINARY194]){if(!current())return;
    const bridge=api?.performance204;if(!bridge)continue;
    for(const actor of participants){if(!current())return;const entries=Object.entries(bridge.db.effects).filter(([,e])=>e.hero===actor.hero);if(!entries.length)continue;if(state.leases.size>=maxLeases){state.uncovered.push('ordinary preparation stopped at material lease bound');return;}if(performance.now()>=deadline)throw expired;
     const wait=api.wait||api.preload;if(wait)await Promise.race([wait(actor.hero),timeout]);if(!current())return;
     for(const[key,source]of entries){if(!current())return;if(state.leases.size>=maxLeases)break;if(performance.now()>=deadline)throw expired;
      const root=new THREE.Group();root.visible=false;root.position.set(actor.x,.18,actor.z);root.quaternion.copy(camera.quaternion);fxArena.add(root);const group={root,c:{hero:actor.hero,slot:0,ownerRef:actor},phase:'cast',systems:[],point:{x:actor.x,z:actor.z},stop:false},factory=bridge.factory();let holder;
      try{holder=factory.attach(group,key,{born:NATIVE10.clock,factor:1});if(api===window.__SUPPORT_ORDINARY194&&source.worldFrame)for(const row of holder?.rows||[])window.__NATIVE_FOREGROUND193?.release(row.mesh);let count=0;for(const row of holder?.rows||[])if(await draw(row.mesh))count++;
       if(mine===epoch){if(holder?.rows.length&&count===holder.rows.length)state.covered.push('ordinary/'+key);else state.uncovered.push('ordinary/'+key+': '+count+'/'+(holder?.rows.length||0)+' layers retained');}
      }finally{if(holder)factory.release(holder);root.removeFromParent();}
     }
    }
   }
  }catch(e){if(current()){if(e===expired){state.timedOut++;state.uncovered.push('preparation budget exhausted; continue with normal first-use loading');}else state.errors.push(String(e));}}finally{clearTimeout(timer);if(g)try{j.S.groups.add(g);j.stop(g,'performance-warmup-abort');}catch(e){state.errors.push(String(e));}mainTarget?.dispose();state.errors=state.errors.slice(-12);state.jobs--;if(mine===epoch){state.active=false;state.queue=0;if(local23!==match)release();}}
 }
 const offline=offlineDeploy81;offlineDeploy81=function(snap,done){return offline.call(this,snap,function(){const out=done.apply(this,arguments);if(MOBILE_BOOT177||!local23||LAN.token||!(local23.players||[]).some(u=>u.alive!==false))return out;
  const match=local23,view=document.getElementById('matchDeployment'),label=document.getElementById('deploymentStatus'),saved=gameSpeed;if(view)view.hidden=false;if(label)label.textContent='正在准备战斗特效…';gameSpeed=0;
  const resume=()=>{if(match===local23&&!LAN.token){gameSpeed=saved;LAN.lastRx=performance.now();if(view)view.hidden=true;}};activeResume=resume;
  const work=run(snap),runEpoch=epoch;work.finally(()=>{if(runEpoch===epoch){activeResume=null;resume();}});return out;});};
 const clear=combatClear;combatClear=function(){cancel(false);return clear.apply(this,arguments);};window.addEventListener('pagehide',()=>cancel(false));
 window.__PERFORMANCE204_WARMUP=Object.freeze({status,cancel});
}
const block=()=>`\n${BEGIN}\n(${installWarmup204.toString()})();\n${END}\n`;
function once(s,old,replacement){assert.equal(s.split(old).length,2,'Expected one warmup anchor: '+old.slice(0,80));return s.replace(old,replacement);}
function stripRuntime(source){let s=source;if(s.includes(BEGIN)||s.includes(END)){s=once(s,block(),'');s=once(s,RET_PATCH,RET);s=once(s,EXPOSE_PATCH,EXPOSE);for(const[old,next]of BRIDGES)s=once(s,next,old);}else assert(!s.includes(RET_PATCH)&&!s.includes(EXPOSE_PATCH)&&BRIDGES.every(([,next])=>!s.includes(next)),'Orphan warmup bridge');return s;}
function patchRuntime(source){const base=stripRuntime(source);let s=once(once(base,RET,RET_PATCH),EXPOSE,EXPOSE_PATCH);for(const[old,next]of BRIDGES)s=once(s,old,next);s=once(s,ANCHOR,block()+ANCHOR);new vm.Script(s,{filename:'performance204-warmup.js'});assert.equal(stripRuntime(s),base);return s;}
module.exports={BEGIN,END,installWarmup204,patchRuntime,stripRuntime};
