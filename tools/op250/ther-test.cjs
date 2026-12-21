'use strict';
// OP250-09. Isolated original game, local host and volatile browser-only fixture.
// Node tools/op250/ther-test.cjs b4 pc
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('../browser-dependencies.cjs');
const W=require('../workflow.cjs');
const [tag,device,key="theresis"]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
assert.equal(key,'theresis');
process.chdir(path.resolve(__dirname,'../..'));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const info=json('.local/op250/'+tag+'.json'),meta=json(info.source),fp=info.fingerprint;
assert.equal(W.fileHash(info.source),info.sourceSHA256);
const game=path.resolve(info.game),runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
const spec=json(path.join(game,'lan-config.json')).heroes[key],four=!!spec.extraSkill202;
const dest='reports/op250/'+tag+'/combat-'+device+'-'+key,dir=path.resolve(dest);
fs.mkdirSync(dir,{recursive:true});
if(fs.existsSync(dest+'/report.json')){
  const prior=json(dest+'/report.json');
  assert(!prior.passed,'Use a fresh candidate for a rerun of an approved report');
  fs.copyFileSync(dest+'/report.json',dest+'/failed-'+Date.now()+'.json');
}
const report={task:'OP250-09',tag,device,key,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'mobile-simulated':'headless-desktop',
 method:'Isolated Edge, software audio sink, selection screen and quick deployment. Real keyboard or simulated touch, trial unlock in an ephemeral browser profile. CDP retains references to local Match, camera and model; AI disabled and positions reset between casts. One point learned on screen, then levels and HP fixed for deterministic skill tests. Basic via Match.attack. Original event emission, animations and Web Audio are observed, never substituted. A frame can be held briefly for screenshots.',
 shots:[],frames:[],checks:[],errors:[],passed:false};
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
 page.on('pageerror',e=>{if(report.errors.length<12)report.errors.push(String(e.stack||e).slice(0,600))});
 await page.addInitScript(()=>{
  localStorage.setItem('ark-scheme-chosen','1');
  localStorage.setItem('ark-theresis-trial-v1',JSON.stringify({version:1,unlocked:true}));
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
        gain:gains.get(this)?.value??1,nonzero:buffer.getChannelData(0).some(n=>Math.abs(n)>.001),buffer});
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
 const expression='window.test250??={m:local23,lan:LAN,sync:syncLocal23,model:()=>battle,project:worldToScreen,basis:cameraBasis,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()}}';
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
 report.before=await page.evaluate(()=>({ui:__TACTICALUI.state(),state:test250.lan.me.theresis}));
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
  const emit=m.emit;
  m.emit=function(e){
   const result=emit.call(m,e);
   if(e.from===p.id||e.to===p.id||e.type==="theresisQ"){
     const entry={...e,t:m.t};
     api.log.push(entry);
     if(api.arm&&!api.found&&e.from===p.id&&e.type===api.arm.type&&(api.arm.phase===undefined||e.phase===api.arm.phase)&&(!api.arm.action||e.action===api.arm.action))api.found=entry;
   }
   return result;
  };
  function reviewFrame(){
    if(api.found&&api.arm&&!window.hold250&&m.t>=api.found.t+(api.arm.delay??.095)){
      const {arm,found}=api;api.arm=null;
      const sk=api.model().skeleton;
      window.hold250={deadline:performance.now()+6500,arm,found,time:m.t,state:api.lan.me.theresis,aim:api.lan.me.theresisAim250,bodyFace:sk.mirror159F?-1:1,swordA:sk.findBone('F_Sword').a,scale:sk.scaleX,
        mode:__TACTICALUI.state().mode,clip:api.model().state.getCurrent(0)?.animation?.name,fx:window.__THERESIS250.status()};
    }
    requestAnimationFrame(reviewFrame);
  }
  requestAnimationFrame(reviewFrame);

  return {hero:p.hero,foe:q.hero,id:p.id,range:p.range,skills:p.skillLv,unit:api.lan.me.theresis};
 });
 assert.equal(report.setup.hero,key);
 await page.evaluate(()=>{window.recording250=true;});
 await page.waitForTimeout(300);
 await shot('idle');
}
async function arm(config) {
 await page.evaluate(value=>{test250.found=null;test250.arm=value;},config);
}
async function shotHeld(label){
 await page.waitForFunction(()=>!!window.hold250,null,{polling:35,timeout:7500});
 const f=await page.evaluate(()=>window.hold250);
 report.frames.push({label,...f});
 await shot(label);
 const left=await page.evaluate(()=>{const left=window.hold250.deadline-performance.now();window.hold250=null;return left;});
 assert(left>0,label+' frame timeout');
 console.log(key,device,label,f.clip,f.time.toFixed(2));
}

async function grass(){
 await page.evaluate(()=>{
  const {p,q,m,focus,sync}=test250;
  const {x,z}=m.map.brushes.find(b=>b.id==='sr-grass-001');
  Object.assign(p,{x,z:z-6});
  Object.assign(q,{x,z:z-10});
  focus(p.x,p.z);sync();
 });
 async function inspect(label,inside,hidden){
  await page.waitForTimeout(350);
  const probe=await page.evaluate(()=>{
   const {p,m,lan}=test250,enemy=m.snapshot('E'),roster=enemy.roster.find(r=>r.id===p.id);
   return {friendly:lan.me.theresisBrush250,enemy:enemy.units.some(r=>r.id===p.id),dataLeaked:!!(roster?.theresis||roster?.shield),
     pose:__THERESIS250.status().poses.find(r=>r.id===p.id),time:m.t,x:p.x,z:p.z};
  });
  report.checks.push({label,probe});
  await shot(label);
  assert.deepEqual(probe.friendly,{inside,hidden},label);
  assert.equal(probe.enemy,!hidden);
  assert(!probe.dataLeaked);
  assert.equal(probe.pose.hidden,hidden);
  assert(Math.abs(probe.pose.alpha-(inside?(hidden?.46:.82):1))<.02);
 }
 await inspect('outside',false,false);
 assert(await page.evaluate(()=>{
    const {p,m}=test250,{x,z}=m.map.brushes.find(b=>b.id==='sr-grass-001');
    return m.intent(p.id,{type:'moveTo',x,z});
 }));
 await wait(()=>test250.lan.me.theresisBrush250?.hidden);
 await page.waitForTimeout(610);
 await inspect('hidden',true,true);
 await page.evaluate(()=>{const {p,q,sync}=test250;Object.assign(q,{x:p.x,z:p.z+.5});sync();});
 await inspect('revealed',true,false);
 await page.evaluate(()=>{const {p,q,sync}=test250;Object.assign(q,{x:p.x,z:p.z-10});sync();});
 await inspect('hidden-again',true,true);
 await page.evaluate(()=>test250.reset());
 await page.waitForTimeout(450);
}
async function Q(dir,label,shades=false,tapAim=false){
 const point=await page.evaluate(dir=>{
   const {p,q,basis,sync,project}=test250;
   const r=basis().right;
   Object.assign(q,{x:p.x+r.x*dir*9,z:p.z+r.z*dir*9,hp:q.maxHp});p.face=-dir;sync();
   return {...project(q.x,0,q.z),rightX:r.x,rightZ:r.z};
 },dir);
 await page.waitForTimeout(280);
 await arm({type:'theresisQ',phase:'launch',delay:.18});
 let session;
 if(mobile){
  const rect=await page.locator('#mobileSkill0').boundingBox();assert(rect);
  session=await page.context().newCDPSession(page);
  const src={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[src]});
  if(!tapAim)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:src.x+55*dir,y:src.y}]});
 }else{
  await page.mouse.move(point.x,point.y);
  await page.keyboard.press('q');
 }
 await wait(()=>window.__TACTICALUI.indicator()?.slot===0);
 const aim=await page.evaluate(()=>window.__TACTICALUI.indicator());
 report.checks.push({label,aim,point,dir,tapAim});
 await shot(label+'-indicator');
 if(mobile){
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
 }else await page.mouse.click(point.x,point.y);
 await shotHeld(label);
 const f=report.frames.at(-1);
 assert(f.aim&&dir*(f.aim.x*point.rightX+f.aim.z*point.rightZ)>.96,'heading '+label);
 assert.equal(f.bodyFace,dir,label+' skeleton');
 assert(f.scale>0&&dir*f.swordA>0,label+' solved sword transform');
 const poses=f.fx.poses.filter(p=>p.shade);
 if(shades){
  assert.equal(poses.length,3,'shades');
  for(const p of poses)assert.equal(p.face,dir,label+' shade');
 }
 await wait(at=>test250.log.some(e=>e.type==='theresisQ'&&e.from===test250.p.id&&e.phase==='hit'&&e.t>=at),f.found.t);
 await page.waitForTimeout(800);
}
async function run(){
 await enter();
 await grass();
 await arm({type:'attack'});
 report.basic=await page.evaluate(()=>{
  const {m,p,q,sync}=test250;
  const hp=q.hp;
  p.cd=0;m.attack(p,q);p.cd=999;sync();
  return {hp,range:p.range,distance:Math.hypot(q.x-p.x,q.z-p.z)};
 });
 assert(report.basic.distance<=report.basic.range);
 await shotHeld('attack');
 await wait(hp=>test250.q.hp<hp,report.basic.hp);
 await page.waitForTimeout(750);
 await Q(-1,'left');
 await Q(1,'right');
 if(mobile)await page.locator('#mobileSkill2').tap();
 else await page.keyboard.press('r');
 await wait(()=>test250.lan.me.theresis?.r?.active);
 await page.waitForTimeout(700);
 await Q(-1,'shades-left',true,mobile);
 await wait(()=>!test250.lan.me.theresis?.r?.active,null,48000);
 await page.waitForTimeout(1500);
 await wait(()=>!window.__THERESIS250.status().active&&!window.__THERESIS_CLIENT.state().effects&&!window.__THERESIS_AUDIO.status().voices);
 await shot('cleanup');
 Object.assign(report,await page.evaluate(()=>({
  events:test250.log,audioState:__THERESIS_AUDIO.status(),fx:__THERESIS250.status(),native:__THERESIS_CLIENT.state(),
  cues:window.fxAudio250.map(({buffer,...a})=>a),after:test250.lan.me.theresis
 })));
 assert.equal(report.audioState.voices,0);
 assert.deepEqual(report.audioState.errors,[]);
 assert(report.audioState.played.length>0,'missing audio');
 assert(report.cues.some(a=>a.state==='running'&&a.nonzero&&a.gain>0),'Web Audio output');
 await audioReview();
 assert(report.audio.rms>.0001,'silent mixed audio');
 for(const k of ['attack','impact','cast','wave','qHit','shade-cast','shade-wave'])assert(report.fx.draws[k]>0,'missing drawing '+k);
 assert.equal(report.native.cloneViews.count,0);
 assert.equal(report.fx.active,0);
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}
async function audioReview(){
 // Replay the observed WebAudio cue buffers to a mono software track while preserving their gains and timing.
 const b64=await page.evaluate(async()=>{
  const seq=fxAudio250.filter(a=>a.state==='running'&&a.nonzero&&a.gain>0);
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

run().catch(async err=>{
 report.error=String(err.stack||err);
 if(page)report.state=await page.evaluate(()=>({ui:window.__TACTICALUI?.state(),indicator:window.__TACTICALUI?.indicator(),events:window.test250?.log,
 poses:window.test250?.poses,fx:window.__THERESIS250?.status(),me:window.test250?.lan?.me?.theresis})).catch(()=>null);
 if(page)await shot('failure').catch(()=>{});
 console.error(report.error,report.errors);process.exitCode=1;
}).finally(async()=>{
 fs.writeFileSync(dest+'/report.json',JSON.stringify(report,null,2)+'\n');
 try{await browser?.close()}finally{host?.kill()}
 console.log(dest,report.passed);
});
