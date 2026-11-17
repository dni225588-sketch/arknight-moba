'use strict';
// Test actual authoritative Navigator with the cosmetic-only island footprint.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),def=cfg.maps17['sanctuary-forest-185'],map=def.map,w=map.walls23.find(x=>x.id==='sr-wall-035');
const Core=require(path.join(game,'lan-core.cjs')),nav=new Core.Navigator(def.solids,map.halfX);nav.setArena160(map);
const runtime=fs.readFileSync(path.join(game,'assets/runtime-05-a62dda6621869a929f39.js'),'utf8'),patched=require('../art-source/sample202/edge-round-experiment.cjs').patchRuntime(runtime);
const a=patched.indexOf('    let rounded199=ps;'),b=patched.indexOf('    sides(rounded199, .035, foundation);',a);assert(a>=0&&b>a);
function segment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;}
const report={},ps=w.points,Arena160={inside,segment},calc=new Function('ps','w','Arena160','report',patched.slice(a,b)+'\nreturn rounded199;'),rounded=calc(ps,w,Arena160,report);
assert.equal(report.edgeRoundExperiment.wallId,w.id);assert(report.edgeRoundExperiment.maxOriginal<=.43&&report.edgeRoundExperiment.maxNew<=.43);
const cuts=[];
for(const v of ps){const dist=Math.min(...rounded.map((p,i)=>segment(v,p,rounded[(i+1)%rounded.length])));if(dist<1e-5)continue;
 assert.equal(nav.walkClear24(v.x,v.z),false,'actual original corner must remain blocked');let reachable=null;
 for(let d=.7;d<=2.5&&!reachable;d+=.1)for(let k=0;k<32;k++){const angle=k*Math.PI/16,x=v.x+Math.cos(angle)*d,z=v.z+Math.sin(angle)*d;if(nav.walkClear24(x,z)){reachable={x,z,d};break;}}
 cuts.push({x:v.x,z:v.z,visualInset:dist,blocked:true,nearbyWalkable:!!reachable,nearestSampledReachable:reachable?.d??null});
}
assert.equal(cuts.length,report.edgeRoundExperiment.trimmed);assert(cuts.some(x=>x.nearbyWalkable),'fixture must include reachable outer approaches');
console.log(JSON.stringify({passed:true,realNavigator:true,collisionChanged:false,cutCorners:cuts.length,nearbyWalkable:cuts.filter(x=>x.nearbyWalkable).length,maxInset:report.edgeRoundExperiment.maxOriginal,maxVisualToCollision:report.edgeRoundExperiment.maxNew,interpretation:'bounded inset still leaves blocked wedges; navigation is unchanged and visual alignment is not exact'}));
