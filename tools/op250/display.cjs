'use strict';
// Normal client tested with an already-unlocked two-trial save and an isolated loopback lobby.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const [tag,device,hero,segments='roster,lobby,bp,battle']=process.argv.slice(2),mobile=device==='mobile',four=['chongyue','crownslayer'].includes(hero),phases=segments.split(',');
assert(/^b[0-9]+$/.test(tag)&&['pc','mobile'].includes(device)&&/^(qiubai|hellagur|chongyue|crownslayer)$/.test(hero));
const root=path.resolve(__dirname,'../..'),c=require('../../.local/op250/'+tag+'.json'),ctx=W.context(root,c),cwd=W.verifyGame(path.resolve(root,c.game),ctx,{full:false}),{meta,fp}=ctx;
const names={qiubai:'仇白',hellagur:'赫拉格',chongyue:'重岳',crownslayer:'弑君者'};
const a=require('../../art-source/op250/metadata.json').heroes[hero],voice=a.voice;
const themes=['prts','industrial','champion'],view=mobile?{width:940,height:440}:{width:1440,height:900};
const dir='reports/op250/'+tag+'/display-'+device+'-'+hero,port=24210+16*Number(tag.slice(1))+Number(mobile)+2*Object.keys(names).indexOf(hero),origin='http://127.0.0.1:'+port;
fs.mkdirSync(dir,{recursive:true});console.log(dir);
const report={tag,hero,device,segments,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),task:'OP250-02/03',
  avatar:a.avatar,portrait:(mobile?a.mobile:a.pc),voice,themes,view,method:'Edge via normal menu, no URL overrides. Simulation with local trial completion saves, theme selector API, local loopback server. Real pointer/keyboard or simulated touch. Observers read canvas draws and WebAudio start events. Muted software output only. No native device claim.',
  checks:[],shots:[],errors:[],passed:false};
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
 const file=path.resolve(root,dir,f); fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(file):file,{recursive:true});env[k]=file;
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{cwd,env,windowsHide:true,stdio:'ignore'});
let b,p;
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
const loc=s=>p.locator(s).first(),tap=async s=>{const el=typeof s==='string'?loc(s):s;await(mobile?el.tap():el.click())};
const card=()=>p.locator('.heroCard').filter({has:p.locator('.hcName',{hasText:new RegExp('^'+names[hero]+'$')})}).first();
const heroPick=h=>'#draftGrid149s [data-draft-hero149s="'+h+'"]';
async function home(){
 const [loaded]=await Promise.all([
  p.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok(),{timeout:90000}).then(r=>r.body()).then(W.sha),
  p.goto(origin+'/moba_single.html',{waitUntil:'domcontentloaded',timeout:90000})
 ]);
 await p.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:90000});
 report.servedSHA256=loaded;assert.equal(report.servedSHA256,fp.runtimeSHA256);
 await p.evaluate(()=>window.__INTEGRATED_ONLINE199.setMode('local'));
}
async function theme(t){
 const active=await p.evaluate(t=>{window.__UI20.set(t);return window.__UI20.theme},t);assert.equal(active,t);
 await p.waitForTimeout(150);
}
async function image(node,src){
 // Each AI pick replaces the seat nodes. Decode and measure the same live
 // element, reacquiring the locator only when that element has been detached.
 let row;
 for(let attempt=0;attempt<3&&!row;attempt++){
  row=await node.evaluate(async e=>{
   try{await e.decode()}catch(err){if(e.isConnected)throw err}
   if(!e.isConnected)return null;
   const style=getComputedStyle(e);
   return {src:e.getAttribute('src'),size:[e.naturalWidth,e.naturalHeight],box:e.getBoundingClientRect().toJSON(),fit:style.objectFit,position:style.objectPosition,transform:style.transform};
  });
 }
 assert(row,'Image was detached repeatedly before decode completed');
 if(src)assert.equal(row.src,src);assert(row.size[0]>0&&row.box.width>0&&row.box.height>0);return row;
}
async function shot(name,t,info={},clip){
 const file=dir+'/'+name+'-'+t+'.png';const buf=await p.screenshot({path:file,clip,timeout:24000});
 report.shots.push({name,theme:t,path:file,sha256:W.sha(buf)});report.checks.push({name,t,...info});console.log(name,t);
}
async function roster(){
 for(const t of themes){
  await theme(t);await tap(card());await p.waitForTimeout(240);
  await card().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
  const icon=await image(card().locator('img').first(),a.avatar),detail=await image(loc('#selDetail img.big'),a.avatar);
  const selected=await card().getAttribute('aria-pressed');assert.equal(selected,'true');
  const banner=await image(loc('#uArt221'),a.pc);
  await shot('roster',t,{icon,detail,banner,selected});
 }
}
async function lobby(){
 await tap('#prtsSelectRoom');await loc('#lanHero').selectOption(hero);await tap('#lanCreate');await loc('.roomSeat.mine').waitFor();
 for(const size of mobile?[view,{width:667,height:375}]:[view]){
  await p.setViewportSize(size);
  for(const t of themes){
   await theme(t);const seat=loc('.roomSeat.mine');await seat.scrollIntoViewIfNeeded();
   const icon=await image(seat.locator('img').first(),a.avatar),bb=await seat.boundingBox(),texts=await seat.innerText();
   assert(texts.includes(names[hero]));assert(Math.min(icon.box.width,icon.box.height)>=24,'small lobby icon '+JSON.stringify(icon.box));
   await shot(size===view?'lobby':'compact',t,{icon,texts,bb},bb);
  }
 }
 await p.setViewportSize(view);
 // leaveToHome149x navigates back after the server removes the local seat.
 await Promise.all([p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:30000}),tap('#lanLeave')]);
 await p.waitForLoadState('domcontentloaded');
 await p.waitForFunction(()=>!sessionStorage.getItem('ark_lan')&&!localStorage.getItem('ark_lan')&&window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:90000});
}
async function draft(){
 for(let i=0;i<5;i++){
  await tap('#startBtn');await p.waitForFunction(()=>__DRAFT149S.visible());
  // Keep the normal draft and interactions, extending only the timer while reviewing themes.
  await p.evaluate(()=>__DRAFT149S.openLocal({turnMs:300000}));
  for(let j=0;j<3;j++){
   await p.waitForFunction(()=>__DRAFT149S.state()?.turn?.seatId==='local23'&&__DRAFT149S.state()?.phase==='ban');
   const ban=await p.evaluate(h=>__DRAFT149S.state().available.find(k=>k!==h),hero);
   await tap(heroPick(ban));await tap('#draftSubmit149s');
  }
  await p.waitForFunction(()=>__DRAFT149S.state()?.phase==='pick'&&__DRAFT149S.state()?.turn?.seatId==='local23');
  if(await p.evaluate(h=>__DRAFT149S.state().available.includes(h),hero))return;
  await p.evaluate(()=>__DRAFT149S.cancel());
 }
 throw Error('AI banned target 5 times');
}
async function bp(){
 await draft();
 for(const t of themes){
  await theme(t);
  const other=await p.evaluate(h=>__DRAFT149S.state().available.find(k=>k!==h),hero);
  await tap(heroPick(other));
  const n=await p.evaluate(h=>__DRAFT149S.voice().played.filter(r=>r.hero===h).length,hero);
  await tap(heroPick(hero));
  if(voice){
   await p.waitForFunction(([h,n])=>__DRAFT149S.voice().played.filter(r=>r.hero===h).length>n,[hero,n],{timeout:5500});
   const v=await p.evaluate(()=>({voice:__DRAFT149S.voice(),audio:window.__displayAudio211.slice(-15)}));
   const played=v.voice.played.filter(r=>r.hero===hero);assert.equal(played.length,n+1);assert.equal(v.voice.active,1);
   const last=played.at(-1);assert.equal(last.href,voice);assert(last.duration>0);assert.deepEqual(v.voice.errors,[]);
   const graph=v.audio.findLast(r=>Math.abs(r.duration-last.duration)<.0001&&r.state==='running'&&r.peak>0);
   assert(graph,'no actual buffer playback');report.checks.push({name:'voice',t,active:v.voice.active,last,graph});
   await tap(heroPick(hero));
   const after=await p.evaluate(h=>__DRAFT149S.voice().played.filter(r=>r.hero===h).length,hero);
   assert.equal(after,n+1);
  }
  await p.waitForFunction(h=>document.querySelector('#draftE2Background149v')?.dataset.hero===h&&__DRAFT149S.preview().hero===h&&__DRAFT149S.preview().active,hero);
  const art=await image(loc('#draftE2Background149v'),(mobile?a.mobile:a.pc));
  const preview=await p.evaluate(()=>__DRAFT149S.preview());assert(!preview.error);
  await p.waitForTimeout(250);
  const skills=await p.locator('.draftSkillPreview149s:visible span').evaluateAll(nodes=>nodes.map(e=>({
    label:e.querySelector('b').textContent,src:e.querySelector('img').getAttribute('src'),box:e.getBoundingClientRect().toJSON()
  })));
  assert.deepEqual(skills.map(s=>s.label),four?['Q','空格','E','R']:['Q','E','R']);
  assert.deepEqual(skills.map(s=>s.src),a.icons);
  await shot('bp',t,{art,preview,skills});
 }
 await tap('#draftSubmit149s');
 for(const t of themes){
  await theme(t);const seat=loc('[data-draft-seat149s="local23"]');const icon=await image(seat.locator('img').first(),a.avatar);
  const lockedSkills=await p.evaluate(()=>{
    const toggle=document.querySelector('#draftPoolToggle1518')?.getBoundingClientRect();
    return [...document.querySelectorAll('.draftSkillPreview149s>span')].map(node=>node.getBoundingClientRect()).filter(box=>box.width&&box.height).map(box=>({
      box:box.toJSON(),occluded:!!(toggle?.width&&box.right>toggle.left&&box.left<toggle.right&&box.top<toggle.bottom&&box.bottom>toggle.top)
    }));
  });
  if(mobile){assert.equal(lockedSkills.length,four?4:3);assert(lockedSkills.every(item=>!item.occluded),'pool toggle obscures icons')}
  await shot('seat',t,{icon,lockedSkills});
 }
 await p.evaluate(()=>__DRAFT149S.cancel());
 if(voice){
  await draft();await tap(heroPick(hero));await p.waitForFunction(h=>__DRAFT149S.voice().hero===h&&__DRAFT149S.voice().active===1,hero);
  const stats=await p.evaluate(()=>{
   const v=__DRAFT149S.voice();__DRAFT149S.cancel();
   return {started:v.active,elapsed:Date.now()-v.played.at(-1).at,voice:__DRAFT149S.voice().active,closed:!__DRAFT149S.visible()}
  });
  report.voiceExit=stats;assert(stats.closed&&stats.started===1&&stats.voice===0,'selection audio must stop on exit');
 }
}
async function captureAim(t){
 await p.waitForFunction(()=>__TACTICALUI.state().aiming===0&&__TACTICALUI.indicator()?.slot===0,null,{timeout:4500});
 const state=await p.evaluate(()=>({state:__TACTICALUI.state(),indicator:__TACTICALUI.indicator()}));
 assert(state.indicator.hero===hero&&state.indicator.vertices>0,'missing aim geometry');
 await shot('aim',t,state);
}
async function battle(){
 await tap(card());await tap('#draftQuick149s');
 const own=loc('#matchDeployment .deployCard.mine[data-hero="'+hero+'"]');await own.waitFor({state:'visible',timeout:90000});
 for(const t of themes){
  await theme(t);const info=await own.evaluate(el=>({background:getComputedStyle(el).backgroundImage,position:getComputedStyle(el).backgroundPosition,
   box:el.getBoundingClientRect().toJSON(),art:[...el.querySelectorAll('*')].map(e=>[e.getAttribute('src'),getComputedStyle(e).backgroundImage]).filter(([s,b])=>s||b!=='none')}));
  assert(JSON.stringify(info).includes((mobile?a.mobile:a.pc)),'deployment portrait '+JSON.stringify(info));
  await shot('deployment',t,info);
 }
 await loc('#matchDeployment').waitFor({state:'hidden',timeout:90000});
 await p.waitForFunction(h=>window.__TACTICALUI?.state().hero===h&&__TACTICAL163.state().drawn.some(d=>d.hero===h)&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active,hero,{timeout:90000});
 for(const t of themes){
  await theme(t);await p.evaluate(()=>window.__displayMini211.length=0);
  await p.waitForFunction(()=>window.__displayMini211.length>0,null,{timeout:5000});
  const info=await p.evaluate(()=>({draws:window.__displayMini211.slice(0,3),layout:__TACTICAL163.state().layout,state:__TACTICALUI.state(),fx:window.__OP250_FX?.status()}));
  assert.equal(info.state.hero,hero);assert.deepEqual(info.state.skills.slice(0,3).map(s=>s.level),[0,0,0]);
  {
   info.icons=await p.evaluate(({icons,four})=>icons.map((src,k)=>{
    const slot=[0,1,3,2][k];
    const options=four?[...document.querySelectorAll('button[data-op250-slot="'+slot+'"]')]:[...document.images];
    return options.filter(i=>{
     const style=getComputedStyle(i),box=i.getBoundingClientRect();
     return i.offsetWidth&&i.offsetHeight&&box.top<innerHeight&&box.left<innerWidth&&box.bottom>0&&box.right>0&&style.visibility!=='hidden'&&
      (four?i.dataset.url250===src&&style.backgroundImage.includes(src):i.getAttribute('src')===src&&i.naturalWidth>0);
    }).map(i=>({src,rect:i.getBoundingClientRect().toJSON(),label:i.getAttribute('aria-label'),rank:i.dataset.rank201,fit:getComputedStyle(i).backgroundSize}));
   }),{icons:a.icons,four});
   assert(info.icons.length===(four?4:3)&&info.icons.every(icons=>icons.length),'missing HUD icon '+JSON.stringify(info.icons));
   if(four)assert.deepEqual(info.icons.map(items=>Number(items[0].rank)),[0,0,1,0]);
  }
  await shot('battle',t,info);
 }
 {
  const skillQ=four?'[data-op250-slot="0"]':'#mobileSkill0';
  if(mobile)await tap(four?'[data-op250-learn="0"]':skillQ);else await p.keyboard.press('Control+q');
  await p.waitForFunction(()=>__TACTICALUI.state().skills[0].level===1);
  for(const t of themes){
   await theme(t);
   if(hero==='crownslayer'&&!mobile){await shot('learned',t,await p.evaluate(()=>__TACTICALUI.state()));continue;}
   if(mobile){
    const bb=await loc(skillQ).boundingBox();const touch=await p.context().newCDPSession(p);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bb.x+bb.width/2,y:bb.y+bb.height/2}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bb.x-15,y:bb.y-15}]});
    await p.waitForTimeout(140);await captureAim(t);
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await touch.detach();
   }else{
    await p.mouse.move(view.width*.62,view.height*.40);await p.keyboard.press('q');await p.waitForTimeout(110);
    await captureAim(t);
    await p.mouse.click(view.width*.62,view.height*.40,{button:'right'});
   }
  }
 }
}
(async()=>{try{
 for(let i=0;i<100;i++){assert.equal(child.exitCode,null);if((await fetch(origin+'/api/status').catch(()=>null))?.ok)break;await wait(120)}
 b=await chromium.launch({headless:true,channel:'msedge',args:['--disable-sync','--mute-audio','--no-first-run']});
 p=await b.newPage({viewport:view,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});p.setDefaultTimeout(35000);
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.addInitScript(src=>{
  for(const k of ['duke234','theresis'])localStorage.setItem('ark-'+k+'-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'isolated-display-profile'}));
  localStorage.setItem('ark-scheme-chosen','1');
  const draw=CanvasRenderingContext2D.prototype.drawImage;window.__displayMini211=[];
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   if(image instanceof HTMLImageElement&&image.getAttribute('src')===src&&args.length===4&&args[2]<=18&&args[3]<=18&&window.__displayMini211.length<9){
    window.__displayMini211.push({x:args[0],y:args[1],w:args[2],h:args[3],canvas:this.canvas.id,src});
   }
   return draw.call(this,image,...args);
  };
  const start=AudioBufferSourceNode.prototype.start;window.__displayAudio211=[];
  AudioBufferSourceNode.prototype.start=function(...args){
   const out=start.apply(this,args);
   if(this.buffer){let peak=0;const data=this.buffer.getChannelData(0);
    for(let i=0;i<data.length;i+=Math.max(32,Math.floor(data.length/3000)))peak=Math.max(peak,Math.abs(data[i]));
    window.__displayAudio211.push({duration:this.buffer.duration,state:this.context.state,peak,time:this.context.currentTime});
   }return out;
  };
 },a.avatar);
 for(const stage of phases){
  report.stage=stage;await home();await ({roster,lobby,bp,battle})[stage]();
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
} catch(e){report.failure=e.stack;console.error(e.stack);process.exitCode=1;if(p)await shot('failure',report.stage).catch(()=>{});}
finally{if(b)await b.close();child.kill();fs.writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n');}
})();
