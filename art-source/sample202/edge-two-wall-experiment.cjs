'use strict';
// Preview only: map/version-locked dual-wall study. Authoritative geometry untouched.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const base=require('./edge-diagonal-experiment.cjs');
const map=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json')).maps17['sanctuary-forest-185'].map;
const plan=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-sync197/reports/sanctuary/edge-two-wall-plan.json'));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
assert.equal(hash(map),'466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4');assert.equal(plan.mapHash,hash(map));
const specs={};for(const id of Object.keys(plan.walls)){const p=map.walls23.find(w=>w.id===id).points;assert.equal(hash(p),plan.walls[id].wallHash);specs[id]={points:p,anchors:plan.walls[id].ranges.map(r=>[r.start,r.end])};}
function patchRuntime(source){
 let s=base.patchRuntime(source);s=s.replace("if(w.id==='sr-wall-035'){",`if(MAP.id==='sanctuary-forest-185'&&Object.hasOwn(${JSON.stringify(specs)},w.id)){`);
 let a=s.indexOf('      if(ps.length!==46||'),b=s.indexOf('      const distance=(p,poly)=>',a);assert(a>=0&&b>a);
 const replacement=`      const spec=(${JSON.stringify(specs)})[w.id];if(JSON.stringify(ps)!==JSON.stringify(spec.points))throw Error('wall revision changed');
      const ranges=spec.anchors.map(([a,b])=>{const start=ps.findIndex(v=>v.x===a[0]&&v.z===a[1]),end=ps.findIndex(v=>v.x===b[0]&&v.z===b[1]);if(start<0||end<=start)throw Error('missing anchors');return [start,end]});
      const output=[];let cursor=0;for(const [start,end] of ranges){if(start<cursor)throw Error('overlapping segments');output.push(...ps.slice(cursor,start+1));const a=ps[start],b=ps[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,offsets=ps.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2,h=.20;output.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end}output.push(...ps.slice(cursor));diagonal199=output;
`;
 s=s.slice(0,a)+replacement+s.slice(b);s=s.replace("report.edgeDiagonalExperiment={wallId:w.id,segment:[4,10],maxOriginal,maxNew,original:ps.length,smoothed:diagonal199.length,collisionChanged:false,previewOnly:true};", "(report.edgeTwoWallExperiment??={})[w.id]={wallId:w.id,segments:spec.anchors,maxOriginal,maxNew,original:ps.length,smoothed:diagonal199.length,collisionChanged:false,previewOnly:true};");new vm.Script(s);return s;
}
module.exports={patchRuntime};
