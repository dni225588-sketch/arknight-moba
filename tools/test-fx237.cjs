'use strict';
// FX-237. Run node tools/test-fx237.cjs b22 pc (or mobile). Adapted from test-duke235-visual.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs'),{load}=require('../art-source/duke234/trial-test.cjs');
const [tag,device]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'..'),{game,meta,fp,runtime}=load(path.join(root,'.local/duke234',tag+'.json'));
const release=require('../docs/releases/2.1.2-source.json');
assert.equal(W.fileHash(path.join(root,'docs/releases/2.1.2-source.json')),'c497288d689fe7b41920411ef753b35c253d5550017c3e5b770aea8f792f1050');
for(const key of ['coreSHA256','configSHA256','embeddedCoreSHA256'])assert.equal(meta[key],release[key],key);
const dest='reports/fx237/'+tag+'/visual-'+device+'/'+Date.now(),dir=path.resolve(root,dest);
fs.mkdirSync(dir,{recursive:true});
const report={
 task:'FX-237',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'mobile-simulated':'headless-desktop',
 method:'Isolated Edge with silent output. Normal game roster and quick deployment, isolated completed trial save. CDP acquires references to original Match, lane and camera. AI off, leveled actors and positioned, stunned lane minions for a deterministic cast. Real Match attack, skill and snapshot paths. PC keyboard / emulated touch aiming, scripted casts. Capture selected painted frames by briefly holding subsequent animation callbacks. Cue intervals may include this pause. Web Audio buffer playback observed on a silent software sink; no device or hardware claims.',
 shots:[],frames:[],checks:[],errors:[],passed:false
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
   audio:window.fxAudio237.map(({buffer,...r})=>r)};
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
  localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'fx237-test'}));
  const raf=window.requestAnimationFrame.bind(window);
  // Hold the next animation callback only while the screenshot is collected.
  // Never edit effect positions, timers, gameplay events, or drawing commands.
  window.requestAnimationFrame=function(callback){
   return raf(function step(t){
    if(window.hold237&&performance.now()<window.hold237.deadline)return raf(step);
    callback(t);
   });
  };
  const RealContext=window.AudioContext;
  window.AudioContext=class extends RealContext{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
  const play=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect,gains=new WeakMap();
  window.fxAudio237=[];
  AudioNode.prototype.connect=function(node,...args){
    if(this instanceof AudioBufferSourceNode && node instanceof GainNode)gains.set(this,node.gain);
    return connect.call(this,node,...args);
  };
  AudioBufferSourceNode.prototype.start=function(when,...args){
   const out=play.call(this,when,...args),buffer=this.buffer;
   if(window.recording237&&buffer&&buffer.duration<=3){
    const now=this.context.currentTime;
    window.fxAudio237.push({length:buffer.length,rate:buffer.sampleRate,state:this.context.state,at:Math.max(when||now,now),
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
 const paint=runtime.match(/function paint\(\)\{\s+const snap=LAN\.snapshot;\s+if\(!snap\|\|!LAN\.active\|\|!rigs\.size\)return;\s+c\.save\(\)/);
 assert(paint,'unique Court paint hook');
 const lines=runtime.slice(0,paint.index+paint[0].lastIndexOf('c.save()')).split('\n');
 await cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber:lines.length-1,columnNumber:lines.at(-1).length,
   condition:'(window.peek237=()=>({clock,effects}),false)'});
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
 await page.waitForFunction(()=>typeof window.peek237==='function');await cdp.send('Debugger.disable');await cdp.detach();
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
  const fx=__DUKE234_VISUAL,paint=fx.paint;
  api.plan=[];
  fx.paint=function(...args){
   const result=paint.apply(this,args);
   const wanted=api.plan[0];
   if(!wanted||window.hold237)return result;
   const {clock,effects}=window.peek237();
   const found=effects.find(e=>e.action===wanted.action && clock-e.at>=wanted.age);
   if(!found)return result;
   const frame={...wanted,matchTime:m.t,clock,age:clock-found.at,effect:{...found},actor:p.hero,
    active:effects.map(({action,at,life,tx,tz})=>({action,tx,tz,age:clock-at,life}))};
   window.hold237={frame,deadline:performance.now()+6000};
   api.plan.shift();
   return result;
  };
  api.sync();
  return {actor:p.hero,foes:[q.hero,v.hero],models:__DUKE234_VISUAL.status().ready,range:m.c.heroes.duke234.skills[2].range};
 });
 report.renderer=await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl2'),d=gl?.getExtension('WEBGL_debug_renderer_info');
  return {renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],touch:navigator.maxTouchPoints};
 });
 assert.deepEqual([...report.setup.models].sort(),['amber234','duke234','gift','spawn234','touch']);
 await page.waitForTimeout(600);
 await shot('idle');
}
async function arm(...paths){
 await page.evaluate(plan=>{courtTest.plan=plan},paths.map(([label,action,age])=>({label,action,age})));
}
async function frame(label){
 await page.waitForFunction(()=>window.hold237,null,{polling:30,timeout:8000});
 const data=await page.evaluate(()=>window.hold237.frame);
 report.frames.push(data);
 assert.equal(data.label,label);
 assert(data.age>=0&&data.age<data.effect.life,label+' outside active window');
 await shot(label);
 const remaining=await page.evaluate(()=>{
  const t=window.hold237.deadline-performance.now();
  window.hold237=null;return t;
 });
 assert(remaining>0,'screenshot frame timed out');
 console.log(label,'age',data.age.toFixed(3),'clock',data.clock.toFixed(3));
 return data;
}
const wait=fn=>page.waitForFunction(fn,null,{timeout:27000});
async function aim(slot){
 const key=['q','e','r'][slot];
 let touch;
 if(mobile){
  const box=await page.locator('#mobileSkill'+slot).boundingBox();assert(box);
  touch=await page.context().newCDPSession(page);
  const point={x:box.x+box.width/2,y:box.y+box.height/2};
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+(slot===0?140/3:55),y:point.y}]});
 }else{
  const pt=await page.evaluate(()=>{const {project,p}=courtTest;const z=project(p.x,0,p.z+12);return {x:z.x,y:z.y}});
  await page.mouse.move(pt.x,pt.y);await page.keyboard.press(key);
 }
 await page.waitForFunction(i=>__TACTICALUI.indicator()?.slot===i,slot,{timeout:4000});
 await page.waitForTimeout(160);await shot(key+'-aim');
 const result=await page.evaluate(()=>__TACTICALUI.indicator());
 if(mobile){
  await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await touch.detach();
 }else await page.keyboard.press('Escape');
 await wait(()=>!__TACTICALUI.indicator());
 console.log(key,result);return result;
}
async function run(){
 await enter();
 await arm(['attack-flight','attack',.1],['attack-hit','hit',.045]);
 report.basic=await page.evaluate(()=>{
  const {m,p,q,sync}=courtTest;
  const hp=q.hp;
  window.recording237=true;
  p.cd=0;m.attack(p,q);p.cd=999;sync();
  return {hp,range:m.c.heroes.duke234.range,distance:Math.hypot(q.x-p.x,q.z-p.z)};
 });
 assert(report.basic.distance<=report.basic.range);
 const flight=await frame('attack-flight'),hit=await frame('attack-hit');
 assert(flight.age/flight.effect.life<.95&&hit.matchTime>flight.matchTime);
 await wait(()=>courtTest.m.bloodCourt234.marks.length===1);
 await page.waitForTimeout(800);
 await shot('bad-blood');
 report.basic.after=await page.evaluate(()=>{
  const {m,p,q,log,lan}=courtTest;
  return {hp:q.hp,stacks:m.bloodCourt234.marks[0]?.stacks,snapshot:lan.snapshot.units.find(u=>u.id===q.id)?.badBlood234,
   hit:log.find(e=>e.action==='hit'&&e.from===p.id),attack:log.find(e=>e.action==='attack')};
 });
 const b=report.basic.after;
 assert.equal(b.stacks,1);assert.equal(b.snapshot,1);assert(b.hp<report.basic.hp);
 assert(Math.abs(b.hit.t-b.attack.t-b.attack.duration)<.051);
 await wait(()=>!courtTest.m.bloodCourt234.marks.length);
 const basicEnd=await status('bad-blood-end');
 assert.equal(basicEnd.fx.events.basicPaint,1);assert.equal(basicEnd.fx.events.basicSuppressed,1);
 assert.equal(basicEnd.fx.active,0);
 const qAim=await aim(0);
 assert.equal(qAim.targets,1);assert(Math.hypot(qAim.x,qAim.z)<.25);assert.equal(qAim.range,18);assert.equal(qAim.shape,'circle');assert.equal(qAim.radius,4.5);
 await arm(['q-contact','q',.13],['q-residence','q',2.1]);
 report.q=await page.evaluate(()=>{
  const {m,p,q,sync}=courtTest;
  const ok=m.skill(p,0,q);sync();
  return {time:m.t,ok,instant:q.stun,x:q.x,z:q.z};
 });
 report.q.aim=qAim;
 assert(report.q.ok);assert.equal(report.q.instant,.35);
 const fog=await frame('q-contact');await status('contact');
 assert.equal(fog.effect.radius,qAim.radius);assert.equal(fog.effect.tx,report.q.x);assert.equal(fog.effect.tz,report.q.z);
 await frame('q-residence');await status('residence');
 report.q.stuns=await page.evaluate(()=>courtTest.log.filter(e=>e.action==='stun'&&e.to===courtTest.q.id));
 assert.equal(report.q.stuns.length,2);
 assert(Math.abs(report.q.stuns[1].t-report.q.time-2)<.051);
 await wait(()=>courtTest.m.bloodCourt234.zones.length===0&&__DUKE234_VISUAL.status().active===0);
 await status('q-end');
 await arm(['e-amber','amber',.15]);
 report.e=await page.evaluate(()=>{
  const {m,p,q,v,sync}=courtTest;
  Object.assign(q,{x:-35,z:35});Object.assign(v,{x:35,z:35});
  m.spawnWave();
  const wave=m.units.filter(u=>u.kind==='minion'&&u.alive);
  for(const u of wave)Object.assign(u,{stun:60,cd:999});
  const pair=wave.filter(u=>u.team!==p.team).slice(-2);
  pair.forEach((u,i)=>{
   Object.assign(u,{x:p.x+(i?6:-6),z:p.z+5});
   m.damage(p,u,1e6,true,true);
  });
  sync();
  return {range:m.c.heroes.duke234.skills[1].range,seeds:m.bloodCourt234.pets.filter(u=>u.kind==='amber234'&&u.alive).map(u=>({x:u.x,z:u.z,distance:Math.hypot(p.x-u.x,p.z-u.z)}))};
 });
 assert.equal(report.e.range,12);
 assert.equal(report.e.seeds.length,2);assert(report.e.seeds.every(seed=>seed.distance<report.e.range));
 await frame('e-amber');
 await page.waitForTimeout(700);
 await shot('e-ready');
 await arm(['e-cast','e',.2]);
 if(mobile)await page.locator('#mobileSkill1').tap();else await page.keyboard.press('e');
 const wave=await frame('e-cast');
 assert.equal(wave.effect.radius,report.e.range);
 await page.waitForTimeout(800);await shot('e-spawn');
 report.e.after=await page.evaluate(()=>{
  const {p,m,log}=courtTest;
  return {charges:p.court234.charges,spawns:log.filter(e=>e.action==='spawn'),pets:m.bloodCourt234.pets.filter(u=>u.alive).map(u=>u.kind)};
 });
 assert.deepEqual(report.e.after.pets,['spawn234','spawn234']);
 assert.equal(report.e.after.charges,1);
 for(const seed of report.e.seeds)assert.equal(report.e.after.spawns.filter(e=>e.tx===seed.x&&e.tz===seed.z).length,1);
 await arm(['e-drain','drain',.09]);
 await page.evaluate(()=>{
  const {m,v,sync}=courtTest;
  for(const pet of m.bloodCourt234.pets)if(pet.alive)m.damage(v,pet,1e6,true,true);
  sync();
 });
 await frame('e-drain');
 await wait(()=>!__DUKE234_VISUAL.status().active&&!__DUKE234_VISUAL.status().summons);
 await status('e-end');
 report.r=await page.evaluate(()=>{
  const api=courtTest,{p,v,q,m,lan,sync}=api;
  Object.assign(q,{x:10,z:-8});Object.assign(v,{x:0,z:14});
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
 r.aim=await aim(2);
 assert.equal(r.aim?.range,32);assert.equal(r.aim.slot,2);assert.equal(r.aim.targets,4);assert.equal(r.aim.shape,'line');
 await arm(['r-charge','r',.13],['r-hit','r',.46],['r-spawn','take',.44],['returned','return',.1]);
 assert(await page.evaluate(()=>{
  const {p,v,m,sync}=courtTest;
  const ok=m.skill(p,2,v);sync();return ok;
 }));
 const charge=await frame('r-charge');assert(charge.age<.35);
 assert.equal(charge.effect.tz-charge.effect.z,r.range);assert.equal(charge.effect.radius,1.2);
 const impact=await frame('r-hit');await status('impact');
 const beam=impact.active.find(e=>e.action==='r');
 assert(impact.active.some(e=>e.action==='take'));
 assert(beam&&beam.age>=.35&&beam.tx===r.hero.x&&beam.tz===r.hero.z,'active column stops at target');
 await frame('r-spawn');await status('spawn');
 r.after=await page.evaluate(()=>{
  const {p,v,m,lane,log}=courtTest;
  const capture=action=>log.filter(e=>e.action===action);
  return {body:p.hero,foe:v.hero,alive:v.alive,impactHP:courtTest.impactHP,laterHP:lane.map(u=>u.hp),column:capture('r'),stops:capture('rHit'),spawns:capture('spawn').filter(e=>e.t>=capture('r')[0].t),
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
 await frame('returned');
 await wait(()=>courtTest.m.t-courtTest.log.find(e=>e.action==='take').t>10.5);
 await page.waitForTimeout(1100);
 const tail=await status('cleanup');
 await shot('cleanup');
 report.events=await page.evaluate(()=>courtTest.log);
 const take=report.events.find(e=>e.action==='take'),back=report.events.find(e=>e.action==='return');
 assert(Math.abs(back.t-take.t-5)<.051);
 assert(Math.abs(take.t-a.column[0].t-.35)<.051);
 assert.equal(tail.hero,'duke234');assert.equal(tail.fx.summons,0);
 assert.equal(tail.fx.events.drain,2);
 assert.equal(tail.fx.events.amber,2);
 for(const key of ['attack','e','q','r','take','return'])assert.equal(tail.fx.events[key],1,key);
 assert.equal(tail.fx.events.spawn,6);assert.equal(tail.fx.events.stun,2);
 assert.equal(tail.fx.active,0,'effect cleanup');assert.equal(tail.fx.playing,0,'audio cleanup');
 const native=tail.fx.nativeAudio;
 assert.equal(native.stalled,0,'audio clock');assert.deepEqual(native.failed,[]);assert.deepEqual(native.fallback,{});
 for(const key of ['attack','amber','q','e'])assert.equal(native.played[key],1,'one audible '+key+' per cast');
 assert.equal(native.played.spawn,2,'one birth sound per E/R group');
 for(const {clip,duration,gain} of native.last)assert(tail.audio.some(a=>Math.abs(a.length/a.rate-duration)<.0001&&Math.abs(a.gain-gain)<.00001&&a.nonzero&&a.state==='running'),'native sound '+clip);
 for(const len of [.19,.28,.35,.97,.85,.66])assert(tail.audio.some(a=>a.length===Math.floor(22050*len)&&a.nonzero&&a.state==='running'),'audio '+len);
 assert.equal(tail.audio.filter(a=>a.length===Math.floor(22050*.97)&&a.rate===22050).length,1);
 await audioReview();
 assert(report.audio.rms>.0001);assert.equal(report.audio.clipped,0);
 assert.deepEqual(report.errors,[]);report.passed=true;
}
async function audioReview(){
 // Replay the observed WebAudio cue buffers to a mono software track while preserving their gains and timing.
 const b64=await page.evaluate(async()=>{
  const seq=fxAudio237.filter(a=>a.state==='running'&&a.nonzero&&a.gain>0);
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
 const mix=dest+'/review.wav';fs.writeFileSync(mix,Buffer.concat([header,pcm]));let peak=0,clipped=0,power=0;
 for(let i=0;i<pcm.length;i+=2){
  const value=Math.abs(pcm.readInt16LE(i));
  if(value>=32767)clipped++;
  peak=Math.max(peak,value);power+=value*value;
 }
 report.audio={path:mix,sha256:W.fileHash(mix),duration:pcm.length/44100,peak:peak/32767,clipped,rms:Math.sqrt(power/(pcm.length/2))/32767,
  method:'Offline mono playback of observed short WebAudio buffers with measured gain and start times. No physical speaker or microphone capture.'};
}
run().catch(async e=>{
 if(page)report.state=await page.evaluate(()=>({hold:window.hold237,log:window.courtTest?.log,fx:window.__DUKE234_VISUAL?.status()})).catch(()=>null);
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page)await shot('failure').catch(()=>{});
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 try{if(browser)await browser.close()}finally{host?.kill()}console.log(dest,report.passed);
});
