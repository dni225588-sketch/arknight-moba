'use strict';
// Isolation-only: fill a diagnosed gap in the actual native paving coverage.
// Previous experiments subtracted road polygons, which are wider than their
// rendered corridors and left small exposed triangles. Subtract the final
// convex native regions instead, so no patch is double-covered.
const assert=require('assert/strict');
const base=require('./experiment-highground-footing-all.cjs');
function patchRuntime(source){
 source=base.patchRuntime(source);
 const floorAnchor='let previousFloor = .026;';assert.equal(source.split(floorAnchor).length,2);
 // Existing soil transition is at y=.033. Original native grout (.029)
 // sat below it, causing old paving marks to bleed through fresh tile seams.
 source=source.replace(floorAnchor,'let previousFloor = .034;');
 const anchor='for (const r of regions) r.box = cityBox188(r.points);';
 assert.equal(source.split(anchor).length,2);
 const patches=[[{x:-52,z:-128},{x:-52,z:-125},{x:-58,z:-120},{x:-61,z:-119},{x:-58,z:-127}]];
 return source.replace(anchor,`
  const seamPatches203=${JSON.stringify(patches)};
  const seamReport203=[];
  for(const footprint of seamPatches203){
    const beforeArea=regions.reduce((n,r)=>n+Math.abs(cityArea188(r.points)),0);
    // Rebuild a single continuous grid across the seam. Clipping the existing
    // regions away prevents coplanar native floor overlap.
    const outside=regions.flatMap(r=>citySubtractConvex188(r.points,footprint).map(points=>({...r,points})));
    regions.splice(0,regions.length,...outside);
    const pieces=triangulate(footprint);let addedArea=0;
    for(const points of pieces){
      const area=Math.abs(cityArea188(points));if(area<1e-7)continue;
      addedArea+=area;
      regions.push({points,kind:'base',sample:'seam203',surfaceId:'native-seam203',lane:'base',yaw:Math.PI/4,origin:map.allyBase});
    }
    seamReport203.push({footprint,addedArea,pieces:pieces.length,beforeArea});
  }
  window.__NATIVE_SEAMS203=seamReport203;
  `+anchor);
}
module.exports={patchRuntime};
