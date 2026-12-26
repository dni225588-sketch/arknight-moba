'use strict';
// node art-source/duke234/sound-test.cjs source|bN
// Isolated Web Audio regression. The live visual-browser test covers event dispatch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../../tools/workflow.cjs'),{chromium}=require('../../tools/browser-dependencies.cjs');
const tag=process.argv[2],root=path.resolve(__dirname,'../..'),metadata=require('./source/source.json');
assert(/^(source|b[1-9]\d*)$/.test(tag));
const clipSource=path.join(__dirname,'court-sound.js'),js=fs.readFileSync(clipSource,'utf8');
const dir=path.join(root,'reports/duke234',tag,'sound-check',String(Date.now()));
const report={task:'BOSS-234-08',tag,passed:false,scriptSHA256:W.fileHash(__filename),soundSHA256:W.fileHash(clipSource),
 method:'Isolated headless Edge Web Audio with silent sink. Click to unlock, play original clips with the shipped snippet, sample the mixed graph pre-device, test suppression and restoration. No game event, physical device or speaker claims.'};
const clips=new Map(),sfx={};
let game,runtime;
if(tag!=='source'){
 const entry=require(path.join(root,'.local/duke234/'+tag+'.json')),ctx=W.context(root,entry);
 game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
 runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8');
 assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);assert(runtime.includes(js));
 Object.assign(report,{runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp});
}
for(const [clip,file] of Object.entries(metadata.sfx)){
 const sha=metadata.sources[file].sha256,url=sfx[clip]='assets/'+sha+'.wav';
 const data=fs.readFileSync(game?path.join(game,url):path.join(__dirname,'source',file));
 assert.equal(W.sha(data),sha);if(runtime)assert(runtime.includes('"'+clip+'":"'+url+'"'));
 clips.set('/'+url,data);
}
const bootstrap=`
 const files=${JSON.stringify({sfx})},sources=new Set(),audioAt={},LAN={active:true},hero={key:'duke234'};
 let sounds=0,charX=0,charZ=0,audioCtx,legacy=0,pcm=[];
 function playSfx(){legacy++} function playCastSfx(){legacy++}
 ${js}
 document.querySelector('button').onclick=async()=>{
  const ctx=audioCtx=new AudioContext({sampleRate:48000,sinkId:{type:'none'}});
  const monitor=ctx.createScriptProcessor(1024,1,1),create=ctx.createGain.bind(ctx);
  monitor.onaudioprocess=e=>{pcm.push(new Float32Array(e.inputBuffer.getChannelData(0)))};
  monitor.connect(ctx.destination);
  ctx.createGain=()=>{const node=create();node.connect(monitor);return node};
  await ctx.resume();
  const cold=playCourtSound234('q',{x:0,z:0});
  warmCourtSound234();warmCourtSound234();
  window.go={cold};
 };`;
function wav(pcm){
 const buf=Buffer.alloc(44+2*pcm.length);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);
 buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(48000,24);buf.writeUInt32LE(96000,28);
 buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(buf.length-44,40);
 pcm.forEach((n,i)=>buf.writeInt16LE(Math.round(n*32767),44+2*i));
 return buf;
}
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run']});
 const deadline=setTimeout(()=>browser.close(),35000);
 try{
  const page=await browser.newPage(),counts={};page.setDefaultTimeout(12000);
  page.on('pageerror',err=>console.error(err));console.log('Edge opened');
  await page.route('https://court.test/**',route=>{
   const url=new URL(route.request().url()).pathname;
   if(url==='/')return route.fulfill({contentType:'text/html',body:'<button>Play</button>'});
   if(!clips.has(url))return route.abort();
   counts[url]=(counts[url]||0)+1;
   return route.fulfill({contentType:'audio/wav',body:clips.get(url)});
  });
  await page.goto('https://court.test/');await page.addScriptTag({content:bootstrap});await page.click('button');
  await page.waitForFunction(()=>window.go&&courtSoundStatus234().ready.length===6);
  console.log('Ready');
  report.requests=counts;assert.deepEqual(Object.values(counts),[1,1,1,1,1,1]);
  report.routing=await page.evaluate(async()=>{
   const out={cold:go.cold,stale:sounds};
   playSfx('attack');playCastSfx();out.dukeLegacy=legacy;
   hero.key='other';playSfx('attack');playCastSfx();out.otherLegacy=legacy;
   out.procedural=['r','take','return','hit'].map(k=>playCourtSound234(k,{x:0,z:0}));
   const original=audioCtx;
   audioCtx=new OfflineAudioContext(1,4800,48000);
   if(audioCtx.state!=='suspended')throw Error('expected suspended fixture');
   playCourtSound234('attack',{x:0,z:0});audioCtx=original;
   playCourtSound234('q',{x:56,z:0});
   out.suppressed=sounds;
   resetCourtSound234();
   return out;
  });
  assert.deepEqual(report.routing,{cold:false,stale:0,dukeLegacy:0,otherLegacy:2,procedural:[false,false,false,false],suppressed:0});
  const all=[];report.samples=[];
  for(const action of ['attack','q','e','spawn','amber']){
   console.log('Playing',action);
   const sample=await page.evaluate(async a=>{
    pcm=[];const before=sounds,at=audioCtx.currentTime;
    for(let j=0;j<6;j++)playCourtSound234(a,{x:0,z:0,tx:0,tz:0});
    await new Promise((resolve,reject)=>{
     const start=performance.now();
     const tick=()=>sources.size===0?resolve():audioCtx.currentTime-at>2||performance.now()-start>3000?reject(Error('stale '+audioCtx.state+' at '+audioCtx.currentTime)):setTimeout(tick,25);tick();
    });
    await new Promise(resolve=>setTimeout(resolve,75));
    return {action:a,voices:sounds-before,pcm:pcm.flatMap(block=>Array.from(block))};
   },action);
   const {pcm,...row}=sample;
   row.peak=pcm.reduce((x,y)=>Math.max(x,Math.abs(y)),0);
   row.rms=Math.sqrt(pcm.reduce((x,y)=>x+y*y,0)/pcm.length);
   report.samples.push(row);assert(row.peak>.005&&row.peak<.9&&row.rms>.0005&&row.rms<.15,action);
   assert.equal(row.voices,action==='q'||action==='e'?2:1);
   all.push(...pcm);
  }
  report.audio=await page.evaluate(()=>courtSoundStatus234());
  assert.deepEqual(report.audio.played,{attack:1,q:1,e:1,spawn:1,amber:1});
  assert.deepEqual(report.audio.fallback,{});
  report.afterReset=await page.evaluate(async()=>{
   playCourtSound234('e',{x:0,z:0});for(const src of sources)src.stop();
   resetCourtSound234();await new Promise(resolve=>setTimeout(resolve,320));
   return {left:sources.size,status:courtSoundStatus234().last};
  });
  assert.deepEqual(report.afterReset,{left:0,status:[]});
  const mix=path.join(dir,'mix.wav');fs.writeFileSync(mix,wav(all));report.mixSHA256=W.fileHash(mix);
  report.passed=true;
 }catch(err){report.error=String(err.stack||err);throw err;}
 finally{
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  clearTimeout(deadline);console.log(dir,report.passed,report.samples);await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
