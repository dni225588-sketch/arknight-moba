'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const [tag,device,label=tag+'-'+device]=process.argv.slice(2),mobile=device==='mobile';
assert(/^(2100|b4|m[1-9]\d*)$/.test(tag)&&/^[a-z0-9-]+$/.test(label)&&['mobile','pc'].includes(device));
const root=path.resolve(__dirname,'..'),out='reports/ther233/'+label,dir=path.join(root,out);
const ptr=tag==='2100'?require('../docs/project-state.json').latestNativeDelivery:require('../.local/'+(tag==='b4'?'aim229':'ther233')+'/'+tag+'.json');
const ctx=W.context(root,ptr),{meta,fp}=ctx,cwd=W.verifyGame(path.join(root,meta.game),ctx,{full:false});
const port=19936+Number(mobile),origin='http://127.0.0.1:'+port;
const report={task:'THER-233-01',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
  method:'Headless Edge, isolated saved trial completion. Standard roster, quick practice, deployment. Stock expTest and fxAudit helpers for fixed positions and ranks. AI and automatic attacks disabled. Real input, Match, events and health. Not Android or WAN.',
  shots:[],checks:[],errors:[],passed:false};
fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(dir,'session',f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
let browser,page,cdp;
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000});
const tap=l=>mobile?l.tap():l.click();
async function shot(id){
  const file=path.join(dir,id+'.png');
  const aim=await page.evaluate(()=>window.__TACTICALUI?.indicator());
  await page.screenshot({path:file,timeout:15000});
  report.shots.push({path:out+'/'+id+'.png',sha256:W.fileHash(file),aim});
}
async function run(){
  for(let n=0;n<100;n++){
    assert.equal(child.exitCode,null);
    const body=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
    if(body){assert(body.includes(meta.runtime));break;}
    assert(n<99);await new Promise(r=>setTimeout(r,180));
  }
  const capability=await fetch(origin+'/api/capabilities').then(r=>r.json());
  assert.equal(capability.capability,fp.capability);
  const old=await fetch(origin+'/api/command',{method:'POST',headers:{Origin:origin,'X-Ark-Client-Capabilities':'invalid-version','Content-Type':'application/json'},body:'{}'});
  report.localGate={capability:capability.capability,rejectsMismatch:old.status===409};
  assert(report.localGate.rejectsMismatch);
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{if(report.errors.length<8)report.errors.push(String(e.stack||e).slice(0,460))});
  await page.addInitScript(()=>{
    localStorage.setItem('ark-scheme-chosen','1');
    localStorage.setItem('ark-map-art184','laterano216');
    localStorage.setItem('ark-theresis-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'fixture'}));
  });
  const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
  report.servedSHA256=await bytes;assert.equal(report.servedSHA256,fp.runtimeSHA256);
  await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^特雷西斯$/})}).first());
  await tap(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="theresis"]').waitFor({state:'visible'});
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.__SKADI210_CLIENT?.status().hero==='theresis'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
  console.log('deployed',device);
  if(mobile)cdp=await page.context().newCDPSession(page);
  const button=i=>page.locator('#mobileSkill'+i);
  const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
  const center=async i=>{const r=await button(i).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
  if(mobile)await button(0).tap();else await page.keyboard.press('Control+q');
  await wait(()=>window.__TACTICALUI.state().skills[0].level===1);
  report.setup=await page.evaluate(()=>{
    const api=window.__V23.test,m=api.match(),p=m.players.find(u=>u.id==='local23');
    const foes=m.players.filter(u=>u.team!==p.team),[q,v]=foes;
    m.wave=999999;m.ai=()=>{};m.attack=()=>false;
    m.t=40;
    for(const u of m.players){
      Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0]});
      m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
    }
    window.__FX30.moveCaster(0,0);
    Object.assign(q,{x:10,z:0});Object.assign(v,{x:0,z:12});
    for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<26)u.cd=999;
    const log=[],emit=m.emit;
    m.emit=function(e,...args){
      if(e.type?.startsWith('theresis')||e.type==='hit')log.push({t:this.t,...JSON.parse(JSON.stringify(e))});
      return emit.call(this,e,...args);
    };
    window.fixture233={p,q,v,m,log};api.sync();
    return {actor:p.hero,target:q.hero,victim:v.hero,nearby:m.snapshot(p.team).units.filter(u=>u.alive&&Math.hypot(u.x,u.z)<22).map(u=>[u.id,u.kind,u.x,u.z])};
  });
  console.log(report.setup);
  await page.waitForTimeout(650);
  const act=async i=>mobile?button(i).tap():page.keyboard.press(['q','e','r'][i]);
  const aim=async(i,id,end='release')=>{
    if(mobile)await touch('touchStart',await center(i));
    else{
      const pt=await page.evaluate(()=>{const q=fixture233.q;return __COMBAT_POLISH200.screenPoint(q.x,q.z)});
      await page.mouse.move(pt.x,pt.y);await act(i);
    }
    await wait(k=>window.__TACTICALUI.indicator()?.slot===k,i);
    await shot(id);
    if(mobile)await touch(end==='cancel'?'touchCancel':'touchEnd');
    else if(end==='cancel')await page.keyboard.press('Escape');else await page.mouse.down().then(()=>page.mouse.up());
    await wait(()=>!window.__TACTICALUI.indicator());
  };
  const state=async name=>{
    const row=await page.evaluate(name=>{
      const {m,p,q,v,log}=fixture233;
      return {name,t:m.t,x:p.x,z:p.z,qhp:q.hp,vhp:v.hp,shield:p.theresis.shield?.value,ready:p.theresis.eRecast?.ready,
        charges:p.theresis.qCharges,events:log.map(e=>[e.type,e.phase,e.from,e.to,e.n,e.fromPoint,e.toPoint])};
    },name);report.checks.push(row);console.log(name,row.qhp,row.vhp,row.charges,row.ready,row.events.length);return row;
  };

  if(process.argv[5]==='walk'){
    assert(mobile);
    // Q is a manual drag through the stationary target. Move with the real
    // joystick during windup. No commands are generated by the fixture.
    await page.evaluate(()=>{
      const {q,v}=fixture233;q.x=7;v.z=19;__V23.test.sync();
    });
    await page.waitForTimeout(400);
    const q=await center(0),stick=await page.locator('#mobileStick149o').boundingBox();
    const start=await state('start');
    const axis=await page.evaluate(()=>{
      const project=window.__COMBAT_POLISH200.screenPoint;
      const a=project(0,0),b=project(7,0);
      return Math.atan2(b.y-a.y,b.x-a.x);
    });
    await touch('touchStart',q);
    await touch('touchMove',{x:q.x+74*Math.cos(axis),y:q.y+74*Math.sin(axis)});
    await wait(()=>window.__TACTICALUI.indicator()?.slot===0);
    await shot('full-drag');
    await touch('touchEnd');
    const centerStick={x:stick.x+stick.width/2,y:stick.y+stick.height/2};
    await touch('touchStart',centerStick);
    await touch('touchMove',{x:centerStick.x-49*Math.sin(axis),y:centerStick.y+49*Math.cos(axis)});
    await wait(()=>fixture233.log.some(e=>e.phase==='launch'));
    await touch('touchEnd');
    await wait(()=>fixture233.log.some(e=>e.phase==='end'&&e.type==='theresisQ'));
    const end=await state('after-shot');
    const result=await page.evaluate(()=>{
      const {p,q,log}=fixture233,cast=log.find(e=>e.phase==='cast'),launch=log.find(e=>e.phase==='launch');
      const {x,z}=cast.fromPoint;
      return {cast:cast.fromPoint,from:launch.fromPoint,to:launch.toPoint,
        shift:Math.hypot(p.x-x,p.z-z),drift:Math.hypot(launch.fromPoint.x-x,launch.fromPoint.z-z),
        target:{x:q.x,z:q.z},hits:log.filter(e=>e.type==='theresisQ'&&e.phase==='hit'&&e.to===q.id).length};
    });
    result.lost=start.qhp-end.qhp;report.walk=result;console.log(result);
    await shot('moved');
    assert.deepEqual(result.target,{x:7,z:0});assert(result.shift>3);
    if(tag==='b4'||tag==='2100')assert(result.drift>3&&result.hits===0&&result.lost===0);
    else assert(result.drift===0&&result.hits===1&&result.lost>0);
    assert.deepEqual(report.errors,[]);report.passed=true;return;
  }
  const start=await state('start');
  await aim(0,'cancel','cancel');assert.equal((await state('cancel')).charges,start.charges);
  await aim(0,'q');
  await wait(()=>fixture233.q.hp<fixture233.q.maxHp);
  const one=await state('q');assert(one.qhp<start.qhp);
  await wait(()=>fixture233.m.theresisProjectiles?.length===0);
  await act(1);await wait(()=>fixture233.p.theresis.shield?.value>0);
  const shield=await state('e1');assert.equal(shield.qhp,one.qhp);
  await page.evaluate(()=>{const {q,v}=fixture233;q.x=16;v.x=0;v.z=7;v.hp=1;__V23.test.sync()});
  await wait(()=>fixture233.p.theresis.qGapUntil<fixture233.m.t);
  if(mobile)await act(0);
  else{
    const pt=await page.evaluate(()=>__COMBAT_POLISH200.screenPoint(0,7));
    await page.mouse.move(pt.x,pt.y);await act(0);await page.mouse.click(pt.x,pt.y);
  }
  await wait(()=>fixture233.p.theresis.eRecast?.ready&&!fixture233.v.alive);
  await page.evaluate(()=>{fixture233.q.x=10;__V23.test.sync()});
  const beforeOrb=await state('kill');
  await aim(1,'orb');
  await wait(()=>fixture233.log.some(e=>e.phase==='orbHit'&&e.to===fixture233.q.id));
  const orb=await state('e2');assert(orb.qhp<beforeOrb.qhp);
  await act(2);await wait(()=>fixture233.p.theresis.r?.active);
  const r=await state('r');assert.equal(r.qhp,orb.qhp);
  await aim(0,'r-q');
  await wait(()=>fixture233.m.theresisProjectiles?.length===0&&fixture233.q.hp<fixture233.q.maxHp&&fixture233.log.filter(e=>e.phase==='launch'&&e.clone).length===3);
  const last=await state('r-q');assert(last.qhp<r.qhp);
  assert.equal(last.events.filter(e=>e[0]==='theresisQ'&&e[1]==='hit'&&String(e[2]).startsWith('theresis-clone-')).length,3);
  await shot('finish');assert.deepEqual(report.errors,[]);report.passed=true;
}
run().catch(async e=>{
  report.failure=String(e.stack||e);console.error(e);
  if(page)await page.evaluate(()=>{const f=window.fixture233;return {ui:window.__TACTICALUI?.state()?.skills,events:f?.log.slice(-8),pos:[f?.p.x,f?.p.z,f?.q.x,f?.q.z]}}).then(s=>{report.diagnostic=s;console.log(s)}).catch(()=>{});
  if(page)await shot('fail').catch(()=>{});process.exitCode=1;
}).finally(async()=>{
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser?.close();if(child.exitCode===null)child.kill();
});
