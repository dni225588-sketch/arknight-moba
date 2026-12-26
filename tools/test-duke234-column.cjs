'use strict';
// node tools/test-duke234-column.cjs bN
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^b[1-9]\d*$/.test(tag),'Expected bN preview tag');
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8');
assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
const parts=runtime.split(/\/\* DUKE234_VISUAL_(?:BEGIN|END) \*\//);
assert.equal(parts.length,3,'Expected one visual module');
const visual=new vm.Script(parts[1],{filename:ctx.meta.runtime});
const report={task:'BOSS-234-05',tag,runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,
  harnessSHA256:W.fileHash(__filename),passed:false,checks:[],
  method:'Unmodified visual module from the verified runtime in a fresh Node VM per case. Synthetic snapshots, mock Spine/Canvas, projection probes for R endpoints, natural expiry and combatClear. No visual or audio acceptance.'};
const noop=()=>{};
class MockSpine {readSkeletonData(){return {}} setAnimation(){} apply(){} updateWorldTransform(){}}

async function check(name,batched,action,other=false){
  const row={name,passed:false};
  report.checks.push(row);
  try{
    const points=[],LAN={active:true,views:new Map(),lastEvent:0};
    const sandbox={window:{},MODELS:{},models:{},HERO_UNITS:{},minions:[],LAN,
      MODEL_HEIGHT153:{chen:{height:1,scale:1}},TARGET_H:1,loadImage:async()=>({}),
      spine:new Proxy({},{get:()=>MockSpine}),audioCtx:null,pxPerWorld:()=>1,
      uctx:new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop}),
      worldToScreen(x,y,z){if(y===3.4)points.push([x,z]);return {x,y:z};},
      loadModel:async()=>({data:{findAnimation:()=>({})},skeleton:new MockSpine(),state:{setAnimation:noop,apply:noop,clearTrack:noop,getCurrent:noop}}),loadModels23:noop,mobileLegacyHero177:noop,lanFrame:noop,mobPlay:noop,
      lanSync(s){LAN.snapshot=s;LAN.lastEvent=s.events.at(-1)?.id??LAN.lastEvent;},
      combatClear:noop,lanStartView:noop};
    visual.runInNewContext(sandbox);
    await sandbox.loadModel(sandbox.MODELS.duke234);
    const api=sandbox.window.__DUKE234_VISUAL;
    const sync=(time,events=[])=>sandbox.lanSync({time,units:[],events});
    const cast={type:'duke234',action:'r',id:1,time:80,from:'a',x:0,z:0,tx:24,tz:0,duration:.35};
    const casts=[cast],hit=action?[{...cast,id:3,time:80.35,action,tx:14,tz:1}]:[];
    if(other)casts.push({...cast,id:2,from:'b',x:-5,z:4,tx:-5,tz:28});
    if(!batched)sync(80,casts);
    sync(80.35,batched?casts.concat(hit):hit);
    sync(80.79);api.paint();
    row.actual=points.slice();
    row.expected=other?[[-5,4],[-5,28]]:[];
    row.expected.push([0,0],action?[14,1]:[24,0]);
    sync(82);api.paint();row.afterExpiry=api.status().active;
    sync(83,[{...cast,time:83,id:4}]);assert.equal(api.status().active,1);
    sandbox.combatClear();row.afterReset=api.status().active;
    assert.equal(row.afterExpiry,0);assert.equal(row.afterReset,0);
    assert.deepEqual(row.actual,row.expected);
    row.passed=true;
  }catch(e){row.error=String(e.stack||e).slice(0,640);}
}
async function run(){
  for(const action of ['rHit','take']){
    await check('separate-'+action,false,action);
    await check('batched-'+action,true,action);
  }
  await check('miss',false,null);
  await check('other-caster',false,'rHit',true);
  await check('batched-other-caster',true,'rHit',true);
  report.passed=report.checks.every(c=>c.passed);
  const dir=path.join(root,'reports/duke234');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'column-'+tag+'.json'),JSON.stringify(report,null,2)+'\n');
  console.log(tag,report.checks.map(c=>c.name+' '+(c.passed?'PASS':'FAIL')).join(', '));
  if(!report.passed)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
