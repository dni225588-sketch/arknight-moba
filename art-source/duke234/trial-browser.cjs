'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('../../tools/browser-dependencies.cjs');
const W=require('../../tools/workflow.cjs'),{load}=require('./trial-test.cjs');
const [file,device]=process.argv.slice(2),mobile=device==='mobile';
assert(['pc','mobile'].includes(device));
const {game,meta,fp,out}=load(file),port=19734+Number(mobile),origin='http://127.0.0.1:'+port;
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(out,'session-'+device,f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd:game,windowsHide:true,stdio:'ignore'});
const report={task:'BOSS-234-01',fingerprint:fp,runtimeSHA256:fp.runtimeSHA256,harnessSHA256:W.fileHash(__filename),
  environment:mobile?'mobile-simulated':'pc',method:'Isolated headless Edge, real selection, deployment, movement and trial snapshots. No debug query or test match. Does not establish Android or GPU performance.',
  shots:[],errors:[],passed:false};
let browser,page;
const tap=loc=>mobile?loc.tap():loc.click();
async function shot(label){
  const dest=path.join(out,device+'-'+label+'.png');
  await page.screenshot({path:dest,timeout:30000});
  report.shots.push({path:path.relative(path.resolve(__dirname,'..','..'),dest).replaceAll('\\','/'),sha256:W.fileHash(dest)});
}
async function drive(){
  const keys=['w','d'];let cdp;
  if(mobile){
    const r=await page.locator('#mobileStick149o').boundingBox();
    cdp=await page.context().newCDPSession(page);
    const touch=(type,k)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:r.x+r.width/2+k,y:r.y+r.height/2-k,id:4}]});
    await touch('touchStart',0);await touch('touchMove',43);
  }else for(const k of keys)await page.keyboard.down(k);
  try{
    await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.some(u=>u.id==='local23' && u.x>=-15),null,{timeout:45000});
  }finally{
    if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else for(const k of keys)await page.keyboard.up(k);
  }
}
async function main(){
  for(let i=0;i<150;i++){
    assert.equal(child.exitCode,null);
    const html=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
    if(html){assert(html.includes(meta.runtime));break;}
    assert(i<149);await new Promise(r=>setTimeout(r,200));
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(100000);
  page.on('pageerror',e=>{if(report.errors.length<10)report.errors.push(String(e.stack||e).slice(0,450));});
  await page.addInitScript(()=>{
    localStorage.setItem('ark-scheme-chosen','1');
    if(!localStorage.getItem('ark-duel-art220'))localStorage.setItem('ark-duel-art220','legacy183');
  });
  const served=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
  report.served=await served;assert.equal(report.served,fp.runtimeSHA256);
  await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
  const btn=page.locator('#dukeTrialEntry234');
  await btn.waitFor({state:'visible'});
  await btn.scrollIntoViewIfNeeded();
  report.buttons=await page.locator('#select .prtsSelectActions button').evaluateAll(rows=>rows.map(e=>{
    const r=e.getBoundingClientRect();return {id:e.id,x:r.left,y:r.top,w:r.width,h:r.height};
  }).filter(r=>r.w>0&&r.h>0));
  await shot('entry');
  assert(report.buttons.some(r=>r.id==='theresisTrialEntry'));
  const area=report.buttons.find(r=>r.id==='dukeTrialEntry234');
  assert(area&&area.w>=44&&area.h>=28);
  for(const b of report.buttons)if(b!==area){
    const dx=Math.min(area.x+area.w,b.x+b.w)-Math.max(area.x,b.x);
    const dy=Math.min(area.y+area.h,b.y+b.h)-Math.max(area.y,b.y);
    assert(dx<1||dy<1,'Trial overlaps '+b.id);
  }
  await tap(btn);
  await page.waitForURL(/dukeTrial234=1/);
  // The loading overlay is transient and distinct from the deployment cards.
  report.loadingTitle=await page.locator('#deploymentLoad .loadCopy h1').evaluateAll(nodes=>nodes.map(n=>n.textContent.trim()));
  await page.locator('#matchDeployment .deployCard[data-hero="duke234"]').waitFor({state:'visible'});
  await shot('deploy');
  report.deploymentOverlay=await page.locator('#deploymentLoad .loadCopy h1').evaluateAll(nodes=>nodes.map(n=>n.textContent.trim()));
  await page.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&!window.__LOAD_UI?.blocking);
  await page.waitForFunction(()=>window.__DUKE_TRIAL234.state().time>1);
  report.deployed=await page.evaluate(()=>({status:window.__DUKE_TRIAL234.state(),old:window.__THERESIS_TRIAL.state(),art:window.mapArt184(),
      memory:localStorage.getItem('ark-duel-art220'),style:window.__DUEL231?.style,roster:window.__EXPANSION.inspect().lan.snapshot.roster.map(p=>[p.hero,p.team,p.bot])}));
  assert.equal(report.deployed.art,'sanguine231');
  assert.equal(report.deployed.memory,'legacy183');
  assert.equal(report.deployed.old.active,false);
  assert.deepEqual(report.deployed.roster,[['ulpian','A',false],['duke234','E',true]]);
  report.rivalName=await page.evaluate(()=>window.__EXPANSION.inspect().lan.snapshot.roster.find(u=>u.team==='E').name);
  assert.equal(report.rivalName,'AI');
  await shot('base');console.log('Trial deployed',device,report.deployed.roster);
  await drive();
  await shot('lane');
  await page.waitForFunction(()=>new Set(window.__EXPANSION.inspect().lan.snapshot.units.filter(u=>u.dukeWave234).map(u=>u.dukeWave234)).size===2,null,{timeout:75000});
  report.units=await page.evaluate(()=>window.__EXPANSION.inspect().lan.snapshot.units.filter(u=>u.dukeWave234).map(u=>({team:u.team,name:u.name,role:u.role,ad:u.ad,hp:u.maxHp})));
  await shot('clash');
  report.minions=await page.evaluate(()=>window.__MINIONS194.status());
  report.art=await page.evaluate(()=>window.__DUKE234_VISUAL.status());
  for(const key of ['court234_touch','court234_gift'])assert(report.art.minions.includes(key),key);
  assert.deepEqual(report.minions.errors,[]);
  assert(report.units.every(u=>u.team==='E'&&u.name===(u.role==='melee'?'大君之触':'大君之赐')));
  // Let newly visible troops finish their spawn tracks before reviewing the silhouettes.
  await page.waitForTimeout(1100);
  await shot('engaged');
  report.engaged=await page.evaluate(()=>({time:window.__DUKE_TRIAL234.state().time,art:window.__DUKE234_VISUAL.status(),
    minionErrors:window.__MINIONS194.status().errors}));
  assert.deepEqual(report.engaged.minionErrors,[]);
  for(const key of ['court234_touch','court234_gift'])assert(report.engaged.art.minions.includes(key),key);
  assert(![...report.loadingTitle,...report.deploymentOverlay].some(title=>title.includes('天律长廊')),'Wrong trial map on loading overlay');
  assert.deepEqual(report.errors,[]);
  report.passed=true;
  console.log('Trial menu, deployment and wave verified',device,out);
}
main().catch(async e=>{
  report.error=String(e.stack||e).slice(0,900);
  if(page)try{
    report.status=await page.evaluate(()=>({url:location.href,active:window.__DUKE_TRIAL234?.state(),player:window.__EXPANSION.inspect().lan.snapshot?.units.find(u=>u.id==='local23')}));
    await shot('failure');
  }catch{}
  console.error(report.error,report.errors,report.status?.active);process.exitCode=1;
}).finally(async()=>{
  if(browser)await browser.close();child.kill();
  fs.writeFileSync(path.join(out,device+'.json'),JSON.stringify(report,null,2)+'\n');
});
