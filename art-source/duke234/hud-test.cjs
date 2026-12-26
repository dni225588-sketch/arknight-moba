'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('../../tools/browser-dependencies.cjs'),W=require('../../tools/workflow.cjs');
// Run from the repository root. Example: node art-source/duke234/hud-test.cjs b3 mobile bp
const [tag,device,scope='combat']=process.argv.slice(2),mobile=device==='mobile',bp=scope==='bp';
assert(['combat','bp'].includes(scope));
assert(/^b\d+$/.test(tag)&&['mobile','pc'].includes(device));
const root=process.cwd(),out='reports/duke234/'+tag+(bp?'/bp-':'/hud-')+device+'/'+Date.now(),dir=path.join(root,out);
const ptr=require('../../.local/duke234/'+tag+'.json');
const ctx=W.context(root,ptr),{meta,fp}=ctx,cwd=W.verifyGame(path.join(root,meta.game),ctx,{full:false});
const port=(bp?19814:19804)+Number(mobile),origin='http://127.0.0.1:'+port;
const report={task:'BOSS-234-03',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,
  method:bp?'Headless Edge, desktop or simulated touch. Four themes. Standard roster, BP, lock, quick practice, deployment, gameplay. No Android, WAN or hardware FPS claim.':'Headless Edge, standard roster, quick practice, deployment. Stock expTest and fxAudit for fixed positions, levels, no AI or autoattack. Inspect actual PC and simulated mobile pointer input, HP, E charges, R possession and restoration. No Android, WAN or hardware FPS claim.',
  shots:[],checks:[],errors:[],passed:false};
fs.mkdirSync(dir,{recursive:true});console.log('evidence:',out);
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(dir,'session',f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
let browser,page,cdp;
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000});
const tap=l=>mobile?l.tap():l.click();
async function shot(id){
  const file=path.join(dir,id+'.png');
  const aim=await page.evaluate(()=>window.__TACTICALUI?.indicator()).catch(()=>null);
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
  const capability=await fetch(origin+'/api/capabilities').then(r=>r.json());assert.equal(capability.capability,fp.capability);
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(90000);
  report.external=[];report.localErrors=[];
  page.on('requestfailed',r=>{
    if(!r.url().startsWith(origin+'/')||r.failure()?.errorText==='net::ERR_ABORTED')return;
    report.localErrors.push({url:r.url().slice(0,220),error:r.failure()});
  });
  page.on('pageerror',e=>{if(report.errors.length<8){console.log('ERROR:',String(e.stack||e).slice(0,450));report.errors.push(String(e.stack||e).slice(0,460))}});
  page.on('console',m=>{if(m.type()==='error'&&((m.text().includes('/api/status')&&m.text().includes('CORS'))||(!m.location().url.startsWith(origin+'/')&&m.location().url.endsWith('/api/status')&&m.text().includes('net::ERR_FAILED')))){report.external.push({url:m.location().url,error:m.text()});return;}if(m.type()==='error'&&report.errors.length<4){console.log('console:',m.text().slice(0,340));report.errors.push(m.text().slice(0,340));}});
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'duke234-test'}));localStorage.setItem('ark-map-art184','laterano216');});
  const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:90000});
  report.servedSHA256=await bytes;assert.equal(report.servedSHA256,fp.runtimeSHA256);
  if(bp){
    const themes=['champion','industrial','sanctum','prts'];
    const theme=t=>page.evaluate(t=>window.__UI20.set(t),t);
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first();
    for(const t of themes){
      await theme(t);await tap(card);await page.waitForTimeout(300);await shot('roster-'+t);
    }
    async function draft(){
      await tap(page.locator('#startBtn'));
      await page.waitForFunction(()=>window.__DRAFT149S?.visible());
      await page.evaluate(()=>window.__DRAFT149S.openLocal({turnMs:300000}));
      for(let turn=0;turn<3;turn++){
        await page.waitForFunction(()=>window.__DRAFT149S.state().turn?.seatId==='local23');
        const pick=await page.evaluate(()=>window.__DRAFT149S.state().available.find(k=>k!=='duke234'));
        await tap(page.locator('#draftGrid149s [data-draft-hero149s="'+pick+'"]').first());
        await tap(page.locator('#draftSubmit149s'));
      }
      await page.waitForFunction(()=>window.__DRAFT149S.state()?.phase==='pick',null,{timeout:120000});
    }
    await draft();
    for(let retry=0;!(await page.evaluate(()=>window.__DRAFT149S.state().available.includes('duke234')));retry++){
      assert(retry<3,'AI banned Duke in four drafts');
      await page.evaluate(()=>window.__DRAFT149S.cancel());await draft();
    }
    for(const t of themes){
      await theme(t);
      await tap(page.locator('#draftGrid149s [data-draft-hero149s="duke234"]').first());
      await wait(()=>document.querySelector('#draftE2Background149v')?.dataset.hero==='duke234'&&__DRAFT149S.preview().hero==='duke234');
      await page.waitForTimeout(420);
      const entry=await page.evaluate(()=>{
        const art=document.querySelector('#draftE2Background149v');return {preview:__DRAFT149S.preview(),bounds:art.getBoundingClientRect().toJSON(),src:art.getAttribute('src'),width:art.naturalWidth,height:art.naturalHeight};
      });
      report.checks.push({theme:t,...entry});console.log(t,entry.preview,entry.bounds);await shot('bp-'+t);
      assert(entry.preview.active && !entry.preview.error && entry.width>0 && entry.height>0 && entry.bounds.width>50);
    }
    await tap(page.locator('#draftSubmit149s'));
    for(const t of themes){
      await theme(t);await page.waitForTimeout(280);await shot('seat-'+t);
    }
    await page.evaluate(()=>window.__DRAFT149S.cancel());
    await tap(card);await tap(page.locator('#draftQuick149s'));
    await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
    for(const t of themes){
      await theme(t);await page.waitForTimeout(300);await shot('deploy-'+t);
    }
    await page.locator('#matchDeployment').waitFor({state:'hidden'});
    await page.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
    for(const t of themes){
      await theme(t);await page.waitForTimeout(350);await shot('game-'+t);
      const fill=await page.locator('#dockMpFill').evaluate(el=>getComputedStyle(el).background);
      report.checks.push({theme:t,fill});assert.match(fill,/rgb\(220, 32, 74\)/);
    }
    assert.deepEqual(report.localErrors,[]);assert.deepEqual(report.errors,[]);report.passed=true;
    return;
  }
  await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first());
  await shot('roster');
  await tap(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
  await page.waitForTimeout(610);await shot('deployment');
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
  console.log('deployed',device);
  if(mobile)cdp=await page.context().newCDPSession(page);
  const button=i=>page.locator('#mobileSkill'+i);
  const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
  const center=async i=>{const r=await button(i).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
  await shot('opening');
  if(mobile)await button(0).tap();else await page.keyboard.press('Control+q');
  await wait(()=>window.__TACTICALUI.state().skills[0].level===1);
  report.setup=await page.evaluate(()=>{
    const api=window.__V23.test,m=api.match(),p=m.players.find(u=>u.id==='local23');
    const foes=m.players.filter(u=>u.team!==p.team),q=foes.find(u=>!['talulah','theresis','skadi','kaltsit','swire2','mon3tr','surtr','saria','mudrock'].includes(u.hero))||foes[0];
    m.wave=999999;m.ai=()=>{};m.attack=()=>false;m.t=40;
    for(const u of m.players){
      Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0]});
      m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
    }
    window.__FX30.moveCaster(0,0);
    Object.assign(q,{x:10,z:0});
    for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<26)u.cd=999;
    const log=[],emit=m.emit;
    m.emit=function(e,...args){
      if(e.type==='duke234'||e.type==='hit')log.push({t:this.t,...JSON.parse(JSON.stringify(e))});
      return emit.call(this,e,...args);
    };
    window.testCourt={p,q,m,log};api.sync();
    return {actor:p.hero,target:q.hero,nearby:m.snapshot(p.team).units.filter(u=>u.alive&&Math.hypot(u.x,u.z)<22).map(u=>[u.id,u.kind,u.x,u.z])};
  });
  console.log(report.setup);
  await page.waitForTimeout(500);
  const act=async i=>mobile?button(i).tap():page.keyboard.press(['q','e','r'][i]);
  const aim=async(i,id,end='release')=>{
    if(mobile)await touch('touchStart',await center(i));
    else{
      const pt=await page.evaluate(()=>{const q=testCourt.q;return __COMBAT_POLISH200.screenPoint(q.x,q.z)});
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
      const {m,p,q,log}=testCourt;
      const fill=document.getElementById('dockMpFill'),style=getComputedStyle(fill),geom=fill.getBoundingClientRect();
      return {fill:{width:geom.width,height:geom.height,color:style.background,display:style.display,vis:style.visibility},name,t:m.t,x:p.x,z:p.z,qhp:q.hp,hero:p.hero,charges:p.court234.charges,hp:p.hp,mp:p.mp,events:log.map(e=>[e.type,e.action,e.from,e.to,e.n]),ui:__TACTICALUI.state(),mpText:document.querySelector('#dockMp')?.textContent};
    },name);report.checks.push(row);console.log(name,row.hero,row.qhp,row.charges,row.mp,row.events.length);return row;
  };
  const start=await state('start'); assert.equal(start.hero,'duke234');console.log(start.fill);
  assert.match(start.fill.color,/rgb\(220, 32, 74\)/);
  assert(start.fill.height>0&&start.fill.width>0);
  await aim(0,'cancel','cancel');assert.equal((await state('cancel')).mp,start.mp);
  await aim(0,'q');await wait(()=>testCourt.q.hp<testCourt.q.maxHp);
  const one=await state('q');assert(one.qhp<start.qhp);
  await shot('q-effect');
  await page.evaluate(()=>{const {m,p,q}=testCourt;q.x=90;q.z=90;__V23.test.sync()});
  await act(1);await wait(()=>testCourt.p.court234.charges===1);await page.waitForTimeout(350);
  await act(1);await wait(()=>testCourt.p.court234.charges===0);
  await state('e');await shot('e-cooldown');
  await page.evaluate(()=>{const {m,p,q}=testCourt;m.bloodCourt234.zones=[];for(const pet of m.bloodCourt234.pets)pet.alive=false;p.mp=100;q.x=9;q.z=0;q.hp=2;__V23.test.sync()});
  await wait(()=>document.documentElement.classList.contains('dukeReady234'));
  await aim(2,'r');
  await wait(()=>testCourt.p.court234.body);
  await page.waitForTimeout(350);
  const two=await state('possess');assert.equal(two.hero,report.setup.target);
  assert.doesNotMatch(two.fill.color,/rgb\(220, 32, 74\)/);
  assert(await page.locator('#bodyTime234').isVisible());await shot('possess');
  await wait(()=>!testCourt.p.court234.body);
  await page.waitForTimeout(350);
  const three=await state('restore');assert.equal(three.hero,'duke234');
  assert.match(three.fill.color,/rgb\(220, 32, 74\)/);
  assert(await page.locator('#bodyTime234').isHidden());
  await shot('restore');assert.deepEqual(report.localErrors,[]);assert.deepEqual(report.errors,[]);report.passed=true;
}
run().catch(async e=>{
  report.failure=String(e.stack||e);console.error(e);
  if(page)await page.evaluate(()=>{const f=window.testCourt;return {ui:window.__TACTICALUI?.state()?.skills,events:f?.log.slice(-8),pos:[f?.p.x,f?.p.z,f?.q.x,f?.q.z]}}).then(s=>{report.diagnostic=s;console.log(s)}).catch(()=>{});
  if(page)await shot('fail').catch(()=>{});process.exitCode=1;
}).finally(async()=>{
  await browser?.close();child.kill();
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));
  console.log('passed:',report.passed,out);
});
