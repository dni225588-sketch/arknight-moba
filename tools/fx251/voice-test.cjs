'use strict';
// FX251-06. Observe the buffers the original browser actually starts. Record
// source URLs at fetch/decode time to distinguish speech from effect voices.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const net=require('node:net'),{spawn}=require('node:child_process');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const heroes=['qiubai','hellagur','chongyue','crownslayer'];
const root=path.resolve(__dirname,'../..');
function install(){
 const bytes=new WeakMap(),urls=new WeakMap(),gains=new WeakMap(),played=[],bpBuffers=new Map();
 const raw=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const relative=url=>{if(!url)return null;const p=new URL(url,location.href).pathname;return p.includes('/assets/')?p.slice(p.lastIndexOf('/assets/')+1):p;};
 Response.prototype.arrayBuffer=function(...args){
   const url=relative(this.url);
   return raw.apply(this,args).then(b=>{if(url)bytes.set(b,url);return b});
 };
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){
   const url=bytes.get(data);
   const save=b=>{if(url&&b)urls.set(b,url);return b};
   if(typeof args[0]==='function'){const cb=args[0];args[0]=b=>cb(save(b));}
   const promise=decode.call(this,data,...args);return promise?.then?promise.then(save):promise;
 };
 AudioNode.prototype.connect=function(node,...args){
   if(this instanceof AudioBufferSourceNode&&node instanceof GainNode)gains.set(this,node.gain);
   return connect.call(this,node,...args);
 };
 AudioBufferSourceNode.prototype.start=function(...args){
   const result=start.apply(this,args),b=this.buffer;
   // The reviewer mix itself runs on an isolated OfflineAudioContext.
   if(b&&!(this.context instanceof OfflineAudioContext)){
     const url=urls.get(b)||null,bp=!!window.__DRAFT149S?.visible?.();
     const gain=gains.get(this)?.value??1;
     if(bp&&url&&window.__DRAFT149S.voice().href===url)bpBuffers.set(url,b);
     if(!bp&&url&&window.sampleBank251&&window.sampleList251.has(url))sampleBank251.set(url,b);
     played.push({url,bp,state:this.context.state,duration:b.duration,gain,nonzero:b.getChannelData(0).some(n=>Math.abs(n)>.001)});
   }
   return result;
 };
 window.voiceAudit251={played,bpBuffers,status(){
   const draft=Object.fromEntries(Object.entries(window.voiceTable251||{}).map(([hero,row])=>[hero,relative(typeof row.voice==='string'?row.voice:row.voice?.href)]).filter(([,v])=>!!v));
   const lines=Object.values(__OP250_ASSETS.heroes).flatMap(h=>h.battleVoices);
   // Duke's draft sound doubles as its real boss attack, not spoken dialogue.
   const speech=new Set([...Object.entries(draft).filter(([h])=>h!=='duke234').map(([,p])=>p),...lines]);
   const game=played.filter(e=>!e.bp);
   return {draft,lines:lines.length,known:speech.size,game:game.length,identified:game.filter(e=>e.url).length,
     violations:game.filter(e=>speech.has(e.url)),registered:__HERO_AUDIO194.status().heroes};
 }};
}
function silent(s){
 assert.equal(s.lines,16);assert(s.known>32&&s.draft.ray&&s.draft.ulpian);
 assert.deepEqual(s.violations,[]);assert(s.identified>0);
 for(const h of heroes)assert(s.registered.includes(h)&&s.draft[h]);
}
module.exports={install,silent};
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),hash=W.fileHash;
async function listen(cwd,dir){
 const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.resolve(dir,'server.log')};
 for(const key of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+key+'_DIR']=path.resolve(dir,key);
 const host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 try{
  for(let i=0;i<150;i++){
   assert.equal(host.exitCode,null);
   if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return {host,origin};
   await new Promise(ok=>setTimeout(ok,160));
  }
  throw Error('voice harness host timeout');
 }catch(e){host.kill();throw e;}
}
async function album(page,files,out,selection){
 // Concatenate, at a common sample rate, the exact buffers observed on start.
 const b64=await page.evaluate(async ({files,selection})=>{
   const bank=selection?voiceAudit251.bpBuffers:window.sampleBank251;
   const rate=22050,size=Math.ceil(rate*files.reduce((n,url)=>n+bank.get(url).duration+.16,0));
   const off=new OfflineAudioContext(1,size,rate);let t=0;
   for(const file of files){const b=bank.get(file),s=off.createBufferSource();s.buffer=b;s.connect(off.destination);s.start(t);t+=b.duration+.16;}
   const mix=(await off.startRendering()).getChannelData(0),pcm=new Int16Array(mix.length);
   let peak=0;for(const x of mix)peak=Math.max(peak,Math.abs(x));
   const scale=.88*32767/Math.max(1,peak);for(let i=0;i<mix.length;i++)pcm[i]=Math.round(mix[i]*scale);
   const bytes=new Uint8Array(pcm.buffer);let binary='';
   for(let i=0;i<bytes.length;i+=4096)binary+=String.fromCharCode(...bytes.subarray(i,i+4096));
   return btoa(binary);
 },{files,selection});
 const bytes=Buffer.from(b64,'base64'),header=Buffer.alloc(44);let peak=0,power=0;
 header.write('RIFF');header.writeUInt32LE(bytes.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);
 header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(22050,24);header.writeUInt32LE(44100,28);
 header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(bytes.length,40);
 for(let i=0;i<bytes.length;i+=2){const n=bytes.readInt16LE(i);peak=Math.max(peak,Math.abs(n));power+=n*n;}
 assert(peak>0&&peak<32767);
 fs.writeFileSync(out,Buffer.concat([header,bytes]));
 return {path:out,sha256:hash(out),files,duration:bytes.length/44100,rms:Math.sqrt(power/(bytes.length/2))/32767,peak:peak/32767,clipped:0};
}

async function playBank(page,base,assets){
 // Supplemental replay uses each of the game's live dispatch branches once.
 // No SFX playback is inferred from a decoded buffer or a preload count.
 const routes={
   qiubai:'attack far stab strong hit farHit stabHit hit0 E hit1 sheath R hit2',
   hellagur:'attack hit Q hit0 E R slash',
   chongyue:'attack hit finish W slam hit0 Q E R strong drop',
   crownslayer:'attack hit cut hit0 W land E Q R smoke moveSmoke'
 };
 const clips=heroes.flatMap(h=>Object.keys(assets.heroes[h].sfx).map(name=>h+'/'+name));
 const files=heroes.flatMap(h=>Object.values(assets.heroes[h].sfx));
 assert.equal(clips.length,42);assert.equal(new Set(files).size,38);
 await page.evaluate(({heroes,files})=>{
   window.sampleBank251=new Map();window.sampleList251=new Set(files);
   const {lan}=voiceMatch251,u=lan.me;
   __OP250_SNAPSHOT({time:lan.snapshot.time,units:heroes.map(hero=>({...u,hero})),events:[]},0);
 },{heroes,files});
 await page.waitForFunction(()=>__OP250_FX.status().native.pending===0,null,{timeout:45000});
 const replay=await page.evaluate(async routes=>{
   const results=[];
   for(const [hero,tokens] of Object.entries(routes))for(const token of tokens.split(' ')){
     const {lan}=voiceMatch251,u={...lan.me,hero,kind:'hero',op250:{}};
     const cast=/^[QWER]$/.test(token),hit=/^hit|Hit$/.test(token),basic=['attack','far','stab','strong'].includes(token);
     const slot=cast?('WER'.includes(token)?(token==='R'?2:token==='E'&&['chongyue','crownslayer'].includes(hero)?3:1):0):/^hit\d$/.test(token)?Number(token.at(-1)):null;
     const action=cast?'cast':hit?'hit':basic?'attack':token==='moveSmoke'?'smoke':token;
     const id=10000+2*results.length+Number(token.startsWith('stab'));
     const e={id,from:u.id,hero,n:42,type:cast?'skill':hit?'hit':basic?'attack':'op250',action,slot,
       ox:u.x,oz:u.z,x:u.x+(token.startsWith('far')?8:token.startsWith('stab')?2:4),z:u.z,
       empowered:token==='strong',migrated:token==='moveSmoke'};
     if(!hit&&!basic)e.op250=hero+(cast?token:'R');
     const before=__OP250_FX.status().native.played,start=voiceAudit251.played.length;
     __OP250_SNAPSHOT({time:lan.snapshot.time,units:[u],events:[e]},0);
     const s=__OP250_FX.status(),keys=Object.entries(s.native.played).filter(([k,n])=>n>(before[k]||0)).map(([k])=>k);
     const graph=voiceAudit251.played.slice(start);
     results.push({hero,token,keys,graph,playing:s.playing,missing:s.native.missing,fallback:s.native.fallback});
     await new Promise(ok=>setTimeout(ok,250));
   }
   return results;
 },routes);
 assert.equal(replay.length,42);
 for(const row of replay){
   assert.deepEqual(row.missing,[]);assert.deepEqual(row.fallback,{});assert.equal(row.keys.length,1,JSON.stringify(row));
   const [h,name]=row.keys[0].split('/');assert.equal(h,row.hero);
   const url=assets.heroes[h].sfx[name];
   assert(row.playing>0&&row.graph.some(v=>v.url===url&&v.nonzero&&v.gain>0&&v.state==='running'),JSON.stringify(row));
 }
 assert.deepEqual(replay.map(r=>r.keys[0]).sort(),clips.sort());
 const sequence=replay.map(r=>assets.heroes[r.hero].sfx[r.keys[0].split('/')[1]]);
 const track=await album(page,sequence,base+'effects.wav',false);
 await page.waitForFunction(()=>!__OP250_FX.status().playing,null,{timeout:20000});
 return {replay,track,all:clips.length,unique:new Set(sequence).size};
}

async function exercise(browser,origin,device,ctx,base,assets){
 const mobile=device==='mobile',dest=base+'voice-'+device+'/',view=mobile?{width:940,height:440}:{width:1440,height:900};
 fs.mkdirSync(dest,{recursive:true});
 const page=await browser.newPage({viewport:view,isMobile:mobile,hasTouch:mobile});
 const row={device,shots:[],picks:[],errors:[]};
 const tap=selector=>mobile?page.locator(selector).first().tap():page.locator(selector).first().click();
 const heroPick=h=>'#draftGrid149s [data-draft-hero149s="'+h+'"]';
 const shot=async label=>{
   const file=dest+label+'.png';await page.screenshot({path:file});row.shots.push({label,path:file,sha256:hash(file)});
 };
 page.setDefaultTimeout(90000);
 page.on('pageerror',e=>row.errors.push(e.message));
 await page.addInitScript(install);
 await page.addInitScript(()=>{
   localStorage.setItem('ark-scheme-chosen','1');
   const Real=window.AudioContext;
   window.AudioContext=class extends Real{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
 });
 const {meta,fp}=ctx,url=origin+'/assets/'+meta.runtime;
 try{
   const served=page.waitForResponse(r=>r.ok()&&r.url()===url).then(r=>r.body()).then(W.sha);
   await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
   row.servedSHA256=await served;assert.equal(row.servedSHA256,fp.runtimeSHA256);
   await page.evaluate(()=>window.__INTEGRATED_ONLINE199.setMode('local'));
   const wanted=[...heroes,'ulpian','ray'],pending=new Set(wanted);
   for(let turn=0;turn<8&&pending.size;turn++){
    await tap('#startBtn');await page.waitForFunction(()=>__DRAFT149S.visible());
    await page.evaluate(()=>__DRAFT149S.openLocal({turnMs:300000}));
    for(let j=0;j<3;j++){
     await page.waitForFunction(()=>__DRAFT149S.state()?.turn?.seatId==='local23'&&__DRAFT149S.state()?.phase==='ban');
     const ban=await page.evaluate(w=>__DRAFT149S.state().available.find(k=>!w.includes(k)),wanted);
     await tap(heroPick(ban));await tap('#draftSubmit149s');
    }
    await page.waitForFunction(()=>__DRAFT149S.state()?.turn?.seatId==='local23'&&__DRAFT149S.state()?.phase==='pick');
    const pool=await page.evaluate(()=>__DRAFT149S.state().available);
    for(const h of [...pending]){
     if(!pool.includes(h))continue;
     if(await page.evaluate(k=>__DRAFT149S.voice().hero===k,h))await tap(heroPick(pool.find(k=>k!==h)));
     const n=await page.evaluate(()=>__DRAFT149S.voice().played.length);
     await tap(heroPick(h));
     await page.waitForFunction(([h,n])=>{
       const v=__DRAFT149S.voice();return v.active===1&&v.hero===h&&v.played.length>n&&v.played.at(-1).hero===h;
     },[h,n],{timeout:12000});
     const pick=await page.evaluate(()=>{
       const v=__DRAFT149S.voice(),entry=v.played.at(-1),graph=voiceAudit251.played.findLast(e=>e.url===entry.href&&e.bp);
       return {hero:v.hero,active:v.active,entry,graph,errors:v.errors};
     });
     assert.deepEqual(pick.errors,[]);assert(pick.graph?.nonzero&&pick.graph.gain>0&&pick.graph.state==='running',h+' draft speech');
     assert.equal(pick.entry.loop,false);assert.equal(pick.entry.duration,pick.graph.duration);
     if(heroes.includes(h))assert.equal(pick.entry.href,assets.heroes[h].voice);
     await tap(heroPick(h));assert.equal(await page.evaluate(()=>__DRAFT149S.voice().played.length),n+1);
     row.picks.push(pick);pending.delete(h);await shot('pick-'+h);
    }
    await page.evaluate(()=>__DRAFT149S.cancel());
    await page.waitForFunction(()=>!__DRAFT149S.visible()&&!__DRAFT149S.voice().active);
   }
   assert.equal(pending.size,0,'Missing BP voices '+[...pending].join(','));
   row.selection=await album(page,row.picks.map(v=>v.entry.href),dest+'selection.wav',true);
   const cdp=await page.context().newCDPSession(page),raw=read(meta.game+'/assets/'+meta.runtime);
   const anchor="const s=local23.snapshot('A');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++";
   assert.equal(raw.split(anchor).length,2);
   const where=raw.slice(0,raw.indexOf(anchor)).split('\n');
   await cdp.send('Debugger.enable');
   const condition='(window.voiceTable251=DRAFT_PRESENTATION149V.heroes,window.voiceMatch251??={m:local23,lan:LAN,sync:syncLocal23},false)';
   await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,condition});
   await tap('.heroCard[data-search234*="ray"]');await tap('#draftQuick149s');
   await page.locator('#matchDeployment .deployCard.mine[data-hero="ray"]').waitFor({state:'visible'});
   await page.locator('#matchDeployment').waitFor({state:'hidden'});
   await page.waitForFunction(()=>window.voiceMatch251?.lan.me?.hero==='ray'&&!__LOAD_UI.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
   await cdp.send('Debugger.disable');await cdp.detach();
   await page.evaluate(async()=>{await __HERO_AUDIO194.preload('ray')});
   if(mobile)await tap('#mobileSkill0');else await page.keyboard.press('Control+q');
   await page.waitForFunction(()=>voiceMatch251.lan.me.skillLv[0]===1);
   const order=await page.evaluate(()=>{
     const {m,lan,sync}=voiceMatch251;const p=m.players.find(u=>u.id===lan.id);
     m.ai=()=>{};m.wave=1e8;
     const accepted=m.intent(p.id,{type:'skill',i:0,p:{x:p.x,z:p.z+3}});
     sync();return {accepted,hero:p.hero,id:p.id};
   });
   assert(order.accepted,'Ray Q intent');
   await page.waitForFunction(()=>__HERO_AUDIO194.status('ray').played.some(e=>e.key==='p_atk_sndbstset'),null,{timeout:15000});
   row.legacy=await page.evaluate(()=>({hero:voiceMatch251.lan.me.hero,played:__HERO_AUDIO194.status('ray').played,
     errors:__HERO_AUDIO194.status('ray').errors,draftActive:__DRAFT149S.voice().active,
     deployed:voiceAudit251.played.filter(e=>e.url===__TRIO209_ASSETS.audio.p_atk_sndbstset&&!e.bp)}));
   assert.equal(row.legacy.draftActive,0);assert.deepEqual(row.legacy.errors,[]);
   assert(row.legacy.deployed.some(v=>v.nonzero&&v.gain>0&&v.state==='running'));
   await shot('legacy-ray-q');
   if(!mobile)row.samples=await playBank(page,dest,assets);
   row.speech=await page.evaluate(()=>voiceAudit251.status());silent(row.speech);
   for(const p of row.picks)assert.equal(p.entry.href,row.speech.draft[p.hero]);
   assert.deepEqual(row.errors,[]);console.log(device,row.picks.length,'BP clips, Ray Q and combat speech check passed');
   return row;
 }catch(e){
   await shot('failure').catch(()=>{});
   const debug=await page.evaluate(()=>({draft:window.__DRAFT149S?.voice(),ray:window.__HERO_AUDIO194?.status('ray'),played:window.voiceAudit251?.played?.slice(-8)})).catch(()=>null);
   fs.writeFileSync(dest+'failure.json',JSON.stringify({error:String(e.stack||e),debug,row},null,2));throw e;
 }finally{await page.close();}
}

async function main(tag){
 process.chdir(root);assert(/^b[1-9]\d*$/.test(tag));
 const c=json('.local/fx251/'+tag+'.json'),ctx=W.context(root,c),{meta,fp}=ctx;
 const cwd=W.verifyGame(path.resolve(c.game),ctx,{full:false});
 const base='reports/fx251/'+tag+'/',file=base+'voices.json';
 fs.mkdirSync(base,{recursive:true});assert(!fs.existsSync(file),file);
 const assets=json('art-source/op250/metadata.json'),raw=read(c.game+'/assets/'+meta.runtime);
 assert(!raw.includes('.battleVoices')&&!raw.includes('voice250:')&&raw.includes('/* FX251_NO_COMBAT_LINES */'));
 const old=json('docs/releases/2.5.0-source.json'),prior=read(old.game+'/assets/'+old.runtime);
 assert.equal(W.sha(prior),old.runtimeSHA256);
 const slices=[['function stopSelectionVoice149v','function voiceState149v'],['function sample250(','// The oscillator'],
    ['function playWash250','// Suppress the generic demo SFX only while playing the Duke.'],
    ['/* THERESIS_AUDIO_20261024_BEGIN */','/* THERESIS_AUDIO_20261024_END */'],
    ['/* HERO_AUDIO194_BEGIN */','/* HERO_AUDIO194_END */']];
 const preserved={};
 for(const [start,end] of slices){
   const i=prior.indexOf(start),j=prior.indexOf(end,i+1);
   assert(i>0&&j>i,start);const body=prior.slice(i,j);
   assert(raw.includes(body),start);preserved[start]=W.sha(body);
 }
 fs.mkdirSync(base+'voice-server',{recursive:true});
 const {origin,host}=await listen(cwd,base+'voice-server');
 let browser;
 try{
   browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
   const layouts=await Promise.all(['pc','mobile'].map(d=>exercise(browser,origin,d,ctx,base,assets)));
   const proof={task:'FX251-06',passed:true,tag,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,sourceSHA256:c.sourceSHA256,
     harnessSHA256:hash(__filename),patchSHA256:hash('tools/fx251/voice.cjs'),layouts,preserved,
     method:'Normal Edge BP via trusted clicks or touch. Quick deployment, real Ray Q through Match.intent, then isolated supplemental OP250 snapshot replay in the desktop client. WAVs replay observed buffers, not speaker recordings. No physical phone.'};
   fs.writeFileSync(file,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(file,hash(file));
 }finally{try{await browser?.close()}finally{host.kill()}}
}
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
