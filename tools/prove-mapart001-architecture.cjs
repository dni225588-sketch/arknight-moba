'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const art=require('../art-source/mapart001/landmarks.cjs');
const root=path.resolve(__dirname,'..'),[fixturePath,candidatePath,outputPath]=process.argv.slice(2).map(p=>path.resolve(root,p));
assert(fixturePath&&candidatePath&&outputPath&&!fs.existsSync(outputPath));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const fixture=JSON.parse(fs.readFileSync(fixturePath)),meta=JSON.parse(fs.readFileSync(candidatePath));
const game=path.resolve(root,meta.game),runtimeFile=path.join(game,'assets',meta.runtime),runtime=fs.readFileSync(runtimeFile,'utf8');
const map=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).maps17['sanctuary-forest-185'].map;
assert.equal(hash(runtime),meta.runtimeSHA256);assert.equal(art.transform(art.strip(runtime)),runtime);
assert.equal(hash(JSON.stringify(map)),meta.mapSHA256);assert.equal(hash(JSON.stringify(map.solids23)),meta.solidsSHA256);
const mesh=art.shapeSanctuaryWalls001(map,fixture,fixture,fixture.placements,fixture.models.find(m=>m.id==='S_Outworld_WallB_18'));
assert(mesh.position.every(Number.isFinite)&&mesh.color.every(Number.isFinite)&&mesh.index.every(i=>Number.isInteger(i)&&i>=0&&i<mesh.position.length/3));
const pointInside=(x,z,poly)=>{let winding=0;for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z);
  if(a.z<=z&&b.z>z&&cross>0)winding++;else if(a.z>z&&b.z<=z&&cross<0)winding--;
}return !!winding;};
const edgeDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);};
const polyDist=(x,z,poly)=>Math.min(...poly.map((p,i)=>edgeDistance(x,z,p,poly[(i+1)%poly.length])));
const requested=new Set(mesh.report.walls.map(w=>w.id)),walls=map.walls23.filter(w=>requested.has(w.id)).map(w=>({poly:w.points,
  xmin:Math.min(...w.points.map(p=>p.x)),xmax:Math.max(...w.points.map(p=>p.x)),zmin:Math.min(...w.points.map(p=>p.z)),zmax:Math.max(...w.points.map(p=>p.z))}));
const seen=new Set();let minWall=Infinity;
for(let i=0;i<mesh.position.length;i+=3){const x=mesh.position[i],z=mesh.position[i+2],key=x+','+z;if(seen.has(key))continue;seen.add(key);
  const wall=walls.find(w=>x>=w.xmin&&x<=w.xmax&&z>=w.zmin&&z<=w.zmax&&pointInside(x,z,w.poly));assert(wall,'Decorative vertex left wall');
  minWall=Math.min(minWall,polyDist(x,z,wall.poly));
}
const units=mesh.report.monuments.map(o=>{
  const poly=map.walls23.find(w=>w.id===o.wall).points,portal=map.pitWidenAgain163.find(p=>p.wall===o.wall).anchorsAfter;
  let toWall=Infinity,toBrush=Infinity,toEntrance=Infinity,projectedInside=Infinity,maxHeight=-Infinity;
  for(let i=o.vertexStart*3;i<(o.vertexStart+o.vertexCount)*3;i+=3){
    const x=mesh.position[i],y=mesh.position[i+1],z=mesh.position[i+2];
    const projectedX=x+(y-o.floor)*227.4923321639287/225.04941414413128;
    assert(pointInside(projectedX,z,poly),'Projected ornament crosses the wall at roof height in the measured camera');
    projectedInside=Math.min(projectedInside,polyDist(projectedX,z,poly));toWall=Math.min(toWall,polyDist(x,z,poly));maxHeight=Math.max(maxHeight,y);
    toEntrance=Math.min(toEntrance,edgeDistance(x,z,portal[0],portal[1]));for(const b of map.brushes){assert(!pointInside(x,z,b.points28));toBrush=Math.min(toBrush,polyDist(x,z,b.points28));}
  }
  return {...o,minWall:toWall,minBrush:toBrush,minEntrance:toEntrance,cameraRoofClearance:projectedInside,maxHeight};
});
assert.equal(units.length,2);
const result={passed:true,kind:'Static geometry calculation from recorded b1 native wall/coping placements, using actual candidate map and maintained wall transform',
  runtimeSHA256:meta.runtimeSHA256,mapSHA256:meta.mapSHA256,solidsSHA256:meta.solidsSHA256,fixtureRuntimeSHA256:fixture.runtime,
  fixtureSHA256:hash(fs.readFileSync(fixturePath)),toolSHA256:hash(fs.readFileSync(__filename)),moduleSHA256:hash(fs.readFileSync(require.resolve('../art-source/mapart001/landmarks.cjs'))),
  wallCount:mesh.report.walls.length,bays:mesh.report.bays,buttresses:mesh.report.buttresses,rejected:mesh.report.rejected,
  triangles:mesh.report.triangles,vertices:mesh.position.length/3,distinctXZ:seen.size,minWall,units,
  limit:'Point/shape validation is not visual or performance acceptance. Occlusion test projects to wall-top height only, at the measured PC camera.'};
fs.writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
