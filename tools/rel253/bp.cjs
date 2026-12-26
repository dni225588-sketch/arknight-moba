'use strict';
// REL253-04 supplemental test. node tools/rel253/bp.cjs pc|mobile
// No URL flags, save injection, clock controls, forced results or gameplay hooks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('../browser-dependencies.cjs');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..'),device=process.argv[2],mobile=device==='mobile';
assert(['pc','mobile'].includes(device));process.chdir(root);
const c=require('../../docs/project-state.json').candidate,ctx=W.context(root,c),{meta:m,fp}=ctx;
assert.equal(m.version,'2.5.3');assert.equal(m.releaseId,'RELEASE-2530');assert.equal(m.preview,false);assert(m.formalRelease);
const cwd=W.verifyGame(path.resolve(c.game),ctx,{full:false});
const hero='qiubai',art=require('../../art-source/op250/metadata.json').heroes[hero],portrait=mobile?art.mobile:art.pc,avatar=art.avatar,voice=art.voice;
for(const f of [portrait,avatar,voice])assert.equal(W.fileHash(path.join(cwd,f)),ctx.inventory.files[f].sha256);
assert.notEqual(portrait,avatar);
const dir='reports/rel253/b1/bp/'+device+'-'+Date.now(),viewport=mobile?{width:940,height:440}:{width:1440,height:900};
fs.mkdirSync(dir,{recursive:true});console.log(dir);
const report={task:'REL253-04',tag:'b1',hero,version:m.version,runtimeSHA256:m.runtimeSHA256,fingerprint:fp,source:c.source,sourceSHA256:c.sourceSHA256,
 harnessSHA256:W.fileHash(__filename),device:mobile?'mobile-simulated':'pc',viewport,portrait,avatar,voice,
 method:'Isolated headless Edge and loopback host. Fresh profile and normal local draft. Default local draft timings and AI. Click or simulated tap, no save injection. AudioBufferSourceNode starts observed with muted output. No claim of device audio, Android WebView or hardware performance.',
 attempts:[],shots:[],errors:[],missing:[],passed:false};
let host,browser,p,page;
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
const loc=s=>p.locator(s).first(),tap=async s=>{const el=loc(s);await el.scrollIntoViewIfNeeded();await(mobile?el.tap():el.click());};
const pick=h=>'#draftGrid149s [data-draft-hero149s="'+h+'"]';
async function shot(name){
 const file=dir+'/'+name+'.png',buf=await page.screenshot({path:file,timeout:15000});
 report.shots.push({name,path:file,sha256:W.sha(buf)});console.log(device,name);
}
async function image(s,src){
 const row=await loc(s).evaluate(async e=>{await e.decode();const st=getComputedStyle(e);return {src:e.getAttribute('src'),size:[e.naturalWidth,e.naturalHeight],
 box:e.getBoundingClientRect().toJSON(),fit:st.objectFit,position:st.objectPosition,transform:st.transform,opacity:st.opacity};});
 if(src)assert.equal(row.src,src);assert(row.size.every(n=>n>0)&&row.box.width>0&&row.box.height>0);return row;
}
async function start(){
 const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.resolve(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.resolve(dir,k);
 host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{cwd,env,windowsHide:true,stdio:'ignore'});
 const origin='http://127.0.0.1:'+port;
 for(let i=0;i<120;i++){
   assert.equal(host.exitCode,null);
   if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))break;
   await wait(150);
 }
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 page=p=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
 p.setDefaultTimeout(25000);
 p.on('pageerror',e=>report.errors.push(String(e.stack||e).slice(0,512)));
 p.on('response',r=>{if(r.url().startsWith(origin+'/assets/')&&r.status()>=400)report.missing.push(r.url());});
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await p.addInitScript(()=>{
   window.bpPlayed=[];const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     const result=start.apply(this,args);
     if(this.buffer&&this.buffer.duration<8){
       const data=this.buffer.getChannelData(0);let peak=0;
       for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
       const event={duration:this.buffer.duration,state:this.context.state,rate:this.buffer.sampleRate,at:Date.now(),peak,loop:this.loop};
       this.addEventListener('ended',()=>event.ended=Date.now(),{once:true});bpPlayed.push(event);
     }
     return result;
   };
 });
 const bytes=p.waitForResponse(r=>r.url()===origin+'/assets/'+m.runtime&&r.ok(),{timeout:80000}).then(r=>r.body());
 await p.goto(origin+'/moba_single.html',{waitUntil:'domcontentloaded'});
 report.servedSHA256=W.sha(await bytes);if(await page.locator('#game252').count())p=await require('../native2520-frame.cjs').view(page,origin);assert.equal(report.servedSHA256,fp.runtimeSHA256);
 await p.waitForFunction(()=>document.querySelector('#schemePick21 button')?.offsetWidth || (window.__V23?.ready&&!window.__LOAD_UI?.blocking),null,{timeout:90000});
 if(await loc('#schemePick21 button').isVisible())await tap('#schemePick21 button');
 await p.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:60000});
 console.log('ready');
 report.theme=await p.evaluate(()=>window.__UI20.theme);
}
async function draft(step){
 for(let attempt=0;attempt<6;attempt++){
  await tap('#startBtn');await p.waitForFunction(()=>window.__DRAFT149S?.visible());
  console.log(step,attempt);const record={step,attempt,bans:[]};report.attempts.push(record);
  for(let j=0;j<3;j++){
   await p.waitForFunction(()=>__DRAFT149S.state()?.turn?.seatId==='local23'&&__DRAFT149S.state().phase==='ban');
   const ban=await p.evaluate(h=>__DRAFT149S.state().available.find(k=>k!==h),hero);
   await tap(pick(ban));record.bans.push(ban);
   if(j===0&&step==='full'){
    await p.waitForFunction(h=>__DRAFT149S.preview().hero===h&&__DRAFT149S.presentation().portraitLoaded,ban);
    record.banArt=await image('#draftE2Background149v');
    await wait(310);await shot('ban-'+attempt);
   }
   await tap('#draftSubmit149s');
  }
  await p.waitForFunction(()=>__DRAFT149S.state()?.phase==='pick'&&__DRAFT149S.state()?.turn?.seatId==='local23');
  const state=await p.evaluate(()=>__DRAFT149S.state());
  record.draftId=state.id;record.history=state.history;
  assert(state.turnMs>0);record.turnMs=state.turnMs;assert(record.bans.every(k=>state.history.some(r=>r.hero===k&&!r.automatic)));
  if(state.available.includes(hero))return state.id;
  await tap(mobile?'#draftClose149s':'#draftCancel149s');await p.waitForFunction(()=>!__DRAFT149S.visible());
 }
 throw Error('AI banned target 6 times');
}
async function selection(id){
 await tap(pick(hero));
 await p.waitForFunction(h=>__DRAFT149S.voice().hero===h&&__DRAFT149S.voice().active===1,hero,{timeout:7000});
 const result=await p.evaluate(()=>({voice:__DRAFT149S.voice(),graph:bpPlayed.slice(-8)})),v=result.voice,last=v.played.at(-1);
 assert.equal(last.draftId,id);assert.equal(last.href,voice);assert.equal(last.hero,hero);assert.equal(last.reason,'select');
 assert(last.duration>0&&v.gain>0&&v.active===1);assert.deepEqual(v.errors,[]);
 const event=result.graph.findLast(r=>Math.abs(r.duration-last.duration)<.0001&&r.state==='running'&&r.peak>0&&!r.loop&&Math.abs(r.at-last.at)<100);
 assert(event,'Actual WebAudio start missing');return {id,event,last,gain:v.gain,active:v.active};
}
async function run(){
 await start();
 const id=await draft('full');report.selection=await selection(id);
 await tap(pick(hero));
 await p.waitForFunction(h=>__DRAFT149S.presentation().hero===h&&__DRAFT149S.presentation().portraitLoaded&&__DRAFT149S.preview().active,hero);
 report.art=await image('#draftE2Background149v',portrait);
 report.preview=await p.evaluate(()=>__DRAFT149S.preview());assert(!report.preview.error);
 await wait(400);await shot('pick');await tap('#draftSubmit149s');
 await p.waitForFunction(()=>__DRAFT149S.state()?.phase==='confirm',null,{timeout:55000});
 report.history=await p.evaluate(()=>__DRAFT149S.state().history);
 assert.equal(report.history.length,16);assert(report.history.some(r=>r.hero===hero&&!r.automatic));
 report.seat=await image('[data-draft-seat149s="local23"] img',avatar);
 report.plays=await p.evaluate(id=>__DRAFT149S.voice().played.filter(r=>r.draftId===id),id);
 assert.equal(report.plays.length,1);
 await shot('confirm');await tap('#draftSubmit149s');
 const deployment='#matchDeployment .deployCard.mine[data-hero="qiubai"]';
 await loc(deployment).waitFor({state:'visible',timeout:90000});
 await p.waitForFunction(()=>document.querySelectorAll('#matchDeployment .deployCard.loaded').length===10,null,{timeout:100000});
 report.deployment=await loc(deployment).evaluate(el=>({background:getComputedStyle(el).backgroundImage,position:getComputedStyle(el).backgroundPosition,
   box:el.getBoundingClientRect().toJSON(),art:[...el.querySelectorAll('*')].map(e=>[e.getAttribute('src'),getComputedStyle(e).backgroundImage]).filter(([s,b])=>s||b!=='none')}));
 assert(JSON.stringify(report.deployment).includes(portrait));
 report.loaded=await p.evaluate(()=>[...document.querySelectorAll('#matchDeployment .deployCard.loaded')].map(e=>e.dataset.hero));
 await shot('deploy');
 await loc('#matchDeployment').waitFor({state:'hidden',timeout:80000});
 await p.waitForFunction(h=>window.__TACTICALUI?.state().hero===h&&!window.__LOAD_UI?.blocking,hero,{timeout:80000});
 assert.equal(await p.evaluate(()=>__DRAFT149S.voice().active),0);
 report.initial=await p.evaluate(()=>__TACTICALUI.state().skills);assert.equal(report.initial[0].level,0);
 if(mobile)await tap('#mobileSkill0');else await page.keyboard.press('Control+q');
 await p.waitForFunction(()=>__TACTICALUI.state().skills[0].level===1,null,{timeout:7000});await shot('learned');
 if(mobile){const b=await loc('#mobileSkill0').boundingBox(),touch=await page.context().newCDPSession(page);const x=b.x+b.width/2,y=b.y+b.height/2;await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-30,y:y-25}]});await wait(130);await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach()}else{await page.mouse.move(855,390);await page.keyboard.press('q');await wait(140);await page.mouse.click(855,390)}
 await p.waitForFunction(()=>__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillCd[0]>0,null,{timeout:4000});report.cooldown=await p.evaluate(()=>__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillCd[0]);await shot('cast');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.missing,[]);report.passed=true;
}
run().catch(async e=>{
 report.error=String(e.stack||e); if(p)report.debug=await p.evaluate(()=>({url:location.href,ready:window.__V23?.ready,bp:window.__DRAFT149S?.state()?.phase,skills:window.__TACTICALUI?.state()?.skills})).catch(()=>null);console.error(report.error);process.exitCode=1;
 if(p)await shot('failure').catch(()=>{});
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();host?.kill();console.log(dir,report.passed);
});
