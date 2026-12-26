'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',Core=require(path.join(game,'lan-core.cjs')),cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json')));
const original=JSON.parse(fs.readFileSync('reports/sanctuary/edge-facility-plus061-candidate-map.json')),candidate=JSON.parse(fs.readFileSync('reports/sanctuary/edge-footing-all-candidate-map.json'));
const mk=map=>new Core.Match({...structuredClone(cfg),map,solids:map.solids23},[{id:'a',team:'A',hero:'chen'},{id:'e',team:'E',hero:'chen'}],{fillAI:false});
const A=mk(original),B=mk(candidate),report={candidateHash:crypto.createHash('sha256').update(JSON.stringify(candidate)).digest('hex'),scope:'Sampled crossings of authored base visual perimeter. This profile diagnoses new gaps; it does not prove a complete topology of playable entrances.',results:[]};
for(const surface of original.surfaces28.filter(s=>s.kind==='base')){
 const ps=surface.points,area=ps.reduce((n,p,i)=>{const q=ps[(i+1)%ps.length];return n+p.x*q.z-q.x*p.z},0),samples=[];
 for(let i=0;i<ps.length;i++){const p=ps[i],q=ps[(i+1)%ps.length],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz),steps=Math.ceil(len/.1),nx=dz/len*Math.sign(area),nz=-dx/len*Math.sign(area);
  for(let j=0;j<steps;j++){const t=(j+.5)/steps,x=p.x+dx*t,z=p.z+dz*t,from={x:x-nx*3,z:z-nz*3},to={x:x+nx*3,z:z+nz*3};
   const valid=m=>m.nav.walkClear24(from.x,from.z)&&m.nav.walkClear24(to.x,to.z),before=valid(A)&&A.nav.walkLine24(from,to),after=valid(B)&&B.nav.walkLine24(from,to);samples.push({x,z,before,after});}
 }
 let opened=samples.filter(s=>!s.before&&s.after),closed=samples.filter(s=>s.before&&!s.after);
 report.results.push({id:surface.id,samples:samples.length,newlyOpenSamples:opened.length,newlyClosedSamples:closed.length,opened,closed});
}
fs.writeFileSync('reports/sanctuary/edge-footing-all-entry-profile203.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report.results.map(r=>({id:r.id,samples:r.samples,opened:r.newlyOpenSamples,closed:r.newlyClosedSamples}))));
