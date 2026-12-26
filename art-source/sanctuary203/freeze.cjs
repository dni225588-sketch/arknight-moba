'use strict';
// Maintainer-only snapshot generation from the reviewed isolated candidate.
// The reusable index.cjs consumes only the frozen local JSON data.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),cp=require('child_process');
const root=path.resolve(__dirname,'../..'),dir=__dirname,sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const k of ['PIT_FIFTH','PIT_ALT','PIT_EXTRA_RUNS','EDGE_061_MOVE_FACADE','EDGE_061_MORE_FACADE','EDGE_061_DENSE_PANELS','EDGE_MORPH_TARGETED'])process.env[k]='0';
for(const k of ['ARCHITECTURE203_COMBINED','PIT_BALANCED','PIT_CLOSURE_TEST','PIT_CLOSURE_SAFE','PIT_PANEL_FIT','PIT_DRAGON_FIT','EDGE_061_CUSTOM_PANEL','EDGE_061_CLIPPED_CORE'])process.env[k]='1';process.env.EDGE_ALIGNED_VARIANT='facilityplus061';
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),runtime=html.match(/runtime-05-[a-f0-9]{20}\.js/)[0],before=fs.readFileSync(path.join(game,'assets',runtime),'utf8');
assert.equal(sha(before),'a62dda6621869a929f3944193663ffcb677e8d6c42c3c71c849fb7007de20494','canonical source runtime changed');
let after=require('../../tools/experiment-continuous-paving203.cjs').patchRuntime(before);
after=after.replace(/window\.__EDGE_ALIGNED_FIXTURE202=\{mapId:id,wallCount:pairs\.length,solids:out\.length,hash:[^;]+;/,'').replace('window.__EDGE_ALIGNED_FIXTURE202.actualMapJSON=JSON.stringify(m);','');
assert(!after.includes('__EDGE_ALIGNED_FIXTURE202'),'preview debug fixture survived');
after=after.replace('window.__EDGE_ORIGINAL_POINTS202=','const SANCTUARY203_ORIGINAL_POINTS=').replaceAll('window.__EDGE_ORIGINAL_POINTS202','SANCTUARY203_ORIGINAL_POINTS');
assert(after.includes('const SANCTUARY203_ORIGINAL_POINTS='));
after='/* SANCTUARY203_REVIEWED_GEOMETRY */\n'+after;
const src=path.join(dir,'.freeze-before.tmp'),dst=path.join(dir,'.freeze-after.tmp');
fs.writeFileSync(src,before);fs.writeFileSync(dst,after);
try{const p=cp.spawnSync('py',['-3',path.join(dir,'freeze-plan.py'),src,dst,path.join(dir,'runtime-edits.json')],{encoding:'utf8',maxBuffer:1000000});if(p.status!==0)throw Error(p.stderr||p.stdout);console.log(p.stdout.trim())}finally{fs.unlinkSync(src);fs.unlinkSync(dst)}
const original=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).maps17['sanctuary-forest-185'].map,next=JSON.parse(fs.readFileSync(path.join(root,'reports/sanctuary/architecture203-candidate-map.json'))),wallEdits=next.walls23.filter((w,i)=>JSON.stringify(w.points)!==JSON.stringify(original.walls23[i].points)).map(w=>({id:w.id,points:w.points}));
assert.equal(sha(JSON.stringify(original)),'466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4');
assert.equal(sha(JSON.stringify(next)),'e8711b1eb54c34f932edc5b61b859e4a5651ff4cd367953e4c2672654a0e55dd');
const spec={schema:'sanctuary203-map-v1',mapId:original.id,sourceMapSHA256:sha(JSON.stringify(original)),targetMapSHA256:sha(JSON.stringify(next)),wallEdits,rendering:{laneWidth:12,nativeGroutY:.037,nativeBevelTopY:.060,originalMapPreserved:'use separate original game entry; do not switch visual/collision independently'},provenance:{canonicalRuntime:runtime,sourceMap:'source grass199/lan-config.json; unchanged',review:'reports/sanctuary/architecture203-pc-*',collision:'18 highground footprints, two pit walls, previously reviewed jungle candidates; final same-hash runtime tests required'}};
fs.writeFileSync(path.join(dir,'map-edits.json'),JSON.stringify(spec));
console.log(JSON.stringify({mapEdits:wallEdits.length,sourceMap:spec.sourceMapSHA256,targetMap:spec.targetMapSHA256,runtimeEditsSHA256:sha(fs.readFileSync(path.join(dir,'runtime-edits.json')))}));
