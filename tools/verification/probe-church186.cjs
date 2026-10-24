'use strict';
// Invoked through the existing real-game eval hook. This file starts no browser.
// It proves source UV/index identity and resource lifetime, not visual approval.
function probeChurch186(options){
  const must=(ok,text)=>{if(!ok)throw Error('Church186: '+text);};
  const state=CHURCH186,mode=state.mode,expanded=!!MAP.layout185&&MAP_ART184.isNew();
  const enabled=expanded&&mode!=='off';
  if(options.expectedMode!==undefined)must(mode===options.expectedMode,'URL mode differs from runtime');
  must(['sample','all','off'].includes(mode)&&state.sampleOnly===(mode==='sample'),'invalid mode/sample selector');
  must(!!MOBILE_BOOT177===options.expectedMobile,'mobile resource branch differs');
  const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');must(root,'stadium root missing');
  const meshes=[],forests=[];root.traverse(o=>{if(!o.isMesh)return;if(o.userData?.church186)meshes.push(o);if(o.userData?.forest185)forests.push(o);});
  const meta=root.userData.church186||null,textures=[...state.textures.entries()];
  const shared=new Set(textures.map(([,t])=>t)),privateResources=new Set();
  const result={passed:true,phase:options.phase,mode,sampleOnly:state.sampleOnly,mapId:MAP.id,enabled,source:state.source,sourceValidation:{wholeCandidateLibraryPassed:options.validation.passed,installedOnly:true,unusedCandidateProblems:[]},meshes:[],metadata:meta,sourceIdentity:{uvComponents:0,indexEntries:0,normalComponents:0,modelIds:[]},materials:[],textures:[]};
  for(const mesh of meshes){
    const g=mesh.geometry;must(g?.isBufferGeometry,'native church mesh lost BufferGeometry');
    must(mesh.userData.arkOwned===true&&mesh.userData.church186.decorativeOnly===true&&mesh.userData.church186.collision===false&&mesh.userData.church186.grantsConcealment===false,'native buffer ownership/decorative contract changed');
    if(!g.userData.heroShared179&&!g.userData.churchShared186)privateResources.add(g);else shared.add(g);
    for(const attr of Object.values(g.attributes))must(attr.array.every(Number.isFinite),'nonfinite church vertex attribute');
    result.meshes.push({name:mesh.name,role:mesh.userData.church186.role,vertices:g.attributes.position.count,triangles:(g.index?.count||g.attributes.position.count)/3,userData:mesh.userData.church186});
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      if(m.userData.heroShared179||m.userData.churchShared186)shared.add(m);else privateResources.add(m);
      for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[key])shared.add(m[key]);
    }
  }
  if(enabled){
    must(state.ready&&!state.error&&state.modelData?.format==='native-church-modules186','native resources absent or failed');
    must(meshes.length>=1&&meshes.length<=4,'native church is absent or exceeds batch budget');
    must(meta?.nativeUV===true&&meta.originalNormals===true&&meta.collisionChanged===false,'native/collision metadata missing');
    must(Array.isArray(meta.instances)&&meta.instances.length>0&&Array.isArray(meta.walls)&&meta.walls.length>0,'no actual native instances/walls');
    const wallIds=meta.walls.map(w=>typeof w==='string'?w:w.id||w.wallId);
    must(new Set(wallIds).size===wallIds.length&&wallIds.every(id=>MAP.walls23.some(w=>w.id===id)),'invalid/duplicate selected wall IDs');
    if(mode==='sample')must(wallIds.length===2&&wallIds.includes('sr-wall-035')&&wallIds.includes('sr-wall-036'),'sample does not replace exactly 035 and 036');
    if(mode==='all')must(forests.length===0&&!root.userData.forest185,'old forest185 geometry remains in all mode');
    const native=meshes.filter(m=>m.userData.church186.role==='native');must(native.length===1,'expected one merged original native batch');
    const foundations=meshes.filter(m=>m.userData.church186.role==='foundation');must(foundations.length===1,'closed native stone body batch missing');
    result.solidBodies=[];result.preservedPads=[];result.padRecesses=[];
    const bodyGeo=foundations[0].geometry,bodyPos=bodyGeo.getAttribute('position');must(bodyGeo.index,'closed body geometry has no index');
    for(const wallRecord of meta.walls){
      const wall=MAP.walls23.find(w=>w.id===wallRecord.id),inside=p=>Arena160.inside(p,wall.points)||wall.points.some((a,k)=>Arena160.segment(p,a,wall.points[(k+1)%wall.points.length])<4e-5);
      must(wallRecord.closedFootprint===true&&wallRecord.solidBodyHeight>=3&&wallRecord.solidBodyHeight<=3.4,'church collision island remains an empty low terrace');
      must(Array.isArray(wallRecord.solidBodyPoints)&&wallRecord.solidBodyPoints.length>=3&&wallRecord.solidBodyPoints.every(inside),'solid body contour left selected collision island');
      const start=wallRecord.bodyIndexStart,count=wallRecord.bodyIndexCount;must(Number.isInteger(start)&&Number.isInteger(count)&&start>=0&&count>0&&count%3===0&&start+count<=bodyGeo.index.count,'solid body index range is invalid');
      for(let j=start;j<start+count;j+=3){
        const ids=[bodyGeo.index.getX(j),bodyGeo.index.getX(j+1),bodyGeo.index.getX(j+2)],center={x:ids.reduce((sum,i)=>sum+bodyPos.getX(i),0)/3,z:ids.reduce((sum,i)=>sum+bodyPos.getZ(i),0)/3};
        must(inside(center),'solid body triangle crossed into a walkable channel '+wall.id);
      }
      const cached=arenaWallHeight163.cache179?.get(wall),flip=cached?.flip||1;
      must(cached&&Array.isArray(wallRecord.preservedPads)&&Array.isArray(wallRecord.roofCutouts),'original facility support metadata missing');
      must(wallRecord.preservedPads.length===(cached.pads||[]).length,'original facility support count changed');
      for(let i=0;i<wallRecord.preservedPads.length;i++){
        const pad=wallRecord.preservedPads[i],original=cached.pads[i];
        must(pad.h===original.h&&pad.x===original.x*flip&&pad.z===original.z*flip&&pad.rx===original.rx&&pad.rz===original.rz,'original facility support coordinates/height changed '+wall.id);
        if(pad.h<wallRecord.solidBodyHeight)must(wallRecord.roofCutouts.some(r=>r.h===pad.h&&r.x0<pad.x-pad.rx&&r.x1>pad.x+pad.rx&&r.z0<pad.z-pad.rz&&r.z1>pad.z+pad.rz),'low original support has no clear roof recess '+wall.id);
        result.preservedPads.push({wallId:wall.id,x:pad.x,z:pad.z,h:pad.h,kind:pad.kind,sameOriginalSeat:true});
      }
      for(const recess of wallRecord.roofCutouts){
        const measured=measureChurchRecess186(THREE,bodyPos,bodyGeo.index,wallRecord,recess),detail=wall.id+' '+JSON.stringify(measured);
        must(measured.expectedFloorArea>1&&measured.roofOverlapArea<=measured.roofAreaTolerance&&measured.roofInteriorOverlapArea<=measured.floatingPointArithmeticBudget,'roof covers or loses low original facility '+detail);
        must(Math.abs(measured.actualFloorArea-measured.expectedFloorArea)<1e-3,'low facility recess floor has gaps/overlap '+detail);
        result.padRecesses.push({wallId:wall.id,h:recess.h,bounds:[recess.x0,recess.z0,recess.x1,recess.z1],...measured,originalHeightPreserved:true});
      }
      result.solidBodies.push({id:wall.id,height:wallRecord.solidBodyHeight,triangles:count/3,closedFootprint:true,containedTriangles:true});
    }
    const geo=native[0].geometry,pos=geo.getAttribute('position'),uv=geo.getAttribute('uv'),normal=geo.getAttribute('normal'),tangent=geo.getAttribute('tangent');
    must(uv?.count===pos.count&&normal?.count===pos.count&&tangent?.count===pos.count&&geo.index,'native UV/normals/tangents/index missing');
    const models=new Map(state.modelData.models.map(m=>[m.id,m])),validated=new Map(options.validation.models.map(m=>[m.id,m]));
    let vertexEnd=0,indexEnd=0;const modelIds=new Set();
    for(const item of meta.instances){
      const model=models.get(item.modelId),validation=validated.get(item.modelId);must(model&&validation,'instance source model absent '+item.modelId);
      must(validation.degenerateTriangles===0&&validation.facesAgainstVertexNormals===0,'installed source mesh failed topology validation '+item.modelId);
      must(wallIds.includes(item.wallId),'instance assigned outside selected walls');
      must(item.vertexStart===vertexEnd&&item.indexStart===indexEnd,'native merged buffer has gap/overlap');
      must(item.vertexCount===model.positions.length/3&&item.indexCount===model.indices.length,'native source geometry count changed');
      for(let i=0;i<model.uv.length;i++)must(Math.abs(uv.array[item.vertexStart*2+i]-model.uv[i])<1e-7,'native UV identity changed '+item.modelId+' '+i);
      for(let i=0;i<model.indices.length;i++)must(geo.index.array[item.indexStart+i]===item.vertexStart+model.indices[i],'native topology identity changed '+item.modelId+' '+i);
      const t=item.transform;must(t&&['x','y','z','yaw','sx','sy','sz'].every(k=>Number.isFinite(t[k]))&&t.sx>0&&t.sy>0&&t.sz>0,'invalid original instance transform');
      const co=Math.cos(t.yaw),si=Math.sin(t.yaw),wall=MAP.walls23.find(w=>w.id===item.wallId);
      for(let j=0;j<item.vertexCount;j++){
        const i=item.vertexStart+j,k=j*3,x=model.positions[k]*t.sx,y=model.positions[k+1]*t.sy,z=model.positions[k+2]*t.sz;
        must(Math.abs(pos.getX(i)-(t.x+co*x-si*z))<2e-5&&Math.abs(pos.getY(i)-(t.y+y))<2e-5&&Math.abs(pos.getZ(i)-(t.z+si*x+co*z))<2e-5,'original source positions differ after recorded transform');
        let nx=model.normals[k]/t.sx,ny=model.normals[k+1]/t.sy,nz=model.normals[k+2]/t.sz;const length=Math.hypot(nx,ny,nz)||1;nx/=length;ny/=length;nz/=length;
        must(Math.abs(normal.getX(i)-(co*nx-si*nz))<1e-6&&Math.abs(normal.getY(i)-ny)<1e-6&&Math.abs(normal.getZ(i)-(si*nx+co*nz))<1e-6,'authored original normal identity changed');
        must(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-4,'transformed native normal is not unit length');
        must(Math.abs(Math.hypot(tangent.getX(i),tangent.getY(i),tangent.getZ(i))-1)<1e-4,'native tangent is not unit length');
        must(Math.abs(tangent.getX(i)*normal.getX(i)+tangent.getY(i)*normal.getY(i)+tangent.getZ(i)*normal.getZ(i))<1e-4,'native tangent is not orthogonal to normal');
        if(model.tangents)must(tangent.getW(i)===model.tangents[j*4+3],'native tangent handedness changed');
        const p={x:pos.getX(i),z:pos.getZ(i)};
        must(Arena160.inside(p,wall.points)||wall.points.some((a,k)=>Arena160.segment(p,a,wall.points[(k+1)%wall.points.length])<3e-5),'native vertex enters walkable channel '+item.wallId);
      }
      result.sourceIdentity.uvComponents+=model.uv.length;result.sourceIdentity.indexEntries+=model.indices.length;result.sourceIdentity.normalComponents+=model.normals.length;
      modelIds.add(item.modelId);vertexEnd+=item.vertexCount;indexEnd+=item.indexCount;
    }
    must(vertexEnd===pos.count&&indexEnd===geo.index.count,'native merged geometry has unidentified/generated vertices');
    result.sourceIdentity.modelIds=[...modelIds];
    result.sourceValidation.installedPassed=true;
    result.sourceValidation.unusedCandidateProblems=options.validation.models.filter(m=>!modelIds.has(m.id)&&(m.degenerateTriangles||m.facesAgainstVertexNormals)).map(m=>({id:m.id,degenerateTriangles:m.degenerateTriangles,facesAgainstVertexNormals:m.facesAgainstVertexNormals}));
    const counted=result.meshes.reduce((sum,m)=>sum+m.triangles,0);
    must(meta.triangles===counted&&meta.drawCalls===meshes.length,'real geometry differs from church audit');
    must(textures.length===3&&new Set(textures.map(([,t])=>t)).size===3,'wrong native texture count');
    for(const [key,t,want]of [['albedo',state.albedo,MOBILE_BOOT177?1024:2048],['normal',state.normal,MOBILE_BOOT177?512:1024],['mask',state.mask,MOBILE_BOOT177?512:1024]]){
      must(t?.image?.width===want&&t.image.height===want,'native texture size wrong '+key);
      must(t.userData.heroShared179&&t.userData.artShared180&&t.userData.churchShared186,'native shared texture is unprotected '+key);
      must(t.wrapS===THREE.RepeatWrapping&&t.wrapT===THREE.RepeatWrapping,'original wrapping UV was clamped '+key);
      must(t.encoding===(key==='albedo'?THREE.sRGBEncoding:THREE.LinearEncoding),'wrong native texture color space '+key);
      result.textures.push({key,uuid:t.uuid,width:t.image.width,height:t.image.height,encoding:t.encoding,flipY:t.flipY,estimatedBaseRGBABytes:t.image.width*t.image.height*4});
    }
    const material=state.material();must(state.material()===material,'native material cache identity changed');
    must(material.map===state.albedo&&material.normalMap===state.normal&&material.roughnessMap===state.mask&&material.metalnessMap===state.mask,'native A/N/M mapping changed');
    must(material.userData.heroShared179&&material.userData.churchShared186,'cached native material can be prematurely disposed');
    must(material.userData.church186?.compiled&&material.userData.church186.normalEncoding==='BC5-RG-positive-Z','BC5 shader adaptation not compiled');
    const props=renderer.properties.get(material),program=props.currentProgram||props.programs?.values().next().value;
    const gl=renderer.getContext(),fragment=program?.fragmentShader?gl.getShaderSource(program.fragmentShader):'';
    must(fragment.includes('churchBC5Normal186')&&/churchBC5Normal186\s*\(\s*texture2D\s*\(\s*normalMap\s*,\s*vUv\s*\)\.rg\s*\)/.test(fragment),'compiled shader does not reconstruct native BC5 RG normal');
    must(/sqrt\s*\(\s*max\s*\(\s*0\.00001\s*,\s*1\.0\s*-\s*dot\s*\(xy\s*,\s*xy\)\s*\)\s*\)/.test(fragment),'compiled normal lacks positive Z reconstruction');
    must(/metalnessFactor\s*\*=\s*texture2D\s*\(metalnessMap\s*,\s*vUv\)\.r/.test(fragment)&&fragment.includes('1.0-churchMask186.a'),'compiled metallic/smoothness channels differ');
    must(material.customProgramCacheKey().includes('church186-native-BC5RG-metalR-smoothA'),'native shader hook cache key missing');
    shared.add(material);
    result.materials.push({name:material.name,mapUUID:material.map.uuid,normalUUID:material.normalMap.uuid,maskUUID:material.roughnessMap.uuid,metadata:material.userData.church186,compiledBC5:true,metallicR:true,smoothnessA:true,shaderCacheKey:material.customProgramCacheKey()});
  }else{
    must(!state.ready&&textures.length===0&&state.materials.size===0&&meshes.length===0&&!meta,'disabled/legacy path allocated church art');
  }
  const snapshot=()=>JSON.stringify({map:MAP,solids:SOLIDS});
  if(options.phase==='before'){
    must(!window.__CHURCH_QA186,'resource audit already active');const listeners=[];
    for(const [kind,set]of [['shared',shared],['private',privateResources]])for(const resource of set){const r={kind,resource,count:0};r.fn=()=>r.count++;resource.addEventListener('dispose',r.fn);listeners.push(r);}
    window.__CHURCH_QA186={listeners,snapshot:snapshot(),textures,materialEntries:[...state.materials.entries()]};
    result.resourceAudit={shared:shared.size,private:privateResources.size};
  }else if(options.phase==='after'){
    const before=window.__CHURCH_QA186;must(before,'resource audit baseline missing');
    try{
      must(before.snapshot===snapshot(),'native rebuild mutated map/collision');
      must(before.textures.every(([key,t])=>state.textures.get(key)===t),'native rebuild replaced shared texture identity');
      must(before.materialEntries.every(([key,m])=>state.materials.get(key)===m),'native rebuild replaced shared material identity');
      must(before.listeners.filter(r=>r.kind==='shared').every(r=>r.count===0),'native shared texture/material was disposed');
      must(before.listeners.filter(r=>r.kind==='private').every(r=>r.count===1),'native private geometry/material not released exactly once');
      result.resourceRelease={passed:true,sharedDisposed:0,privateReleased:before.listeners.filter(r=>r.kind==='private').length,sameMapAndCollision:true};
    }finally{for(const r of before.listeners)r.resource.removeEventListener('dispose',r.fn);delete window.__CHURCH_QA186;}
  }
  return result;
}

function churchSites186(){
  const nav=local23.nav,out=[];
  for(const id of ['sr-wall-026','sr-wall-035','sr-wall-036','sr-wall-064']){
    const w=MAP.walls23.find(w=>w.id===id);if(!w)throw Error('Church186 sample wall missing '+id);
    const xs=w.points.map(p=>p.x),zs=w.points.map(p=>p.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const record=mapDecor.getObjectByName('卡西米尔竞技场 / stadium')?.userData.church186?.walls.find(r=>r.id===id);
    const pad=['sr-wall-026','sr-wall-064'].includes(id)?record?.preservedPads?.find(p=>p.h<record.solidBodyHeight):null;
    const x=pad?.x??(minX+maxX)/2,z=pad?.z??(minZ+maxZ)/2,candidates=[];
    for(let r=1;r<=18;r+=1)for(let a=0;a<Math.PI*2;a+=Math.PI/18){const q=nav.resolve(x+Math.cos(a)*r,z+Math.sin(a)*r);if(nav.walkClear24(q.x,q.z)&&!candidates.some(p=>Math.hypot(q.x-p.x,q.z-p.z)<.5))candidates.push(q);}
    // Use actual orthographic projection deltas so the two real heroes sit in
    // the lower side margins, with space for their heads in normal/close views.
    // World-axis guesses can put actors above the frame for this map's view9.
    const center=worldToScreen(x,0,z),dx=cssW*.16,dy=cssH*.18;
    const score=(p,side)=>{const s=worldToScreen(p.x,0,p.z);return Math.hypot(s.x-center.x-side*dx,s.y-center.y-dy);};
    candidates.sort((a,b)=>score(a,1)-score(b,1));
    const actor=candidates[0],ally=candidates.filter(p=>Math.hypot(p.x-actor.x,p.z-actor.z)>=4)
      .sort((a,b)=>score(a,-1)-score(b,-1))[0];
    if(!actor||!ally)throw Error('Church186 no navigation-valid sample actors '+id);
    out.push({name:'wall'+id.slice(-3),kind:'terrain',theme:'original church modules',x,z,actor:{x:actor.x,z:actor.z},ally:{x:ally.x,z:ally.z},source:{wall:id,bounds:[minX,minZ,maxX,maxZ],preservedLowSeat:pad?{x:pad.x,z:pad.z,h:pad.h,kind:pad.kind}:null,method:pad?'actual original low facility seat; real Match Navigator actor sweep':'actual wall bounding box; real Match Navigator walkable actor sweep'}});
  }
  return out;
}

module.exports={
  expression(options={}){
    const fs=require('node:fs'),path=require('node:path'),validation=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../art-source/church186/native/native-validation.json'),'utf8'));
    const {measureChurchRecess186}=require('./church-recess-geometry186.cjs');
    return '(()=>{'+measureChurchRecess186.toString()+';return ('+probeChurch186.toString()+')('+JSON.stringify({...options,validation})+');})()';
  },
  sitesExpression:()=>'('+churchSites186.toString()+')()'
};
