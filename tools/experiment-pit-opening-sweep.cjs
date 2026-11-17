'use strict';
// Read-only sweep for the baron mouth at 0.1 world-unit resolution.
const fs=require('fs'),Core=require('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-core.cjs');
const original=require('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json').maps17['sanctuary-forest-185'].map,current=require('../reports/sanctuary/edge-facility-plus061-candidate-map.json');
function replace(p,start,end){const a=p[start],b=p[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,off=Math.max(...p.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz))+.005,h=.2;return [...p.slice(0,start+1),{x:a.x+nx*off+dx/len*h,z:a.z+nz*off+dz/len*h},{x:b.x+nx*off-dx/len*h,z:b.z+nz*off-dz/len*h},...p.slice(end)];}
const ent=original.pitEntrances163.find(x=>x.wall==='sr-wall-025'),[a,b]=ent.anchors,mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},len=Math.hypot(a.x-b.x,a.z-b.z),t={x:(b.x-a.x)/len,z:(b.z-a.z)/len};
function intervals(map){const nav=new Core.Navigator(map.solids23,map.halfX).setArena160(map);let rows=[],on=false,start=0;for(let u=-9;u<=9.001;u+=.1){const walk=nav.walkClear24(mid.x+t.x*u,mid.z+t.z*u);if(walk&&!on){on=true;start=u;}if(!walk&&on){on=false;rows.push([+start.toFixed(1),+(u-.1).toFixed(1)]);}}if(on)rows.push([+start.toFixed(1),9]);return rows;}
const rows=[];for(const range of [null,[76,84],[77,84],[78,84],[79,84],[80,84],[81,84],[82,84],[83,84]]){const m=structuredClone(current),w=m.walls23.find(w=>w.id==='sr-wall-025');w.points=replace(w.points,85,93);if(range)w.points=replace(w.points,...range);w.points=replace(w.points,37,47);rows.push({range,intervals:intervals(m)});}
const out={baseline:intervals(original),rows};fs.writeFileSync('reports/sanctuary/pit-opening-sweep.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));
