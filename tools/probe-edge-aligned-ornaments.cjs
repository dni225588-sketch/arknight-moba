'use strict';
// Browser-only: validate actual merged mesh attributes and native-source models.
function check(expectedCount){
 const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium'),j=root.userData.jungle188,mesh=root.getObjectByName('City188 / white jungle coping and carved height nodes'),g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv;
 if(j.ornaments.length!==expectedCount)throw Error('unexpected ornament count');let vertices=0,uvs=0,indices=0;
 for(const o of j.ornaments){const m=CITY187.models.get(o.modelId),t=o.transform;if(!m||o.vertexCount!==m.positions.length/3||o.indexCount!==m.indices.length)throw Error('missing original source geometry '+o.modelId);const co=Math.cos(t.yaw),si=Math.sin(t.yaw);
  for(let k=0;k<o.vertexCount;k++){const x=m.positions[k*3]*t.sx,y=m.positions[k*3+1]*t.sy,z=m.positions[k*3+2]*t.sz,i=o.vertexStart+k;if(Math.abs(p.getX(i)-(t.x+co*x-si*z))>4e-5||Math.abs(p.getY(i)-(t.y+y))>4e-5||Math.abs(p.getZ(i)-(t.z+si*x+co*z))>4e-5)throw Error('vertex differs '+o.wallId);vertices++;}
  for(let k=0;k<m.uv.length;k++){if(Math.abs(uv.array[o.vertexStart*2+k]-m.uv[k])>1e-6)throw Error('UV differs '+o.wallId);uvs++;}
  for(let k=0;k<m.indices.length;k++){if(g.index.getX(o.indexStart+k)!==o.vertexStart+m.indices[k])throw Error('index differs '+o.wallId);indices++;}
  const calc=cityProjection187(m,t);if(calc.length!==o.projection.length||calc.some((q,i)=>Math.hypot(q.x-o.projection[i].x,q.z-o.projection[i].z)>1e-7))throw Error('projection differs '+o.wallId);
 }
 return {passed:true,ornaments:j.ornaments.length,vertices,uvs,indices,nativeModels:[...new Set(j.ornaments.map(o=>o.modelId))],texture:mesh.material.map===CITY187.textures.get('unrealD')};
}
module.exports={expression:(count=44)=>`(${check.toString()})(${count})`};
