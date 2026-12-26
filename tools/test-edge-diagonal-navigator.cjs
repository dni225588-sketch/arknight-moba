'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),def=cfg.maps17['sanctuary-forest-185'],map=def.map,w=map.walls23.find(x=>x.id==='sr-wall-035');
const Core=require(path.join(game,'lan-core.cjs')),nav=new Core.Navigator(def.solids,map.halfX);nav.setArena160(map);
const runtime=fs.readFileSync(path.join(game,'assets/runtime-05-a62dda6621869a929f39.js'),'utf8'),patched=require('../art-source/sample202/edge-diagonal-experiment.cjs').patchRuntime(runtime);
const a=patched.indexOf('    let diagonal199=ps;'),b=patched.indexOf('    sides(diagonal199, .035, foundation);',a);assert(a>=0&&b>a);
function segment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}
function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;}
const report={},ps=w.points,Arena160={inside,segment},calc=new Function('ps','w','Arena160','report',patched.slice(a,b)+'\nreturn diagonal199;'),diagonal=calc(ps,w,Arena160,report),r=report.edgeDiagonalExperiment;
assert(r.maxOriginal<=.417&&r.maxNew<=.417);let originalSamples=0,blocked=0,nearbyReachable=0,visualBoundarySamples=0,visualBlocked=0;
for(let i=4;i<10;i++){const p=ps[i],q=ps[i+1],len=Math.hypot(q.x-p.x,q.z-p.z),steps=Math.max(1,Math.ceil(len/.1));for(let k=0;k<=steps;k++){const x=p.x+(q.x-p.x)*k/steps,z=p.z+(q.z-p.z)*k/steps;originalSamples++;if(!nav.walkClear24(x,z))blocked++;}}
for(let i=5;i<=6;i++){const p=diagonal[i],q=diagonal[i+1],len=Math.hypot(q.x-p.x,q.z-p.z),steps=Math.max(1,Math.ceil(len/.1));for(let k=0;k<=steps;k++){const x=p.x+(q.x-p.x)*k/steps,z=p.z+(q.z-p.z)*k/steps;visualBoundarySamples++;if(!nav.walkClear24(x,z))visualBlocked++;for(let n=0;n<16;n++){const t=n*Math.PI/8;if(nav.walkClear24(x+Math.cos(t)*1.3,z+Math.sin(t)*1.3)){nearbyReachable++;break;}}}}
assert.equal(blocked,originalSamples);assert.equal(visualBlocked,visualBoundarySamples);assert(nearbyReachable>0);
console.log(JSON.stringify({passed:true,realNavigator:true,originalSamples,blocked,visualBoundarySamples,visualBlocked,nearbyReachable,maxCollisionToVisual:r.maxOriginal,maxVisualToCollision:r.maxNew,qualification:'collision unchanged, bounded visual mismatch persists; simulated samples do not replace movement playtest'}));
