'use strict';
// Offline experiment only. Produces a bounded-error plan; does not change maps or game assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game';
const config=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),original=config.maps17['sanctuary-forest-185'].map,map=JSON.parse(fs.readFileSync('reports/sanctuary/edge-residual57-snapshot.json')),def={map,solids:map.solids23};
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
assert.equal(sha(map),'8640d6dfc7e5aa943726d49d9a7b2593ec6c315fe6a1336d3a769f0bb456c960');
const base=JSON.parse(fs.readFileSync('reports/sanctuary/edge-residual57-expanded-candidates.json'));assert.equal(base.mapHash,sha(map));
const reviewed={walls:{}};const {area,intersectionArea,triangles,clip}=require('./audit-edge-area-differences.cjs');function triple(a,b,c){let s=0;for(const x of triangles(a))for(const y of triangles(b)){const xy=clip(x,y);if(xy.length<3||area(xy)<1e-10)continue;for(const z of triangles(c)){const xyz=clip(xy,z);if(xyz.length>=3)s+=area(xyz);}}return s;}function brushDelta(a,b){let changes=0;for(const x of map.brushes){const v=x.points28;if(!v?.length)continue;const a1=intersectionArea(a,v),a2=intersectionArea(b,v),both=triple(a,b,v);changes+=Math.max(0,a1-both)+Math.max(0,a2-both);}return changes;}
const Core=require(path.join(game,'lan-core.cjs')),nav=new Core.Navigator(def.solids,map.halfX);nav.setArena160(map);
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function dist(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
function points(poly,step,fn){for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/step));for(let j=0;j<n;j++){let p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};if(fn(p)===false)return false}}return true}
function within(a,b,threshold,step){return points(a,step,p=>{let best=Infinity;for(let i=0;i<b.length;i++)best=Math.min(best,dist(p,b[i],b[(i+1)%b.length]));return best<=threshold})}
function maxdist(a,b,step){let max=0;points(a,step,p=>{let best=Infinity;for(let i=0;i<b.length;i++)best=Math.min(best,dist(p,b[i],b[(i+1)%b.length]));max=Math.max(max,best)});return max}
function self(p){for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){if(j===i+1||i===0&&j===p.length-1)continue;const a=p[i],b=p[(i+1)%p.length],c=p[j],d=p[(j+1)%p.length];if(cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10)return true}return false}
function inside(p,a){let v=false;for(let i=0,j=a.length-1;i<a.length;j=i++){const x=a[i],y=a[j];if((x.z>p.z)!==(y.z>p.z)&&p.x<(y.x-x.x)*(p.z-x.z)/(y.z-x.z)+x.x)v=!v}return v}
function overlap(a,b){for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const p=a[i],q=a[(i+1)%a.length],u=b[j],v=b[(j+1)%b.length];if(cross(p,q,u)*cross(p,q,v)<-1e-10&&cross(u,v,p)*cross(u,v,q)<-1e-10)return true}return a.some(p=>inside(p,b))||b.some(p=>inside(p,a))}
function reshape(p,ranges){const out=[];let cursor=0;for(const [start,end] of ranges){assert(start>=cursor&&end>start);out.push(...p.slice(cursor,start+1));const a=p[start],b=p[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,offsets=p.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2,h=.20;out.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end}out.push(...p.slice(cursor));return out}
const buildingPoints=[map.allyBase,map.enemyBase,...map.towersA,...map.towersE].filter(Boolean);
function building(w){const xs=w.points.map(p=>p.x),zs=w.points.map(p=>p.z);return Math.max(...xs)-Math.min(...xs)<=22&&Math.max(...zs)-Math.min(...zs)<=22&&buildingPoints.some(p=>inside(p,w.points));}
const byWall=new Map();for(const c of base.candidates){if(!byWall.has(c.wall))byWall.set(c.wall,[]);byWall.get(c.wall).push(c)}
const report={schema:1,mapHash:sha(map),applied:false,qualification:'offline visual candidate only; render-path, screenshot, gameplay and mobile tests still required',walls:{},skipped:{},totals:{segments:0,walls:0}};
for(const w of map.walls23){
 if(!['sr-wall-032','sr-wall-033','sr-wall-040'].includes(w.id))continue;const p=w.points,cands=byWall.get(w.id)||[];if(!cands.length)continue;
 if(w.layout185?.kind!=='jungle'||w.sanctuarySeal183||['sr-wall-044','sr-wall-045'].includes(w.id)||building(w)){report.skipped[w.id]='protected highground, boundary, objective, seal, or structure';continue}
 const others=map.walls23.filter(o=>o!==w&&o.points?.length>=3),occupied=new Set(others.filter(o=>overlap(p,o.points)).map(o=>o.id));
 const prior=reviewed.walls[w.id],ranges=prior?prior.ranges.map(r=>[p.findIndex(v=>v.x===r.start[0]&&v.z===r.start[1]),p.findIndex(v=>v.x===r.end[0]&&v.z===r.end[1])]):[];let attempts=0;
 if(prior){assert.equal(prior.wallHash,sha(p));assert(ranges.every(([a,b])=>a>=0&&b>a));const poly=reshape(p,ranges);assert(!self(poly)&&within(p,poly,.687,.025)&&within(poly,p,.687,.025));assert(!others.some(o=>!occupied.has(o.id)&&overlap(poly,o.points)));assert(points(poly,.10,q=>!nav.walkClear24(q.x,q.z)));}
 const list=cands.map(c=>[p.findIndex(v=>v.x===c.start[0]&&v.z===c.start[1]),p.findIndex(v=>v.x===c.end[0]&&v.z===c.end[1])]).filter(([a,b])=>a>=0&&b>a).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
 for(const v of list){if(ranges.some(([a,b])=>v[0]<b&&v[1]>a))continue;attempts++;const proposed=[...ranges,v].sort((a,b)=>a[0]-b[0]),poly=reshape(p,proposed);
  if(self(poly)||!within(p,poly,.675,.05)||!within(poly,p,.675,.05))continue;
  if(others.some(o=>!occupied.has(o.id)&&overlap(poly,o.points)))continue;
  if(!points(poly,.10,q=>!nav.walkClear24(q.x,q.z)))continue;if(brushDelta(p,poly)>1e-6)continue;const o=original.walls23.find(x=>x.id===w.id).points;if(!within(o,poly,.675,.05)||!within(poly,o,.675,.05))continue;
  ranges.splice(0,ranges.length,...proposed);
 }
 if(!ranges.length){report.skipped[w.id]='no candidate met distance, topology, neighbour and navigation checks';continue}
 const poly=reshape(p,ranges),maxOriginal=maxdist(p,poly,.025),maxVisual=maxdist(poly,p,.025);
 assert(maxOriginal<=.687&&maxVisual<=.687&&!self(poly));
 report.walls[w.id]={wallHash:sha(p),ranges:ranges.map(([a,b])=>({start:[p[a].x,p[a].z],end:[p[b].x,p[b].z]})),visualPoints:poly,maxOriginal,maxVisual,vertices:p.length,visualVertices:poly.length,attempts};report.totals.walls++;report.totals.segments+=ranges.length;
 console.log(w.id+': '+ranges.length+' segments');
}
// Candidate-to-candidate overlap is checked globally; never assume safe independent edits compose.
const proposed=Object.entries(report.walls).map(([id,r])=>{const p=map.walls23.find(w=>w.id===id).points;return{id,original:p,poly:reshape(p,r.ranges.map(({start,end})=>[p.findIndex(x=>x.x===start[0]&&x.z===start[1]),p.findIndex(x=>x.x===end[0]&&x.z===end[1])]))}});
const conflicts=[];for(let i=0;i<proposed.length;i++)for(let j=i+1;j<proposed.length;j++){const a=proposed[i],b=proposed[j];if(!overlap(a.original,b.original)&&overlap(a.poly,b.poly))conflicts.push([a.id,b.id]);}
report.conflicts=conflicts;for(const [a,b] of conflicts){delete report.walls[a];delete report.walls[b];report.skipped[a]='combined-candidate conflict';report.skipped[b]='combined-candidate conflict';}
report.totals.walls=Object.keys(report.walls).length;report.totals.segments=Object.values(report.walls).reduce((n,w)=>n+w.ranges.length,0);
const dest='reports/sanctuary/edge-residual57-extra032040-plan.json';fs.writeFileSync(dest,JSON.stringify(report,null,2));console.log(JSON.stringify({totals:report.totals,skipped:Object.keys(report.skipped).length,conflicts:conflicts.length,out:dest}));
