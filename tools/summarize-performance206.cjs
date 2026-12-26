'use strict';
// Summarize every completed comparison, including the unfavorable run.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),out='reports/mapperf206/gpu-comparison-v1.json';assert(!fs.existsSync(path.join(root,out)));
const names=['ab-a1','ab-v1','ab-a2','ab-m1','ab-a3','ab-m2'];
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p))),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const run=names.map(name=>{
 const p='reports/mapperf206/'+name+'/report.json',r=read(p),group=name.startsWith('ab-a')?'baseline':name==='ab-v1'?'vision-only':'vision-and-map';
 assert(r.passed&&r.productSourceUnchanged);assert.equal(r.scheme,'ark');assert.equal(r.sessions.length,1);assert.equal(r.stages.length,2);
 const s=r.stages[0].before;assert(s.gl&&!/SwiftShader|llvmpipe|software/i.test(s.gl.renderer));assert.equal(s.canvas.width,2560);assert.equal(s.canvas.height,1440);
 return{name,group,evidence:{path:p,sha256:W.fileHash(path.join(root,p))},runtimeSHA256:r.runtimeSHA256,source:r.sourceReceipt,sourceSHA256:r.sourceReceiptSHA256,
  hardware:s.gl,canvas:s.canvas,samples:r.stages.map(x=>({phase:x.name.endsWith('first-use')?'opening':'direction-input',elapsedMs:x.elapsedMs,
   frame:x.frames,frameCPU:x.frameCpu,drawCalls:x.drawCalls,triangles:x.triangles,coreTick:x.scopes['core.tick'],coreSnapshot:x.scopes['core.snapshot'],
   bloom:x.scopes.bloomRender,spine:x.scopes.skeletonLanTick1513,movement:x.movement}))};
});
for(const group of ['baseline','vision-only','vision-and-map'])assert.equal(new Set(run.filter(r=>r.group===group).map(r=>r.runtimeSHA256)).size,1);
const ranges={};for(const group of ['baseline','vision-only','vision-and-map']){
 ranges[group]={};for(const phase of ['opening','direction-input']){
  const rows=run.filter(r=>r.group===group).map(r=>r.samples.find(s=>s.phase===phase));
  const range=fn=>({min:Math.min(...rows.map(fn)),max:Math.max(...rows.map(fn)),meanOfRuns:mean(rows.map(fn))});
  ranges[group][phase]={runs:rows.length,frameMeanMs:range(r=>r.frame.mean),frameP95Ms:range(r=>r.frame.p95),frameP99Ms:range(r=>r.frame.p99),
   meanTriangles:range(r=>r.triangles.mean),tickMeanMs:range(r=>r.coreTick.mean),over50Frames:rows.map(r=>r.frame.over50)};
 }
}
const reduction=Object.fromEntries(['opening','direction-input'].map(p=>[p,1-ranges['vision-and-map'][p].meanTriangles.meanOfRuns/ranges.baseline[p].meanTriangles.meanOfRuns]));
const result={schema:1,id:'PERF-004-GPU-comparison',passed:true,createdAt:new Date().toISOString(),
 kind:'Scoped hardware measurements; not a release performance approval',runtimeSHA256:run.find(r=>r.group==='vision-and-map').runtimeSHA256,
 environment:{browser:'Headless Microsoft Edge',renderer:'hardware NVIDIA RTX4070 Laptop D3D11',canvas:{width:2560,height:1440},scheme:'ark'},
 scope:{normalOffline:true,players:10,controlledRosterAndSeed:true,openingSeconds:30,directionInputSeconds:20,requestedRoute:['W','D','S','A'],
   actualLocalPathWorldUnits:59.56041666666789,continuousWalking:false,hexGPU:false},
 chronologicalRuns:run,ranges,meanTriangleReduction:reduction,stableFullFrameGainEstablished:false,
 conclusions:['Both map candidates consistently submit about40% fewer main-Three triangles in the measured fountain-area route.',
  'Full-frame results vary substantially: one combined run is slower and one is faster. All runs are retained; no stable overall FPS or tail-latency percentage is established.',
  'The isolated vision-query CPU improvement is supported by separate engine tests, not inferred from these frame averages.'],
 limitations:['The20-second keyboard interval reaches local obstacles and includes stopped periods; it is not20seconds of continuous movement or a whole-map traversal.',
  'Background game/wallpaper activity was observed separately, not continuously measured; thermal/power/background variation is not isolated.',
  'The legal roster and native constructor/tick/intent RNG are controlled; variable frame dt can still diverge combat.',
  'Timed scopes overlap and must not be added. Main Three counters exclude separate Spine/foreground renderers.',
  'Inherited probe reports retain their historical taskId; actual source receipts/runtime hashes above identify these PERF-004 runs.',
  'No native package, low-spec device, Android, full-match, real Hex-mode GPU or WAN claim.']};
fs.writeFileSync(path.join(root,out),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({passed:true,out,triangleReduction:reduction,ranges,stableFullFrameGainEstablished:false}));
