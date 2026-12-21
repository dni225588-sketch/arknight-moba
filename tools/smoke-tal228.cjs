'use strict';
// FX-228-01. Use real input and unmodified assets. QA places the combatants;
// held frames allow screenshots. This is not a frame-time measurement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs');
const [tag,device,runId='']=process.argv.slice(2);
const mirror=runId.startsWith('left');
const root=path.resolve(__dirname,'..'),mobile=device==='mobile';
assert(/^(a1|t[1-9][0-9]*)$/.test(tag)&&['pc','mobile'].includes(device)&&/^[a-z0-9-]*$/.test(runId));
const pointer=require('../.local/'+(tag==='a1'?'aim227':'tal228')+'/'+tag+'.json');
const {meta,fp}=W.context(root,pointer);
const cwd=path.join(root,meta.game),dir=path.join(root,'reports/tal228','smoke-'+tag+'-'+device+(runId?'-'+runId:''));
fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
const port=mobile?19894:19893;
const origin='http://127.0.0.1:'+port;
const report={task:'FX-228-01',tag,device:mobile?'mobile-simulated':'pc',runtimeSHA256:meta.runtimeSHA256,fingerprint:fp,
  harnessSHA256:W.fileHash(__filename),environment:'Edge headless / offline quick practice / '+(mobile?'simulated landscape touch':'desktop'),
  method:'Normal selection and deployment, stock expTest and FX30 place and isolate actors. Real '+(mobile?'attack button tap':'right click')+
    '. Temporarily hold animation frame callbacks to capture. Record separate post-gain WebAudio branches before device output, no sound device playback diagnosis.',
  errors:[],shots:[],passed:false};
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(dir,'session',f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});
let browser,page,logs='';
child.stdout.on('data',s=>logs+=s);child.stderr.on('data',s=>logs+=s);
function observe(){
  localStorage.setItem('ark-scheme-chosen','1');
  const probe=window.__talSmoke={sources:[],audio:[],raw:[],hold:false};
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>raf(function pause(t){if(probe.hold){raf(pause);return}fn(t)});
  const data=new WeakMap(),buffers=new WeakMap(),gains=new WeakMap();
  const ab=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData,connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
  Response.prototype.arrayBuffer=async function(...args){
    const b=await ab.apply(this,args),name=this.url.match(/talulah202-sfx-(basicSwing|basicHit|qSwing|qImpact)\.wav/);
    if(name)data.set(b,name[1]);
    return b;
  };
  BaseAudioContext.prototype.decodeAudioData=function(...args){
    const result=decode.apply(this,args),key=data.get(args[0]);
    if(key)result.then(buf=>{buffers.set(buf,key);probe.context=this;probe.sources.push(key)});
    return result;
  };
  AudioNode.prototype.connect=function(...args){
    if(this instanceof AudioBufferSourceNode&&args[0] instanceof GainNode)gains.set(this,args[0]);
    return connect.apply(this,args);
  };
  probe.record=async()=>{
    const url=URL.createObjectURL(new Blob([`class Tap228 extends AudioWorkletProcessor {
      process(inputs){ const ch=inputs[0]?.[0]; if(ch&&currentTime<this.end)this.port.postMessage(ch);return currentTime<this.end; }
      constructor(){super();this.end=currentTime+2.2}
    }registerProcessor('tal228',Tap228);`],{type:'application/javascript'}));
    await probe.context.audioWorklet.addModule(url);URL.revokeObjectURL(url);probe.armed=true;
  };
  AudioBufferSourceNode.prototype.start=function(...args){
    const key=buffers.get(this.buffer),gain=gains.get(this);
    if(probe.armed&&key&&gain){
      const c=this.context,tap=new AudioWorkletNode(c,'tal228'),samples=[];
      probe.raw.push(samples);probe.audio.push({key,rate:c.sampleRate,at:c.currentTime,state:c.state,starts:args});
      tap.port.onmessage=e=>samples.push(...e.data);gain.connect(tap);tap.connect(c.destination);
    }
    return start.apply(this,args);
  };
  probe.monitor=()=>{
    const m=window.__V23.test.match();
    const poll=()=>{
      if(!probe.hold&&probe.running){
        const events=m.events.filter(e=>e.from===probe.self&&e.id>probe.first);
        const windup=events.find(e=>e.type==='attackWindup188'),hit=events.find(e=>e.type==='attack');
        const stage=probe.captures.length;
        if((stage===0&&windup&&!hit) || (stage===1&&hit&&m.t-hit.time>=.04) || (stage===2&&hit&&m.t-hit.time>=.145)){
          probe.captures.push({time:m.t,delta:hit?m.t-hit.time:null,events:events.map(e=>({id:e.id,type:e.type,to:e.to,time:e.time,amount:e.n,phase:e.phase,attackId:e.attack188Id,slot:e.slot}))});
          probe.hold=true;
        }
      }
      if(probe.running)raf(poll);
    };
    probe.running=true;probe.captures=[];raf(poll);
  };
}
function wav(values,rate){
 const b=Buffer.alloc(44+values.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(values.length*2,40);
 values.forEach((x,i)=>b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*32767))),44+i*2));return b;
}
function ref(file){return{path:path.relative(root,file).split(path.sep).join('/'),sha256:W.fileHash(file)}}
async function run(){
  for(let n=0;n<120;n++){
    assert.equal(child.exitCode,null,logs);
    const html=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
    if(html){assert(html.includes(meta.runtime));break;}
    assert(n<119,logs);await new Promise(resolve=>setTimeout(resolve,150));
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  const viewport=mobile?{width:940,height:440}:{width:1440,height:900};
  page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{console.error(e.message);if(report.errors.length<8)report.errors.push(e.message)});
  await page.addInitScript(observe);
  const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  const click=async el=>mobile?el.tap():el.click();
  const shoot=async id=>{
    const file=path.join(dir,id+'.png');await page.screenshot({path:file,timeout:14000});
    report.shots.push({id,...ref(file)});
  };
  await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
  report.servedSHA256=await bytes;assert.equal(report.servedSHA256,meta.runtimeSHA256);
  await click(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:'塔露拉'})}).first());
  await click(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="talulah"]').waitFor({state:'visible'});
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.__HUD003_STAGE?.inspect().enabled&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
  await page.waitForFunction(()=>window.__talSmoke.sources.includes('basicSwing')&&window.__talSmoke.sources.includes('basicHit'),null,{timeout:15000});
  report.match=await page.evaluate(async mirror=>{
    const gl=[...document.querySelectorAll('canvas')].map(el=>el.getContext('webgl2')||el.getContext('webgl')).find(Boolean);
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    await window.__talSmoke.record();
    const m=window.__V23.test.match(),actor=m.players.find(a=>a.id==='local23'),target=m.players.find(a=>a.team!==actor.team&&a.hero!=='talulah');
    const probe=window.__talSmoke;
    m.t=40;m.wave=1e8;
    for(const unit of m.players){unit.bot=false;unit.input={x:0,z:0};unit.target=null;unit.moveTo=null;}
    Object.assign(actor,{cd:6,attack188:null,attackMoveUntil153:0});
    Object.assign(target,{x:0,z:mirror?-6:6,cd:30,shield:0,hp:10000,maxHp:10000,alive:true});
    window.__FX30.moveCaster(0,0);window.__V23.test.sync();
    probe.self=actor.id;probe.foe=target.id;
    return {gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),style:window.MAP_ART184.active,actor:actor.hero,target:target.hero,targetId:target.id,range:actor.range,skillLv:actor.skillLv};
  },mirror);
  assert.deepEqual(report.match.skillLv,[0,0,0]);assert.equal(report.match.actor,'talulah');
  await page.waitForTimeout(850);await shoot('ready');
  report.start=await page.evaluate(()=>{
    const s=window.__talSmoke,m=window.__V23.test.match(),p=m.players.find(a=>a.id===s.self),q=m.players.find(a=>a.id===s.foe);
    const a=window.__COMBAT_POLISH200.screenPoint(q.x,q.z);
    s.first=m.eventSeq;s.monitor();
    window.addEventListener('pointerdown',e=>{
      s.input={trusted:e.isTrusted,type:e.pointerType,button:e.button,element:e.target.id,at:m.t};
      p.cd=0;
    },{capture:true,once:true});
    return {p:[p.x,p.z],q:[q.x,q.z],a,hp:q.hp,t:m.t,charges:p.talulah202?.q?.charges??0};
  });
  assert.equal(report.start.charges,0);
  if(mobile)await click(page.locator('#mobileAttack149o'));
  else await page.mouse.click(report.start.a.x,report.start.a.y-32,{button:'right'});
  for(const stage of ['windup','swing','impact']){
    await page.waitForFunction(()=>window.__talSmoke.hold,null,{polling:20,timeout:8500});
    await shoot(stage);
    await page.evaluate(last=>{
      const s=window.__talSmoke;
      if(last){
        s.running=false;
        const m=window.__V23.test.match(),p=m.players.find(x=>x.id===s.self);
        p.cd=10;p.target=null;p.auto=null;
      }
      s.hold=false;
    },stage==='impact');
  }
  await page.waitForTimeout(2150);
  report.result=await page.evaluate(()=>{
    const s=window.__talSmoke,m=window.__V23.test.match(),q=m.players.find(a=>a.id===s.foe);
    return {hp:q.hp,input:s.input,frames:s.captures,audio:s.audio};
  });
  await shoot('cleanup');
  const events=report.result.frames.at(-1).events;
  assert(report.result.input.trusted);
  assert.equal(report.result.input.type,mobile?'touch':'mouse');
  assert.equal(report.result.input.button,mobile?0:2);
  assert(events.some(e=>e.type==='attackWindup188'&&e.time>=report.result.input.at));
  const basic=events.find(e=>e.type==='attack'&&e.to===report.match.targetId);
  assert(basic&&events.some(e=>e.type==='hit'&&e.attackId===basic.attackId&&e.to===basic.to&&e.amount>0&&e.slot==null));
  assert(!events.some(e=>e.phase==='qHit'));assert(report.result.hp<report.start.hp);
  const audio=report.result.audio;
  assert.deepEqual(audio.map(a=>a.key).sort(),['basicHit','basicSwing']);
  for(const [i,clip] of audio.entries()){
    assert.equal(clip.state,'running');
    const samples=await page.evaluate(i=>window.__talSmoke.raw[i],i);
    clip.peak=samples.reduce((n,x)=>Math.max(n,Math.abs(x)),0);
    assert(clip.peak>.0001,'Silent '+clip.key);
    const file=path.join(dir,clip.key+'.wav');fs.writeFileSync(file,wav(samples,clip.rate));Object.assign(clip,ref(file));
  }
  const clear=await page.evaluate(()=>{
    const s=window.__talSmoke,p=window.__V23.test.match().players.find(p=>p.id===s.self);
    return {attack:p.attack188?.phase||null,qCharges:p.talulah202?.q?.charges??0};
  });
  report.cleanup=clear;
  assert.notEqual(clear.attack,'windup');assert.equal(clear.qCharges,0);
  assert.deepEqual(report.errors,[]);report.passed=true;
}
run().catch(async err=>{report.error=err.stack;console.error(err);process.exitCode=1;
 if(page)try{report.last=await page.evaluate(()=>{const s=window.__talSmoke,m=window.__V23?.test?.match();return{frames:s?.captures,sources:s?.sources,audio:s?.audio,events:m?.events?.slice(-8)?.map(e=>[e.type,e.from,e.to,e.id])}});await page.screenshot({path:path.join(dir,'failure.png'),timeout:9000})}catch{}
}).finally(async()=>{try{await browser?.close()}finally{if(child.exitCode===null)child.kill()}
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(tag,device,report.passed);
});
