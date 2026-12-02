'use strict';
const assert = require('node:assert/strict');

function mapArt001PartitionToe(outer, inner, foundation, batch) {
  const triangulate = ring => THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(p.x,p.z)),[]).map(ids=>ids.map(i=>ring[i]));
  const cuts = triangulate(inner).map(triangle=>({triangle,bounds:cityBox188(triangle)}));
  const points=[], colors=[], indices=[], vertices=new Map();
  const nearest=(point,ring)=>{
    let distance=Infinity;
    for(let index=0;index<ring.length;index++)distance=Math.min(distance,Arena160.segment(point,ring[index],ring[(index+1)%ring.length]));
    return distance;
  };
  const indexFor=point=>{
    const key=Math.round(point.x*1e7)+','+Math.round(point.z*1e7);
    if(vertices.has(key))return vertices.get(key);
    const id=points.length/3, outerDistance=nearest(point,outer), innerDistance=nearest(point,inner);
    const inside=Arena160.inside(point,inner)||innerDistance<1e-6;
    const amount=Math.min(1,outerDistance/.26)*(inside?1:outerDistance/(outerDistance+innerDistance||1));
    points.push(point.x,.043+(foundation-.043)*amount,point.z);
    colors.push(.32+.08*amount,.35+.03*amount,.30+.01*amount,.10+.88*amount);
    vertices.set(key,id);return id;
  };
  let area=0, capArea=0;
  const emit=(polygon,cap)=>{
    if(polygon.length<3)return;
    const polygonArea=Math.abs(cityArea188(polygon));
    if(polygonArea<1e-8)return;
    area+=polygonArea;if(cap)capArea+=polygonArea;
    for(let index=1;index+1<polygon.length;index++){
      const tri=[polygon[0],polygon[index],polygon[index+1]],signed=cityArea188(tri);
      if(Math.abs(signed)<1e-8)continue;
      const center={x:(tri[0].x+tri[1].x+tri[2].x)/3,z:(tri[0].z+tri[1].z+tri[2].z)/3};
      // A cap touching both banks can have all three corner heights at grade.
      // This interior sample gives it a real shoulder while shared edges stay watertight.
      const ids=tri.map(indexFor);
      const levels=ids.map(id=>points[id*3+1]);
      if(polygonArea<.40 || Math.min(...levels)>.29 || Math.max(...levels)-Math.min(...levels)>.14){
        if(signed>0)indices.push(ids[0],ids[2],ids[1]);else indices.push(...ids);
        continue;
      }
      const middle=indexFor(center);
      if(Math.abs(points[middle*3+1]-(levels[0]+levels[1]+levels[2])/3)<.040) {
        if(signed>0)indices.push(ids[0],ids[2],ids[1]);else indices.push(...ids);
        continue;
      }
      for(let side=0;side<3;side++){
        const left=ids[side],right=ids[(side+1)%3];
        if(signed>0)indices.push(left,middle,right);else indices.push(left,right,middle);
      }
    }
  };
  const sourceTris=triangulate(outer);
  for(const triangle of sourceTris) {
    let parts=[triangle]; const bounds=cityBox188(triangle);
    for(const cut of cuts) {
      if(!parts.length)break;
      if(!cityBoxesMeet188(bounds,cut.bounds))continue;
      const next=[];
      for(const part of parts){
        if(!cityBoxesMeet188(cityBox188(part),cut.bounds)){next.push(part);continue}
        const overlap=cityClipConvex188(part,cut.triangle);
        if(overlap.length<3||Math.abs(cityArea188(overlap))<1e-8){next.push(part);continue}
        emit(overlap,true);
        next.push(...citySubtractConvex188(part,cut.triangle));
      }
      parts=next;
    }
    parts.forEach(part=>emit(part,false));
  }
  const expected = Math.abs(cityArea188(outer));
  if(!indices.length||Math.abs(area-expected)>Math.max(.002,expected*.00001))return {applied:false,reason:'partition-area-mismatch',expected,actual:area};
  const start=batch.positions.length/3;
  for(const value of points)batch.positions.push(value);
  for(const value of colors)batch.colors.push(value);
  for(const value of indices)batch.indices.push(start+value);
  let widest=0;
  for(let index=0;index<outer.length;index++){
    const a=outer[index],b=outer[(index+1)%outer.length],count=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.22);
    for(let step=0;step<count;step++)widest=Math.max(widest,nearest({x:a.x+(b.x-a.x)*step/count,z:a.z+(b.z-a.z)*step/count},inner));
  }
  return {applied:true,partitioned:true,originalContactPoints:outer.length,crestPoints:inner.length,triangles:indices.length/3,
    projectedArea:area,sourceArea:expected,capArea,maxSampledCrestSetback:widest,crestSetbackUpperBound:widest+.11,outerContactDeviation:0};
}

const oldFoot = "const wallFoot001 = MAP.id === 'sanctuary-forest-185' && !!MAP.layout185 ? mapArt001BuildToe(ps, edge, foundation, wallToes001) : null;";
const oldCells = 'for (const cell of forestCells185(wallFoot001?.applied ? edge : ps, 2.4, 2.4, seed)) {';
function rewrite(text, undo){
  const anchor='function mapArt001AttachToe(root, batch) {';
  const pairs=[[anchor,mapArt001PartitionToe.toString()+'\n'+anchor],[oldFoot,oldFoot.replace('const wallFoot001','let wallFoot001')+'\n    if (wallFoot001 && !wallFoot001.applied) wallFoot001 = mapArt001PartitionToe(ps,edge,foundation,wallToes001);'],[oldCells,oldCells.replace('of forestCells185','of wallFoot001?.partitioned ? [] : forestCells185')]];
  if(undo)pairs.reverse();
  for(const pair of pairs){const [before,after]=undo?pair.reverse():pair;assert.equal(text.split(before).length,2,'Unique wall partition anchor required');text=text.replace(before,()=>after)}
  return text;
}
module.exports={transform:text=>rewrite(text,false),strip:text=>rewrite(text,true)};
