'use strict';
// Exact triangle-clipping estimate for visual-only footprint differences.
// Gameplay remains unchanged; this quantifies where visuals disagree with it.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const THREE=require('../game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js');
const cfg=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json'));
const map=cfg.maps17['sanctuary-forest-185'].map;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.z-b.x*a.z},0)/2;
const area=p=>Math.abs(signed(p));
function triangles(poly){const contour=poly.map(p=>new THREE.Vector2(p.x,p.z));const ids=THREE.ShapeUtils.triangulateShape(contour,[]);const ts=ids.map(t=>t.map(i=>poly[i])).filter(t=>area(t)>1e-10);assert(Math.abs(ts.reduce((n,t)=>n+area(t),0)-area(poly))<Math.max(1e-6,area(poly)*1e-8),'triangulation area mismatch');return ts;}
function clip(subject,triangle){let out=subject.slice();const sign=Math.sign(signed(triangle));assert(sign);for(let i=0;i<triangle.length&&out.length;i++){
 const a=triangle[i],b=triangle[(i+1)%triangle.length],prev=out;out=[];
 for(let j=0;j<prev.length;j++){const p=prev[j],q=prev[(j+1)%prev.length],dp=sign*cross(a,b,p),dq=sign*cross(a,b,q),pin=dp>=-1e-9,qin=dq>=-1e-9;
  if(pin)out.push(p);if(pin!==qin){const t=dp/(dp-dq);out.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t});}
 }
 }return out;}
function intersectionArea(a,b){const aa=triangles(a),bb=triangles(b);let sum=0;for(const x of aa)for(const y of bb){const p=clip(x,y);if(p.length>=3)sum+=area(p);}return sum;}
const box=(x,z,w,h)=>[{x,z},{x:x+w,z},{x:x+w,z:z+h},{x,z:z+h}];
const elbow=[{x:0,z:0},{x:3,z:0},{x:3,z:1},{x:1,z:1},{x:1,z:3},{x:0,z:3}];
assert(Math.abs(intersectionArea(box(0,0,2,2),box(1,1,2,2))-1)<1e-8);
assert(Math.abs(intersectionArea(elbow,elbow)-5)<1e-8);
assert(Math.abs(intersectionArea(elbow,box(0,0,2,2))-3)<1e-8);
if(require.main===module){
 const plan=JSON.parse(fs.readFileSync(process.argv[2]||'reports/sanctuary/edge-safe-jungle-plan.json'));assert.equal(plan.mapHash,hash(map));
 const walls=[];for(const [id,row] of Object.entries(plan.walls)){const source=map.walls23.find(w=>w.id===id);assert(source);assert.equal(hash(source.points),row.wallHash);const a=source.points,b=row.visualPoints,areaA=area(a),areaB=area(b),intersection=intersectionArea(a,b),tol=Math.max(1e-7,areaA*1e-8);assert(intersection<=Math.min(areaA,areaB)+tol,'intersection overflow '+id);const missing=Math.max(0,areaA-intersection),extra=Math.max(0,areaB-intersection);walls.push({id,originalArea:areaA,visualArea:areaB,originalOnly:missing,visualOnly:extra,symmetricDifference:missing+extra});}
 const totals=walls.reduce((o,w)=>({originalOnly:o.originalOnly+w.originalOnly,visualOnly:o.visualOnly+w.visualOnly,symmetricDifference:o.symmetricDifference+w.symmetricDifference}),{originalOnly:0,visualOnly:0,symmetricDifference:0});
 console.log(JSON.stringify({passed:true,mapHash:hash(map),walls:walls.length,totals,largest:walls.slice().sort((a,b)=>b.symmetricDifference-a.symmetricDifference).slice(0,10),qualification:'2D footprint difference only; actor radius, targetability, spells, rendering projection and true collision are not changed or validated here.'},null,2));
}
module.exports={area,intersectionArea,triangles,clip};
