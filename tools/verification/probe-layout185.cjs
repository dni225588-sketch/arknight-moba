'use strict';
// Real game eval helper. It never launches a browser or modifies gameplay.
function probeLayout185(options) {
  const must=(ok,text)=>{if(!ok)throw Error('Layout185: '+text);};
  const selected=options.expectedMapId,expanded=selected==='sanctuary-forest-185';
  must(MAP.id===selected&&local23?.map?.id===selected&&local23?.c?.map?.id===selected,'renderer and real offline authority selected different map IDs');
  must(LAN.active&&local23.nav?.arenaWalls160,'real Match/navigation missing');
  must(MAP.halfX===(expanded?147.2:128)&&MAP.halfZ===MAP.halfX,'selected map dimensions differ');
  const catalog=MAP_CATALOG17.find(m=>m.id===selected);
  must(catalog,'selected map absent from runtime catalog');
  const snapshot=map=>JSON.stringify({id:map.id,halfX:map.halfX,halfZ:map.halfZ,walls:map.walls23,solids:map.solids23,surfaces:map.surfaces28,brushes:map.brushes,lanes:map.lanes,camps:map.camps,objectives:map.objectives,towersA:map.towersA,towersE:map.towersE,allyBase:map.allyBase,enemyBase:map.enemyBase,fountains:map.fountains28});
  must(snapshot(MAP)===snapshot(local23.map)&&snapshot(MAP)===snapshot(catalog),'renderer/catalog/authority geometry mismatch');
  const old=MAP_CATALOG17.find(m=>m.id==='summoners-rift-14-1'),next=MAP_CATALOG17.find(m=>m.id==='sanctuary-forest-185');
  must(old?.halfX===128&&next?.halfX===147.2&&old!==next,'independent old/new map catalog entries missing');
  must(old.walls23!==next.walls23&&old.solids23!==next.solids23,'new map aliases legacy geometry');
  const nav=local23.nav;
  for(const wall of MAP.walls23.filter(w=>w.collision!==false&&w.blocking28!==false)){
    const actual=nav.arenaWalls160.find(w=>w.id===wall.id);
    must(actual&&JSON.stringify(actual.points)===JSON.stringify(wall.points),'actual navigation wall differs: '+wall.id);
  }
  const lanes=MAP.lanes.map(l=>{
    const checks=l.points.slice(1).map((b,i)=>nav.walkLine24(l.points[i],b)&&nav.walkLine24(b,l.points[i]));
    must(checks.every(Boolean),'raw lane segment crosses a wall: '+l.id);return {id:l.id,segments:checks.length,clearBothWays:true};
  });
  const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');must(root,'stadium root missing');
  const enabled=expanded&&MAP_ART184.isNew(),forest=[],water=[],functional=[];
  const churchAll=enabled&&typeof CHURCH186!=='undefined'&&CHURCH186.ready&&CHURCH186.mode==='all';
  root.traverse(o=>{if(o.userData?.providesConcealment)functional.push(o);if(o.isMesh&&o.userData?.forest185)forest.push(o);if(o.isMesh&&o.userData?.verdantWater184)water.push(o);});
  const state=typeof VERDANT185==='undefined'?null:VERDANT185,textures=state?[...state.textures.entries()]:[];
  const fields=typeof VERDANT_WATER184==='undefined'?[]:[...VERDANT_WATER184.cache.values()],activeFields=fields.filter(f=>f.users>0);
  let actualTriangles=0;const roles=[],materials=[],owned=new Set(),shared=new Set(textures.map(([,t])=>t));
  for(const mesh of [...forest,...water]){
    const g=mesh.geometry;actualTriangles+=forest.includes(mesh)?(g.index?.count||g.attributes.position.count)/3:0;
    if(!g.userData.heroShared179)owned.add(g);
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      if(!m.userData.heroShared179)owned.add(m);
      if(m.userData.forest185){
        const role=m.userData.forest185.role;roles.push(role);
        const colors=g.getAttribute('color'),minimum=[Infinity,Infinity,Infinity],maximum=[-Infinity,-Infinity,-Infinity],mean=[0,0,0];
        if(colors)for(let i=0;i<colors.count;i++)for(let k=0;k<3;k++){
          const value=k===0?colors.getX(i):k===1?colors.getY(i):colors.getZ(i);
          minimum[k]=Math.min(minimum[k],value);maximum[k]=Math.max(maximum[k],value);mean[k]+=value/colors.count;
        }
        if(role==='stone')must(m.vertexColors===true&&colors?.count===g.getAttribute('position').count,'stone material lost authored vertex colors');
        const properties=renderer.properties.get(m),program=properties.currentProgram||properties.programs?.values().next().value;
        const gl=renderer.getContext(),vertex=program?.vertexShader?gl.getShaderSource(program.vertexShader):null,fragment=program?.fragmentShader?gl.getShaderSource(program.fragmentShader):null;
        materials.push({name:m.name,role,vertexColors:m.vertexColors,colorLinear:m.color?.toArray(),roughness:m.roughness,metalness:m.metalness,
          map:m.map?{name:m.map.name,colorSpace:m.map.colorSpace,encoding:m.map.encoding}:null,
          vertexColorRange:colors?{count:colors.count,min:minimum,max:maximum,mean}:null,
          authoredHook:{world:m.onBeforeCompile.toString().includes('forestWorld185'),quiet:m.onBeforeCompile.toString().includes('quiet185')},
          compiledShader:vertex&&fragment?{world:vertex.includes('forestWorld185'),quiet:fragment.includes('quiet185'),vertexColor:fragment.includes('vColor')}:null});
      }
      for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[k]?.userData.heroShared179)shared.add(m[k]);
    }
    if(forest.includes(mesh)){
      must(mesh.userData.forest185.collision===false&&mesh.userData.forest185.grantsConcealment===false,'ruin decoration changes gameplay');
      for(const attr of Object.values(g.attributes))must(attr.array.every(Number.isFinite),'nonfinite forest vertex attribute');
      must(mesh.castShadow===false||mesh.castShadow===true,'invalid shadow state');
    }
  }
  const size=MOBILE_BOOT177?512:1024;
  if(enabled){
    must(state?.ready&&!state.error,'185 art resources did not load');
    must(textures.length===4&&new Set(textures.map(([,t])=>t)).size===4,'wrong 185 texture count');
    for(const texture of [state.stoneTexture,state.mossTexture,state.ruinTexture])must(texture?.image?.width===size&&texture.image.height===size,'mobile/desktop terrain resolution mismatch');
    must(scene.background===state.backgroundTexture,'real scene is not using the white-city backdrop');
    must(scene.background.image.width===(MOBILE_BOOT177?1024:2048),'backdrop resolution mismatch');
    must(textures.every(([,t])=>t.userData.heroShared179&&t.userData.artShared180),'shared 185 texture can be prematurely disposed');
    must(arenaTerrainTexture163(0)===state.ruinTexture&&arenaTerrainTexture163(1)===state.stoneTexture,'real terrain selectors do not use 185 courtyard/stone art');
    if(churchAll){
      must(forest.length===0&&!root.userData.forest185,'native church all-mode still renders superseded forest185 geometry');
    }else{
      must(forest.length>0&&forest.length<=4,'forest is empty or exceeds four draw batches');
      must(root.userData.forest185?.walls>0&&root.userData.forest185.collisionChanged===false,'forest metadata absent/changed collision');
      must(root.userData.forest185.drawCalls===forest.length&&root.userData.forest185.triangles===actualTriangles,'actual forest geometry disagrees with audit');
      must(root.userData.forest185.groves===0&&root.userData.forest185.mushrooms===0&&!roles.some(r=>r==='wood'||r==='fungus'),'superseded stump/fungus theme remains');
    }
    must(water.length===MAP.surfaces28.filter(s=>s.kind==='river').length&&water.every(m=>!m.material.transparent),'river topology/opaque rendering changed');
    must(activeFields.length===1&&activeFields[0].users===water.length,'wrong live water reference count');
    must(activeFields[0].size===size,'wrong depth-field resolution');
    activeFields.forEach(f=>shared.add(f.texture));
    const exterior=[];root.traverse(o=>{if(o.isMesh&&(o.name==='Arena / outer terrain'||o.userData.artExterior180||(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.userData.artExterior180)))exterior.push(o);});
    must(exterior.length>0&&exterior.every(o=>!o.visible),'old infinite terrain hides city background');
  }else{
    must(textures.length===0&&!state?.ready&&forest.length===0,'old art/map path allocated or rendered 185 scenery');
    must(!root.userData.forest185,'old path has 185 map metadata');
  }
  const allFunctional=[];scene.traverse(o=>{if(o.userData?.providesConcealment)allFunctional.push(o);});
  let functionalMeshes=0;const cosmeticTextures=new Set(textures.map(([,t])=>t));
  for(const item of allFunctional)item.traverse(o=>{if(!o.isMesh)return;functionalMeshes++;for(const m of Array.isArray(o.material)?o.material:[o.material])must(!cosmeticTextures.has(m.map),'functional grass reuses decorative ground material');});
  must(functionalMeshes>0,'functional brush disappeared');
  const lights=[];scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,name:o.name,intensity:o.intensity,colorLinear:o.color.toArray()});});
  const summary={passed:true,phase:options.phase,mapId:MAP.id,width:MAP.halfX*2,expanded,artEnabled:enabled,churchAll,authority:'actual local offline Match; cross-component/online catalog checked separately',lanes,navWalls:nav.arenaWalls160.length,
    forest:{meshes:forest.length,triangles:actualTriangles,roles,materials,metadata:root.userData.forest185||null},
    exposure:{toneMapping:renderer.toneMapping,toneMappingExposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace,outputEncoding:renderer.outputEncoding,lights},
    textures:textures.map(([name,t])=>({name,uuid:t.uuid,width:t.image.width,height:t.image.height,estimatedBaseRGBABytes:t.image.width*t.image.height*4})),
    background:enabled?{kind:'scene.background',uuid:scene.background.uuid,addedSceneMeshes:0,width:scene.background.image.width,height:scene.background.image.height}:null,
    water:{meshes:water.length,fields:fields.length,activeFields:activeFields.length,maskBuilds:typeof VERDANT_WATER184==='undefined'?0:VERDANT_WATER184.maskBuilds},functionalMeshes};
  const key='__LAYOUT_QA185';
  if(options.phase==='before'){
    must(!window[key],'old resource audit active');const listeners=[];
    for(const [kind,resources]of [['shared',shared],['owned',owned]])for(const resource of resources){const row={kind,resource,count:0};row.fn=()=>row.count++;resource.addEventListener('dispose',row.fn);listeners.push(row);}
    window[key]={map:snapshot(MAP),solids:JSON.stringify(SOLIDS),textures,listeners,background:scene.background,maskBuilds:summary.water.maskBuilds};
    summary.resourceAudit={shared:shared.size,owned:owned.size};
  }else if(options.phase==='after'){
    const prior=window[key];must(prior,'resource audit baseline missing');
    try{
      must(prior.map===snapshot(MAP)&&prior.solids===JSON.stringify(SOLIDS),'art rebuild mutated selected map/collision');
      must(prior.background===scene.background,'map rebuild replaced backdrop identity');
      must(prior.textures.every(([name,t])=>state.textures.get(name)===t),'185 texture identity changed');
      must(prior.listeners.filter(r=>r.kind==='shared').every(r=>r.count===0),'shared texture disposed');
      must(prior.listeners.filter(r=>r.kind==='owned').every(r=>r.count===1),'initial forest/water private resource not released exactly once');
      must(summary.water.maskBuilds===prior.maskBuilds,'same-map water mask rebuilt');
      summary.resourceRelease={passed:true,sharedDisposed:0,privateReleased:prior.listeners.filter(r=>r.kind==='owned').length,sameMapAndCollision:true};
    }finally{for(const r of prior.listeners)r.resource.removeEventListener('dispose',r.fn);delete window[key];}
  }
  return summary;
}

function exteriorSites185(){
  const half=MAP.halfX,nav=local23.nav,out=[];
  for(const [name,point,guess]of [['boundary-east',{x:half+2,z:0},{x:half-15,z:0}],['boundary-north',{x:0,z:-half-2},{x:0,z:-half+15}]]){
    const actor=nav.resolve(guess.x,guess.z),ally=nav.resolve(actor.x-3,actor.z+3);
    if(!nav.walkClear24(actor.x,actor.z)||!nav.walkClear24(ally.x,ally.z))throw Error('No valid boundary actor '+name);
    out.push({name,kind:'terrain',theme:'exterior',...point,actor,ally,source:{map:MAP.id,half,background:'real scene background',actorsInsideBoundary:true}});
  }
  return out;
}
module.exports={expression:(options={})=>'('+probeLayout185.toString()+')('+JSON.stringify(options)+')',sitesExpression:()=>'('+exteriorSites185.toString()+')()'};
