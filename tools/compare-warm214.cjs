'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname,'..');
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));
const relative = file => path.relative(root,file).split(path.sep).join('/');
const rounded = value => Number(value.toFixed(2));
const observedEffects = [
  'ordinary/exusiai/Q/flow_02+flow_04',
  'ordinary/logos/R/andi+qiliu_black (3)',
  'projectile/silence2/attack/trails',
  'particle/talulah/Q/impact/wall_02_add+center_star_01'
];
const frameStats = (stats) => ({
  frames:stats.n,meanMs:rounded(stats.mean),p95Ms:rounded(stats.p95),p99Ms:rounded(stats.p99),
  worstMs:rounded(stats.max),over50ms:stats.over50,over100ms:stats.over100
});

function peakWindow(rows, logs, from, until) {
  const window = rows.filter(frame=>frame.gameTime>=from && frame.gameTime<until);
  assert(window.length>=5,'Missing sample window '+from+'..'+until);
  let queryMs=0, queryCount=0, maxWait=0;
  const canvasCounts={};
  for (const frame of window) {
    const start=frame.time-frame.cpu;
    const calls=logs.filter(call=>call.time>=start-.01 && call.time<=frame.time+.01);
    for(const call of calls){
      queryMs+=call.dt; queryCount++; maxWait=Math.max(maxWait,call.dt);
      canvasCounts[call.canvas]=(canvasCounts[call.canvas]||0)+1;
    }
  }
  return {from,until,callbacks:window.length,longestFrameMs:rounded(Math.max(...window.map(frame=>frame.dt))),
    longestCallbackMs:rounded(Math.max(...window.map(frame=>frame.cpu))),
    programWaitMs:rounded(queryMs),longestProgramWaitMs:rounded(maxWait),queryCount,canvasCounts};
}

function runData(directory, runtime) {
  const dir=path.resolve(root,directory),file=path.join(dir,'report.json'),r=read(file);
  assert(r.passed && r.productSourceUnchanged && r.shaderErrors.length===0,file);
  assert.equal(r.runtimeSHA256,runtime,file);
  assert.equal(r.sessions.length,1,'Use a fresh browser per run');
  const session=r.sessions[0],initial=session.initial;
  assert(initial.gl.renderer.includes('NVIDIA') && initial.gl.renderer.includes('D3D11') && initial.checkShaderErrors!==false);
  const [opening,walk,skirmish]=r.stages;
  assert.equal(walk.name,'c0-walk'); assert.equal(r.scheme,'ark'); assert.equal(initial.roster.length,10);
  assert(walk.movement.pathDistance>50 && opening.elapsedMs>18500 && walk.elapsedMs>17000);
  const rowsFile=path.join(dir,walk.name+'-frames.json'),rows=read(rowsFile);
  const logs=r.glCalls.filter(call=>call.name==='getProgramInfoLog' && call.phase===walk.name);
  let fight=null;
  if(skirmish){
    const fightFile=path.join(dir,skirmish.name+'-frames.json'),frames=read(fightFile);
    const active=frames.filter(frame=>frame.time<=frames[0].time+1200);
    const reads=r.glCalls.filter(call=>call.phase===skirmish.name && call.name==='getProgramInfoLog' &&
      active.some(frame=>call.time>=frame.time-frame.cpu-.01 && call.time<=frame.time+.01));
    fight={...frameStats(skirmish.frames),combat:skirmish.combat,framesSHA256:W.fileHash(fightFile),
      first1200ms:{frames:active.length,synchronousReads:reads.length,waitingMs:rounded(reads.reduce((sum,row)=>sum+row.dt,0))}};
  }
  return {report:relative(file),reportSHA256:W.fileHash(file),framesSHA256:W.fileHash(rowsFile),
    data:{renderer:initial.gl.renderer,browser:r.browserVersion,canvas:initial.canvas,roster:initial.roster.map(p=>p.hero)},
    entryMs:session.entryMs,opening:frameStats(opening.frames),walking:frameStats(walk.frames),walkingTickP95Ms:rounded(walk.scopes['core.tick'].p95),
    pathDistance:rounded(walk.movement.pathDistance),firstContact:peakWindow(rows,logs,21.8,22.5),nextContact:peakWindow(rows,logs,22.8,23.5),
    walkingProgramQueries:{count:logs.length,totalMs:rounded(logs.reduce((n,v)=>n+v.dt,0))},
    skirmish:fight,
    warmup:{errors:initial.warmup.errors,timedOut:initial.warmup.timedOut,leases:initial.warmup.leases,
      observedEffects:observedEffects.filter(effect=>initial.warmup.covered.includes(effect)),
      mapMaterials:initial.warmup.covered.filter(effect=>effect.startsWith('map/'))}};
}

function main(){
  const [parentSource,candidateSource,output,...pairs]=process.argv.slice(2);
  assert(pairs.length>=4 && pairs.length%2===0,'Use parent source, candidate source, output and at least two parent/candidate run-directory pairs');
  const parent=read(path.resolve(root,parentSource)),candidate=read(path.resolve(root,candidateSource));
  const before=[],after=[];
  for(let i=0;i<pairs.length;i+=2){
    before.push(runData(pairs[i],parent.runtimeSHA256));
    after.push(runData(pairs[i+1],candidate.runtimeSHA256));
  }
  for(const r of [...before,...after]){
    assert.deepEqual(r.data,before[0].data,'Mismatched renderer, roster, browser, or canvas');
    assert(Math.abs(r.pathDistance-before[0].pathDistance)<.1,'Movement route changed');
  }
  const reproduced=before.every(r=>r.firstContact.programWaitMs>45 && r.firstContact.queryCount>=2);
  const fixed=after.every(r=>r.firstContact.queryCount===0 && r.firstContact.longestFrameMs<100 &&
    r.warmup.errors.length===0 && r.warmup.timedOut===0 && r.warmup.observedEffects.length===observedEffects.length);
  const result={schema:1,id:'WARM-214',passed:reproduced&&fixed,runtimeSHA256:candidate.runtimeSHA256,
    parentRuntimeSHA256:parent.runtimeSHA256,scenario:'同一台 PC、Edge 硬件渲染、十人离线快速对局、20 秒开局和 18 秒方向输入。',
    criteria:{parentReproduces:reproduced,allCandidateRunsClearTarget:fixed,firstContactGameSeconds:[21.8,22.5],candidateFirstContactRequires:'zero synchronous first-use program log queries during frame callbacks and frame intervals below 100 ms'},
    before,after};
  fs.writeFileSync(path.resolve(root,output),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({passed:result.passed,before:before.map(r=>r.firstContact),after:after.map(r=>r.firstContact)}));
  if(!result.passed)process.exitCode=1;
}
if(require.main===module)main();
