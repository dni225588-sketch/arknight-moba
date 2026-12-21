'use strict';
// node tools/combat254/test-duke-browser.cjs <gameDir> [pc|mobile] [--baseline|--owner]
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const game=path.resolve(process.argv[2]),mobile=process.argv[3]==='mobile',baseline=process.argv.includes('--baseline');
const owner=process.argv.includes('--owner');
const read=f=>fs.readFileSync(path.join(game,f),'utf8');
const files=Object.keys(JSON.parse(read('assets-manifest.json'))).filter(f=>f.endsWith('.js')&&read('assets/'+f).includes('/* DUKE234_VISUAL_BEGIN */'));
assert.equal(files.length,1);
const runtime=files[0],runtimeSHA256=W.sha(read('assets/'+runtime)),device=mobile?'mobile-simulated':'desktop';
const dir=path.resolve(__dirname,'../../reports/combat254/duke',runtimeSHA256.slice(0,12),device,Date.now().toString());
fs.mkdirSync(dir,{recursive:true});
const report={id:'COMBAT254-05',runtimeSHA256,coreSHA256:W.sha(read('lan-core.cjs')),harnessSHA256:W.fileHash(__filename),device,baseline,owner,
 input:mobile?'Tap for selection and skill activation, simulated secondary click for minimap movement':'Mouse and keyboard',
 method:'Headless Edge, ordinary trial entry and movement. AudioBufferSource playback on muted sink. AnalyserNode observes post-gain waveform. WAV reconstructs only the two triggered Q sources with their playback gains and delays. No physical-speaker or hardware claims.',
 errors:[],shots:[],passed:false};
let browser,host;
async function run(){
 const srv=net.createServer();await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 const port=srv.address().port,base='http://127.0.0.1:'+port;
 await new Promise(ok=>srv.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
 host=cp.spawn(process.execPath,['lan-server.cjs','--port',String(port)],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 for(let i=0;i<150;i++){assert.equal(host.exitCode,null);if(await fetch(base+'/api/status').then(x=>x.ok).catch(()=>false))break;await new Promise(ok=>setTimeout(ok,100));}
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--no-first-run']});
 const page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1600,height:900},hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(60000);page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(owner=>{
   localStorage.setItem('ark-scheme-chosen','1');
   if(owner)localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'combat254-test'}));
   if(!location.search.includes('dukeTrial234=1'))return;
   const gains=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
   const rows=window.dukeRows254=[];
   AudioNode.prototype.connect=function(g,...a){
    if(this instanceof AudioBufferSourceNode&&g instanceof GainNode)gains.set(this,g);
    return connect.call(this,g,...a);
   };
   AudioBufferSourceNode.prototype.start=function(when,...a){
    const node=gains.get(this),buffer=this.buffer,ctx=this.context;
    const result=start.call(this,when,...a);
    if(!node||rows.length>=2||!buffer||!new Error().stack.includes('playCourtSound234')||
        ![.678,.335].some(t=>Math.abs(t-buffer.duration)<.001))return result;
    const meter=ctx.createAnalyser();meter.fftSize=2048;connect.call(node,meter);
    const row={buffer,gain:node.gain.value,when,duration:buffer.duration,state:ctx.state,peak:0,done:false};
    rows.push(row);
    const samples=new Float32Array(meter.fftSize);
    const id=setInterval(()=>{
      meter.getFloatTimeDomainData(samples);
      for(const n of samples)row.peak=Math.max(row.peak,Math.abs(n));
      if(ctx.currentTime>when+buffer.duration+.15){row.done=true;clearInterval(id);meter.disconnect();}
    },25);
    return result;
   };
 },owner);
 const launched=page.waitForResponse(r=>r.url()===base+'/assets/'+runtime&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto(base+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 const f=await (await page.waitForSelector('iframe#game252')).contentFrame(),act=l=>l.first()[mobile?'tap':'click']();
 const status=()=>f.evaluate(()=>({t:__DUKE_TRIAL234.state().time,fx:__DUKE234_VISUAL.status()}));
 const shot=async label=>{const file=path.join(dir,label+'.png');await page.screenshot({path:file});report.shots.push({label,file,sha256:W.fileHash(file)});};
 await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 if(owner){
  report.method='Headless Edge, isolated unlocked save, normal quick deployment, first E upgrade and player cast, movement input and snapshot observations.';
  report.servedSHA256=await launched;assert.equal(report.servedSHA256,runtimeSHA256);
  await act(f.locator('.heroCard').filter({has:f.locator('.hcName',{hasText:/^血魔大君$/})}));
  await act(f.locator('#draftQuick149s'));
  await f.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
  await f.locator('#matchDeployment').waitFor({state:'hidden'});
  await f.waitForFunction(()=>window.__TACTICALUI?.state?.()?.hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
  await page.waitForTimeout(480);
  if(mobile)await act(f.locator('#mobileSkill1'));else await page.keyboard.press('Control+e');
  await f.waitForFunction(()=>__TACTICALUI.state().skills[1].level===1,null,{timeout:5500});
  await page.waitForTimeout(300);
  if(mobile)await act(f.locator('#mobileSkill1'));else await page.keyboard.press('e');
  await f.waitForFunction(()=>__DUKE234_VISUAL.status().events.e>=1,null,{timeout:2400});
  await shot('owner-e');
  const positions=()=>f.evaluate(()=>{
    const s=__EXPANSION.inspect().lan.snapshot;
    const p=s.units.find(u=>u.hero==='duke234'&&u.team==='A'),pet=s.units.find(u=>u.kind==='spawn234'&&u.ownerId===p.id);
    return {t:s.time,x:p.x,z:p.z,pet:pet&&{x:pet.x,z:pet.z,anim:pet.anim},distance:pet&&Math.hypot(p.x-pet.x,p.z-pet.z)};
  });
  await page.waitForTimeout(600);report.spawn=await positions();assert(report.spawn.pet);
  await page.mouse.click(mobile?63:1485,mobile?63:785,{button:'right'});
  await page.waitForTimeout(1650);report.follow=await positions();await shot('owner-follow');
  console.log(report.spawn,report.follow);
  report.fx=await f.evaluate(()=>__DUKE234_VISUAL.status());
  assert.equal(report.fx.events.e,1);assert.equal(report.fx.events.spawn,1);
  assert(report.follow.pet&&report.follow.distance<5);
  assert(Math.hypot(report.follow.pet.x-report.spawn.pet.x,report.follow.pet.z-report.spawn.pet.z)>5);
  assert.deepEqual(report.errors,[]);report.passed=true;return;
 }
 await act(f.locator('.heroCard').filter({has:f.locator('.hcName',{hasText:/^乌尔比安$/})}));
 const served=page.waitForResponse(r=>r.url()===base+'/assets/'+runtime&&r.ok());
 await act(f.locator('#dukeTrialEntry234'));await f.waitForURL(/dukeTrial234=1/);
 report.servedSHA256=W.sha(await (await served).body());assert.equal(report.servedSHA256,runtimeSHA256);
 await f.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&window.__DUKE_TRIAL234.state().time>.15&&!window.__LOAD_UI?.blocking);
 await page.mouse.click(mobile?63:1485,mobile?63:785,{button:'right'});
 await f.waitForFunction(()=>__DUKE234_VISUAL.status().events.q>0||__DUKE_TRIAL234.state().time>31);
 report.first=await status();assert(report.first.fx.events.q);await page.waitForTimeout(330);await shot('first-q');
 await page.waitForTimeout(900);
 report.samples=await f.evaluate(()=>dukeRows254.map(({buffer,...row})=>row));console.log('first Q',report.first.t,report.samples);
 assert.equal(report.samples.length,2);
 const native=report.first.fx.nativeAudio;
 const log=native.last.filter(r=>r.action==='q');
 assert.equal(log.length,2);assert.equal(native.fallback.q||0,0);
 assert(Math.abs(report.samples[1].when-report.samples[0].when-.26)<.001);
 report.samples.forEach((r,i)=>{
   assert.equal(r.state,'running');assert(r.done&&r.peak>.001);assert(Math.abs(r.gain-log[i].gain)<.00001);
   if(!baseline)assert(r.gain>=[.104,.13][i]);
 });
 const wave=await f.evaluate(()=>{
   const rate=dukeRows254[0].buffer.sampleRate,pcm=new Float32Array(rate);
   for(const r of dukeRows254){
    const offset=Math.round((r.when-dukeRows254[0].when)*rate),data=r.buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)pcm[i+offset]+=data[i]*r.gain;
   }
   return {rate,pcm:[...pcm]};
 });
 const pcm=Buffer.alloc(44+wave.pcm.length*2);
 pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(wave.rate,24);pcm.writeUInt32LE(2*wave.rate,28);
 pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40);
 let total=0;for(const [i,v] of wave.pcm.entries()){total+=v*v;pcm.writeInt16LE(Math.round(v*32767),44+2*i);}
 const file=path.join(dir,'first-q.wav');fs.writeFileSync(file,pcm);report.audio={file,sha256:W.fileHash(file),rmsDB:10*Math.log10(total/wave.pcm.length)};
 await f.waitForFunction(()=>__DUKE234_VISUAL.status().events.e>0||__DUKE_TRIAL234.state().time>45);
 report.e=await status();if(report.e.fx.events.e)await shot('e');
 await page.waitForTimeout(2500);
 report.end=await status();console.log('end',report.end.t,report.end.fx.events,report.audio.rmsDB);
 assert(report.end.fx.nativeAudio.played.q>=2&&report.end.fx.events.stun>0&&report.end.fx.nativeAudio.played.e>=1&&report.end.fx.events.spawn>0);
 assert.equal(report.end.fx.nativeAudio.stalled,0);assert.deepEqual(report.errors,[]);
 report.passed=true;
}
run().catch(e=>{console.error(e);report.error=e.message;process.exitCode=1}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(dir);
 await browser?.close();host?.kill();
});
