'use strict';
// Exact planar area accounting. This is not a projection or a gameplay test.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {area,intersectionArea,triangles,clip}=require('./audit-edge-area-differences.cjs');
const cfg=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json'));
const map=cfg.maps17['sanctuary-forest-185'].map,plan=JSON.parse(fs.readFileSync(process.argv[2]||'reports/sanctuary/edge-safe-jungle-plan.json'));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');assert.equal(plan.mapHash,hash(map));
function overlapBounds(a,b){const bounds=p=>({x0:Math.min(...p.map(v=>v.x)),x1:Math.max(...p.map(v=>v.x)),z0:Math.min(...p.map(v=>v.z)),z1:Math.max(...p.map(v=>v.z))}),x=bounds(a),y=bounds(b);return x.x0<=y.x1&&x.x1>=y.x0&&x.z0<=y.z1&&x.z1>=y.z0;}
function tripleArea(a,b,c){const aa=triangles(a),bb=triangles(b),cc=triangles(c);let sum=0;for(const x of aa)for(const y of bb){const xy=clip(x,y);if(xy.length<3||area(xy)<1e-10)continue;for(const z of cc){const xyz=clip(xy,z);if(xyz.length>=3)sum+=area(xyz);}}return sum;}
const box=(x,z,w,h)=>[{x,z},{x:x+w,z},{x:x+w,z:z+h},{x,z:z+h}];
assert(Math.abs(tripleArea(box(0,0,3,3),box(1,1,3,3),box(1.5,1.5,1,1))-1)<1e-8,'triple overlap baseline');
assert(Math.abs(tripleArea(box(0,0,1,1),box(2,2,1,1),box(0,0,4,4)))<1e-8,'disjoint baseline');
const rows=[];for(const [id,row] of Object.entries(plan.walls)){const w=map.walls23.find(v=>v.id===id);assert(w);assert.equal(hash(w.points),row.wallHash);for(const brush of map.brushes){const p=brush.points28;if(!p?.length||!overlapBounds(w.points,p)&&!overlapBounds(row.visualPoints,p))continue;
 const before=intersectionArea(w.points,p),after=intersectionArea(row.visualPoints,p),both=tripleArea(w.points,row.visualPoints,p),tolerance=1e-6;
 assert(both<=Math.min(before,after)+tolerance,id+'/'+brush.id+': invalid triple clipping');const removed=Math.max(0,before-both),added=Math.max(0,after-both);if(removed+added>1e-6)rows.push({wall:id,brush:brush.id,brushArea:area(p),before,after,removed,added});
}}
const summary=rows.reduce((o,r)=>({removed:o.removed+r.removed,added:o.added+r.added}),{removed:0,added:0});
console.log(JSON.stringify({passed:true,mapHash:hash(map),pairs:rows.length,summary,largest:rows.sort((a,b)=>b.added+b.removed-a.added-a.removed).slice(0,15),qualification:'planar footing / brush intersection only; upright leaf projection, shadows, in-game vision and player collision require actual visual/gameplay testing'},null,2));
