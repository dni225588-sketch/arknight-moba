'use strict';
// Independent checks inside the actual game bootstrap and WebGL renderer.
function probeCity187(options){
  const must=(ok,message)=>{if(!ok)throw Error('City187: '+message);};
  const enabled=!!(MAP.layout185&&MAP_ART184.isNew()&&CITY187.mode!=='off');
  const expectedMode=CHURCH186.mode==='off'?'off':options.expectedMode;
  must(CITY187.mode===expectedMode,'URL selector not respected');
  must(!!MOBILE_BOOT177===!!options.expectedMobile,'mobile branch differs');
  const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');must(root,'arena missing');
  const meshes=[];root.traverse(o=>{if(o.isMesh&&/^(City187|City188) \//.test(o.name))meshes.push(o);});
  const metadata=root.userData.city187||null;
  const shared=new Set([...CITY187.textures.values(),...CITY187.materials.values()]),owned=new Set();
  const result={passed:true,phase:options.phase,enabled,mode:CITY187.mode,mapId:MAP.id,
    metadata,boundary:root.userData.city187Boundary||null,surfaces:root.userData.city187Surfaces||null,paving:root.userData.paving188||null,
    board:root.userData.board188||null,jungle:root.userData.jungle188||null,grass:typeof grassReport188==='function'?grassReport188():null,
    meshes:[],textures:[],materials:[],nativeIdentity:{instances:0,uvComponents:0,indexEntries:0}};
  if(enabled){
    must(CITY187.ready&&!CITY187.error&&cityActive187(),'resource bootstrap failed');
    must(metadata&&metadata.decorativeOnly&&metadata.collisionChanged===false&&metadata.perFrameWork===false,'composition contract missing');
    must(meshes.length>0&&meshes.length<=8&&metadata.drawCalls===meshes.length,'actual static batch budget differs');
    must(CITY187.models.size>=10&&['church','latelan','unreal'].every(g=>[...CITY187.models.values()].some(m=>m.group===g)),'native source groups missing');
    let triangles=0;
    for(const mesh of meshes){
      const g=mesh.geometry;must(g?.isBufferGeometry&&mesh.userData.arkOwned,'private map geometry is unowned');
      must(Object.values(g.attributes).every(a=>a.array.every(Number.isFinite)),'nonfinite geometry');
      if(mesh.name!=='City187 / retained old boundary outside sample')must(mesh.castShadow===false,'new map art adds dynamic shadow passes');
      const count=(g.index?.count||g.attributes.position.count)/3;triangles+=count;owned.add(g);
      if(mesh.name==='City187 / boundary / stone')must(g.attributes.color?.count===g.attributes.position.count&&mesh.material.vertexColors===true,'stone slab joints lost their vertex colors');
      for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
        if(m.userData.heroShared179||m.userData.artShared180)shared.add(m);else owned.add(m);
      }
      result.meshes.push({name:mesh.name,triangles:count,vertices:g.attributes.position.count});
    }
    must(triangles===metadata.triangles,'triangle accounting differs from buffers');
    const boundary=result.boundary;must(boundary?.innerContourUnchanged&&boundary.collisionChanged===false,'wall moved authoritative boundary');
    must(boundary.widths.nominal===2.2&&boundary.widths.cap===2.4&&boundary.heights.wall===4.0&&boundary.heights.pier===4.8,'wall specifications changed');
    must(root.getObjectByName(boundary.oldRenderHidden)?.visible===false,'old boundary double rendered');
    const original=cityBoundaryClean187(arenaBoundaryPlan182(MAP.walls23,MAP.halfX,MAP.halfZ).ring.map(v=>({x:v.inner[0],z:v.inner[1]})));
    must(JSON.stringify(original)===JSON.stringify(boundary.innerContour),'real inner contour changed');
    must(boundary.closedSurfaces.some(s=>s.kind==='horizontal'&&s.upward===false)&&boundary.closedSurfaces.some(s=>s.kind==='vertical'),'closed support missing bottom or walls');
    // Validate the actual merged buffers against original source arrays, rather
    // than trusting source/UV flags in the composition report.
    for(const placement of boundary.instances){
      const model=CITY187.models.get(placement.id),mesh=meshes.find(m=>m.name==='City187 / boundary / '+placement.group);
      must(model&&mesh,'native boundary source/batch missing');
      const g=mesh.geometry,uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal,t=placement.transform,co=Math.cos(t.yaw),si=Math.sin(t.yaw),scaleY=t.scaleY??t.scale;
      must(placement.vertexCount===model.positions.length/3&&placement.indexCount===model.indices.length,'native topology resized');
      for(let k=0;k<model.uv.length;k++)must(Math.abs(uv.array[placement.vertexStart*2+k]-model.uv[k])<1e-6,'source UV differs');
      for(let k=0;k<model.indices.length;k++)must(g.index.getX(placement.indexStart+k)===placement.vertexStart+model.indices[k],'source index differs');
      for(let k=0;k<placement.vertexCount;k++){
        const x=model.positions[k*3]*t.scale,y=model.positions[k*3+1]*scaleY,z=model.positions[k*3+2]*t.scale,i=placement.vertexStart+k;
        must(Math.abs(p.getX(i)-(t.x+co*x-si*z))<4e-5&&Math.abs(p.getY(i)-t.y-y)<4e-5&&Math.abs(p.getZ(i)-(t.z+si*x+co*z))<4e-5,'native position differs');
        let nx=model.normals[k*3]/t.scale,ny=model.normals[k*3+1]/scaleY,nz=model.normals[k*3+2]/t.scale;const length=Math.hypot(nx,ny,nz)||1;nx/=length;ny/=length;nz/=length;
        must(Math.abs(n.getX(i)-(co*nx-si*nz))<1e-5&&Math.abs(n.getY(i)-ny)<1e-5&&Math.abs(n.getZ(i)-(si*nx+co*nz))<1e-5,'native inverse-scale normal differs');
      }
      result.nativeIdentity.instances++;result.nativeIdentity.uvComponents+=model.uv.length;result.nativeIdentity.indexEntries+=model.indices.length;
    }
    for(const [key,t]of CITY187.textures){
      must(t.userData.heroShared179&&t.userData.artShared180,'shared texture disposal protection missing');
      const limit=options.expectedMobile?1024:2048;must(t.image.width<=limit&&t.image.height<=limit,'texture resolution exceeds budget '+key);
      const size=key==='pavingAtlas'?(options.expectedMobile?1024:2048):key==='structuralStone'?(options.expectedMobile?256:512):key==='unrealD'?(options.expectedMobile?1024:2048):key.endsWith('D')?1024:(options.expectedMobile?512:1024);
      must(t.image.width===size&&t.image.height===size,'actual texture branch differs '+key);
      must(t.image.width>0&&t.image.height>0,'empty texture');
      result.textures.push({key,width:t.image.width,height:t.image.height,uuid:t.uuid});
    }
    for(const group of ['latelan','unreal']){
      const material=CITY187.material(group),source=CITY187.modelData.materials[group];
      must(material.map===CITY187.textures.get(group+'D')&&material.metalnessMap===CITY187.textures.get(group+'M'),'source material channels differ');
      must(!!material.normalMap===!!source.normalEnabled,'normal shader enabled incorrectly');
      if(group==='unreal')must(!material.normalMap,'inactive AG normal must not be treated as BC5');
      result.materials.push({group,normal:!!material.normalMap,normalEncoding:source.normalEncoding,emission:!!material.emissiveMap});shared.add(material);
    }
    must(result.surfaces&&result.surfaces.collisionChanged===false,'highground/lane audit missing');
    must(result.surfaces.additionalFloorDrawCalls===(result.paving?.drawCalls||0)&&result.surfaces.originalAtlasChanged===false,'native floor accounting differs or edits legacy atlas');
    must(result.surfaces.highgroundColumns==='restored-white-cylinders183','highground cylinder rollback missing');
    const cylinders=root.getObjectByName('白庭 / 高地白石圆柱');
    must(cylinders&&cylinders.children.some(m=>m.isInstancedMesh),'original highground cylinders missing');
    for(const mesh of cylinders.children.filter(m=>m.isInstancedMesh))for(let i=0;i<mesh.count;i++){
      const t=new THREE.Matrix4();mesh.getMatrixAt(i,t);must(t.elements.some((v,k)=>[0,1,2,4,5,6,8,9,10].includes(k)&&Math.abs(v)>1e-6),'original round pillar is still zero-scaled');
    }
    if(result.paving){
      must(result.paving.drawCalls<=2&&result.paving.tileCount>0,'native floor batch or grid is empty');
      for(const mesh of meshes.filter(m=>m.name.startsWith('City188 / original-UV'))){
        must(mesh.material.isMeshStandardMaterial&&mesh.material.vertexColors&&mesh.geometry.attributes.color,'floor lost original PBR channels or independent tint');
        must(mesh.material.map===CITY187.textures.get(mesh.name.includes('unreal')?'unrealD':'latelanD'),'floor replaced source texture with global atlas');
        must(mesh.geometry.boundingBox.min.y>=.028&&mesh.geometry.boundingBox.max.y<=.053,'floor penetrates the original layer or floats above it: '+mesh.name+' '+mesh.geometry.boundingBox.min.y+'..'+mesh.geometry.boundingBox.max.y);
      }
    }
    if(typeof cityJungleMode188==='function'&&cityJungleMode188()!=='off'){
      const jungle=result.jungle,mesh=root.getObjectByName('City188 / white jungle coping and carved height nodes');
      must(jungle?.drawCalls===1&&jungle.walls.length===46&&jungle.ornaments.length===42,'white jungle coping or height nodes are incomplete');
      must(jungle.collisionChanged===false&&jungle.originalChurchGeometryChanged===false&&jungle.newTextureCount===0,'jungle art changes source geometry, map or texture budget');
      must(mesh?.material?.userData.jungle188?.compiled&&mesh.material.map===CITY187.textures.get('unrealD'),'actual white jungle shader failed or replaced native stone detail');
      must(mesh.geometry.boundingBox.max.y>5&&jungle.ornaments.every(p=>p.minimumClearance>=.15-1e-6),'jungle nodes lost height variation or protected clearance');
    }
    for(const placement of result.surfaces.placements){
      const model=CITY187.models.get(placement.modelId),mesh=meshes.find(m=>m.name==='City187 / native '+placement.group+' court and lane architecture');
      must(model&&mesh&&placement.minimumClearance>=.15-1e-6,'native court/lane module is missing or crosses its protected margin');
      const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,t=placement.transform,co=Math.cos(t.yaw),si=Math.sin(t.yaw);
      must(placement.vertexCount===model.positions.length/3&&placement.indexCount===model.indices.length,'native decoration topology resized');
      for(let k=0;k<model.uv.length;k++)must(Math.abs(uv.array[placement.vertexStart*2+k]-model.uv[k])<1e-6,'decoration source UV differs');
      for(let k=0;k<model.indices.length;k++)must(g.index.getX(placement.indexStart+k)===placement.vertexStart+model.indices[k],'decoration source index differs');
      for(let k=0;k<placement.vertexCount;k++){
        const x=model.positions[k*3]*t.sx,y=model.positions[k*3+1]*t.sy,z=model.positions[k*3+2]*t.sz,i=placement.vertexStart+k;
        must(Math.abs(p.getX(i)-(t.x+co*x-si*z))<4e-5&&Math.abs(p.getY(i)-t.y-y)<4e-5&&Math.abs(p.getZ(i)-(t.z+si*x+co*z))<4e-5,'native decoration position differs');
      }
      result.nativeIdentity.instances++;result.nativeIdentity.uvComponents+=model.uv.length;result.nativeIdentity.indexEntries+=model.indices.length;
    }
    const count=MAP.brushes.length;must(count===39,'functional brush catalog changed');
    if(typeof cityBoardActive188==='function'&&cityBoardActive188()){
      const board=result.board,floor=root.getObjectByName('Arena / hand-painted ground');
      must(board?.newDrawCalls===0&&board.collisionChanged===false,'board edging missing or changes functional map');
      must(JSON.stringify(board.closedContour)===JSON.stringify(cityBoardContour188(root).points),'floor does not use the complete wall support');
      must(floor.geometry.userData.board188Floor&&floor.geometry.index.count/3===board.exactMainFloorGeometry.triangles,'actual floor is still rectangular');
      must(root.getObjectByName(board.hiddenRectangularFascia)?.visible===false,'rectangular exterior fascia still visible');
      const terraces=[];root.traverse(o=>{if(o.name==='Arena180 / exterior maintenance terrace')terraces.push(o);});
      must(terraces.length===2&&terraces.every(o=>!o.visible),'old exterior maintenance terraces are still floating outside the wall');
      must(CITY_BOARD188.enabled.value===1&&CITY_BOARD188.texture===CITY187.textures.get('boardKeep188'),'board shader mask is disabled or duplicated');
      must(FOG.mesh?.material?.userData.board188Clip?.compiled,'real scene fog shader does not respect the wall edge');
      // Multiple disconnected river meshes share a name but have distinct
      // material instances. Off-camera meshes have not necessarily compiled;
      // render every actual clipped mesh once rather than checking only the
      // first same-named object returned by getObjectByName(). Restore all
      // flags afterwards so the diagnostic does not alter the gameplay view.
      const names=new Set(board.clippedMeshes),clipped=[];
      root.traverse(o=>{if(o.isMesh&&o.userData.board188Clip&&names.has(o.name))clipped.push(o);});
      must(clipped.length===board.clippedMeshes.length,'board clipped mesh inventory differs');
      const previous=clipped.map(o=>({o,visible:o.visible,frustumCulled:o.frustumCulled}));
      try{
        for(const {o} of previous){o.visible=true;o.frustumCulled=false;}
        renderer.render(scene,camera);
        for(const mesh of clipped)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])must(m.userData.board188Clip?.compiled,'actual floor shader did not compile with edging: '+mesh.name);
      }finally{for(const row of previous){row.o.visible=row.visible;row.o.frustumCulled=row.frustumCulled;}}
      owned.add(floor.geometry);
    }
  }else{
    must(meshes.length===0&&!metadata&&!CITY187.ready&&CITY187.textures.size===0,'legacy/disabled path allocated city art');
  }
  if(result.grass?.active){
    const grass=result.grass,active=GRASS188.active;
    must(grass.emptyBrushes===0&&grass.perBrush.length===39,'a functional brush has no visible leaves');
    must(grass.drawCalls===2&&grass.visibilityChanged===false&&grass.collisionChanged===false,'grass changed draw budget or functional region');
    // Compare the active GPU instances against the plan for the actual map;
    // 188 and denser 199 profiles both remain valid. Bounds against the
    // separately counted 178 baseline catch excessive density or regressions
    // without assuming this particular map always contains 702/808 clumps.
    const dense=grass.heightFactor===1.25,legacy=grass.heightFactor===1.15;
    const plan=grassPlan188(!!options.expectedMobile),ratio=grass.clumps/Math.max(1,plan.baseline);
    const minRatio=dense?(options.expectedMobile?1.5:1.8):(options.expectedMobile?1.2:1.35);
    must((dense||legacy)&&grass.clumps===plan.spots.length&&grass.baselineClumps===plan.baseline&&ratio>=minRatio&&ratio<=2.3&&active.mesh.count===grass.clumps*2&&grass.triangles===grass.clumps*4&&grass.perBrush.reduce((sum,b)=>sum+b.clumps,0)===grass.clumps,'actual grass plan, geometry or reviewed density budget differs');
    must(grass.alphaTest===.16&&!active.mesh.frustumCulled,'grass leaf silhouette or safe instanced culling differs');
    for(const k of ['texture','geometry','material','floorMaterial'])shared.add(GRASS188.shared[k]);
    if(GRASS188.floor)shared.add(GRASS188.floor.geometry);
    owned.add(active.mesh);
  }
  const snapshot=()=>JSON.stringify({map:MAP,solids:SOLIDS});
  if(options.phase==='before'){
    must(!window.__CITY_QA187,'lifetime audit already active');const listeners=[];
    for(const [kind,set]of [['shared',shared],['owned',owned]])for(const resource of set){const entry={kind,resource,count:0};entry.fn=()=>entry.count++;resource.addEventListener('dispose',entry.fn);listeners.push(entry);}
    window.__CITY_QA187={listeners,snapshot:snapshot(),textures:[...CITY187.textures.entries()],materials:[...CITY187.materials.entries()]};
    result.resourceAudit={shared:shared.size,owned:owned.size};
  }else{
    const before=window.__CITY_QA187;must(before,'lifetime baseline missing');
    try{
      must(before.snapshot===snapshot(),'map or collision changed during rebuild');
      must(before.textures.every(([k,t])=>CITY187.textures.get(k)===t)&&before.materials.every(([k,m])=>CITY187.materials.get(k)===m),'shared resource identity changed');
      must(before.listeners.filter(e=>e.kind==='shared').every(e=>e.count===0),'shared resource disposed');
      must(before.listeners.filter(e=>e.kind==='owned').every(e=>e.count===1),'old geometry not released exactly once');
      result.resourceRelease={passed:true,sharedDisposed:0,privateReleased:before.listeners.filter(e=>e.kind==='owned').length,sameMapAndCollision:true};
    }finally{for(const e of before.listeners)e.resource.removeEventListener('dispose',e.fn);delete window.__CITY_QA187;}
  }
  return result;
}
function cityExtraSites187(){
  const nav=local23.nav,inner=arenaBoundaryPlan182(MAP.walls23,MAP.halfX,MAP.halfZ).ring.map(v=>({x:v.inner[0],z:v.inner[1]}));
  const out=[];
  for(const [name,x,z]of [['boundary-corner',130,-110],['boundary-front',136,-30],['core-a-gates',-99,-99],['core-e-gates',101,99]]){
    const centre=worldToScreen(x,0,z),candidates=[];
    for(let dx=-24;dx<=24;dx+=2)for(let dz=-24;dz<=24;dz+=2){
      const q=nav.resolve(x+dx,z+dz);
      if(!nav.walkClear24(q.x,q.z)||MAP.brushes.some(b=>b.points28&&Arena160.inside(q,b.points28)))continue;
      if(candidates.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<.5))continue;
      let distance=Infinity;for(let i=0;i<inner.length;i++)distance=Math.min(distance,Arena160.segment(q,inner[i],inner[(i+1)%inner.length]));
      candidates.push({...q,distance});
    }
    const score=(p,side)=>{const s=worldToScreen(p.x,0,p.z);return Math.hypot(s.x-centre.x-side*100,s.y-centre.y-100)+(name.startsWith('boundary')?Math.abs(p.distance-3)*18:0);};
    candidates.sort((a,b)=>score(a,1)-score(b,1));const actor=candidates[0];
    const ally=candidates.filter(p=>Math.hypot(p.x-actor.x,p.z-actor.z)>4).sort((a,b)=>score(a,-1)-score(b,-1))[0];
    if(!actor||!ally)throw Error('No clear, non-brush actors for '+name);
    out.push({name,kind:'terrain',theme:'exterior',x,z,...(name.endsWith('-gates')?{gateOverview:true,normalZoom:.85,closeZoom:1.1}:{}),actor:{x:actor.x,z:actor.z},ally:{x:ally.x,z:ally.z},
      source:{actualNavigation:true,actorsOutsideBrush:true,boundaryDistance:actor.distance}});
  }
  return out;
}
module.exports={expression:options=>'('+probeCity187.toString()+')('+JSON.stringify(options)+')',sitesExpression:()=>'('+cityExtraSites187.toString()+')()'};
