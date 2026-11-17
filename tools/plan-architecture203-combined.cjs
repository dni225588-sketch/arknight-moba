'use strict';
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict'),hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p));
const dir='reports/sanctuary/',map=read(dir+'pit-smooth4-candidate-map.json'),foot=read(dir+'edge-footing-all-candidate-map.json'),audit=read(dir+'edge-footing-all-shape-audit.json'),man=read(dir+'pit-smooth4-candidate-manifest.json');
for(const {id}of audit.changes){const a=map.walls23.find(w=>w.id===id),b=foot.walls23.find(w=>w.id===id);assert(a&&b);a.points=structuredClone(b.points);}
const solids=[],seen=new Set;for(const w of map.walls23){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);solids.push({x,z,r:.22,sourceWall28:w.id})}}}}
map.solids23=solids;map.solids149j=solids.map(x=>({...x}));
const prefix=dir+'architecture203-candidate',next={...man,newMapHash:hash(map),solidsHash:hash(solids),wallIds:[...new Set([...man.wallIds,...audit.changes.map(x=>x.id)])]};
fs.writeFileSync(prefix+'-map.json',JSON.stringify(map));fs.writeFileSync(prefix+'-manifest.json',JSON.stringify(next,null,2));
const core=read(dir+'pit-smooth4-candidate-061-core-inset-plan.json');core.mapHash=next.newMapHash;fs.writeFileSync(dir+'architecture203-core061-plan.json',JSON.stringify(core,null,2));
console.log(JSON.stringify({candidate:next.newMapHash,changedWalls:next.wallIds.length,highgroundWalls:audit.changes.length,solids:solids.length}));
