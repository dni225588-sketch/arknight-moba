'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),names=['hardware-a1','hardware-t1','hardware-a2','hardware-t2'],out='reports/perf005/hardware-comparison-v1.json';
assert(!fs.existsSync(path.join(root,out)));const read=p=>JSON.parse(fs.readFileSync(path.join(root,p)));
const runs=names.map(name=>{const p='reports/perf005/'+name+'/report.json',r=read(p);assert(r.passed&&r.productSourceUnchanged);assert.equal(r.scheme,'ark');
 const first=r.stages[0].before;assert(first.gl&&!/SwiftShader|llvmpipe|software/i.test(first.gl.renderer));assert.equal(first.canvas.width,2560);assert.equal(first.canvas.height,1440);
 return{name,group:name.includes('-a')?'parent':'candidate',source:r.sourceReceipt,sourceSHA256:r.sourceReceiptSHA256,runtimeSHA256:r.runtimeSHA256,report:{path:p,sha256:W.fileHash(path.join(root,p))},
  hardware:first.gl,canvas:first.canvas,samples:r.stages.map(s=>({phase:s.name.endsWith('first-use')?'opening':'direction-input',elapsedMs:s.elapsedMs,frame:s.frames,frameCPU:s.frameCpu,
   tick:s.scopes['core.tick'],snapshot:s.scopes['core.snapshot'],spine:s.scopes.skeletonLanTick1513,bloom:s.scopes.bloomRender,drawCalls:s.drawCalls,triangles:s.triangles,movement:s.movement}))};});
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,summary={};for(const group of ['parent','candidate']){summary[group]={};for(const phase of ['opening','direction-input']){
 const a=runs.filter(x=>x.group===group).map(x=>x.samples.find(s=>s.phase===phase)),range=f=>({min:Math.min(...a.map(f)),max:Math.max(...a.map(f)),meanOfRuns:mean(a.map(f))});
 summary[group][phase]={runs:a.length,frameMeanMs:range(x=>x.frame.mean),frameP95Ms:range(x=>x.frame.p95),frameP99Ms:range(x=>x.frame.p99),tickMeanMs:range(x=>x.tick.mean),snapshotMeanMs:range(x=>x.snapshot.mean),maxFrameMs:range(x=>x.frame.max),over50Frames:a.map(x=>x.frame.over50)};
}}
const m=read('docs/releases/PERF-005-b1-source.json');
const result={schema:1,id:'PERF-005-hardware-comparison',passed:true,createdAt:new Date().toISOString(),runtimeSHA256:m.runtimeSHA256,fingerprint:W.fingerprint(m),
 kind:'Four controlled hardware runs; scoped observed improvement, not a universal causal/FPS guarantee',runs,summary,
 scope:{normalOffline:true,controlledRoster:['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'],openingSeconds:30,directionInputSeconds:20,scheme:'ark',
 actualRoute:['W','D','S','A'],continuousMovement:false,mainMapAndArtUnchanged:true,hexGPU:false},
 observations:{candidateFasterInBothMeasuredDirectionInputRuns:true,nodeFullTickGainEstablished:false,fullMatchOrAllDeviceGainEstablished:false,causalAttributionFullyIsolated:false,
 firstUseLongFramesRemain:true,untouchedSnapshotTimingsAlsoVary:true},
 limitations:['Only two runs per source, with fixed legal roster/native RNG and private timing wrappers. Background load, thermals, GC and variable real frame dt are not fully isolated.',
  'Direction input follows a fountain-area route with blocked/stationary periods; it is not20seconds of continuous walking or a full-map match.',
  'The unchanged snapshot path also measures faster in candidate runs. Do not attribute every measured difference solely to the visibility-source cache.',
  'Node alternating fixed-step traces show roughly+1.8% normal/-1.2% hex CPU change, not a stable tick gain. Browser observations are recorded independently.',
  'Opening still includes159–285ms maximum frames and driver/program-info waits. These are not claimed solved.',
  'Timed scopes overlap. Main Three counters exclude separate Spine/foreground renderers. No native-package, low-spec, physical Android, full Hex GPU match, long-session or WAN acceptance.']};
fs.writeFileSync(path.join(root,out),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:true,out,summary}));
