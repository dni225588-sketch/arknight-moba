'use strict';
// FX251-01. Isolated original game, local host and volatile browser-only fixture.
// Node tools/fx251/combat-test.cjs b1 pc qiubai
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('../browser-dependencies.cjs');
const W=require('../workflow.cjs');
const speech=require('./voice-test.cjs');
const [tag,device,key]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
assert(['qiubai','hellagur','chongyue','crownslayer'].includes(key));
process.chdir(path.resolve(__dirname,'../..'));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const info=json('.local/fx251/'+tag+'.json'),meta=json(info.source),fp=info.fingerprint;
assert.equal(W.fileHash(info.source),info.sourceSHA256);
const game=path.resolve(info.game),runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
assert.equal(meta.runtimeSHA256,fp.runtimeSHA256);
assert.equal(meta.version,'2.5.1');
assert.equal(W.fileHash(info.inventory),info.inventorySHA256);
assert.equal(W.fileHash(path.join(game,'lan-config.json')),fp.configSHA256);
assert.equal(W.fileHash(path.join(game,'lan-core.cjs')),fp.coreSHA256);
assert.equal(W.fileHash(path.join(game,'assets-manifest.json')),fp.manifestSHA256);
const spec=json(path.join(game,'lan-config.json')).heroes[key],four=!!spec.extraSkill202;
const dest='reports/fx251/'+tag+'/combat-'+device+'-'+key,dir=path.resolve(dest);
fs.mkdirSync(dir,{recursive:true});
if(fs.existsSync(dest+'/report.json')){
  const prior=json(dest+'/report.json');
  assert(!prior.passed,'Use a fresh candidate for a rerun of an approved report');
  fs.copyFileSync(dest+'/report.json',dest+'/failed-'+Date.now()+'.json');
}
const report={task:'FX251-01',tag,device,key,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'mobile-simulated':'headless-desktop',
 method:'Isolated Edge, software audio sink, selection screen and quick deployment. Real keyboard or simulated touch. CDP retains references to local Match, camera and model; AI disabled and positions reset between casts. One point learned on screen, then levels and HP fixed for deterministic skill tests. Basic via Match.attack. Original event emission, animations and Web Audio are observed, never substituted. A frame can be held briefly for screenshots.',
 sourceSHA256:info.sourceSHA256,shots:[],frames:[],checks:[],stages:[],errors:[],passed:false};
const countDiff=(current,prior={})=>Object.fromEntries(Object.entries(current||{}).map(([id,n])=>[id,n-(prior[id]||0)]).filter(([,n])=>n>0));
const phases={
 qiubai:{r:['snow']},hellagur:{r:['slash']},
 chongyue:{w:['drop'],r:['grab','slam']},crownslayer:{w:['land'],r:['smoke']}
};
const actions={qiubai:['sheath','snow'],hellagur:['slash'],chongyue:['finish','drop','grab','slam'],crownslayer:['cut','land','smoke','explode']};
const required=[key+':attack',...Array.from(four?'QWER':'QER',a=>key+a),...actions[key].map(a=>key+':'+a)];
let host,browser,page;
async function shot(label){
 const file=path.join(dir,label+'.png');
 await page.screenshot({path:file,timeout:25000});
 report.shots.push({label,path:dest+'/'+label+'.png',sha256:W.fileHash(file)});
}
async function listen(){
 const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
 host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 for(let i=0;i<130;i++){
  assert.equal(host.exitCode,null);
  if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return origin;
  await new Promise(ok=>setTimeout(ok,180));
 }
 throw Error('local host not ready');
}
const tap=loc=>mobile?loc.tap():loc.click();
const wait=(fn,arg,timeout=12000)=>page.waitForFunction(fn,arg,{timeout});
async function enter(){
 const origin=await listen();
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(92000);
 await page.addInitScript(speech.install);
 page.on('pageerror',e=>{if(report.errors.length<12)report.errors.push(String(e.stack||e).slice(0,600))});
 await page.addInitScript(()=>{
  localStorage.setItem('ark-scheme-chosen','1');
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=callback=>raf(function step(t){
   if(window.hold250&&performance.now()<window.hold250.deadline)return raf(step);
   callback(t);
  });
  const Real=window.AudioContext;
  window.AudioContext=class extends Real{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
  const play=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect,gains=new WeakMap();
  window.fxAudio250=[];
  AudioNode.prototype.connect=function(node,...args){
    if(this instanceof AudioBufferSourceNode&&node instanceof GainNode)gains.set(this,node.gain);
    return connect.call(this,node,...args);
  };
  AudioBufferSourceNode.prototype.start=function(when,...args){
    const result=play.call(this,when,...args),buffer=this.buffer;
    if(window.recording250&&buffer&&buffer.duration<12){
      const now=this.context.currentTime;
      window.fxAudio250.push({length:buffer.length,rate:buffer.sampleRate,state:this.context.state,at:Math.max(when||now,now),
        stage:window.stage251||null,simTime:window.test250?.m?.t??null,gain:gains.get(this)?.value??1,nonzero:buffer.getChannelData(0).some(n=>Math.abs(n)>.001),buffer});
    }
    return result;
  };
 });
 const url=origin+'/assets/'+meta.runtime;
 const served=page.waitForResponse(r=>r.url()===url&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=await served;assert.equal(report.servedSHA256,fp.runtimeSHA256);
 const cdp=await page.context().newCDPSession(page);
 const marker='const s=local23.snapshot(\'A\');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++';
 assert.equal(runtime.split(marker).length,2);
 const where=runtime.slice(0,runtime.indexOf(marker)).split('\n');
 await cdp.send('Debugger.enable');
 const expression='window.voiceTable251=DRAFT_PRESENTATION149V.heroes,window.test250??={m:local23,lan:LAN,sync:syncLocal23,model:()=>battle,project:worldToScreen,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()}}';
 await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,condition:'('+expression+',false)'});
 await tap(page.locator('.heroCard[data-search234*="'+key+'"]').first());
 await tap(page.locator('#draftQuick149s'));
 await page.locator('#matchDeployment .deployCard.mine[data-hero="'+key+'"]').waitFor({state:'visible'});
 await page.locator('#matchDeployment').waitFor({state:'hidden'});
 await page.waitForFunction(k=>window.test250?.lan.me?.hero===k&&window.__TACTICALUI?.state().hero===k&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active,key);
 await cdp.send('Debugger.disable');await cdp.detach();
 report.renderer=await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl2'),d=gl?.getExtension('WEBGL_debug_renderer_info');
  return {renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],touch:navigator.maxTouchPoints};
 });
 report.before=await page.evaluate(()=>({ui:__TACTICALUI.state(),state:test250.lan.me.op250}));
 assert.equal(report.before.ui.skills[0].level,0);
 if(four)assert.equal(report.before.state.extraLv,1);
 await shot('before-learn');
 if(mobile)await tap(page.locator(four?'[data-op250-learn="0"]':'#mobileLearn0'));
 else await page.keyboard.press('Control+q');
 await wait(()=>test250.lan.me.skillLv[0]===1);
 await page.waitForTimeout(250);
 report.learned=await page.evaluate(()=>__TACTICALUI.state());
 assert.equal(report.learned.skills[0].level,1);
 await shot('learned');
 report.setup=await page.evaluate(()=>{
  const api=test250,m=api.m,p=m.players.find(u=>u.id===api.lan.id);
  const q=m.players.find(u=>u.team!==p.team&&!['surtr','ascln','skadi','crownslayer','mudrock','hellagur'].includes(u.hero))||m.players.find(u=>u.team!==p.team);
  m.wave=999999;m.ai=()=>{};m.t=40;
  for(const u of m.players){
   Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0],points:0});
   m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
  }
  for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<32)u.cd=999;
  Object.assign(api,{p,q,log:[],poses:[],reset(){
    Object.assign(p,{x:0,z:-7.6,cd:999,target:null,auto:null,dest:null,path:null,moveTo:null});
    Object.assign(q,{x:0,z:-1.3,hp:q.maxHp,cd:999,target:null,auto:null,dest:null,path:null,moveTo:null});
    api.focus(p.x,p.z);api.sync();
  }});
  api.reset();
  const state=api.model().state,set=state.setAnimation;
  state.setAnimation=function(track,name,loop,...args){
   const r=set.call(this,track,name,loop,...args);
   if(track===0&&api.poses.length<240)api.poses.push({time:m.t,name:r.animation.name,loop});
   return r;
  };
  const emit=m.emit;
  m.emit=function(e){
   const result=emit.call(m,e);
   if(e.from===p.id||e.to===p.id){
     const entry={...e,t:m.t};
     api.log.push(entry);
     if(api.arm&&!api.found&&e.from===p.id&&e.type===api.arm.type&&(api.arm.kind===undefined||e.op250===api.arm.kind)&&(!api.arm.action||e.action===api.arm.action))api.found=entry;
   }
   return result;
  };
  function reviewFrame(){
    if(api.found&&api.arm&&!window.hold250&&m.t>=api.found.t+.095){
      const {arm,found}=api;api.arm=null;
      window.hold250={deadline:performance.now()+12000,arm,found,time:m.t,state:api.lan.me.op250,
        mode:__TACTICALUI.state().mode,clip:api.model().state.getCurrent(0)?.animation?.name,fx:window.__OP250_FX?.status()};
    }
    requestAnimationFrame(reviewFrame);
  }
  requestAnimationFrame(reviewFrame);
  return {hero:p.hero,foe:q.hero,range:p.range,skills:p.skillLv,unit:api.lan.me.op250,basic:__OP250_ASSETS.rigs[p.hero+'250'].attack,motions:__OP250_ASSETS.heroes[p.hero].motions};
 });
 assert.equal(report.setup.hero,key);
 if(four)assert.equal(report.setup.unit.extraLv,5);
 await page.evaluate(async key=>{await window.__HERO_AUDIO194.preload(key);window.recording250=true;},key);
 await wait(()=>window.__OP250_FX?.status()?.native?.pending===0&&window.__OP250_FX?.status()?.vfx251&&!(window.__OP250_FX.status().vfx251.pending>0),null,30000);
 await page.waitForTimeout(300);
 report.initialFX=await page.evaluate(()=>window.__OP250_FX.status());
 assert.deepEqual(report.initialFX.vfx251.missing,[],'missing textures at combat start');
 assert.deepEqual(report.initialFX.native.missing,[],'missing original clips at combat start');
 await shot('idle');
}
async function arm(label,config) {
 const before=await page.evaluate(({label,value})=>{
   window.stage251=label;test250.found=null;test250.arm=value;
   return {time:test250.m.t,fx:window.__OP250_FX.status(),cueIndex:fxAudio250.length};
 },{label,value:config});
 report.stages.push({label,before,expected:config.kind||key+':attack',action:config.action||null});
}
async function shotHeld(label,following=null){
 await page.waitForFunction(()=>!!window.hold250,null,{polling:35,timeout:label==='r-snow'?45000:12000});
 const f=await page.evaluate(()=>window.hold250);
 report.frames.push({label,...f});
 await shot(label);
 const left=await page.evaluate(next=>{
   const left=window.hold250.deadline-performance.now();
   if(next){
     const api=test250;
     // The simulation may have dispatched two nearby impacts before the held frame.
     api.arm={type:'op250',action:next};
     api.found=api.log.find(e=>e.id>window.hold250.found.id&&e.from===api.p.id&&e.type==='op250'&&e.action===next)||null;
   }
   window.hold250=null;return left;
 },following);
 assert(left>0,label+' frame timeout');
 console.log(key,device,label,f.clip,f.time.toFixed(2));
}
async function stageFrames(label){
 const chain=[null,...(phases[key][label]||[])];
 for(let i=0;i<chain.length;i++){
   await shotHeld(i?label+'-'+chain[i]:label,chain[i+1]||null);
   if(!i&&label==='r'&&key==='qiubai'){
     await wait(()=>test250.lan.me.op250.activeR<8.6&&test250.lan.me.op250.activeR>0,null,12000);
     await shot('r-active');
   }
 }
}
async function finishStage(){
 const stage=report.stages.at(-1),after=await page.evaluate(()=>{window.stage251=null;return {time:test250.m.t,fx:window.__OP250_FX.status(),cueIndex:fxAudio250.length};});
 const a=after.fx,b=stage.before.fx;
 stage.endTime=after.time;stage.cueRange=[stage.before.cueIndex,after.cueIndex];
 stage.textures=countDiff(a.vfx251.draws,b.vfx251.draws);
 stage.clips=countDiff(a.native.played,b.native.played);
 stage.events=countDiff(a.events,b.events);stage.draws=countDiff(a.draws,b.draws);stage.sounds=countDiff(a.sounds,b.sounds);
 stage.beginTime=stage.before.time;
 stage.frames=report.frames.filter(f=>f.label===stage.label||(phases[key][stage.label]||[]).some(action=>f.label===stage.label+'-'+action))
   .map(f=>({label:f.label,time:f.time,frameTextures:countDiff(f.fx?.vfx251?.draws,stage.before.fx.vfx251.draws)}));
 delete stage.before;
 stage.screens=report.shots.filter(s=>s.label===stage.label||s.label===stage.label+'-aim'||s.label===stage.label+'-active'||(phases[key][stage.label]||[]).some(action=>s.label===stage.label+'-'+action));
 const event=stage.action?key+':'+stage.action:stage.expected;
 assert(stage.screens.length,stage.label+' missing screenshot');
 assert(Object.keys(stage.textures).length,stage.label+' no 2.5.1 texture draws');
 assert(Object.keys(stage.clips).some(id=>id.startsWith(key+'/')),stage.label+' no original audio');
 for(const metric of ['events','draws','sounds'])assert(stage[metric][event]>0,event+' missing '+metric+' in '+stage.label);
 assert.deepEqual(a.native.fallback,{});assert.deepEqual(a.native.missing,[]);assert.deepEqual(a.vfx251.missing,[]);
}
async function reset(){
 await page.evaluate(()=>test250.reset());
 await page.waitForTimeout(150);
}

async function cast(slot,label,action=null){
 await reset();
 const short=slot===3?'E':slot===1&&four?'W':['Q','E','R'][slot];
 const cfg=slot===3?spec.extraSkill202:spec.skills[slot],kind=key+short;
 const auto=cfg.self||key==='crownslayer'&&slot===0&&!action;
 const input=short==='W'?'Space':short.toLowerCase();
 if(key==='chongyue'&&slot===0){
   await tap(page.locator('#op250Resource'));
   await wait(()=>test250.lan.me.op250.empower===true);
 }
 const point=await page.evaluate(()=>{const {project,q}=test250,s=project(q.x,0,q.z);return {x:s.x,y:s.y};});
 const armInfo=action?{type:'op250',kind,action}:{type:'skill',kind};
 const count=await page.evaluate(()=>test250.poses.length);
 await arm(label,armInfo);
 if(mobile){
   const button=page.locator(four?'[data-op250-slot="'+slot+'"]':'#mobileSkill'+slot);
   if(auto)await button.tap();
   else{
    const rect=await button.boundingBox();assert(rect,label+' button');
    const session=await page.context().newCDPSession(page);
    const src={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[src]});
    await wait(i=>window.__TACTICALUI.indicator()?.slot===i,slot,5000);
    await shot(label+'-aim');
    const aim=await page.evaluate(()=>window.__TACTICALUI.indicator());
    report.checks.push({label,aim});
    if(key==='chongyue'&&slot===0){
      assert.equal(aim.range,5.5,'dash remains capped');
      assert(aim.targets>0,'tap acquires opponent at 6.3 inside extended punch range');
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
   }
 }else{
   await page.mouse.move(point.x,point.y);
   await page.keyboard.press(input);
   if(!auto){
    await wait(i=>window.__TACTICALUI.indicator()?.slot===i,slot,5000);
    const aim=await page.evaluate(()=>window.__TACTICALUI.indicator());
    report.checks.push({label,aim});
    await shot(label+'-aim');
    await page.mouse.click(point.x,point.y);
   }
 }
 await stageFrames(label);
 const poses=await page.evaluate(n=>test250.poses.slice(n),count);
 report.frames.find(f=>f.label===label).poses=poses;
 if(!action){
   const index=four?[0,1,3,2].indexOf(slot):slot;
   const expected=report.setup.motions[index];
   assert(poses.some(e=>e.name===expected),label+' missing '+expected+' '+JSON.stringify(poses));
 }
 await page.waitForTimeout(500);
 await finishStage();
}
async function run(){
 await enter();
 await arm('attack',{type:'attack'});
 report.basic=await page.evaluate(()=>{
  const {m,p,q,sync}=test250;
  const hp=q.hp;
  p.cd=0;m.attack(p,q);p.cd=999;sync();
  return {hp,range:p.range,distance:Math.hypot(q.x-p.x,q.z-p.z)};
 });
 assert(report.basic.distance<=report.basic.range);
 await shotHeld('attack');
 await wait(hp=>test250.q.hp<hp,report.basic.hp);
 report.basic.after=await page.evaluate(()=>({hp:test250.q.hp,poses:test250.poses.slice()}));
 assert(report.basic.after.poses.some(e=>e.name===report.setup.basic),'attack pose');
 await page.waitForTimeout(480);
 await finishStage();
 if(key==='hellagur')await page.evaluate(()=>{test250.p.hp=test250.p.maxHp*.42;});
 await cast(0,'q');
 if(key==='crownslayer')await cast(0,'q-cut','cut');
 await cast(1,four?'w':'e');
 if(key==='qiubai')await cast(1,'e-sheath');
 if(four)await cast(3,'e');
 if(key==='chongyue')await cast(3,'e-finish','finish');
 await cast(2,'r');
 if(key==='crownslayer'){
  await wait(()=>test250.lan.me.op250.smoke);
  await cast(2,'r-explode','explode');
 }
 if(key==='qiubai')assert(await page.evaluate(()=>test250.log.some(e=>e.action==='snow')));
 await page.waitForTimeout(1700);
 await wait(()=>{const s=window.__OP250_FX.status();return !s.active&&!s.playing&&!s.native.pending&&!s.vfx251.active&&!s.vfx251.pending&&!window.__HERO_AUDIO194.status().voices;},null,28000);
 await shot('cleanup');
 await page.evaluate(()=>{window.recording250=false;});
 Object.assign(report,await page.evaluate(key=>({
  events:test250.log,poses:test250.poses,audioState:__HERO_AUDIO194.status(key),fx:window.__OP250_FX?.status()||null,
  cues:window.fxAudio250.map(({buffer,...a})=>a),after:test250.lan.me.op250,speech:voiceAudit251.status()
 }),key));
 assert.equal(report.audioState.voices,0);
 assert.deepEqual(report.audioState.errors,[]);
 speech.silent(report.speech);
 for(const k of ['played','loaded','pending','skipped'])assert.deepEqual(report.audioState[k],[],key+' should not request combat speech');
 assert(report.cues.some(a=>a.state==='running'&&a.nonzero&&a.gain>0),'Web Audio output');
 report.audio=await audioReview();
 for(const stage of report.stages){
   const [start,end]=stage.cueRange;
   const cues=report.cues.slice(start,end);
   assert(cues.some(a=>a.stage===stage.label&&a.state==='running'&&a.gain>0&&a.nonzero),'silent stage '+stage.label);
   stage.audio=await audioReview(stage.label);
   assert(stage.audio.rms>.0001,stage.label+' silent Web Audio mix');
 }
 assert(report.audio.rms>.0001,'silent mixed audio');
 if(key==='qiubai')assert(report.events.some(e=>e.action==='sheath'));
 if(key==='hellagur')assert(report.events.some(e=>e.action==='slash'));
 if(key==='chongyue')assert(report.events.some(e=>e.action==='slam'));
 if(key==='crownslayer')assert(report.events.some(e=>e.action==='land'));
 assert(report.fx?.vfx251,'FX251 required on every candidate');
 assert.deepEqual(report.fx.native.missing,[]);
 assert.deepEqual(report.fx.native.fallback,{});
 assert.equal(report.fx.native.pending,0);
 assert(Object.keys(report.fx.native.played).filter(name=>name.startsWith(key+'/')).length>=4);
 assert.equal(report.fx.active,0,'effects remaining');assert.equal(report.fx.playing,0,'sounds remaining');
 assert.deepEqual(report.fx.vfx251.missing,[]);
 assert(Object.values(report.fx.vfx251.draws).some(n=>n>0),'missing texture draws');
 if('pending' in report.fx.vfx251)assert.equal(report.fx.vfx251.pending,0);
 if('active' in report.fx.vfx251)assert.equal(report.fx.vfx251.active,0);
 for(const name of required)for(const metric of ['events','draws','sounds'])assert((report.fx[metric][name]||0)>0,name+' missing '+metric);
 for(const {label} of report.checks)assert(report.shots.some(v=>v.label===label+'-aim'),label+' missing aim screenshot');
 report.cleanup={active:report.fx.active,playing:report.fx.playing,voices:report.audioState.voices,
  nativePending:report.fx.native.pending,vfxPending:report.fx.vfx251.pending??null,vfxActive:report.fx.vfx251.active??null};
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}
async function audioReview(label=null){
 // Replay the observed WebAudio cue buffers to a mono software track while preserving their gains and timing.
 const b64=await page.evaluate(async label=>{
  const seq=fxAudio250.filter(a=>(!label||a.stage===label)&&a.state==='running'&&a.nonzero&&a.gain>0);
  const begin=Math.min(...seq.map(a=>a.at)),rate=22050;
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
 },label);
 const pcm=Buffer.from(b64,'base64'),header=Buffer.alloc(44);
 header.write('RIFF');header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);
 header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(22050,24);header.writeUInt32LE(44100,28);
 header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
 const mix=dest+'/review'+(label?'-'+label:'')+'.wav';fs.writeFileSync(mix,Buffer.concat([header,pcm]));let peak=0,clipped=0,power=0;
 for(let i=0;i<pcm.length;i+=2){
  const value=Math.abs(pcm.readInt16LE(i));
  if(value>=32767)clipped++;
  peak=Math.max(peak,value);power+=value*value;
 }
 return {path:mix,sha256:W.fileHash(mix),duration:pcm.length/44100,peak:peak/32767,clipped,rms:Math.sqrt(power/(pcm.length/2))/32767,
  method:'Offline mono playback of observed short WebAudio buffers with measured gain and start times. No physical speaker or microphone capture.'};
}

run().catch(async err=>{
 report.error=String(err.stack||err);
 if(page)report.state=await page.evaluate(()=>({ui:window.__TACTICALUI?.state(),indicator:window.__TACTICALUI?.indicator(),events:window.test250?.log,
 poses:window.test250?.poses,fx:window.__OP250_FX?.status(),me:window.test250?.lan?.me?.op250})).catch(()=>null);
 if(page)await shot('failure').catch(()=>{});
 console.error(report.error,report.errors);process.exitCode=1;
}).finally(async()=>{
 fs.writeFileSync(dest+'/report.json',JSON.stringify(report,null,2)+'\n');
 try{await browser?.close()}finally{host?.kill()}
 console.log(dest,report.passed);
});
