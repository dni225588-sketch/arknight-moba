'use strict';
// Real game fixture, with experiment patched in memory only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.join(__dirname,'test-city187-browser.cjs');let wrapper=fs.readFileSync(file,'utf8');
const needle="const runtimeFile=path.join(dir,'assets',runtime),runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const replacement="const runtimeFile=path.join(dir,'assets',runtime),runtimeOriginal=fs.readFileSync(runtimeFile,'utf8'),runtimeBytes=Buffer.from(require('D:/CodexBuild/ark-moba-sync197/art-source/sample202/architectural-node-experiment.cjs').patchRuntime(runtimeOriginal)),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const hook='const fixture=new Module(filename,module);';
const routeOld="if(u.origin!==origin){external.add(u.href);return route.abort();}";
const routeNew="if(u.origin!==origin){if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();}";
const routeOld2="external.add(u.href);return route.abort();});";
const routeNew2="if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();});";
const audit=`(()=>{
 const rec=CITY_JUNGLE188.lastReport?.architectureNode202;if(!rec||rec.placed===false)throw Error('Architecture node was not placed');
 const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium'),mesh=root?.getObjectByName('City188 / white jungle coping and carved height nodes');
 const orig=root?.getObjectByName('Church186 / sealed native stone terraces'),old=root?.userData.church186?.walls.find(w=>w.id===rec.wallId),wall=MAP.walls23.find(w=>w.id===rec.wallId);
 if(!mesh||!orig||!old||!wall)throw Error('Missing independent geometry audit sources');
 const g=mesh.geometry,base=new THREE.BoxGeometry(1,1,1),p=base.attributes.position,n=base.attributes.normal,idx=base.index,obj=new THREE.Object3D(),v=new THREE.Vector3(),nv=new THREE.Vector3(),nm=new THREE.Matrix3();
 const near=(a,b)=>Math.abs(a-b)<1e-4;let nextV=rec.vertexStart,nextI=rec.indexStart,minimum=Infinity;
 for(const c of rec.components){
  const native=c.kind==='native'?CITY187.models.get(c.modelId):null;if(c.kind!=='procedural'&&(!native||native.group!=='unreal'))throw Error('Missing native source model');
  const vertexCount=native?native.positions.length/3:p.count,indexCount=native?native.indices.length:idx.count;
  if(c.vertexStart!==nextV||c.indexStart!==nextI||c.vertexCount!==vertexCount||c.indexCount!==indexCount)throw Error('Component ledger has gap or wrong topology');
  obj.position.fromArray(c.position);obj.rotation.set(0,-c.yaw,c.rotation,'YXZ');obj.scale.fromArray(c.scale);obj.updateMatrix();nm.getNormalMatrix(obj.matrix);
  for(let i=0;i<vertexCount;i++){
   const px=native?native.positions[i*3]:p.getX(i),py=native?native.positions[i*3+1]:p.getY(i),pz=native?native.positions[i*3+2]:p.getZ(i);
   const nx=native?native.normals[i*3]:n.getX(i),ny=native?native.normals[i*3+1]:n.getY(i),nz=native?native.normals[i*3+2]:n.getZ(i);
   v.set(px,py,pz).applyMatrix4(obj.matrix);nv.set(nx,ny,nz).applyMatrix3(nm).normalize();const k=c.vertexStart+i,q={x:v.x,z:v.z},d=cityEdgeDistance187(q,wall.points);minimum=Math.min(minimum,d);
   if(!Arena160.inside(q,wall.points)||d<.15-1e-5)throw Error('Actual vertex escaped blocking polygon');
   if(!near(g.attributes.position.getX(k),v.x)||!near(g.attributes.position.getY(k),v.y)||!near(g.attributes.position.getZ(k),v.z))throw Error('Component transform mismatch');
   if(!near(g.attributes.normal.getX(k),nv.x)||!near(g.attributes.normal.getY(k),nv.y)||!near(g.attributes.normal.getZ(k),nv.z))throw Error('Component normal mismatch');
   const tv=Math.abs(ny)>.5?pz:py,uv=g.attributes.uv,expectU=native?native.uv[i*2]:.405+(px+.5)*.04,expectV=native?native.uv[i*2+1]:.64+(tv+.5)*.04;
   if(!near(uv.getX(k),expectU)||!near(uv.getY(k),expectV))throw Error('Component UV provenance mismatch');
   if(!near(g.attributes.color.getX(k),c.color[0])||!near(g.attributes.color.getY(k),c.color[1])||!near(g.attributes.color.getZ(k),c.color[2]))throw Error('Component tint mismatch');
  }
  for(let i=0;i<indexCount;i++)if(g.index.getX(c.indexStart+i)!==c.vertexStart+(native?native.indices[i]:idx.getX(i)))throw Error('Component index provenance mismatch');
  nextV+=c.vertexCount;nextI+=c.indexCount;
 }
 if(nextV!==rec.vertexStart+rec.vertexCount||nextI!==rec.indexStart+rec.indexCount||rec.parts!==rec.components.length)throw Error('Incomplete geometry ledger');
 const roof=orig.geometry,pp=roof.attributes.position,ii=roof.index,box=cityBox188(rec.rectangle),desired=Math.abs(cityArea188(rec.rectangle));let covered=0;
 for(let i=old.bodyIndexStart;i<old.bodyIndexStart+old.bodyIndexCount;i+=3){
  const ids=[ii.getX(i),ii.getX(i+1),ii.getX(i+2)];if(!ids.every(k=>Math.abs(pp.getY(k)-old.solidBodyHeight)<2e-5))continue;
  const poly=ids.map(k=>({x:pp.getX(k),z:pp.getZ(k)}));if(!cityBoxesMeet188(box,cityBox188(poly)))continue;
  const hit=cityClipConvex188(rec.rectangle,poly);if(hit.length>=3)covered+=Math.abs(cityArea188(hit));
 }
 if(Math.abs(covered-desired)>Math.max(1e-5,desired*1e-5))throw Error('Actual original roof does not cover the entire node footprint');
 base.dispose();return {passed:true,parts:rec.parts,vertices:rec.vertexCount,indices:rec.indexCount,minimumVertexClearance:minimum,roofArea:desired,coveredByOriginalRoof:covered,material:rec.materialSource};
})()`;
const sourcePatch=`assert.equal(source.split(${JSON.stringify(needle)}).length,2);source=source.replace(${JSON.stringify(needle)},${JSON.stringify(replacement)});
assert.equal(source.split(${JSON.stringify("+'&city187='+requestedCityArt")}).length,2);source=source.replace(${JSON.stringify("+'&city187='+requestedCityArt")},${JSON.stringify("+'&architectureSample=1&city187='+requestedCityArt")});
if(source.includes(${JSON.stringify(routeOld)}))source=source.replace(${JSON.stringify(routeOld)},${JSON.stringify(routeNew)});
if(source.includes(${JSON.stringify(routeOld2)}))source=source.replace(${JSON.stringify(routeOld2)},${JSON.stringify(routeNew2)});
source=source.replace('report.city187Before=await run(',${JSON.stringify('report.architectureNode202=await run("CITY_JUNGLE188.lastReport?.architectureNode202||null");'+(process.argv.includes('--legacy')?'if(report.architectureNode202)throw Error("Sample leaked into legacy map");':'report.nodeAudit202=await run('+JSON.stringify(audit)+');')+'report.city187Before=await run(')});
`;
assert.equal(wrapper.split(hook).length,2);wrapper=wrapper.replace(hook,sourcePatch+hook);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(wrapper,file);
