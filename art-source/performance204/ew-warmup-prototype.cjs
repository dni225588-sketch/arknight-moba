'use strict';
// Prototype only: not installed by spec/build/warmup. No GPU or game I/O here.
const assert=require('node:assert/strict');
const RETURN='return{clear,preload,status:()=>({...state.status(),ready:ready()';
const EXPOSED='return{clear,preload,performance204:{native,db,ribbons},status:()=>({...state.status(),ready:ready()';
const DEFAULT_EFFECTS=Object.freeze([
 'wisdel_attack_a_start_sale#14', // b/c use the same nine original material keys.
 'wisdel_attack_01_trail_sale#14',
 'wisdel_attack_01_hit_sale#14','wisdel_attack_01_hit_02_sale#14',
 'token_wisdel_birth_01_start','token_wisdel_buff_01',
 'token_wisdel_attack_01_start','token_wisdel_attack_01_line',
 'token_wisdel_attack_01_hit','token_wisdel_attack_01_hit_02',
 'wisdel_bomb_buff_01','wisdel_bomb_01_hit'
]);
function stripBridge(source){if(source.includes(EXPOSED)){assert.equal(source.split(EXPOSED).length,2);return source.replace(EXPOSED,RETURN);}assert.equal(source.split(RETURN).length,2,'Expected original EW factory return');return source;}
function patchBridge(source){const base=stripBridge(source);assert.equal(base.split(RETURN).length,2);const out=base.replace(RETURN,EXPOSED);assert.equal(stripBridge(out),base);return out;}

// Preferred integration hook. Inject this function's source inside the existing
// runtime startup scope. Caller owns the shared budget/lease/context machinery.
// Await EW.preload() under that shared deadline BEFORE calling this helper.
async function prepareEw204({owner,draw,checkpoint,onCleanup,effects}={}){
 const api=window.__EW_FX195,bridge=api?.performance204;
 if(!bridge?.native||!bridge.db||!bridge.ribbons)throw Error('EW original factory bridge unavailable');
 if(!api.status().ready)throw Error('EW textures must be ready under the shared deployment budget');
 if(!owner||owner.hero!=='wisdel'||typeof draw!=='function'||typeof checkpoint!=='function')throw Error('Actual EW owner and shared preparation callbacks required');
 const {native,db,ribbons}=bridge,covered=[],uncovered=[];
 const keys=effects||['wisdel_attack_a_start_sale#14','wisdel_attack_01_trail_sale#14','wisdel_attack_01_hit_sale#14','wisdel_attack_01_hit_02_sale#14','token_wisdel_birth_01_start','token_wisdel_buff_01','token_wisdel_attack_01_start','token_wisdel_attack_01_line','token_wisdel_attack_01_hit','token_wisdel_attack_01_hit_02','wisdel_bomb_buff_01','wisdel_bomb_01_hit'];
 for(const effect of keys){
  if(checkpoint()===false){uncovered.push('remaining: cancelled or shared budget exhausted');break;}
  if(!db.effects['wisdel|'+effect]){uncovered.push(effect+': source missing');continue;}
  let part=null,ribbon=null;const cleanup=()=>{if(ribbon){ribbons.release(ribbon);ribbon=null;}if(part){native.release(part);part=null;}};
  onCleanup?.(cleanup);
  try{
   const point={x:owner.x,z:owner.z},c={...vfxContextFor('wisdel',-1,point,null),local:false,ownerRef:null};
   part=native.play(effect,{c,owner:owner.id,loop:false,duration:3,place(p){p.g.root.position.set(owner.x,.18,owner.z);p.g.root.updateMatrixWorld(true);}});
   if((db.lines[effect]||[]).length){
    // token attack_line has no particle/ordinary mesh at all. Its actual
    // LineRenderer lives outside part.g.root and must be included separately.
    ribbon=ribbons.attach(part,{lineStart:()=>new THREE.Vector3(owner.x,3,owner.z),lineEnd:()=>new THREE.Vector3(owner.x+3,3,owner.z)});
    ribbons.update();if(ribbon.rows.some(r=>r.geometry.drawRange.count===0)){part.g.root.position.x+=3;part.g.root.updateMatrixWorld(true);ribbons.update();}
   }
   native.live.delete(part);let at=NATIVE10.groups.indexOf(part.g);if(at>=0)NATIVE10.groups.splice(at,1);
   for(const sys of part.parts){at=NATIVE10.systems.indexOf(sys);if(at>=0)NATIVE10.systems.splice(at,1);}
   part.g.root.visible=false;
   const meshes=[];part.g.root.traverse(mesh=>{if(mesh.isMesh&&mesh.geometry&&mesh.material)meshes.push(mesh);});for(const row of ribbon?.rows||[])meshes.push(row.mesh);
   const unique=[...new Set(meshes)];for(const mesh of unique)mesh.visible=false;let warmed=0;
   for(const mesh of unique){if(checkpoint()===false)break;if(await draw(mesh)!==false)warmed++;}
   if(unique.length&&warmed===unique.length)covered.push('ew/'+effect);else uncovered.push('ew/'+effect+': '+warmed+'/'+unique.length+' actual meshes warmed');
  }finally{cleanup();onCleanup?.(null);}
 }
 return{covered,uncovered,ordinarySpriteProjectileCovered:false,notes:['Only original EW native prefabs and ribbons; the existing ordinary SpriteMaterial projectile path is separate.','Front a/b/c source prefabs share their nine material keys; back-facing and actual program-key equivalence still need GPU evidence.']};
}

// Caller supplies actual lexical objects; never clone shaders or construct fake
// materials. Wire cancel() BEFORE the existing combatClear/pagehide cleanup.
// Intended only for PC offline deployment preparation with simulation paused.
function createEwWarmupPrototype204(env){
 const {THREE,ew,scene,camera,renderer,nativeState,ensureForeground,makeContext}=env;
 const bridge=ew?.performance204;if(!bridge?.native||!bridge.db||!bridge.ribbons)throw Error('EW original factory bridge unavailable');
 const {native,db,ribbons}=bridge,cap=Math.max(1,Math.min(48,env.maxLeases||32));
 const state={active:false,leases:new Map(),programKeys:new Set(),covered:[],uncovered:[],errors:[],draws:{main:0,foreground:0},cancelled:0};let generation=0,cleanupCurrent=null;
 const slice=env.slice||(()=>new Promise(r=>requestAnimationFrame(r))),notes=e=>{state.errors.push(String(e?.message||e));state.errors=state.errors.slice(-12);};
 function releaseLeases(){for(const[material,dispose]of state.leases){if(env.nativeCache?.materials)for(const[k,m]of env.nativeCache.materials)if(m===material)env.nativeCache.materials.delete(k);material.dispose=dispose;try{dispose.call(material);}catch(e){notes(e);}}state.leases.clear();state.programKeys.clear();}
 function cancel(){generation++;state.cancelled++;cleanupCurrent?.();cleanupCurrent=null;releaseLeases();state.active=false;}
 function retain(material,output,tag){const programs=output.properties.get(material)?.programs;if(!programs?.size)return false;const key=JSON.stringify([tag,[...programs.keys()].sort()]);if(!state.programKeys.has(key)){if(!state.leases.has(material)){if(state.leases.size>=cap)return false;const dispose=material.dispose;material.dispose=function(){};state.leases.set(material,dispose);}state.programKeys.add(key);}return true;}
 function detach(part){
  // EW update/write is wired into the normal render loop. Keep its own Sets for
  // release(), but detach the temporary group from ALL active tick collections.
  native.live.delete(part);let i=nativeState.groups.indexOf(part.g);if(i>=0)nativeState.groups.splice(i,1);
  for(const sys of part.parts){i=nativeState.systems.indexOf(sys);if(i>=0)nativeState.systems.splice(i,1);}
  part.g.root.visible=false;
 }
 function collect(part,ribbon){const meshes=[];part.g.root.traverse(mesh=>{if(mesh.isMesh&&mesh.geometry&&mesh.material)meshes.push(mesh);});for(const row of ribbon?.rows||[])meshes.push(row.mesh);return[...new Set(meshes)];}
 function drawActual(mesh,output,target,tag){
  const visibility=[],oldMask=mesh.layers.mask,oldCamera=camera.layers.mask,oldTarget=output.getRenderTarget(),oldCount=mesh.count,range={...mesh.geometry.drawRange};let firstMatrix;
  for(let p=mesh;p&&p!==scene;p=p.parent){visibility.push([p,p.visible]);p.visible=true;}
  if(mesh.isInstancedMesh){firstMatrix=new Float32Array(mesh.instanceMatrix.array.subarray(0,16));mesh.count=1;mesh.setMatrixAt(0,new THREE.Matrix4());mesh.instanceMatrix.needsUpdate=true;}
  // Ribbon vertices/UV/colors are generated by the real ribbon.update below;
  // use its actual draw range. Empty source geometry is explicitly uncovered.
  if(mesh.geometry.drawRange.count===0){for(const[p,v]of visibility)p.visible=v;if(firstMatrix){mesh.instanceMatrix.array.set(firstMatrix,0);mesh.instanceMatrix.needsUpdate=true;mesh.count=oldCount;}return false;}
  try{mesh.layers.set(30);camera.layers.set(30);output.setRenderTarget(target);(tag==='main'&&env.renderMain?env.renderMain:function(s,c){return output.render(s,c);}).call(output,scene,camera);state.draws[tag]++;return(Array.isArray(mesh.material)?mesh.material:[mesh.material]).every(m=>retain(m,output,tag));}
  finally{mesh.layers.mask=oldMask;camera.layers.mask=oldCamera;output.setRenderTarget(oldTarget);mesh.geometry.setDrawRange(range.start,range.count);if(firstMatrix){mesh.instanceMatrix.array.set(firstMatrix,0);mesh.instanceMatrix.needsUpdate=true;mesh.count=oldCount;}for(const[p,v]of visibility)p.visible=v;}
 }
 async function prepare({owner,deadline=performance.now()+6000,effects=DEFAULT_EFFECTS}={}){
  if(state.active)throw Error('EW preparation already active');if(!owner||owner.hero!=='wisdel')throw Error('Actual offline EW owner required');if(typeof makeContext!=='function')throw Error('Original vfxContextFor adapter required');
  const mine=++generation;state.active=true;state.covered=[];state.uncovered=[];let mainTarget,frontTarget,front;
  const valid=()=>mine===generation&&(!env.isCurrent||env.isCurrent())&&performance.now()<deadline;
  try{
   // Caller should race preload against its EXISTING shared deployment deadline;
   // this prototype does not add another independent long timeout.
   await ew.preload();if(!valid())return status();
   mainTarget=new THREE.WebGLRenderTarget(4,4);mainTarget.texture.encoding=env.mainTargetEncoding??renderer.outputEncoding;
   for(const effect of effects){if(!valid()||state.leases.size>=cap){state.uncovered.push('remaining effects: cancelled/deadline/lease cap');break;}if(!db.effects['wisdel|'+effect]){state.uncovered.push(effect+': absent source');continue;}
    let part=null,ribbon=null;const clean=()=>{if(ribbon){ribbons.release(ribbon);ribbon=null;}if(part){native.release(part);part=null;}};cleanupCurrent=clean;
    try{
     part=native.play(effect,{c:makeContext(effect,owner),owner:owner.id,loop:false,duration:3,place(p){p.g.root.position.set(owner.x,.18,owner.z);p.g.root.updateMatrixWorld(true);}});
     if((db.lines[effect]||[]).length){ribbon=ribbons.attach(part,{lineStart:()=>new THREE.Vector3(owner.x,3,owner.z),lineEnd:()=>new THREE.Vector3(owner.x+3,3,owner.z)});ribbons.update();if(ribbon.rows.some(r=>r.geometry.drawRange.count===0)){part.g.root.position.x+=3;part.g.root.updateMatrixWorld(true);ribbons.update();}}
     detach(part);const meshes=collect(part,ribbon);for(const mesh of meshes)mesh.visible=false;let warmed=0;
     for(const mesh of meshes){if(!valid()||state.leases.size>=cap)break;const mask=mesh.layers.mask;
      // Source foreground-only meshes warm only the foreground context. Drawing
      // all of them in main too wastes time and can retain unused program keys.
      const contexts=[];if(mask&1)contexts.push(['main',renderer,mainTarget]);if(mask&(1<<31)){front??=ensureForeground();if(!frontTarget){frontTarget=new THREE.WebGLRenderTarget(4,4);frontTarget.texture.encoding=front.outputEncoding;}contexts.push(['foreground',front,frontTarget]);}
      if(contexts.length&&contexts.every(([tag,output,target])=>drawActual(mesh,output,target,tag)))warmed++;await slice();
     }
     if(meshes.length&&warmed===meshes.length)state.covered.push(effect);else state.uncovered.push(effect+': '+warmed+'/'+meshes.length+' meshes retained');
    }catch(e){notes(e);state.uncovered.push(effect+': factory/render failed');}
    finally{clean();cleanupCurrent=null;}
   }
  }finally{cleanupCurrent?.();cleanupCurrent=null;mainTarget?.dispose();frontTarget?.dispose();if(mine===generation)state.active=false;}
  return status();
 }
 function status(){return{active:state.active,covered:state.covered.slice(),uncovered:state.uncovered.slice(),leases:state.leases.size,maxLeases:cap,programKeys:state.programKeys.size,draws:{...state.draws},cancelled:state.cancelled,errors:state.errors.slice()};}
 return{prepare,cancel,release:cancel,status};
}
module.exports={RETURN,EXPOSED,DEFAULT_EFFECTS,patchBridge,stripBridge,prepareEw204,createEwWarmupPrototype204};
