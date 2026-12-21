'use strict';
// FX-237-03. Capture two controlled PC scenes with the candidate's actual renderer.
// Usage: FFMPEG_PATH=/path/to/ffmpeg node tools/record-fx237.cjs b22
// Optional FX237_VICTIM=mlynar reserves an enemy seat for a possession regression.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const net=require('node:net'), {spawn,spawnSync}=require('node:child_process'), {once}=require('node:events');
const {chromium}=require('./browser-dependencies.cjs'), W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'), tag=process.argv[2]||'b22';
assert(/^b[1-9]\d*$/.test(tag));
const victim=process.env.FX237_VICTIM||'';
assert(!victim||/^[a-z][a-z0-9_]*$/.test(victim),'Invalid FX237_VICTIM');
const entry=require('../.local/duke234/'+tag+'.json'), ctx=W.context(root,entry), {meta,fp}=ctx;
const game=W.verifyGame(path.join(root,entry.game),ctx,{full:false});
if(victim)assert(Object.hasOwn(require(path.join(game,'lan-config.json')).heroes,victim),'Unknown victim '+victim);
const runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';
assert.equal(spawnSync(ffmpeg,['-version'],{windowsHide:true}).status,0,'Set FFMPEG_PATH to the ffmpeg executable');
const out=path.join(root,'reports','fx237',tag,'movie-'+Date.now());
fs.mkdirSync(out,{recursive:true});
const file=name=>path.join(out,name);
const viewport={width:1800,height:1080},clip={x:260,y:120,width:1280,height:720,scale:1};
const fps=30,frames=18*fps;
let browser,page,cdp,host,encoder;
const report={tag,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),fps,frames,viewport,clip,
 method:'PC headless Edge. Normal quick deployment with isolated trial-unlocked profile. Staged actors, AI disabled, real Match attacks and casts. Three shots using free camera, fixed frame stepping at 1x, center crop and section labels. Audio remixed from the game short (<2s) Web Audio cues at the corresponding frame times. No device or performance claims.',
 requestedVictim:victim||null,errors:[]};
async function serve(){
 const probe=net.createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:file('server.log')};
 for(const key of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+key+'_DIR']=file(key);
 host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 for(let i=0;i<100;i++){
  assert.equal(host.exitCode,null);
  if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return origin;
  await new Promise(ok=>setTimeout(ok,150));
 }
 throw Error('Server timeout');
}
function instrumentation(){
 localStorage.setItem('ark-scheme-chosen','1');
 localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'fx237-movie'}));
 const Audio=window.AudioContext;
 window.AudioContext=class extends Audio{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
 const play=AudioBufferSourceNode.prototype.start,link=AudioNode.prototype.connect,gains=new WeakMap();
 const movie=window.movie237={audio:[],seconds:-1,log:[]};
 AudioNode.prototype.connect=function(node,...args){
  if(this instanceof AudioBufferSourceNode&&node instanceof GainNode)gains.set(this,node.gain);
  return link.call(this,node,...args);
 };
 AudioBufferSourceNode.prototype.start=function(when,...args){
  const now=this.context.currentTime,result=play.call(this,when,...args),buffer=this.buffer;
  if(movie.seconds>=0&&buffer&&buffer.duration<2&&!this.loop&&this.context instanceof Audio){
   movie.audio.push({buffer,duration:buffer.duration,rate:this.playbackRate.value,gain:gains.get(this)?.value??1,
    offset:args[0]||0,at:movie.seconds+Math.max(0,(when||now)-now)});
  }
  return result;
 };
 movie.holdFrame=()=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>{
   if(fn===movie.frame){movie.queued=true;return 0;}
   return raf(fn);
  };
 };
}
async function enter(){
 const origin=await serve();
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 page=await browser.newPage({viewport,deviceScaleFactor:1});
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>{if(report.errors.length<8)report.errors.push(String(e.stack||e).slice(0,540))});
 await page.addInitScript(instrumentation);
 const runtimeURL=origin+'/assets/'+meta.runtime;
 const served=page.waitForResponse(r=>r.url()===runtimeURL&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto(origin+'/moba_single.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=await served;assert.equal(report.servedSHA256,fp.runtimeSHA256);
 cdp=await page.context().newCDPSession(page);
 const marker="const s=local23.snapshot('A');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++";
 assert.equal(runtime.split(marker).length,2);
 const where=runtime.slice(0,runtime.indexOf(marker)).split('\n');
 await cdp.send('Debugger.enable');
 const {breakpointId}=await cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber:where.length-1,columnNumber:where.at(-1).length});
 let rosterBreak;
 if(victim){
  // Reserve a seat before Match initialization, so normal stats, models and
  // hero animation variants load as they would for the randomly drawn bot.
  const creation='local23=new CORE23.Match(c,seats149s,';
  assert.equal(runtime.split(creation).length,2);
  const loc=runtime.slice(0,runtime.indexOf(creation)).split('\n');
  rosterBreak=(await cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber:loc.length-1,columnNumber:loc.at(-1).length})).breakpointId;
 }
 cdp.on('Debugger.paused',async({callFrames,hitBreakpoints})=>{
  try{
   if(rosterBreak&&hitBreakpoints.includes(rosterBreak)){
    const expression='seats149s.length===1 && seats149s.push({id:"botE0",team:"E",bot:true,hero:'+JSON.stringify(victim)+'})===2';
    const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    assert.equal(r.result.value,true,'Unexpected quick battle roster');
    report.reservedVictim=victim;
    await cdp.send('Debugger.removeBreakpoint',{breakpointId:rosterBreak});
   }
   if(hitBreakpoints.includes(breakpointId)){
    const expression="Object.assign(window.movie237,{m:local23,frame,sync:syncLocal23,lan:LAN,project:worldToScreen,focus(x,z){window.__TARGETING181.view({x,z})},resetTime(t){last=t;acc23=0;}});true";
    const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    assert.equal(r.result.value,true);report.attached=true;
    await cdp.send('Debugger.removeBreakpoint',{breakpointId});
   }
  }catch(e){report.errors.push(String(e));console.error(e)}
  finally{await cdp.send('Debugger.resume').catch(()=>{})}
 });
 await page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first().click();
 await page.locator('#draftQuick149s').click();
 await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
 await page.locator('#matchDeployment').waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__TACTICALUI?.state().hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
 await cdp.send('Debugger.disable');
 assert(report.attached,'Unable to attach local match');
 if(victim)assert.equal(report.reservedVictim,victim);
 await page.waitForFunction(()=>__DUKE234_VISUAL.status().nativeAudio.ready.length===6);
 await page.mouse.move(1100,800);
 await page.evaluate(()=>movie237.holdFrame());
 await page.waitForFunction(()=>movie237.queued,null,{timeout:5000});
}
function setup({clip,fps,victim}){
 const api=movie237,{m}=api,p=m.players.find(u=>u.id==='local23');
 const foes=m.players.filter(u=>u.team!==p.team&&!['duke234','surtr','mudrock','ascln','skadi'].includes(u.hero));
 const v=victim?m.players.find(u=>u.id==='botE0'&&u.hero===victim&&u.team!==p.team):foes[1];
 const q=foes.find(u=>u!==v);
 if(!q||!v)throw Error('Insufficient targets');
 m.wave=1e6;m.ai=()=>{};m.minionTick170=()=>{};m.t=40;
 for(const u of m.players){
  Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0]});
  m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
 }
 for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<36)u.cd=999;
 m.spawnWave();
 const lane=m.units.filter(u=>u.team==='E'&&u.kind==='minion'&&u.alive).slice(-6);
 if(lane.length!==6)throw Error('No lane actors');
 Object.assign(p,{x:0,z:-2,face:1,hp:p.maxHp-370});
 Object.assign(q,{x:0,z:13,face:-1});

 Object.assign(api,{p,q,v,lane,fps});
 const emit=m.emit;
 m.emit=function(e){
  const out=emit.call(m,e);
  if(e.type==='duke234')api.log.push({at:api.seconds,t:m.t,action:e.action,from:e.from,to:e.to});
  return out;
 };
 api.now=performance.now();
 Object.defineProperty(performance,'now',{configurable:true,value:()=>api.now});
 api.resetTime(api.now);
 window.__TARGETING181.camera('free',false);api.focus(0,5.5);api.sync();
 const overlay=document.createElement('div');
 overlay.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;left:'+clip.x+'px;top:'+clip.y+'px;width:'+clip.width+'px;height:'+clip.height+'px;color:white;font:600 18px/1.3 "Microsoft YaHei",sans-serif';
 overlay.innerHTML='<div style="position:absolute;left:36px;top:32px;display:flex;align-items:center;background:linear-gradient(95deg,#160d16f2,#201721de 80%,#20172100);padding:13px 52px 13px 19px;border-left:4px solid #f5475d"><span style="font:700 27px Arial;color:#ff7583;padding-right:14px"></span><b style="font-size:23px;letter-spacing:2px"></b></div><div style="position:absolute;right:36px;top:32px;text-align:right;background:#161520de;padding:10px 16px;letter-spacing:2px;font-size:15px">血魔大君　<span style="color:#ffb6b9">审核预览</span></div>';
 document.body.appendChild(overlay);
 api.label=(a,b)=>{overlay.querySelector('span').textContent=a;overlay.querySelector('b').textContent=b;};
 api.tick=()=>{
  api.now+=1000/fps;api.queued=false;api.frame(api.now);
  if(!api.queued)throw Error('Missing frame request');
 };
 for(let i=0;i<23;i++)api.tick();
 api.seconds=0;
 return {target:q.hero,victim:v.hero,models:__DUKE234_VISUAL.status().ready,first:[p,q].map(u=>api.project(u.x,0,u.z))};
}
function draw(i){
 const a=movie237,{p,q,v,lane,m,fps}=a;
 const t=a.seconds=i/fps;
 const cast=(key,target)=>{if(!m.skill(p,key,target))throw Error('Cast '+key+' failed at '+t);a.sync()};
 if(i===0)a.label('A','普攻 · 坏血');
 if(i===18||i===55){p.cd=0;m.attack(p,q);p.cd=999;a.sync();}
 if(i===92){
  a.seconds=-1;
  p.z=-7;q.z=7;
  for(const [j,x] of [-3.3,3.3].entries())Object.assign(lane[j],{x,z:2.1,hp:45,stun:0,cd:999});
  a.focus(0,0);a.sync();
  for(let j=0;j<12;j++)a.tick();
  a.seconds=t;a.label('Q','血霭遮月');
 }
 if(i===104)cast(0,{x:0,z:4.9});
 if(i===243)a.label('E','血涌濯身');
 if(i===260)cast(1,p);
 if(i===315){
  a.seconds=-1;
  Object.assign(q,{x:65,z:65});p.mp=100;
  for(const pet of m.bloodCourt234.pets)pet.alive=false;
  Object.assign(p,{x:0,z:-12});Object.assign(v,{x:0,z:12,face:-1,hp:120});
  lane.slice(2).forEach((u,j)=>Object.assign(u,{x:[.5,-.6,.6,0][j],z:[-6,0,6,18][j],hp:j===3?2400:510,maxHp:j===3?2400:680,stun:0,cd:999}));
  a.focus(0,0);a.sync();
  for(let j=0;j<17;j++)a.tick();
  a.seconds=t;
  a.label('R','沉沦之殁');
 }
 if(i===349)cast(2,v);
 if(i===383)a.label('R','支配 · '+m.c.heroes[v.hero].name);
 if(i===430&&p.range>6){p.cd=0;m.attack(p,lane[5]);p.cd=999;a.sync();}
 if(i===489)a.label('R','本体回归');
 if(i>376){
  const u=Math.min(1,(i-376)/48);
  a.focus(0,11*u*u*(3-2*u));
 }
 a.tick();
 return i%30===0?{i,hero:p.hero,time:m.t,events:__DUKE234_VISUAL.status().events,sounds:a.audio.length}:null;
}
async function mix(duration){
 const {audio}=movie237,rate=44100,size=Math.round(duration*rate);
 const ctx=new OfflineAudioContext(2,size,rate);
 for(const cue of audio){
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=cue.buffer;source.playbackRate.value=cue.rate;gain.gain.value=cue.gain;
  source.connect(gain);gain.connect(ctx.destination);source.start(cue.at,cue.offset);
 }
 const rendered=await ctx.startRendering(),pcm=new Int16Array(size*2);
 const channels=[rendered.getChannelData(0),rendered.getChannelData(1)];
 let peak=0;
 for(const samples of channels)for(const x of samples)peak=Math.max(peak,Math.abs(x));
 const normalization=Math.min(6,.88/Math.max(.00001,peak));
 for(let i=0;i<size;i++)for(let ch=0;ch<2;ch++)pcm[i*2+ch]=Math.round(channels[ch][i]*normalization*32767);
 const bytes=new Uint8Array(pcm.buffer);let binary='';
 for(let i=0;i<bytes.length;i+=4096)binary+=String.fromCharCode(...bytes.subarray(i,i+4096));
 return {audio:audio.map(({buffer,...cue})=>cue),data:btoa(binary),peak,normalization,log:movie237.log,status:__DUKE234_VISUAL.status()};
}
async function run(){
 console.log(out);
 await enter();
 report.actors=await page.evaluate(setup,{clip,fps,victim});
 if(victim)assert.equal(report.actors.victim,victim);
 console.log(report.actors);
 const raw=file('picture.mp4'),pcm=file('sound.pcm'),final=file('combat.mp4');
 encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
  '-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-preset','fast','-crf','15','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',raw],
  {windowsHide:true,stdio:['pipe','ignore','inherit']});
 const closed=once(encoder,'close');
 for(let i=0;i<frames;i++){
  const s=await page.evaluate(draw,i);
  if(s)console.log(s.i,s.hero,JSON.stringify(s.events),s.sounds);
  const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:97,clip,fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true});
  const bytes=Buffer.from(data,'base64');
  if([0,25,27,30,32,42,116,168,248,265,278,319,356,362,369,391,442,502,515,533].includes(i))fs.writeFileSync(file('frame-'+i+'.jpg'),bytes);
  if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
 }
 encoder.stdin.end();
 const {data,...track}=await page.evaluate(mix,frames/fps);
 report.track=track;
 assert.equal((await closed)[0],0);
 fs.writeFileSync(pcm,Buffer.from(data,'base64'));
 const assembled=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',raw,'-f','s16le','-ar','44100','-ac','2','-i',pcm,
  '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',final],{windowsHide:true,stdio:'inherit'});
 assert.equal(assembled.status,0);
 const events=track.log.map(e=>e.action);
 for(const key of ['attack','hit','q','amber','e','spawn','r','rHit','take','return'])assert(events.includes(key),'Missing '+key);
 assert.equal(events.filter(key=>key==='attack').length,2);
 assert.equal(track.log.filter(e=>e.action==='spawn'&&e.at>11).length,4);
 assert(track.peak>.001);
 assert.deepEqual(report.errors,[]);
 report.movie={path:path.relative(root,final).replaceAll('\\','/'),sha256:W.fileHash(final)};
 console.log(report.movie);
}
run().catch(async e=>{
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page)await page.screenshot({path:file('failure.png'),timeout:5000}).catch(()=>{});
}).finally(async()=>{
 fs.writeFileSync(file('recording.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();host?.kill();if(encoder?.exitCode===null)encoder.kill();
});
