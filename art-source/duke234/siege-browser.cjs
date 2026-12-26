'use strict';
// BOSS-234-18/19/20/21. node art-source/duke234/siege-browser.cjs bN pc|mobile
// Isolated Edge only. Do not add an access hook, save data or a query flag to the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('../../tools/browser-dependencies.cjs');
const W=require('../../tools/workflow.cjs'),{load}=require('./trial-test.cjs');
const [tag,device,option]=process.argv.slice(2),mobile=device==='mobile',baseline=option==='baseline';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
assert(!option||baseline&&tag==='b13');
const root=path.resolve(__dirname,'../..'),{game,meta,fp,runtime}=load(path.join(root,'.local/duke234',tag+'.json'));
const rel='reports/duke234/'+tag+'/'+(baseline?'baseline-':'')+'siege-'+device+'/'+Date.now(),dir=path.join(root,rel);
fs.mkdirSync(dir,{recursive:true});
const report={
  requirements:['BOSS-234-18','BOSS-234-19','BOSS-234-20','BOSS-234-21'],tag,device,
  environment:mobile?'Headless Edge, mobile touch simulation':'Headless Edge, desktop viewport',
  method:'Fresh profile and normal trial entry. CDP breakpoint in the isolated page only for Match and view references. Original runtime bytes, native tower AI, hit timing, target damage, wave spawn, brush visibility, assets and render path. Reposition player and jump clock to first chest interval to inspect scenes. No physical Android or performance claim.',
  baseline,fingerprint:fp,runtimeSHA256:fp.runtimeSHA256,harnessSHA256:W.fileHash(__filename),
  shots:[],errors:[],passed:false
};
let host,browser,page;
async function shot(label){
  const file=path.join(dir,label+'.png');
  await page.screenshot({path:file,timeout:25000});
  report.shots.push({path:rel+'/'+label+'.png',sha256:W.fileHash(file)});
}
async function listen(){
  const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
  const port=probe.address().port;await new Promise(ok=>probe.close(ok));
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
  host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd:game,windowsHide:true,stdio:'ignore'});
  const origin='http://127.0.0.1:'+port;
  for(let i=0;i<120;i++){
    assert.equal(host.exitCode,null);
    if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return origin;
    await new Promise(ok=>setTimeout(ok,180));
  }
  throw Error('Local server not ready');
}
async function enter(){
  const origin=await listen();
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(100000);
  page.on('pageerror',e=>{if(report.errors.length<8)report.errors.push(String(e.stack||e).slice(0,520))});
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
  const tap=loc=>mobile?loc.tap():loc.click();
  const runtimeURL=origin+'/assets/'+meta.runtime;
  const digest=()=>page.waitForResponse(r=>r.url()===runtimeURL&&r.ok()).then(r=>r.body()).then(W.sha);
  const first=digest();
  await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
  report.servedSHA256=await first;assert.equal(report.servedSHA256,fp.runtimeSHA256);
  const cdp=await page.context().newCDPSession(page);
  const marker="LAN.snapshot=m.snapshot('A');pending=true;";
  assert.equal(runtime.split(marker).length,2);
  const lineNumber=runtime.slice(0,runtime.indexOf(marker)).split('\n').length-1;
  await cdp.send('Debugger.enable');
  const {breakpointId}=await cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber});
  cdp.on('Debugger.paused',async({callFrames,hitBreakpoints})=>{
    try{
      if(hitBreakpoints.includes(breakpointId)){
        const expression='window.__siegeFixture={m:local23,lan:LAN,fx:TOWER_FX149N,renderer:fxRenderer,playerPose:()=>battle?.skeleton,visible:isVisible,project:worldToScreen,sync:syncLocal23,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()}};true';
        const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression});
        if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
        assert.equal(r.result.value,true);report.probeAttached=true;
      }
    }catch(err){report.errors.push(String(err));console.error(err)}
    finally{await cdp.send('Debugger.resume').catch(()=>{})}
  });
  await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
  const trialDigest=digest();
  await tap(page.locator('#dukeTrialEntry234'));
  await page.waitForURL(/dukeTrial234=1/);
  await page.locator('#matchDeployment .deployCard[data-hero="duke234"]').waitFor({state:'visible'});
  report.matchServedSHA256=await trialDigest;assert.equal(report.matchServedSHA256,fp.runtimeSHA256);
  assert(report.probeAttached,'Trial fixture was not attached');
  await cdp.send('Debugger.disable');await cdp.detach();
  await page.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&!window.__LOAD_UI?.blocking);
  report.trial=await page.evaluate(()=>({
    art:window.mapArt184(),duke:window.__DUKE_TRIAL234.state(),old:window.__THERESIS_TRIAL.state().active,
    roster:window.__siegeFixture.lan.snapshot.roster.map(u=>[u.hero,u.team,u.bot])
  }));
  assert.equal(report.trial.art,'sanguine231');assert.equal(report.trial.old,false);
  assert.deepEqual(report.trial.roster,[['ulpian','A',false],['duke234','E',true]]);
  console.log('Normal trial entry',rel);
}
async function move(x,z){
  const point=await page.evaluate(({x,z})=>{
    const api=window.__siegeFixture,m=api.m,p=m.players.find(u=>u.id==='local23');
    if(!p.alive||!m.nav.walkClear24(x,z))throw Error('Invalid staging point '+[x,z,p.alive]);
    Object.assign(p,{x,z});api.focus(x,z);api.sync();
    return {x:p.x,z:p.z,t:m.t,hp:p.hp};
  },{x,z});
  assert(Math.hypot(x-point.x,z-point.z)<.05,'Unexpected fountain clamp');
  return point;
}
async function towers(){
  report.towers=await page.evaluate(()=>{
    const {lan,m}=window.__siegeFixture;
    return lan.snapshot.units.filter(u=>u.kind==='tower').map(u=>{
      const v=lan.views.get(u.id);
      const g=v.mesh?.userData;
      return {team:u.team,name:u.name,typeName:v.type.name,id:u.id,x:u.x,z:u.z,range:u.range,
        hp:u.maxHp,pool:!!u.dukePool234,poolView:!!v.dukePool234,shotY:v.shotY,mesh:!!v.mesh,
        poolRoot:!!g?.dukePool234,legacy:!!g?.sentinelState183,children:v.mesh?.children?.length};
    });
  });
  const A=report.towers.find(u=>u.team==='A'),E=report.towers.find(u=>u.team==='E');
  assert(A&&E&&A.mesh&&E.mesh);assert(!A.pool&&!A.poolView&&!A.poolRoot);
  assert.equal(A.hp,E.hp);assert.equal(A.range,E.range);
  if(!baseline){
    assert(E.pool&&E.poolView&&E.poolRoot&&!E.legacy,JSON.stringify(E));
    assert.equal(E.name,'血池防御塔');assert.equal(E.typeName,'血池防御塔');
    assert.equal(E.shotY,6.35);assert(E.children>0);
  }
  await page.waitForFunction(()=>window.__siegeFixture.m.t>5.18);
  report.attackPosition=await move(E.x-1.1,E.z-13.2);
  const seen=()=>page.evaluate(()=>{
    const {m,lan,fx,project}=window.__siegeFixture,p=m.players.find(u=>u.id==='local23');
    const target=lan.snapshot.units.find(u=>u.id===p.id),v=lan.views.get('towerE0');
    return {time:m.t,hp:p.hp,badBlood234:target.badBlood234||0,
      shots:fx.shots.filter(s=>s.source154==='towerE0').map(s=>({age:s.age,life:s.life,from:s.from,position:s.position})),
      events:m.events.filter(e=>e.from==='towerE0'&&e.to===p.id),
      art:window.__DUKE234_VISUAL.status().events,meshVisible:v.mesh.visible,
      position:project(v.x,0,v.z),towerTip:project(v.x,v.shotY,v.z),player:project(p.x,0,p.z)};
  });
  await page.waitForFunction(()=>window.__siegeFixture.m.events.some(e=>e.from==='towerE0'&&e.type==='attack'&&e.to==='local23'),null,{timeout:15000});
  await shot('flight');
  report.flight=await seen();
  await page.waitForFunction(()=>window.__siegeFixture.m.events.some(e=>e.from==='towerE0'&&e.type==='structureHit154'&&e.to==='local23'),null,{timeout:10000});
  await shot('impact');report.hit=await seen();
  await page.waitForFunction(t=>window.__siegeFixture.m.t>=t+1.62,report.attackPosition.t,{timeout:20000});
  report.dot=await seen();
  await move(-70,-70);
  const e=report.dot.events;
  assert(report.dot.hp<report.attackPosition.hp);
  assert(e.some(x=>x.type==='hit'&&x.slot==null));
  assert(report.dot.meshVisible);
  if(!baseline){
    const magic=e.find(x=>x.type==='hit'&&x.slot===3&&x.n>0&&x.damageType160==='arts');
    const landed=e.find(x=>x.type==='structureHit154'&&x.dukePool234);
    assert(landed&&magic&&magic.time-landed.time>.8&&magic.time-landed.time<1.2);
    assert(report.dot.badBlood234>=1&&report.dot.badBlood234<=5);
    assert(report.dot.art.poolShot>0&&report.dot.art.poolHit>0);
  }
  console.log('Tower hits',report.dot.events.map(x=>[x.type,x.slot,x.n]),report.dot.art);
}
async function wave(){
  await page.waitForFunction(()=>window.__siegeFixture.m.t>=17);
  await move(-8.5,-8.5);
  await page.waitForFunction(()=>{
    const {lan}=window.__siegeFixture;
    return new Set([...lan.views.values()].filter(v=>v.alive&&v.courtTroop234).map(v=>v.courtTroop234.wave)).size===2;
  });
  await page.waitForTimeout(1050);
  report.wave=await page.evaluate(()=>{
    const {lan,m,visible,project}=window.__siegeFixture;
    return {time:m.t,units:[...lan.views.values()].filter(v=>v.alive&&v.minion194).map(v=>({
      name:v.type.name,role:v.role,x:v.x,z:v.z,team:v.team,kind:v.dukeWave234,
      key:v.minion194.key,scale:v.sizeMul,barY:v.barY,foot:project(v.x,0,v.z),visible:visible(v)
    }))};
  });
  await shot('wave');
  const touch=report.wave.units.find(v=>v.visible&&v.kind==='touch'),gift=report.wave.units.find(v=>v.visible&&v.kind==='gift');
  assert(touch&&gift);assert(touch.key==='court234_touch'&&gift.key==='court234_gift');
  assert.equal(gift.scale,gift.role==='ranged'?.78:.92);
  assert(report.wave.units.filter(v=>v.team==='A').every(v=>v.scale===(v.role==='siege'?.92:.78)));
  assert(report.wave.units.filter(v=>v.kind==='touch').every(v=>v.scale===(baseline?.78:.48)&&Math.abs(v.barY-(6*v.scale+.5))<.01));
  console.log('Touch/gift',touch.scale,gift.scale);
}
async function chests(){
  await move(-70,-70);
  await page.waitForTimeout(450);
  report.spawns=await page.evaluate(()=>{
    const api=window.__siegeFixture,{m,renderer,lan}=api,old=m.t,original=renderer.drawSkeleton;
    api.drawn={};
    // Observe the original Spine render call. Never modify alpha or any draw parameters.
    renderer.drawSkeleton=function(sk){
      if(sk===api.playerPose())api.playerAlpha=sk.color.a;
      for(const [id,v] of lan.views)if(v.theresisChestVisual&&v.skeleton===sk){
        const entry=api.drawn[id]||(api.drawn[id]={frames:0});
        entry.frames++;entry.alpha=sk.color.a;
      }
      return original.apply(this,arguments);
    };
    if(old>=119.98)throw Error('First spawn already past');
    m.t=119.98;
    return {old,newTime:m.t};
  });
  await page.waitForFunction(()=>window.__siegeFixture.m.units.filter(u=>u.alive&&u.kind==='trialChest').length===2,null,{timeout:18000});
  report.chests=await page.evaluate(()=>{
    const {m}=window.__siegeFixture;
    return m.units.filter(u=>u.alive&&u.kind==='trialChest').map(u=>({id:u.id,hp:u.maxHp,x:u.x,z:u.z,
      brush:m.map.brushes.find(b=>Math.hypot(b.x-u.x,b.z-u.z)<1)?.id,tag:u.dukeChest234}));
  });
  assert.deepEqual(report.chests.map(u=>u.brush).sort(),['duel-brush-north','duel-brush-south']);
  for(const chest of report.chests){
    assert(chest.brush&&chest.tag?.source==='trap_066_rarebox');assert.equal(chest.hp,4500);
    await move(chest.x-1,chest.z-4.35);
    await page.waitForFunction(id=>window.__siegeFixture.lan.views.get(id)?.theresisChestVisual,chest.id,{timeout:18000});
    await page.waitForTimeout(1600);
    chest.appearance=await page.evaluate(id=>{
      const {lan,visible,project}=window.__siegeFixture,v=lan.views.get(id);
      return {time:lan.snapshot.time,name:v.type.name,visible:visible(v),alive:v.alive,hp:v.type.hp,
        draw:window.__siegeFixture.drawn[id],playerAlpha:window.__siegeFixture.playerAlpha,
        foot:project(v.x,0,v.z),bones:v.skeleton?.bones?.length,anim:v.anim};
    },chest.id);
    await shot(chest.brush);
    assert(chest.appearance.alive&&chest.appearance.visible&&chest.appearance.bones>0);
    assert.equal(chest.appearance.hp,chest.hp);
    assert(chest.appearance.draw?.frames>0,'No chest submitted to Spine');
    assert.equal(chest.appearance.draw.alpha,1,'Chest faded inside brush');
    assert.equal(chest.appearance.playerAlpha,.88,'Unexpected hero opacity inside brush');
    console.log('Chest',chest.brush,chest.hp,chest.appearance.name);
  }
}
(async()=>{
  await enter();await towers();await wave();
  if(!baseline)await chests();
  assert.deepEqual(report.errors,[]);
  report.passed=!baseline;
})().catch(async err=>{
  report.failure=String(err.stack).slice(0,920);
  console.error(report.failure,report.errors);
  if(page&&!page.isClosed())await shot('failure').catch(()=>{});
  process.exitCode=1;
}).finally(async()=>{
  await browser?.close().catch(()=>{});host?.kill();
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log('Report',rel,report.passed);
});
