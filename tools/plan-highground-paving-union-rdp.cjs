'use strict';
// Read-only experiment: simplify the ORIGINAL paving coverage union, not the
// unrelated surface polygons. No game or collision geometry is changed.
const fs=require('node:fs'),crypto=require('node:crypto'),c=require('../isolated-geometry-deps/node_modules/clipper-lib');
const input=process.argv[2]||'reports/sanctuary/edge-facility-plus061-candidate-map.json',m=JSON.parse(fs.readFileSync(input));
const scale=1000,tol=Number(process.env.EDGE_UNION_TOL||.45);if(!(tol>0&&tol<=.65))throw Error('Invalid simplification tolerance');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const dist=(p,a,b)=>{const dx=b.X-a.X,dy=b.Y-a.Y,t=Math.max(0,Math.min(1,((p.X-a.X)*dx+(p.Y-a.Y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.X-a.X-t*dx,p.Y-a.Y-t*dy)};
function rdp(p,t){if(p.length<=2)return p;let k=0,d=0;for(let i=1;i<p.length-1;i++){const v=dist(p[i],p[0],p.at(-1));if(v>d){d=v;k=i}}if(d<=t)return[p[0],p.at(-1)];return[...rdp(p.slice(0,k+1),t).slice(0,-1),...rdp(p.slice(k),t)]}
function closed(p,t){if(p.length<4)return p;let k=1,d=0;for(let i=1;i<p.length;i++){const v=Math.hypot(p[i].X-p[0].X,p[i].Y-p[0].Y);if(v>d){k=i;d=v}}return[...rdp(p.slice(0,k+1),t).slice(0,-1),...rdp([...p.slice(k),p[0]],t).slice(0,-1)]}
function execute(subject,clip,type){const x=new c.Clipper();x.AddPaths(subject,c.PolyType.ptSubject,true);if(clip.length)x.AddPaths(clip,c.PolyType.ptClip,true);const out=new c.Paths();if(!x.Execute(type,out,c.PolyFillType.pftNonZero,c.PolyFillType.pftNonZero))throw Error('Clipper operation failed');return out}
const result={mapHash:hash(m),tolerance:tol,status:'EXPERIMENT ONLY: geometry proof and render tests required',groups:{}};
for(const g of ['base','lane']){
 const under=m.paving28.underlay.filter(t=>t.g===g),paths=under.map(t=>t.p.map(([x,z])=>({X:Math.round(x*scale),Y:Math.round(z*scale)})));
 for(const p of paths)if(!c.Clipper.Orientation(p))p.reverse();
 const original=execute(paths,[],c.ClipType.ctUnion),candidate=original.map(p=>closed(p,tol*scale));
 if(candidate.some(p=>p.length<3))throw Error('Invalid simplified polygon');
 const normalized=execute(candidate,[],c.ClipType.ctUnion),removed=execute(original,normalized,c.ClipType.ctDifference),added=execute(normalized,original,c.ClipType.ctDifference);
 const area=ps=>Math.abs(ps.reduce((n,p)=>n+c.Clipper.Area(p),0))/scale/scale;
 result.groups[g]={originalPaths:original.length,originalPoints:original.reduce((n,p)=>n+p.length,0),candidatePaths:normalized.length,candidatePoints:normalized.reduce((n,p)=>n+p.length,0),originalArea:area(original),candidateArea:area(normalized),addedArea:area(added),removedArea:area(removed),
 paths:normalized.map(p=>p.map(v=>[v.X/scale,v.Y/scale]))};
}
const out='reports/sanctuary/edge-highground-paving-union-rdp-experiment.json';fs.writeFileSync(out,JSON.stringify(result));console.log(JSON.stringify({mapHash:result.mapHash,tolerance:tol,groups:Object.fromEntries(Object.entries(result.groups).map(([k,{paths,...v}])=>[k,v]))}));
