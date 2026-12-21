'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createHash } = require('node:crypto');
const { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname,'..');
const arg = (name, fallback) => process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3) || fallback;
const game = path.resolve(root,arg('game','.local/equip212/game'));
const out = path.resolve(root,arg('out','reports/equip212/browser'));
const device = arg('device','pc');
const mobile = device!=='pc';
const viewport = {pc:{width:1280,height:800}, phone:{width:915,height:430}, short:{width:740,height:360}}[device];
assert(viewport);
const hash = b => createHash('sha256').update(b).digest('hex');
const runtime = fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="([^"]+)"/)[1];
const expected = hash(fs.readFileSync(path.join(game,runtime)));
const assembly=JSON.parse(fs.readFileSync(path.resolve(root,arg('assembly','reports/equip212/assembly.json')),'utf8'));
assert.equal(expected,assembly.runtimeSHA256,'served game differs from the assembled candidate');
const report = {passed:false,device,viewport,runtimeSHA256:expected,sourceCoreSHA256:hash(fs.readFileSync(path.join(game,'lan-core.cjs'))),renderer:'Edge, SwiftShader',input:mobile?'emulated Chromium touch':'mouse and keyboard',checks:[],screenshots:[],errors:[],assetFailures:[]};
const dir=path.join(out,device);
fs.mkdirSync(dir,{recursive:true});
const save=()=>fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(report,null,2)+'\n');
const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wav:'audio/wav',ogg:'audio/ogg'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(game,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!f.startsWith(game+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'content-type':mime[path.extname(f).slice(1)]||'application/octet-stream'});
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
});
function registerAudioProbe(){
 localStorage.setItem('ark-scheme-chosen','1'); localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));
 const started=AudioBufferSourceNode.prototype.start;
 const connect=AudioNode.prototype.connect;
 let capture=null;
 let playbackContext=null,workletContext=null;
 window.installEquipmentRecorder212=async()=>{
  if(!playbackContext || !playbackContext.audioWorklet)throw Error('Missing running audio render thread');
  const code=`class Capture extends AudioWorkletProcessor {
   constructor(){super();this.buffer=new Float32Array(1024);this.at=0;}
   process(inputs){const v=inputs[0];if(v&&v.length){for(let i=0;i<v[0].length;i++){
    let sum=0;for(const ch of v)sum+=ch[i];this.buffer[this.at++]=sum/v.length;
    if(this.at===1024){this.port.postMessage(this.buffer,[this.buffer.buffer]);this.buffer=new Float32Array(1024);this.at=0;}
   }}return true;}
  }registerProcessor('equip-capture',Capture);`;
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  try{await playbackContext.audioWorklet.addModule(url);workletContext=playbackContext;}finally{URL.revokeObjectURL(url);}
 };
 window.startEquipmentRecording212=()=>{capture={tracks:[],samples:[],contexts:new Map()};};
 window.endEquipmentRecording212=()=>{
  const c=capture;capture=null;
  for(const track of c.tracks)try{track.node.disconnect(track.monitor);}catch{}
  for(const {monitor,sink} of c.contexts.values()){monitor.disconnect();sink.disconnect();if(monitor.port)monitor.port.close();else monitor.onaudioprocess=null;}
  const data=Float32Array.from(c.samples),pcm=new Uint8Array(data.length*2),view=new DataView(pcm.buffer);
  let peak=0,power=0;
  for(let i=0;i<data.length;i++){const v=data[i];peak=Math.max(peak,Math.abs(v));power+=v*v;view.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,v))*32767),true);}
  let raw='';for(let p=0;p<pcm.length;p+=8192)raw+=String.fromCharCode(...pcm.subarray(p,p+8192));
  return {rate:c.contexts.keys().next().value?.sampleRate||0,channels:1,frames:data.length,peak,rms:Math.sqrt(power/Math.max(1,data.length)),outputConnections:c.tracks.length,pcm:btoa(raw)};
 };
 AudioNode.prototype.connect=function(target,...args){
  const result=connect.call(this,target,...args),c=capture,ctx=this.context;
  if(c&&target===ctx.destination){
   let tap=c.contexts.get(ctx);
   if(!tap){
    const monitor=ctx===workletContext?new AudioWorkletNode(ctx,'equip-capture'):ctx.createScriptProcessor(2048,1,1),sink=ctx.createGain();sink.gain.value=0;
    const take=samples=>{if(capture===c)for(const v of samples)c.samples.push(v);};
    if(monitor.port)monitor.port.onmessage=e=>take(e.data);else monitor.onaudioprocess=e=>take(e.inputBuffer.getChannelData(0));
    connect.call(monitor,sink);connect.call(sink,ctx.destination);tap={monitor,sink};c.contexts.set(ctx,tap);
   }
   connect.call(this,tap.monitor);c.tracks.push({node:this,monitor:tap.monitor});
  }
  return result;
 };
 window.probeAudio212=[];
 AudioBufferSourceNode.prototype.start=function(...args){
  playbackContext=this.context;
  const buf=this.buffer;
  if(buf){const channel=buf.getChannelData(0);let peak=0;for(let i=0;i<channel.length;i+=17)peak=Math.max(peak,Math.abs(channel[i]));
   window.probeAudio212.push({ms:performance.now(),context:this.context.state,rate:buf.sampleRate,seconds:buf.duration,sourcePeak:peak});}
  return started.apply(this,args);
 };
}
function initializeFixture(){
 const t=window.__V23.test,m=t.match(),p=m.players.find(u=>u.id==='local23'),ally=m.players.find(u=>u!==p&&u.team===p.team),enemy=m.players.find(u=>u.team!==p.team);
 window.__PRESENTATION.test.freeze(true);
 m.ai=()=>{};m.wave=1e8;m.t=Math.max(m.t,31);
 const commands=[];
 const base=m.intent;
 m.intent=function(id,c){const ok=base.apply(this,arguments);if(c.type==='item160')commands.push({slot:c.slot,target:c.target,p:c.p,ok:!!ok});return ok;};
 const sync=()=>{t.sync();window.__ACTIVE_EQUIPMENT194.update();};
 p.items=[];p.gold=60000;
 for(const id of ['arena_3157','arena_3146','arena_3107','arena_3109','arena_2065','arena_2003'])if(!m.intent(p.id,{type:'buy',id}))throw Error('purchase rejected '+id);
 let origin;
 for(let z=-15;z<=15&&!origin;z+=2)for(let x=-15;x<=15&&!origin;x+=2)if([[0,0],[4,0],[-4,0],[0,4]].every(([dx,dz])=>m.nav.walkClear24(x+dx,z+dz)))origin={x,z};
 if(!origin)throw Error('fixture open terrain unavailable');
 // A random draft can give the target a small health pool. Keep towers and
 // lane NPCs on a long attack cooldown while measuring the gear in isolation.
 for(const u of m.units)if(u.kind!=='hero')u.cd=10000;
 for(const u of [p,ally,enemy]){u.hp=u.maxHp;u.alive=true;}
 for(const u of m.players){u.path=u.dest=u.goal=u.target=null;u.input={x:0,z:0};u.cd=99;if(![p,ally,enemy].includes(u)){u.x=77;u.z=77;}}
 Object.assign(p,origin);Object.assign(ally,{x:p.x-4,z:p.z});Object.assign(enemy,{x:p.x+4,z:p.z});
 const step=seconds=>{for(let t=0;t<seconds;t+=.025){m.tick(.025);sync();}};
 window.eqFixture={m,p,ally,enemy,commands,sync,step};sync();document.activeElement?.blur();
 return {player:p.id,enemy:enemy.id,ally:ally.id,origin,inventory:p.items.slice()};
}
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const host='http://127.0.0.1:'+server.address().port;
 let browser,page;
 const check=(name,detail)=>{report.checks.push({name,detail});save();console.log(device,name);};
 try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))report.assetFailures.push(r.url());});
  await page.addInitScript(registerAudioProbe);
  const served=page.waitForResponse(r=>new URL(r.url()).pathname==='/'+runtime,{timeout:110000});
  await page.goto(host+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded',timeout:100000});
  assert.equal(hash(await(await served).body()),expected);
  const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^斯卡蒂$/})});
  await card.waitFor({state:'attached',timeout:120000});
  const pick=page.locator('#schemePick21 button').first();if(await pick.isVisible())await pick.click();
  const act=locator=>mobile?locator.tap():locator.click();
  await act(card);await act(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="skadi"]').waitFor({state:'visible',timeout:90000});
  await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:90000});
  await page.waitForFunction(()=>window.__V23?.test.match()&&!window.__LOAD_UI?.blocking&&window.__SKADI210_CLIENT.status().hero==='skadi',null,{timeout:120000});
  const fixture=await page.evaluate(initializeFixture);
  check('Quick drill and actual fountain purchases',fixture);
  if(process.argv.includes('--entry-only'))return;
  const bar=page.locator('#dockActiveEquipment194'),item=id=>bar.locator('[data-item="'+id+'"]'),more=page.locator('#equipmentMore212');
  await bar.waitFor({state:'visible'});
  const screenshot=async name=>{const f=path.join(dir,name+'.png'),b=await page.screenshot({path:f});report.screenshots.push({file:path.relative(root,f),sha256:hash(b)});};
  const equipStatus=()=>page.evaluate(()=>window.__ACTIVE_EQUIPMENT194.state());
  const shots=()=>page.evaluate(()=>window.eqFixture.commands.map(x=>({...x})));
  const step=t=>page.evaluate(n=>window.eqFixture.step(n),t);
  const reveal=async id=>{if(!await item(id).isVisible()&&mobile)await act(more);await item(id).waitFor({state:'visible'});};
  const use=async id=>{await reveal(id);await act(item(id));};
  const aimAt=async id=>{const pt=await page.evaluate(id=>window.__SKADI210_CLIENT.screenPoint(id),id);assert(pt && pt.x>=0&&pt.y>=0&&pt.x<viewport.width&&pt.y<viewport.height,JSON.stringify(pt));if(mobile)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y);return pt;};
  const command=async(i,slot,ok=true)=>{await page.waitForFunction(i=>window.eqFixture.commands.length>i,i,{timeout:4500});const c=await shots();assert.equal(c.length,i+1,JSON.stringify(c));assert.equal(c[i].slot,slot);assert.equal(c[i].ok,ok);await page.evaluate(()=>window.eqFixture.sync());return c[i];};
  const status=()=>page.evaluate(()=>window.__EQUIP_FEEDBACK212?.status()); 
  if(process.argv.includes('--audio-catalog')){
   await require('./test-release212-audio.cjs')({page,fixture,dir,game,check,expected,report});
   assert.deepEqual(report.errors,[]);assert.deepEqual(report.assetFailures,[]);report.passed=true;return;
  }
  if(process.argv.includes('--dual-touch')){
   assert(mobile,'Use --device=short or --device=phone for two-finger touch');
   await require('./test-equip212-multitouch.cjs')({page,fixture,check,shots,command,equipStatus,viewport,screenshot,report});
   report.passed=true;return;
  }
  if(process.argv.includes('--effect-phases')){
   await page.evaluate(()=>{
    const seen=window.equipPaint212={};
    const C=CanvasRenderingContext2D.prototype,stroke=C.stroke;
    C.stroke=function(...args){
     const color=this.strokeStyle;
     if(['#ffbb75','#94debd','#acf3c5'].includes(color)&&this.globalAlpha>.15){
      seen[color]=(seen[color]||0)+1;
     }
     return stroke.apply(this,args);
    };
    const f=eqFixture;
    for(const [dx,dz] of [[9,2],[7,3],[8,0]])if(f.m.nav.walkClear24(f.p.x+dx,f.p.z+dz)){
     f.enemy.x=f.p.x+dx;f.enemy.z=f.p.z+dz;break;
    }
    f.ally.hp*=.45;f.sync();
   });
   const phase=async(kind,color,name)=>{
    await page.waitForFunction(({kind,color})=>{
     const v=window.__EQUIP_FEEDBACK212.status(),rows=v.recent.filter(r=>r.kind===kind);
     return v.visuals>0&&window.equipPaint212[color]>0&&rows.some(r=>r.phase==='visual')&&rows.some(r=>r.phase==='audio');
    },{kind,color},{timeout:9000});
    await screenshot(name);
    const result=await page.evaluate(({kind,color})=>({events:window.__EQUIP_FEEDBACK212.status().recent.filter(r=>r.kind===kind),strokes:window.equipPaint212[color],frameTime:eqFixture.m.t}),{kind,color});
    const ids=new Set(result.events.map(e=>e.id));assert.equal(ids.size,1);
    check(name,result);
   };
   const quiet=async label=>{
    await page.waitForFunction(()=>{const e=window.__EQUIP_FEEDBACK212.status();return e.visuals===0&&e.voices===0;},null,{timeout:9000});
    const e=await status();check(label,{visuals:e.visuals,voices:e.voices});
   };
   const enemyBefore=await page.evaluate(()=>eqFixture.enemy.hp);
   await use('arena_3146');await aimAt(fixture.enemy);const boltCmd=await command(0,1);assert.equal(boltCmd.target,fixture.enemy);
   assert(await page.evaluate(()=>eqFixture.enemy.hp)<enemyBefore);
   await phase('gunblade','#ffbb75','gunblade-beam');
   await step(.55);await quiet('Enemy bolt effect and voice both cleared');
   await use('arena_3107');await aimAt(fixture.ally);await command(1,2);
   await step(.85);await phase('redemption','#94debd','redemption-warning');
   await step(1.5);const beforeImpact=await page.evaluate(()=>eqFixture.ally.hp);
   await step(.31);await phase('healArea','#acf3c5','redemption-impact');
   const afterImpact=await page.evaluate(()=>eqFixture.ally.hp);assert(afterImpact>beforeImpact+5);
   check('Ally healed when the delayed circle landed',{beforeImpact,afterImpact});
   await step(1);await quiet('Ground effect and voice both cleared');
   assert.deepEqual(report.errors,[]);assert.deepEqual(report.assetFailures,[]);report.passed=true;return;
  }
  for(const theme of ['champion','prts','industrial']){
   await page.evaluate(t=>window.__UI20.set(t),theme);await reveal('arena_3157');
   const geometry=await item('arena_3157').evaluate(b=>{
     const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);
     const controls=[...document.querySelectorAll('#mobileAttack149o,#mobileStick149o,#mobileControls149o .mobileSkill149o,#mobileControls149o .mobileLearn149o,#mobileControls149o .mobileSummon149o,#mobileControls149o .mobileTool149o')].filter(n=>n.checkVisibility({visibilityProperty:true,opacityProperty:true})&&getComputedStyle(n).pointerEvents!=='none');
     const conflicts=controls.filter(v=>{const a=v.getBoundingClientRect();return a.width>0&&a.height>0&&a.right>r.left+1&&a.left<r.right-1&&a.bottom>r.top+1&&a.top<r.bottom-1;}).map(v=>v.id);
     return {rect:r.toJSON(),topHit:t?.closest('button')===b,controls:controls.map(n=>n.id),conflicts,inScreen:r.top>=0&&r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5};});
   assert(geometry.inScreen&&geometry.topHit,JSON.stringify(geometry));assert.deepEqual(geometry.conflicts,[]);
   if(mobile)assert(geometry.controls.includes('mobileAttack149o')&&geometry.controls.includes('mobileStick149o'),JSON.stringify(geometry));
   const brokenIcons=await page.locator('#mobileControls149o img, #dockActiveEquipment194 img, #combatDock img').evaluateAll(async images=>{
    const visible=images.filter(img=>img.checkVisibility({visibilityProperty:true,opacityProperty:true})&&img.getBoundingClientRect().width>0&&img.getAttribute('src'));
    return (await Promise.all(visible.map(async img=>{
     try{await img.decode();if(img.naturalWidth>0)return null;}catch{}
     return {button:img.closest('[id]')?.id,url:img.currentSrc.slice(-160)};
    }))).filter(Boolean);
   });assert.deepEqual(brokenIcons,[]);
   await screenshot('layout-'+theme);check('Theme '+theme,geometry);
  }
  assert.equal((await equipStatus()).slots.length,6);
  if(mobile){
   await reveal('arena_2003');
   const visible=await bar.locator('[data-item]:visible').evaluateAll(buttons=>buttons.map(b=>{
    const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
    return {name:b.dataset.item,reachable:hit?.closest('button')===b};}));
   assert(visible.length>=5&&visible.every(b=>b.reachable),JSON.stringify(visible));
   await screenshot('six-gear-slots');check('Six inventory slots available through mobile picker',visible);
   await act(more);
  }
  const prior=await status(),audioBefore=await page.evaluate(()=>window.probeAudio212.length);
  await page.evaluate(()=>window.startEquipmentRecording212());
  if(!mobile){await page.keyboard.press('1');}else await use('arena_3157');
  await command(0,0);await page.waitForFunction(()=>window.__ACTIVE_EQUIPMENT194.state().slots.find(s=>s.id==='arena_3157')?.cooldown>0);
  await page.waitForFunction(()=>window.__EQUIP_FEEDBACK212?.status()?.recent?.some(r=>r.kind==='stasis'&&r.phase==='audio'),null,{timeout:9000});
  await screenshot('stasis');const feedback=await status();
  const audio=await page.evaluate(start=>window.probeAudio212.slice(start),audioBefore);
  assert(audio.some(r=>r.context==='running'&&r.sourcePeak>.0001),JSON.stringify(audio));check('Accepted stasis gets cooldown and presents decoded non-silent audio', {audio,feedback,prior});
  {
   await page.waitForTimeout(850);
   const {pcm,...meter}=await page.evaluate(()=>window.endEquipmentRecording212());
   assert(meter.frames>0&&meter.rms>.00001,JSON.stringify(meter));
   const data=Buffer.from(pcm,'base64'),header=Buffer.alloc(44);
   header.write('RIFF',0);header.writeUInt32LE(36+data.length,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(meter.rate,24);header.writeUInt32LE(meter.rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(data.length,40);
   const wav=Buffer.concat([header,data]),file=path.join(dir,'stasis-output.wav');
   fs.writeFileSync(file,wav);check('Stasis output recorded after the game volume envelope',{...meter,file:path.relative(root,file),sha256:hash(wav)});
  }
  const state=await equipStatus();assert(state.slots.find(s=>s.id==='arena_3157').disabled);
  const rejected=await page.evaluate(()=>{const f=eqFixture,oldCount=f.commands.length;
   const ok=f.m.intent(f.p.id,{type:'item160',slot:0});f.sync();return {ok,oldCount};});
  assert.equal(rejected.ok,false);await command(1,0,false);
  const stasisMarks=s=>s.recent.filter(e=>e.kind==='stasis').length;
  assert.equal(stasisMarks(await status()),stasisMarks(feedback));check('A rejected duplicate produces no new stasis feedback',rejected);
  await step(3);
  await use('arena_3146');assert((await equipStatus()).pending);await screenshot('targeting');
  if(mobile)await act(page.locator('#equipmentCancel212'));else await page.keyboard.press('Escape');
  assert.equal((await equipStatus()).pending,null);assert.equal((await shots()).length,2);check('Cancel spends no cooldown or action',await equipStatus());
  await use('arena_3146');const hp=await page.evaluate(()=>eqFixture.enemy.hp);
  const point=await aimAt(fixture.enemy);const cmd=await command(2,1);
  const hpAfter=await page.evaluate(()=>eqFixture.enemy.hp);assert(hpAfter<hp);check('Aimed hostile item hit the intended opponent',{point,cmd,hp,hpAfter});
  await use('arena_3109');await aimAt(fixture.ally);await command(3,3);assert.equal(await page.evaluate(()=>eqFixture.p.shop160.partner),fixture.ally);
  check('Directed ally vow binds teammate',fixture.ally);
  await page.evaluate(()=>{const f=eqFixture;f.p.alive=false;f.p.hp=0;f.p.respawn=60;f.sync();});
  await use('arena_3107');await aimAt(fixture.ally);await command(4,2);await step(2.7);await screenshot('dead-redemption');check('Fallen player uses area-targeted redemption',await status());
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.assetFailures,[]);report.passed=true;
 }catch(e){report.error=e.stack;console.error(device,e.message);if(page){try{report.debug=await page.evaluate(()=>({url:location.href,state:window.__ACTIVE_EQUIPMENT194?.state(),feedback:window.__EQUIP_FEEDBACK212?.status(),commands:window.eqFixture?.commands,ui:document.documentElement.className,body:document.body.innerText.slice(-500),audio:window.probeAudio212?.slice(-5)}));await page.screenshot({path:path.join(dir,'failure.png'),timeout:4000});}catch{}}
 throw e;
 }finally{save();await browser?.close();await new Promise(done=>server.close(done));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
