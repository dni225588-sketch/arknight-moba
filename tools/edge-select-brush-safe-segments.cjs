'use strict';
// Offline greedy selection of independent candidate edges, with exact planar
// polygon/brush clipping after each added edge. No source map modification.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {area,intersectionArea,triangles,clip}=require('./audit-edge-area-differences.cjs');
const c=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json'));
const map=c.maps17['sanctuary-forest-185'].map,plan=JSON.parse(fs.readFileSync('reports/sanctuary/edge-safe-jungle-plan.json'));
const brush=JSON.parse(fs.readFileSync('reports/sanctuary/edge-brush-coverage.json'));
const affected=new Set(brush.largest.map(x=>x.wall));assert.equal(affected.size,9);
function triple(a,b,c){let s=0;for(const x of triangles(a))for(const y of triangles(b)){const xy=clip(x,y);if(xy.length<3||area(xy)<1e-10)continue;for(const z of triangles(c)){const xyz=clip(xy,z);if(xyz.length>=3)s+=area(xyz);}}return s;}
function overlapBounds(a,b){const bounds=p=>({x0:Math.min(...p.map(v=>v.x)),x1:Math.max(...p.map(v=>v.x)),z0:Math.min(...p.map(v=>v.z)),z1:Math.max(...p.map(v=>v.z))}),x=bounds(a),y=bounds(b);return x.x0<=y.x1&&x.x1>=y.x0&&x.z0<=y.z1&&x.z1>=y.z0;}
function reshape(p,ranges){const out=[];let cursor=0;for(const [start,end] of ranges){assert(start>=cursor&&end>start);out.push(...p.slice(cursor,start+1));const a=p[start],b=p[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,offsets=p.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2,h=.20;out.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end}out.push(...p.slice(cursor));return out;}
const report={schema:1,mapHash:plan.mapHash,walls:{},rejected:{},qualification:'Independent geometry, character radius, grass vision, screenshots and navigation tests remain mandatory.'};
for(const [id,row] of Object.entries(plan.walls)){
 if(!affected.has(id)){report.walls[id]=row;continue;}
 const old=map.walls23.find(w=>w.id===id).points,accepted=[],denied=[];
 const ranges=row.ranges.map(r=>[old.findIndex(v=>v.x===r.start[0]&&v.z===r.start[1]),old.findIndex(v=>v.x===r.end[0]&&v.z===r.end[1])]);assert(ranges.every(([a,b])=>a>=0&&b>a));
 for(const range of ranges){const test=[...accepted,range].sort((a,b)=>a[0]-b[0]),p=reshape(old,test);let changes=0;
  for(const b of map.brushes){const v=b.points28;if(!v?.length||(!overlapBounds(old,v)&&!overlapBounds(p,v)))continue;const a1=intersectionArea(old,v),a2=intersectionArea(p,v),both=triple(old,p,v);changes+=Math.max(0,a1-both)+Math.max(0,a2-both);}
  if(changes<=1e-6)accepted.push(range);else denied.push({range,brushDifference:changes});
 }
 if(accepted.length){const visualPoints=reshape(old,accepted);report.walls[id]={...row,ranges:accepted.map(([a,b])=>({start:[old[a].x,old[a].z],end:[old[b].x,old[b].z]})),visualPoints,visualVertices:visualPoints.length,brushSafePartial:true};}
 report.rejected[id]=denied;
}
report.totals={walls:Object.keys(report.walls).length,segments:Object.values(report.walls).reduce((n,w)=>n+w.ranges.length,0),brushAffectedAccepted:[...affected].filter(id=>report.walls[id]).length,rejectedSegments:Object.values(report.rejected).reduce((n,r)=>n+r.length,0)};
fs.writeFileSync('reports/sanctuary/edge-brush-safe-segment-plan.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report.totals));
