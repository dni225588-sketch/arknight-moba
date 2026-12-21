'use strict';
// BOSS-235-04: normal game entry + an isolated local Match fixture. No game bytes changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs'),{load}=require('../art-source/duke234/trial-test.cjs');
const [tag,device]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'..'),{game,meta,fp,runtime}=load(path.join(root,'.local/duke234',tag+'.json'));
const dest='reports/duke235/'+tag+'/visual-'+device+'/'+Date.now(),dir=path.resolve(root,dest);
fs.mkdirSync(dir,{recursive:true});
const report={
 task:'BOSS-235-04',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'simulated-mobile':'headless-desktop',
 method:'Isolated Edge with silent output. Normal game roster and quick deployment, isolated completed trial save. CDP acquires references to original Match, lane and camera. AI off, leveled actors and positioned, stunned lane minions for a deterministic cast. Real Match skill and snapshot path. Web Audio buffer playback observed on a silent software sink; no device or hardware claims.',
 shots:[],checks:[],errors:[],passed:false
};
let host,browser,page;
async function shot(label){
 const file=path.join(dir,label+'.png');
 await page.screenshot({path:file,timeout:25000});
 report.shots.push({path:dest+'/'+label+'.png',sha256:W.fileHash(file)});
}
async function listen(){
 const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
 host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 for(let i=0;i<120;i++){
  assert.equal(host.exitCode,null);
  if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return origin;
  await new Promise(ok=>setTimeout(ok,180));
 }
 throw Error('Local server not ready');
}
async function status(label){
 const row=await page.evaluate(label=>{
  const {p,q,v,m}=window.courtTest;
  return {label,time:m.t,fx:__DUKE234_VISUAL.status(),hero:p.hero,hp:p.hp,blood:p.mp,qStun:q.stun,qHP:q.hp,rEnemy:v.hero,rHP:v.hp,
   audio:window.visualAudio235.map(({buffer,...r})=>r)};
 },label);
 report.checks.push(row);console.log(label,row.time.toFixed(2),row.fx.events,'sounds',row.fx.sounds);return row;
}
async function enter(){
 const origin=await listen();
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>{if(report.errors.length<8)report.errors.push(String(e.stack||e).slice(0,520))});
 await page.addInitScript(()=>{
  localStorage.setItem('ark-scheme-chosen','1');
  localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'duke235-test'}));
  const RealContext=window.AudioContext;
  window.AudioContext=class extends RealContext{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
  const play=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect,gains=new WeakMap();
  window.visualAudio235=[];
  AudioNode.prototype.connect=function(node,...args){
    if(this instanceof AudioBufferSourceNode && node instanceof GainNode)gains.set(this,node.gain);
    return connect.call(this,node,...args);
  };
  AudioBufferSourceNode.prototype.start=function(when,...args){
   const out=play.call(this,when,...args),buffer=this.buffer;
   if(window.recording235&&buffer&&buffer.duration<=2){
    const now=this.context.currentTime;
    window.visualAudio235.push({length:buffer.length,rate:buffer.sampleRate,state:this.context.state,at:Math.max(when||now,now),
     gain:gains.get(this)?.value||0,nonzero:buffer.getChannelData(0).some(n=>Math.abs(n)>.001),buffer});
   }return out;
  };
 });
 const tap=loc=>mobile?loc.tap():loc.click();
 const runtimeURL=origin+'/assets/'+meta.runtime;
 const served=page.waitForResponse(r=>r.url()===runtimeURL&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=await served;assert.equal(report.servedSHA256,fp.runtimeSHA256);
 const cdp=await page.context().newCDPSession(page);
 const marker='const s=local23.snapshot(\'A\');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++';
 assert.equal(runtime.split(marker).length,2);
 const where=runtime.slice(0,runtime.indexOf(marker)).split('\n');
 await cdp.send('Debugger.enable');
 const {breakpointId}=await cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber:where.length-1,columnNumber:where.at(-1).length});
 cdp.on('Debugger.paused',async({callFrames,hitBreakpoints})=>{
   try{
     if(hitBreakpoints.includes(breakpointId)){
       const expression='window.courtTest={m:local23,lan:LAN,sync:syncLocal23,project:worldToScreen,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()}};true';
       const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression});
       if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
       assert.equal(r.result.value,true);report.probeAttached=true;
       await cdp.send('Debugger.removeBreakpoint',{breakpointId});
     }
   }catch(err){report.errors.push(String(err));console.error(err)}
   finally{await cdp.send('Debugger.resume').catch(()=>{})}
 });
 await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first());
 await tap(page.locator('#draftQuick149s'));
 await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
 await page.locator('#matchDeployment').waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__TACTICALUI?.state().hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
 await cdp.send('Debugger.disable');await cdp.detach();
 assert(report.probeAttached,'Fixture did not attach to local match');
 await page.waitForFunction(()=>__DUKE234_VISUAL.status().nativeAudio.ready.length===6);
 console.log('deployed',dest);
 report.setup=await page.evaluate(()=>{
  const api=courtTest,m=api.m,p=m.players.find(u=>u.id==='local23');
  const foes=m.players.filter(u=>u.team!==p.team&&!['duke234','surtr','mudrock','ascln','skadi'].includes(u.hero)),[q,v]=foes;
  m.wave=999999;m.ai=()=>{};m.t=40;
  for(const u of m.players){
   Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0]});
   m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
  }
  Object.assign(p,{x:0,z:-12});api.focus(p.x,p.z);
  Object.assign(q,{x:0,z:0});Object.assign(v,{x:0,z:14});
  const ally=m.players.find(u=>u!==p&&u.team===p.team);
  Object.assign(ally,{x:8,z:8});
  for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<32)u.cd=999;
  Object.assign(api,{p,q,v,ally,log:[]});
  const emit=m.emit;
  m.emit=function(e){
   const out=emit.call(m,e);
   if(e.type==='duke234'){
    api.log.push({t:m.t,...e});
    if(e.action==='take')api.impactHP=api.lane.map(u=>u.hp);
   }
   return out;
  };
  api.sync();
  return {actor:p.hero,foes:[q.hero,v.hero],models:__DUKE234_VISUAL.status().ready,range:m.c.heroes.duke234.skills[2].range};
 });
 assert.deepEqual([...report.setup.models].sort(),['amber234','duke234','gift','spawn234','touch']);
 await page.waitForTimeout(600);
 await shot('idle');
}
async function run(){
 await enter();
 const wait=fn=>page.waitForFunction(fn,null,{timeout:18000});
 report.q=await page.evaluate(()=>{
  const {m,p,q,sync}=courtTest;
  window.recording235=true;
  const ok=m.skill(p,0,q);sync();
  return {time:m.t,ok,instant:q.stun};
 });
 assert(report.q.ok);assert.equal(report.q.instant,.35);
 await wait(()=>__DUKE234_VISUAL.status().events.stun===1);
 await shot('q-contact');await status('contact');
 await wait(()=>__DUKE234_VISUAL.status().events.stun===2);
 await shot('q-residence');await status('residence');
 report.q.stuns=await page.evaluate(()=>courtTest.log.filter(e=>e.action==='stun'&&e.to===courtTest.q.id));
 assert.equal(report.q.stuns.length,2);
 assert(Math.abs(report.q.stuns[1].t-report.q.time-2)<.051);
 await wait(()=>courtTest.m.bloodCourt234.zones.length===0);
 await status('q-end');
 report.r=await page.evaluate(()=>{
  const api=courtTest,{p,v,q,m,lan,sync}=api;
  Object.assign(q,{x:10,z:-8});
  m.spawnWave();
  const lane=m.units.filter(u=>u.team==='E'&&u.kind==='minion'&&u.alive).slice(-4);
  lane.forEach((u,i)=>Object.assign(u,{x:0,z:[-6,1,8,17][i],hp:2500,maxHp:2500,stun:15,cd:999}));
  const target=[...lane.slice(0,3),v];
  p.mp=100;v.hp=130;api.lane=lane;
  sync();
  const {duke234}=lan.snapshot.units.find(u=>u.id===p.id);
  const at=u=>({id:u.id,x:u.x,z:u.z,hp:u.hp,visible:m.visible(p.team,u)});
  return {hero:at(v),unlocked:duke234.unlocked,targetId:duke234.targetId,range:m.c.heroes.duke234.skills[2].range,
   distance:Math.hypot(v.x-p.x,v.z-p.z),targets:target.map(at),rear:at(lane.at(-1))};
 });
 const r=report.r;
 assert.equal(r.range,32);assert(r.distance>24&&r.unlocked&&r.targetId===r.hero.id);
 assert(r.targets.every(u=>u.visible)&&r.rear.visible);
 await page.waitForTimeout(300);
 await shot('r-ready');
 const aim=await page.evaluate(()=>{const {project,p}=courtTest;const z=project(p.x,0,p.z+12);return {x:z.x,y:z.y}});
 if(mobile){
  const box=await page.locator('#mobileSkill2').boundingBox();assert(box);
  const touch=await page.context().newCDPSession(page),point={x:box.x+box.width/2,y:box.y+box.height/2};
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+55,y:point.y}]});
  await page.waitForTimeout(160);await shot('r-aim');r.aim=await page.evaluate(()=>__TACTICALUI.indicator());
  await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await touch.detach();
 }else{
  await page.mouse.move(aim.x,aim.y);await page.keyboard.press('r');await page.waitForTimeout(150);
  await shot('r-aim');r.aim=await page.evaluate(()=>__TACTICALUI.indicator());await page.mouse.click(aim.x,aim.y,{button:'right'});
 }
 console.log('aim',r.aim);
 assert.equal(r.aim?.range,32);assert.equal(r.aim.slot,2);assert.equal(r.aim.targets,4);assert.equal(r.aim.shape,'line');
 assert(await page.evaluate(()=>{
  const {p,v,m,sync}=courtTest;
  const fx=__DUKE234_VISUAL,paint=fx.paint,proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
  const phases=courtTest.column={charge:0,beam:0,after:0};
  fx.paint=function(...args){
   proto.stroke=function(...a){
    if(this.strokeStyle==='#ff7e66')phases.charge++;
    if(this.strokeStyle==='#ffe0a2')phases.beam++;
    if(m.t-start>1.2&&(this.strokeStyle==='#ffe0a2'||this.strokeStyle==='#ff7e66'))phases.after++;
    return stroke.apply(this,a);
   };
   try{return paint.apply(this,args)}finally{proto.stroke=stroke}
  };
  const start=m.t,ok=m.skill(p,2,v);sync();return ok;
 }));
 await wait(()=>courtTest.column.charge>0);
 await wait(()=>__DUKE234_VISUAL.status().events.take===1);
 await shot('r-hit');await status('impact');
 await page.waitForTimeout(430);await shot('r-spawn');await status('spawn');
 r.after=await page.evaluate(()=>{
  const {p,v,m,lane,log}=courtTest;
  const capture=action=>log.filter(e=>e.action===action);
  return {body:p.hero,foe:v.hero,alive:v.alive,impactHP:courtTest.impactHP,laterHP:lane.map(u=>u.hp),column:capture('r'),stops:capture('rHit'),spawns:capture('spawn'),
   projected:__DUKE234_VISUAL.status().summons};
 });
 const a=r.after;
 assert.deepEqual(a.body,a.foe);assert(!a.alive);
 assert.equal(a.stops.length,1);assert.equal(a.column.length,1);assert.equal(a.column[0].tz-a.column[0].z,32);
 assert.equal(a.stops[0].to,r.hero.id);assert.equal(a.stops[0].tz,r.hero.z);
 assert.equal(a.spawns.length,4);assert.equal(new Set(a.spawns.map(e=>e.to)).size,4);
 for(const u of r.targets)assert.equal(a.spawns.filter(e=>Math.hypot(e.tx-u.x,e.tz-u.z)<.001).length,1);
 // Only direct column hits end here. The newly spawned melee pets can hit the rear minion on subsequent ticks.
 assert(a.impactHP.slice(0,3).every(n=>n<2500));assert.equal(a.impactHP[3],r.rear.hp);
 await wait(()=>__DUKE234_VISUAL.status().events.return===1);
 await shot('returned');
 await wait(()=>courtTest.m.t-courtTest.log.find(e=>e.action==='spawn').t>10.5);
 await page.waitForTimeout(1100);
 const tail=await status('cleanup');
 await shot('cleanup');
 report.column=await page.evaluate(()=>courtTest.column);
 assert.equal(tail.hero,'duke234');assert.equal(tail.fx.summons,0);
 assert(report.column.charge>0&&report.column.beam>0,'R charge and beam');
 assert.equal(report.column.after,0,'R still drawing after the effect ends');
 for(const key of ['q','r','take','return'])assert.equal(tail.fx.events[key],1,key);
 assert.equal(tail.fx.events.spawn,4);assert.equal(tail.fx.events.stun,2);
 assert.equal(tail.fx.active,0,'effect cleanup');assert.equal(tail.fx.playing,0,'audio cleanup');
 const native=tail.fx.nativeAudio;
 assert.equal(native.stalled,0,'audio clock');assert.deepEqual(native.failed,[]);assert.deepEqual(native.fallback,{});
 for(const key of ['q','spawn'])assert.equal(native.played[key],1,'one audible '+key+' per cast');
 for(const {clip,duration} of native.last)assert(tail.audio.some(a=>Math.abs(a.length/a.rate-duration)<.0001&&a.nonzero&&a.state==='running'),'native sound '+clip);
 for(const len of [.35,.97,.85,.66])assert(tail.audio.some(a=>a.length===Math.floor(22050*len)&&a.nonzero&&a.state==='running'),'audio '+len);
 assert.equal(tail.audio.filter(a=>a.length===Math.floor(22050*.97)&&a.rate===22050).length,1);
 await audioReview();
 assert.deepEqual(report.errors,[]);report.passed=true;
}
async function audioReview(){
 // Replay the observed WebAudio cue buffers to a mono software track while preserving their gains and timing.
 const b64=await page.evaluate(async()=>{
  const seq=visualAudio235.filter(a=>a.state==='running'&&a.nonzero&&a.gain>0);
  const begin=seq[0].at,rate=22050;
  const size=Math.ceil(rate*(Math.max(...seq.map(a=>a.at+a.buffer.duration))-begin+.1));
  const off=new OfflineAudioContext(1,size,rate);
  for(const a of seq){
   const node=off.createBufferSource(),gain=off.createGain();
   node.buffer=a.buffer;gain.gain.value=a.gain;node.connect(gain);gain.connect(off.destination);node.start(a.at-begin);
  }
  const samples=(await off.startRendering()).getChannelData(0),pcm=new Int16Array(size);
  for(let i=0;i<size;i++)pcm[i]=Math.round(Math.min(1,Math.max(-1,samples[i]))*32767);
  const bytes=new Uint8Array(pcm.buffer);let binary='';
  for(let i=0;i<bytes.length;i+=4096)binary+=String.fromCharCode(...bytes.subarray(i,i+4096));
  return btoa(binary);
 });
 const pcm=Buffer.from(b64,'base64'),header=Buffer.alloc(44);
 header.write('RIFF');header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);
 header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(22050,24);header.writeUInt32LE(44100,28);
 header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
 const mix=dest+'/review.wav';fs.writeFileSync(mix,Buffer.concat([header,pcm]));report.audio={path:mix,sha256:W.fileHash(mix),
  method:'Offline mono playback of observed short WebAudio buffers with measured gain and start times. No physical speaker or microphone capture.'};
}
run().catch(async e=>{
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page)await shot('failure').catch(()=>{});
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();host?.kill();
});
