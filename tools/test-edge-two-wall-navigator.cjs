'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),def=cfg.maps17['sanctuary-forest-185'],map=def.map,Core=require(path.join(game,'lan-core.cjs')),nav=new Core.Navigator(def.solids,map.halfX);nav.setArena160(map);
const runtime=fs.readFileSync(path.join(game,'assets/runtime-05-a62dda6621869a929f39.js'),'utf8'),patched=require('../art-source/sample202/edge-two-wall-experiment.cjs').patchRuntime(runtime),a=patched.indexOf('    let diagonal199=ps;'),b=patched.indexOf('    sides(diagonal199, .035, foundation);',a);assert(a>=0&&b>a);
function segment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
const conf=JSON.parse(JSON.stringify(cfg));conf.map=map;conf.solids=def.solids;const match=new Core.Match(conf,[{id:'edge-a',team:'A',hero:'chen'},{id:'edge-b',team:'E',hero:'chen'}],{fillAI:false}),hero=match.players.find(p=>p.id==='edge-a');assert(hero);
const plan=JSON.parse(fs.readFileSync('reports/sanctuary/edge-two-wall-plan.json')),result=[];
for(const [id,info] of Object.entries(plan.walls)){
 const w=map.walls23.find(v=>v.id===id),ps=w.points,report={},poly=new Function('ps','w','Arena160','report','MAP',patched.slice(a,b)+'\nreturn diagonal199;')(ps,w,{segment},report,map),audit=report.edgeTwoWallExperiment[id];
 let samples=0,blocked=0,walks=0,steps=0,visualSamples=0,visualBlocked=0;
 for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],n=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)/.1);for(let k=0;k<=n;k++){const x=p.x+(q.x-p.x)*k/n,z=p.z+(q.z-p.z)*k/n;visualSamples++;if(!nav.walkClear24(x,z))visualBlocked++;}}
 for(const range of info.ranges){const ai=ps.findIndex(v=>v.x===range.start[0]&&v.z===range.start[1]),bi=ps.findIndex(v=>v.x===range.end[0]&&v.z===range.end[1]);assert(ai>=0&&bi>ai);
  for(let i=ai;i<bi;i++){const p=ps[i],q=ps[i+1],n=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)/.1);for(let k=0;k<=n;k++){const x=p.x+(q.x-p.x)*k/n,z=p.z+(q.z-p.z)*k/n;samples++;if(!nav.walkClear24(x,z))blocked++;}}
  const p=ps[ai],q=ps[bi];for(const frac of [.2,.5,.8]){const target={x:p.x+(q.x-p.x)*frac,z:p.z+(q.z-p.z)*frac};let start=null;for(let k=0;k<32;k++){const t=k*Math.PI/16,x=target.x+Math.cos(t)*1.7,z=target.z+Math.sin(t)*1.7;if(match.nav.walkClear24(x,z)&&match.nav.walkLine24({x,z},{x:x+(target.x-x)*.15,z:z+(target.z-z)*.15})){start={x,z};break}}if(!start)continue;hero.x=start.x;hero.z=start.z;hero.alive=true;hero.stun=0;hero.root23=0;hero.slow=0;hero.target=null;hero.dest=null;for(let n=0;n<40;n++){const before={x:hero.x,z:hero.z};match.t+=.05;match.tickNo++;match.move(hero,target.x,target.z,.05);assert(match.nav.walkClear24(hero.x,hero.z));assert(match.nav.walkLine24(before,{x:hero.x,z:hero.z}));steps++}walks++;}
 }
 assert.equal(samples,blocked);assert.equal(visualSamples,visualBlocked);assert(walks>=info.ranges.length);result.push({id,segments:info.ranges.length,samples,blocked,visualSamples,visualBlocked,approaches:walks,steps,maxOriginal:audit.maxOriginal,maxNew:audit.maxNew,visualVertices:poly.length});
}
console.log(JSON.stringify({passed:true,collisionChanged:false,result,qualification:'simulated match movement; no human or network playtest'}));
