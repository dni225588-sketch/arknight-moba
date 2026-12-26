'use strict';
// Offline only: synchronize selected visual wall outlines and authoritative collision.
// It never changes the source map, client assets, server config or deployed game.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),game='D:/CodexBuild/ark-moba-grass199-native-20261109/game';
const mapId='sanctuary-forest-185',expected='466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4';
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const config=read(path.join(game,'lan-config.json')),original=config.maps17[mapId].map;
const plan=read(path.join(root,'reports/sanctuary/edge-brush-safe-segment-plan.json'));
const brush=read(path.join(root,'reports/sanctuary/edge-brush-coverage.json'));
assert.equal(original.id,mapId);assert.equal(sha(original),expected);assert.equal(plan.mapHash,expected);assert.equal(brush.mapHash,expected);
// Segments with measurable change to planar brush overlap were removed first.
assert.equal(brush.largest.length,brush.pairs);
const excluded=new Set(brush.largest.map(v=>v.wall).filter(id=>!plan.walls[id]));
const candidate=structuredClone(original),changes={};
for(const [id,change] of Object.entries(plan.walls)){
 // Actual runtime roof triangulation rejected this concave partial outline.
 if(id==='sr-wall-061')continue;
 const oldWall=original.walls23.find(w=>w.id===id),newWall=candidate.walls23.find(w=>w.id===id);
 assert(oldWall&&newWall);assert.equal(sha(oldWall.points),change.wallHash);
 assert.equal(oldWall.layout185?.kind,'jungle');assert(!oldWall.sanctuarySeal183);assert(!['sr-wall-044','sr-wall-045'].includes(id));
 assert(change.maxOriginal<=.417&&change.maxVisual<=.417);
 changes[id]={before:oldWall.points,after:change.visualPoints};newWall.points=structuredClone(change.visualPoints);
}
assert.equal(Object.keys(changes).length,40);
// The authoritative Navigator also consumes the sampled solids, so all three
// representations must come from the exact same wall geometry.
function solids(m){const out=[],seen=new Set;for(const w of m.walls23||[]){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}return out;}
const oldSolids=solids(original);assert.deepEqual(oldSolids,original.solids23);assert.deepEqual(oldSolids,original.solids149j);assert.deepEqual(oldSolids,config.maps17[mapId].solids);
candidate.solids23=solids(candidate);candidate.solids149j=structuredClone(candidate.solids23);
const out=path.join(root,'reports/sanctuary/edge-aligned-jungle-candidate-map.json');
const meta=path.join(root,'reports/sanctuary/edge-aligned-jungle-candidate-manifest.json');
fs.writeFileSync(out,JSON.stringify(candidate));
fs.writeFileSync(meta,JSON.stringify({schema:1,mapId,oldMapHash:expected,newMapHash:sha(candidate),solidsHash:sha(candidate.solids23),wallIds:Object.keys(changes),brushExcluded:[...excluded],renderExcluded:['sr-wall-061'],count:Object.keys(changes).length,segments:Object.entries(plan.walls).filter(([id])=>changes[id]).reduce((n,[,v])=>n+v.ranges.length,0),status:'OFFLINE CANDIDATE; NOT VERIFIED OR DEPLOYABLE',limitations:'Other wall categories, unsafe brush-intersecting segments and unselected walls are unchanged. Character-radius grass walkability may change even when planar brush overlap does not. For an isolated server fixture def.solids MUST also be candidate.solids23. Synchronize server and client and reject incompatible clients before deployment.'},null,2));
console.log(JSON.stringify({out,meta,count:Object.keys(changes).length,segments:JSON.parse(fs.readFileSync(meta)).segments,newMapHash:sha(candidate)}));
