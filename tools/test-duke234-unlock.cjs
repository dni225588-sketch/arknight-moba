'use strict';
// BOSS-234-12. Real matches; accelerate structure damage through the normal
// damage method. No grant routine, result, end event or save is injected.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs'),{load}=require('../art-source/duke234/trial-test.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^b[1-9]\d*$/.test(tag));
const {game,meta,fp,runtime,cfg}=load(path.join(root,'.local/duke234',tag+'.json'));
const out=path.join(root,'reports/duke234/unlock-'+tag,String(Date.now()));
fs.mkdirSync(out,{recursive:true});
const report={task:'BOSS-234-12',passed:false,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,testSHA256:W.fileHash(__filename),
  scope:'Fresh local LAN server, dual engine matches and headless Edge. Trial outcomes accelerated by structure damage. No real cloud or Android device.',shots:[],errors:[]};
const key='ark-duke234-trial-v1',ther='ark-theresis-trial-v1',duke='duke234';
let browser,page,host,origin;
async function launch(){
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.setDefaultTimeout(55000);
  page.on('pageerror',e=>{if(report.errors.length<10)report.errors.push(String(e.stack||e).slice(0,450));});
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
}
async function shot(label){
  const dest=path.join(out,label+'.png');
  await page.screenshot({path:dest,timeout:30000});
  report.shots.push({path:path.relative(root,dest).replaceAll('\\','/'),sha256:W.fileHash(dest)});
}
const get=async k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
async function visit(suffix=''){
  await page.goto(origin+'/moba_single.html'+suffix,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
}
const state=()=>page.evaluate(()=>window.__DUKE_TRIAL234.state());
const card=()=>page.locator('#select .heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first();
async function showCard(enabled){
  await card().scrollIntoViewIfNeeded();
  assert.equal(await card().getAttribute('aria-disabled'),String(!enabled));
  assert.equal(await card().locator('[data-duke-lock]').textContent(),enabled?'已解锁':'通关试炼解锁');
  await shot(enabled?'unlocked':'locked');
  // Disabled role cards deliberately reject human selection.
  await card().click({force:true});
  const v=await page.evaluate(()=>({hero:document.querySelector('#select .heroCard[aria-pressed=true] .hcName')?.textContent,available:window.__DUKE_TRIAL234.unlocked(),cfg:window.__EXPANSION.config().dukeTrialUnlocked}));
  assert.equal(v.available,enabled);assert.equal(v.cfg,enabled);assert.equal(v.hero==='血魔大君',enabled);
  return v;
}
async function browserSuite(){
  report.edge={};
  await launch();
  const served=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  await visit();
  assert.equal(await served,fp.runtimeSHA256);
  report.edge.locked=await showCard(false);
  await visit('?hero=duke234&draft149s=skip');
  assert.notEqual(await page.evaluate(()=>document.querySelector('#select .heroCard[aria-pressed=true] .hcName')?.textContent),'血魔大君');
  assert.equal(await get(key),null);
  report.edge.directUrlBlocked=true;
  // The normal trial intentionally disables all debug commands. Provide the
  // test harness with a read-only handle in the isolated page, without
  // changing the match, damage, outcome, UI, debug or persistence code.
  const endpoint='**/assets/'+meta.runtime;
  const marker='let local23=null,acc23=0,initializing23=false;';
  assert.equal(runtime.split(marker).length,2);
  const instrumented=runtime.replace(marker,marker+'Object.defineProperty(window,"__fixtureMatch",{get:()=>local23});');
  report.edge.fixtureRuntimeSHA256=W.sha(instrumented);
  await page.route(endpoint,route=>route.fulfill({status:200,contentType:'application/javascript',body:instrumented}));
  const trial='?map=prts-duel149h&mapArt184=sanguine231&hero=ulpian&dukeTrial234=1&draft149s=skip';
  for(const scenario of ['exit','loss','victory']){
    console.log('trial',scenario);
    await visit(trial);
    await page.waitForFunction(()=>window.__DUKE_TRIAL234.state().phase==='playing'&&!!window.__fixtureMatch);
    const before=await state();
    assert.equal(await get(key),null);
    if(scenario==='exit'){
      await visit();
      assert.equal(await get(key),null);
      report.edge.exit={matchId:before.matchId,unlocked:false};
      continue;
    }
    const result=await page.evaluate(win=>{
      const m=window.__fixtureMatch,source=m.players[win?0:1],team=win?'E':'A';
      for(const kind of ['tower','base'])for(const u of m.units.filter(u=>u.team===team&&u.kind===kind))m.damage(source,u,1e8,true,true);
      return {winner:m.result,completion:m.dukeCompletion234||null,base:m.units.find(u=>u.id==='base'+team).hp};
    },scenario==='victory');
    assert.equal(result.base,0);
    assert.equal(result.winner,scenario==='victory'?'A':'E');
    report.edge[scenario]=result;
    if(scenario==='loss'){
      await page.waitForFunction(()=>window.__DUKE_TRIAL234.state().phase==='ended');
      assert.equal(result.completion,null);assert.equal(await get(key),null);
    }else{
      assert.equal(result.completion.matchId,before.matchId);
      await page.waitForFunction(()=>window.__DUKE_TRIAL234.unlocked(),null,{timeout:5000});
      const save=await get(key);assert.equal(save.matchId,before.matchId);assert.equal(save.version,1);assert.equal(save.unlocked,true);
      assert.equal(await get(ther),null);
    }
  }
  await page.unroute(endpoint);
  await visit();
  report.edge.reloaded=await showCard(true);
  // Reopen Edge with only the isolated test context's saved localStorage.
  const storageState=await page.context().storageState();
  await browser.close();
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:{width:1440,height:900},storageState});
  await visit('?hero=duke234&draft149s=skip');
  await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot?.units.some(u=>u.id==='local23'&&u.hero==='duke234')&&window.__DUKE_TRIAL234.unlocked());
  report.edge.reopened=await get(key);assert.equal(report.edge.reopened.matchId,report.edge.victory.completion.matchId);
  assert.equal(await get(ther),null);
  assert.deepEqual(report.errors,[]);
}
async function main(){
  const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
  const port=probe.address().port;await new Promise(ok=>probe.close(ok));
  origin='http://127.0.0.1:'+port;
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(out,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(out,k);
  host=spawn(process.execPath,['lan-server.cjs','--port',String(port)],{env,cwd:game,windowsHide:true,stdio:'ignore'});
  for(let i=0;i<120;i++){
    assert.equal(host.exitCode,null);
    if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))break;
    assert(i<119);await new Promise(r=>setTimeout(r,180));
  }
  engines();await httpSuite();await browserSuite();
  report.passed=true;
}
main().catch(async e=>{
  report.errors.push(String(e.stack));console.error(e);
  if(page&&!page.isClosed())await shot('failed').catch(()=>{});
  process.exitCode=1;
}).finally(async()=>{
  await browser?.close().catch(()=>{});host?.kill();
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(out,report.passed);
});

function engines(){
  const server=fs.readFileSync(path.join(game,'lan-server.cjs'),'utf8');
  assert.equal(W.sha(server),meta.roots['lan-server.cjs'].sha256);
  const body=require('./add-theresis.cjs').browserCoreRange(runtime);
  const embedded=runtime.slice(body.bodyStart,body.bodyEnd);
  assert.equal(W.sha(embedded),meta.embeddedCoreSHA256);
  const serverCore=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8');
  assert.equal(W.sha(serverCore),fp.coreSHA256);
  report.cores={};
  for(const [engine,code,src] of [['offline',embedded,runtime],['server',serverCore,server]]){
    const mod={exports:{}};
    new Function('module','require',code)(mod,require);
    const C=mod.exports,trial=C.DukeTrial234,old=C.TheresisTrial;
    const a={id:'local23',hero:duke,team:'A',bot:false},e={id:'enemy',hero:'ulpian',team:'E',bot:false};
    const match=(c,seats)=>new C.Match(c,seats.map(v=>({...v})),{fillAI:false});
    for(const c of [cfg,{...cfg,training176:true},{...cfg,hex206:{enabled:true}},{...cfg,theresisUnlocked:true}]){
      assert.throws(()=>match(c,[a,e]),/血魔大君/);
    }
    assert.throws(()=>match({...cfg,dukeTrialUnlocked:true},[{...a,hero:'theresis'},e]),/特雷西斯/);
    assert.throws(()=>match({...cfg,dukeTrialUnlocked:true},[{...a,bot:true},e]),/普通对局AI/);
    assert.equal(match(cfg,[{...a,dukeTrialUnlocked:true},e]).players[0].hero,duke);
    const trialSeats=[{...a,hero:'ulpian'},{...e,hero:duke,bot:true}];
    assert.throws(()=>match(trial.createConfig(cfg),[a,trialSeats[1]]),/血魔大君/);
    const therSeats=[a,{...e,hero:'theresis',bot:true}];
    assert.throws(()=>match(old.createTheresisTrialConfig({...cfg,theresisUnlocked:true}),therSeats),/血魔大君/);
    assert.equal(match(old.createTheresisTrialConfig({...cfg,dukeTrialUnlocked:true}),therSeats).players[0].hero,duke);
    function finish(target,win){
      target.tick(.01);
      const source=target.players[win?0:1],team=win?'E':'A';
      for(const kind of ['tower','base'])for(const u of target.units.filter(u=>u.team===team&&u.kind===kind))target.damage(source,u,1e8,true,true);
      assert.equal(target.result,win?'A':'E');
      return target.dukeCompletion234;
    }
    assert.equal(finish(match(trial.createConfig(cfg),trialSeats),false),undefined);
    const aborted=match(trial.createConfig(cfg),trialSeats);
    aborted.intent('local23',{type:'leave'});
    assert(aborted.dukeInvalid234);assert.equal(aborted.dukeCompletion234,undefined);
    const complete=finish(match(trial.createConfig(cfg),trialSeats),true);
    assert.equal(complete.source,'baseDeath');
    // Run the actual draft from each frozen bundle, including the per-seat
    // gate, so another player's unlock cannot qualify this seat.
    const ai=src.lastIndexOf('const AI_POOL167='),squads=src.lastIndexOf('const SQUADS166='),draft=src.indexOf('const createDraft149s=');
    const codeDraft=src.slice(ai,src.indexOf('})();',ai)+5)+'\n'+src.slice(squads,ai>squads?ai:draft)+src.slice(draft,src.indexOf('\n};',src.indexOf('return {snapshot,choose,confirm,tick,roster',draft))+3);
    const create=new Function('CORE23','require',codeDraft+'\nreturn createDraft149s;')(C,()=>C);
    const d=create({now:1000,heroes:cfg.heroes,seats:[{...a,hero:'chen'},{...e,dukeTrialUnlocked:true}],teamSize:1,fillAI:false});
    const ban=create({now:1000,heroes:cfg.heroes,seats:[{...a,hero:'chen'},e],teamSize:1,fillAI:false});
    assert(ban.snapshot().available.includes(duke));ban.choose(ban.snapshot().turn.seatId,duke,1100);
    assert(!ban.snapshot().available.includes(duke));
    for(let i=0;i<4;i++){
      const s=d.snapshot(),id=s.turn.seatId;
      let pick=s.available.find(k=>!['theresis',duke].includes(k));
      if(s.phase==='pick'){
        if(id===a.id){
          assert(!s.available.includes(duke));
          assert.throws(()=>d.choose(id,duke,1100+i),/血魔大君/);
        }else{
          assert(s.available.includes(duke));pick=duke;
        }
      }
      d.choose(id,pick,1100+i);
    }
    for(const id of [a.id,e.id])d.confirm(id,['flash','heal'],1200);
    const seats=d.roster();
    assert.equal(seats.find(q=>q.id===e.id).hero,duke);
    match(engine==='server'?cfg:{...cfg,dukeTrialUnlocked:true},seats);
    report.cores[engine]={complete,blocked:['normal','training','hex','other trial save','AI','other player BP'],ban:true,pick:true,loss:true,leave:true,independent:true};
  }
}
async function httpSuite(){
  async function api(action,data,token,deny=false){
    const res=await fetch(origin+'/api/'+action,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-ark-client-capabilities':meta.capability,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
    const json=await res.json();
    if(deny){
      assert(!res.ok,action+' should reject the locked seat');
      assert.match(JSON.stringify(json),/血魔大君/);return res.status;
    }
    assert(res.ok,action+' '+JSON.stringify(json).slice(0,400));return json;
  }
  report.lan=[];
  for(const bpEnabled of [false,true]){
    const fields={hero:duke,name:'对照',team:'A',mapId:'prts-duel149h',fillAI:false,bpEnabled,d41:true};
    const create=await api('create',{...fields,theresisTrialUnlocked:true},null,true);
    const host=await api('create',{...fields,dukeTrialUnlocked:true});
    const joinFields={hero:duke,team:'E',code:host.room.code,d41:true};
    const join=await api('join',joinFields,null,true);
    const guest=await api('join',{...joinFields,hero:'ulpian'});
    const ready=await api('ready',{hero:duke},guest.token,true);
    await api('ready',{hero:duke,dukeTrialUnlocked:true},guest.token);
    const revoke=await api('ready',{hero:duke,dukeTrialUnlocked:false},guest.token,true);
    await api('ready',{hero:'ulpian',dukeTrialUnlocked:false},guest.token);
    await api('ready',{hero:'chen',dukeTrialUnlocked:false},host.token);
    await api('leave',{},guest.token);
    await api('join',{...joinFields,dukeTrialUnlocked:true});
    report.lan.push({bpEnabled,denials:{create,join,ready,revoke},allowed:['create','ready','join']});
  }
}
