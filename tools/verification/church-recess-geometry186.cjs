'use strict';
// Shared numerical geometry audit for CPU fixtures and actual WebGL buffers.
function measureChurchRecess186(THREE,position,index,record,recess){
  const area=poly=>{
    if(poly.length<3)return 0;
    const a=poly[0];let sum=0;
    for(let i=1;i<poly.length-1;i++)sum+=(poly[i].x-a.x)*(poly[i+1].z-a.z)-(poly[i].z-a.z)*(poly[i+1].x-a.x);
    return Math.abs(sum)/2;
  };
  const clip=(poly,rect=recess)=>{
    for(const [axis,value,positive]of [['x',rect.x0,true],['x',rect.x1,false],['z',rect.z0,true],['z',rect.z1,false]]){
      const out=[];
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],da=a[axis]-value,db=b[axis]-value,ia=positive?da>=0:da<=0,ib=positive?db>=0:db<=0;
        if(ia)out.push(a);
        if(ia!==ib){const t=da/(da-db);out.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}
      }
      poly=out;
    }
    return poly;
  };
  let expectedFloorArea=0,actualFloorArea=0,roofOverlapArea=0,maxRoofTriangleOverlap=0,roofTriangleCount=0,maxAbsX=0,maxAbsZ=0;const roofPolygons=[];
  for(const ids of THREE.ShapeUtils.triangulateShape(record.solidBodyPoints.map(p=>new THREE.Vector2(p.x,p.z)),[]))expectedFloorArea+=area(clip(ids.map(i=>record.solidBodyPoints[i])));
  for(let j=record.bodyIndexStart;j<record.bodyIndexStart+record.bodyIndexCount;j+=3){
    const ids=[index.getX(j),index.getX(j+1),index.getX(j+2)],poly=ids.map(i=>({x:position.getX(i),z:position.getZ(i)}));
    for(const p of poly){maxAbsX=Math.max(maxAbsX,Math.abs(p.x));maxAbsZ=Math.max(maxAbsZ,Math.abs(p.z));}
    if(ids.every(i=>Math.abs(position.getY(i)-record.solidBodyHeight)<1e-5)){
      const overlap=area(clip(poly));roofOverlapArea+=overlap;maxRoofTriangleOverlap=Math.max(maxRoofTriangleOverlap,overlap);roofTriangleCount++;
      roofPolygons.push(poly);
    }
    if(ids.every(i=>Math.abs(position.getY(i)-recess.h)<1e-5))actualFloorArea+=area(clip(poly));
  }
  // Float32 round-to-nearest shifts each X/Z boundary by at most half one ULP.
  // The clipped roof can therefore enter only a boundary strip around the
  // exact recess: 2*(width*epsZ + depth*epsX) + four corner rectangles.
  const halfULP=max=>max?Math.max(2**-150,2**(Math.floor(Math.log2(max))-24)):2**-150;
  const epsX=halfULP(Math.max(maxAbsX,Math.abs(recess.x0),Math.abs(recess.x1))),epsZ=halfULP(Math.max(maxAbsZ,Math.abs(recess.z0),Math.abs(recess.z1)));
  const width=recess.x1-recess.x0,depth=recess.z1-recess.z0;
  const float32BoundaryAreaBound=2*(width*epsZ+depth*epsX)+4*epsX*epsZ;
  const floatingPointArithmeticBudget=1e-10;
  const inner={x0:recess.x0+epsX+1e-12,x1:recess.x1-epsX-1e-12,z0:recess.z0+epsZ+1e-12,z1:recess.z1-epsZ-1e-12};
  const roofInteriorOverlapArea=roofPolygons.reduce((sum,poly)=>sum+area(clip(poly,inner)),0);
  return{expectedFloorArea,actualFloorArea,roofOverlapArea,maxRoofTriangleOverlap,roofTriangleCount,
    float32HalfULP:{x:epsX,z:epsZ},float32BoundaryAreaBound,floatingPointArithmeticBudget,
    roofInteriorOverlapArea,
    roofAreaTolerance:float32BoundaryAreaBound+floatingPointArithmeticBudget,
    relativeRoofOverlap:roofOverlapArea/expectedFloorArea};
}
module.exports={measureChurchRecess186};
