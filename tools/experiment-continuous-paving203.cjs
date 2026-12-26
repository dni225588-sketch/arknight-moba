'use strict';
// Isolated renderer experiment. Uses analytical 12-WU lane ribbons rather than
// raster-extracted road polygons, and retires only the superseded floor layers.
const assert=require('assert/strict'),base=require(process.env.ARCHITECTURE203_COMBINED==='1'?'./architecture203-runtime-base.cjs':'./experiment-highground-footing-all.cjs');
function patchRuntime(source){
 source=base.patchRuntime(source);
 const start="  for (const surface of (map.surfaces28 || []).filter(s => s.kind === 'road')) {";
 const end='  for (const r of regions) r.box = cityBox188(r.points);';
 const a=source.indexOf(start),b=source.indexOf(end,a);assert(a>0&&b>a);
 source=source.slice(0,a)+`  for(const lane of map.lanes){
    const domains=cityLaneDomains187(lane,map.halfX,map.laneW);
    for(const segment of domains.segments){
      if(segment.corridor.length<3)continue;
      for(const sample of samples){
        let pieces=[cityClipConvex188(segment.corridor,sample.points)].filter(p=>p.length>=3&&Math.abs(cityArea188(p))>1e-8);
        for(const base of baseTriangles)pieces=pieces.flatMap(p=>citySubtractConvex188(p,base.points));
        for(const points of pieces)regions.push({points,kind:'road',sample:sample.id,surfaceId:'continuous-'+lane.id,lane:lane.id,yaw:segment.yaw,origin:segment.a,station:segment.station,segment:segment.index});
      }
    }
  }
`+source.slice(b);
 const baseTri='for (const triangle of triangulate(surface.points)) {';
 assert.equal(source.split(baseTri).length,2);
 source=source.replace(baseTri,'for (const triangle of triangulate(churchBoundary186(surface.points,surface.points))) {');
 // The native floor and its macro ink share the same smoothed base contour.
 // This is a renderer-only derived contour; MAP classification stays original.
 source=source.replaceAll('path(surface.points)','path(churchBoundary186(surface.points,surface.points))');
 const substitutions=[
 ["let previousFloor = .026;","let previousFloor = .034;"],
 ["for(const s of MAP.surfaces28||[])if(s.kind!=='river')road.poly", "for(const s of MAP.surfaces28||[])if(false)road.poly"],
 ["const pavement=MAP.paving28;if(pavement?.enabled!==false)","const pavement={enabled:false};if(pavement?.enabled!==false)"],
 ["for(const q of m.surfaces28||[])poly(arenaOutline161(q.points)","for(const q of (m.surfaces28||[]).filter(s=>s.kind==='river'))poly(arenaOutline161(q.points)"],
 ["if(m.paving28?.enabled!==false){const p=m.paving28;for(const t of", "if(false){const p=m.paving28;for(const t of"]
 ];
 for(const [a,b]of substitutions){assert.equal(source.split(a).length,2,'anchor '+a);source=source.replace(a,b)}
 return source;
}
module.exports={patchRuntime};
