'use strict';
// Reusable build-time integration. No environment variables, filesystem game
// paths, browser sessions, reports, or experimental modules are needed.
const assert=require('assert/strict'),crypto=require('crypto'),spec=require('./map-edits.json'),plan=require('./runtime-edits.json');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function createMap(original){
 assert.equal(sha(JSON.stringify(original)),spec.sourceMapSHA256,'sanctuary203 source map is stale or already modified');
 const map=structuredClone(original);
 for(const edit of spec.wallEdits){const w=map.walls23.find(w=>w.id===edit.id);assert(w,'missing source wall '+edit.id);w.points=structuredClone(edit.points)}
 const solids=[],seen=new Set;
 for(const w of map.walls23){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),key=x+','+z;if(!seen.has(key)){seen.add(key);solids.push({x,z,r:.22,sourceWall28:w.id})}}}}
 map.solids23=solids;map.solids149j=solids.map(x=>({...x}));assert.equal(sha(JSON.stringify(map)),spec.targetMapSHA256,'sanctuary203 generated map differs from reviewed candidate');return map;
}
function patchRuntime(source){
 assert.equal(typeof source,'string');assert(!source.includes('/* SANCTUARY203_REVIEWED_GEOMETRY */'),'sanctuary203 patch already applied');
 let out=source;
 for(let i=0;i<plan.edits.length;i++){const e=plan.edits[i];assert.equal(out.split(e.before).length,2,'sanctuary203 runtime edit '+i+' has stale/nonunique context');out=out.replace(e.before,e.after)}
 assert(out.includes('/* SANCTUARY203_REVIEWED_GEOMETRY */'));return out;
}
module.exports={createMap,patchRuntime,spec:structuredClone(spec),canonicalSourceSHA256:plan.canonicalSourceSHA256,canonicalTargetSHA256:plan.canonicalTargetSHA256};
