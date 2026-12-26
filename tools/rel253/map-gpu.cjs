'use strict';
// Validate the combined REL253-03 capture without re-running a local game.
// Use only the retained-map compatible run from map-check.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const meta=require('../../docs/releases/2.5.3-source.json'), tag=path.basename(path.dirname(meta.game));
const folder=path.resolve('reports/rel253',tag,'map/final'),report=path.join(folder,'report.json');
const data=JSON.parse(fs.readFileSync(report,'utf8'));
assert(data.passed);assert.deepEqual(data.fingerprint,W.fingerprint(meta));
assert.equal(data.harnessSHA256,W.fileHash('tools/rel253/map-check.cjs'));assert.equal(data.runtimeSHA256,meta.runtimeSHA256);
assert.equal(data.runs.length,4);
const stats=[];
for(const [map,id]of Object.entries({forest:'sanctuary-forest-185',arena:'summoners-rift-14-1'})){
 for(const device of ['pc','mobile-simulated']){
  const r=data.runs.find(r=>r.name===map&&r.device===device);
  assert.equal(r.id,id);assert.equal(r.map.id,id);
  assert.equal(r.mode,map==='forest'?'visible-menu':'legacy-map-link');
  assert.equal(r.servedSHA256,data.runtimeSHA256);assert.deepEqual(r.errors,[]);
  assert.deepEqual(r.walk,data.server[id]);assert.equal(r.shots.length,5);
  assert.match(r.map.renderer,/Direct3D11/);assert.doesNotMatch(r.map.renderer,/swiftshader|basic render driver|software/i);
  const routes=[...r.walk.initial,...r.walk.after];
  for(const phase of [r.walk.initial,r.walk.after]){
   assert.equal(phase.length,12);
   for(const lane of [0,1,2])for(const team of ['A','E'])for(const direction of ['in','out']){
    const row=phase.find(q=>q.lane===lane&&q.team===team&&q.direction===direction);
    assert(row&&row.ticks>1&&row.miss<1.2);
   }
  }
  for(const label of ['gate0','gate1','gate2','basewall','wall']){
   const shot=r.shots.find(s=>s.spot.label===label);
   assert(shot&&shot.viewed.alive&&shot.viewed.walkable);
   assert.equal(shot.sha256,W.fileHash(path.join(folder,[device,map,label].join('-')+'.png')));
  }
  stats.push({id,device,shots:r.shots.length,routes:routes.length,maxDeviation:Math.max(...routes.map(r=>r.miss))});
 }
}
console.log(JSON.stringify({report,sha256:W.fileHash(report),stats},null,2));
