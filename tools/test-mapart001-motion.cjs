'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {extract,runtime,root,sha}=require('./test-mapart001-motion-capture.cjs'),mod=require('../art-source/mapart001/motion.cjs');
const transformed=mod.transform(runtime);assert.equal(mod.strip(transformed),runtime);const build=process.argv[4]?JSON.parse(fs.readFileSync(path.resolve(process.argv[4]))):null;const candidate=build?fs.readFileSync(path.join(root,build.game,'assets',build.runtime),'utf8'):transformed;if(build){assert.equal(sha(candidate),build.runtimeSHA256);for(const [start,end]of [['function feed41','/* SERVER_CLOCK_INTERP199_END */'],['function motionPose182','function motionWalkRate182']])assert.equal(extract(candidate,start,end),extract(transformed,start,end));}
const pct=(rows,p)=>[...rows].sort((a,b)=>a-b)[Math.min(rows.length-1,Math.floor(rows.length*p))];
function render(source,online,local,frames,fps){
 const start=frames[0].u,ctx=vm.createContext({LAN:{token:online?'fixture':null,lastEvent:0},MOTION182:{},BUFFER41:500,HOLD41:60,charX:start.x,charZ:start.z,mode:'idle',schwarzFrameMode149m:u=>u.anim==='move'?'walk':u.anim==='attack'?'attack':'idle'});
 vm.runInContext(extract(source,'function feed41','/* SERVER_CLOCK_INTERP199_END */')+'\n'+extract(source,'function motionPose182','function motionWalkRate182'),ctx);
 const view={net:{id:'fixture'},x:start.x,z:start.z};let next=0,live=null,prev=start,tFlash=Infinity,firstFlashError=null;
 const steps=[],records=[],trackingErrors=[],walkingErrors=[];let firstVisibleWalk=null;
 for(let now=0;now<=frames.at(-1).delivery+1300;now+=1000/fps){
  let flashFrame=false;while(next<frames.length&&frames[next].delivery<=now){
   const f=frames[next++];live=f.u;ctx.feed41({time:f.time,units:[f.u],events:f.events},f.delivery);for(const e of f.events)if(e.id>ctx.LAN.lastEvent){ctx.LAN.lastEvent=e.id;flashFrame=true;tFlash=now;}
  }
  if(!live)continue;
  if(local)ctx.mode=ctx.motionPose182(live,1/fps);else ctx.interp41(view,now);
  const x=local?ctx.charX:view.x,z=local?ctx.charZ:view.z,d=Math.hypot(x-prev.x,z-prev.z);prev={x,z};
  if(now<tFlash){steps.push(d);trackingErrors.push(Math.hypot(x-live.x,z-live.z));if(live.anim==="move")walkingErrors.push(Math.hypot(x-live.x,z-live.z));if(d>.00001&&firstVisibleWalk===null)firstVisibleWalk=now;}
  if(flashFrame&&firstFlashError===null)firstFlashError=Math.hypot(x-live.x,z-live.z);
  records.push([now,x,z]);
 }
 return {firstVisibleWalk,walkingMeanErrorToLastReceived:walkingErrors.reduce((sum,e)=>sum+e,0)/Math.max(1,walkingErrors.length),latestReceivedPositionErrorP95:pct(trackingErrors,.95),maxStep:Math.max(...steps),p95Step:pct(steps,.95),overTwoTimesWalk:steps.filter(s=>s>start.speed/fps*2).length,firstFlashError,finalError:Math.hypot(prev.x-live.x,prev.z-live.z),records};
}
function edge(source){
 const ctx=vm.createContext({LAN:{token:'t',lastEvent:0},BUFFER41:500,HOLD41:60});vm.runInContext(extract(source,'function feed41','/* SERVER_CLOCK_INTERP199_END */'),ctx);
 const unit=(x,alive=true)=>({id:'visible',x,z:0,alive,speed:12,kind:'hero'}),v={x:0,z:0,net:{id:'visible'}};
 const f=(t,units,events=[])=>{ctx.feed41({time:t/1000,units,events},t);ctx.interp41(v,t);return v.x;};
 f(0,[unit(0)]);f(100,[unit(1)]);f(200,[]);assert(!ctx.LAN.pos41.has('visible'));
 const reappeared=f(300,[unit(17)]);f(400,[unit(17,false)]);const respawn=f(500,[unit(10)]);
 const other=f(600,[unit(10.5)],[{id:33,from:'not-visible',type:'summon',kind:'flash'}]);assert(!ctx.LAN.pos41.has('not-visible'));
 const flashed=f(700,[unit(11)],[{id:49,from:'visible',type:'summon',kind:'flash'}]);ctx.LAN.lastEvent=49;
 f(800,[unit(11.8)],[{id:49,from:'visible',type:'summon',kind:'flash'}]);
 const afterDuplicateSamples=ctx.LAN.pos41.get('visible').length;const recalled=f(900,[unit(-13)],[{id:51,from:'visible',type:'recallComplete'}]);ctx.LAN.lastEvent=51;const newClock=f(0,[unit(24)]);const displacement=f(100,[unit(38)]);assert(Number.isFinite(other));return{reappeared,respawn,flashed,afterDuplicateSamples,recalled,newClock,displacement};
}
function main(){
 const file=path.resolve(process.argv[2]),capture=JSON.parse(fs.readFileSync(file)),tag=process.argv[3]||'candidate';
 assert.equal(capture.runtime,sha(runtime));const profiles={queued:capture.trace,stable:capture.trace.map(f=>({...f,delivery:f.recv+70}))},results={};
 for(const [name,frames]of Object.entries(profiles)){
  const runs=results[name]={};for(const fps of [30,60,120]){runs[fps]={};for(const [who,local]of [['owner',true],['teammate',false]]){
   const old=render(runtime,true,local,frames,fps),updated=render(candidate,true,local,frames,fps);
   assert.equal(updated.firstFlashError,0);if(local)assert.equal(updated.firstVisibleWalk,old.firstVisibleWalk);assert(updated.finalError<.04);assert.deepEqual(render(runtime,false,local,frames,fps),render(candidate,false,local,frames,fps),'Offline changed');
   delete old.records;delete updated.records;runs[fps][who]={old,updated};
  }}
 }
 const old=edge(runtime),updated=edge(candidate);
 assert.equal(updated.reappeared,17);assert.equal(updated.respawn,10);assert.equal(updated.flashed,11);assert.equal(updated.afterDuplicateSamples,2);assert.equal(updated.recalled,-13);assert.equal(updated.newClock,24);assert.equal(updated.displacement,38);
 const primary=results.queued[60].owner;assert(primary.updated.maxStep<primary.old.maxStep*.8);
 const hold=render(candidate,true,true,capture.trace.slice(0,capture.trace.findIndex((f,i)=>i>12&&f.u.anim==='move')+1),60);const lastSample=capture.trace.find((f,i)=>i>12&&f.u.anim==='move');const at=time=>hold.records.find(row=>row[0]>=lastSample.delivery+time);const error=row=>Math.hypot(row[1]-lastSample.u.x,row[2]-lastSample.u.z);assert(error(at(600))<.04&&error(at(1150))<.04);const report={passed:true,localInputToFirstWalkMs:primary.updated.firstVisibleWalk-capture.actions[0].at,simulatedOutage:{unit:'owner',lastPacketHadMove:true,errorAt600ms:error(at(600)),errorAt1150ms:error(at(1150)),serverDisconnectNotATest:true},runtimeSHA:sha(runtime),candidateRuntimeSHA:sha(candidate),captureSHA:sha(fs.readFileSync(file)),moduleSHA:sha(fs.readFileSync(path.join(root,'art-source/mapart001/motion.cjs'))),captureScriptSHA:sha(fs.readFileSync(path.join(root,'tools/test-mapart001-motion-capture.cjs'))),harnessSHA:sha(fs.readFileSync(__filename)),frames:capture.trace.length,delayMs:{minimum:Math.min(...capture.trace.map(x=>x.delivery-x.recv)),p95:pct(capture.trace.map(x=>x.delivery-x.recv),.95),max:Math.max(...capture.trace.map(x=>x.delivery-x.recv))},results,visibilityAndRespawn:{old,updated},limitations:'Real B3 SSE peer traces; identical 30/60/120 Hz render scheduling using extracted application functions. Camera, GPU and real WAN not measured. Stable profile replays ingress timestamps at constant 70 ms. Visibility re-entry and respawn exercised as explicit renderer fixtures.'};
 fs.writeFileSync(path.join(path.dirname(file),'compare-'+tag+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({primary,remote:results.queued[60].teammate,stable:results.stable[60],edge:updated,delays:report.delayMs},null,2))
}
main();




