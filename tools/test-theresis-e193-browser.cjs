'use strict';
// Background browser diagnostic of installed E; only injects an eval test hook.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process'),os=require('node:os'),net=require('node:net'),{chromium}=require('./browser-dependencies.cjs'),U=require('./jian186-patch-utils.cjs'),E193=require('../art-source/theresis193/e-shield.js');
const root=path.resolve(__dirname,'..'),arg=n=>process.argv.find(s=>s.startsWith('--'+n+'='))?.slice(n.length+3),game=path.resolve(arg('game')||path.join(root,'game')),out=path.resolve(arg('out')||path.join(root,process.argv.includes('--candidate')?'reports/theresis-e193-candidate-browser':'reports/theresis-e193-new-browser')),port=Number(arg('port')||8937),url='http://127.0.0.1:'+port,expected=arg('expected-sha');
const candidate=process.argv.includes('--candidate');assert(!(candidate&&process.argv.includes('--installed')),'Choose candidate or installed');
assert(Number.isInteger(port)&&port>0&&port<65536,'Valid QA port required');
if(expected)assert(/^[a-f0-9]{64}$/.test(expected),'Invalid --expected-sha');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),runtime=U.linkedRuntime(fs.readFileSync(path.join(game,'moba_single.html'),'utf8')),runtimeSHA=sha(fs.readFileSync(path.join(game,'assets',runtime))),watched=['moba_single.html','lan-core.cjs','lan-config.json','lan-server.cjs','assets-manifest.json','assets/'+runtime],hashes=()=>Object.fromEntries(watched.map(f=>[f,sha(fs.readFileSync(path.join(game,f)))])),before=hashes();
if(expected)assert.equal(runtimeSHA,expected,'Installed runtime does not match final stage SHA');
fs.mkdirSync(out,{recursive:true});
let child,browser,page;
const report={passed:false,game,runtime,runtimeSHA,runtimeSHA256:runtimeSHA,expectedRuntimeSHA256:expected||null,headless:true,foregroundUsed:false,hardwareFPSBenchmark:false,patchBeforeTest:candidate,candidate,installed:!candidate,before,errors:[],consoleErrors:[],missing:[],runs:[],checks:[]},good=(name,data={})=>{report.checks.push({name,passed:true,...data});console.log('PASS '+name);},E=s=>page.evaluate(s=>__TE193_EVAL(s),s),near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`),delay=ms=>new Promise(r=>setTimeout(r,ms));

async function assertPortFree(){
  // Reject any listener, even a non-HTTP service. Never reuse or kill it.
  const occupied=await new Promise((resolve,reject)=>{const socket=net.connect({host:'127.0.0.1',port});socket.setTimeout(600);socket.once('connect',()=>{socket.destroy();resolve(true);});socket.once('error',error=>{socket.destroy();if(error.code==='ECONNREFUSED')resolve(false);else reject(error);});socket.once('timeout',()=>{socket.destroy();reject(Error('QA port probe timed out'));});});
  assert(!occupied,'QA port in use; do not reuse unrelated host');
}
async function sync(){await E(`(()=>{syncLocal23('tick');updateEntities23();const old=gameSpeed;gameSpeed=0;LAN.lastRx=performance.now();lanFrame(0,performance.now());gameSpeed=old;return true;})()`);await page.clock.runFor(100);}
async function prepareNativeSnapshot(){
  // Use the shipped lazy loader. Flags or manually assigned models cannot
  // substitute for its promise settling, especially before a frozen RAF.
  await E(`window.__MOBILE_BOOT177?.status().mobile?window.__MOBILE_BOOT177.test.prepareSnapshot(local23.snapshot('A')):Promise.resolve()`);
}
async function read(){return E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id),snap=local23.snapshot(),u=snap.units.find(u=>u.id===LAN.id),v=[...LAN.views.values()].find(v=>v.net?.id===LAN.id);return{time:local23.t,level:p.level,clientLevel:champ.level,snapshotLevel:LAN.me?.level,maxHp:p.maxHp,clientMaxHp:stats.maxHp,hp:p.hp,clientHp:champHp,rank:p.skillLv[1],rawOrdinaryShield:p.shield||0,shield:p.theresis?.shield||null,snapshot:u.shield,client:LAN.me?.shield,clientRank:skillLv[1],snapshotRank:LAN.me?.skillLv?.[1],shieldHp,description:LAN_SKILLS.theresis[1],hud:document.getElementById('theresisState2026')?.textContent,debug:__THERESIS_CLIENT.state(),barActor:!!v,lanActive:LAN.active,skeletonReady:!!battle?.skeleton?.data&&!!build?.skeleton?.data,mobileBoot:window.__MOBILE_BOOT177?.status()};})()`);}
function assertSynced(state){
  assert(state.lanActive&&state.skeletonReady,'Native match and hero skeletons must be ready');
  assert.equal(state.level,18);assert.equal(state.clientLevel,state.level,'Client hero level is stale');assert.equal(state.snapshotLevel,state.level);
  near(state.clientMaxHp,state.maxHp);near(state.clientHp,state.hp);
}

async function boot(mobile){
  const label=mobile?'mobile':'pc',context=await browser.newContext(mobile?{viewport:{width:740,height:360},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; OPPO PKD110) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36'}:{viewport:{width:1280,height:720}});
  await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));localStorage.setItem('ark-theresis-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'e193-diagnostic'}));});
  page=await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))report.missing.push(r.url());});
  await page.route('**/assets/runtime-05-*.js',async route=>{const raw=await(await route.fetch()).body();assert.equal(sha(raw),runtimeSHA);const source=candidate?E193.patchRuntime(raw.toString()):raw.toString();assert(source.includes(E193.NEW_RULE)&&source.includes(E193.NEW_HUD),'Installed new growth curve missing');report.testedRuntimeSHA256=sha(source);const anchor='\ninitClient23();';assert.equal(source.split(anchor).length,2);await route.fulfill({body:source.replace(anchor,'\nwindow.__TE193_EVAL=s=>eval(s);\n'+anchor),contentType:'text/javascript'});});
  await page.goto(url+'/?hero=theresis&mobile='+(mobile?'1':'0')+'&expTest=1&qa149e=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&window.__TE193_EVAL&&window.__THERESIS_CLIENT&&__V23.test.match(),null,{timeout:120000});
  if(await page.locator('#matchDeployment').isVisible()){await page.evaluate(()=>document.getElementById('retreatQA149e').hidden=false);await page.locator('#retreatQA149e select').selectOption('theresis');await page.getByRole('button',{name:'准备撤退验收',exact:true}).click();}
  await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:20000});await page.waitForFunction(()=>!window.__LOAD_UI?.blocking);await page.mouse.click(20,20);
  await page.waitForFunction(()=>window.__TE193_EVAL('LAN.active&&!!LAN.me&&!!local23'),null,{timeout:60000});
  await prepareNativeSnapshot();
  await page.waitForFunction(()=>window.__TE193_EVAL(`(()=>{const s=__THERESIS_CLIENT.state();return LAN.active&&!!LAN.me&&!!local23&&!!battle?.skeleton?.data&&!!build?.skeleton?.data&&s.loaded&&!s.preparing.waiting&&!s.preparing.deployment&&s.units>0;})()`),null,{timeout:60000});
  const device=await E(`(()=>{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()`);
  assert(!/SwiftShader|llvmpipe|Software Rasterizer/i.test(device),'Actual GPU required');
  report.runs.push({label,device,mobileBootBeforeFreeze:await E('window.__MOBILE_BOOT177?.status()')});
  const run=report.runs.at(-1),clock=new Date();await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  await E(`(()=>{const m=local23;m.ai=()=>{};m.wave=1e8;m.visible=()=>true;m.t=Math.max(20,m.t);for(const u of m.units){if(u.id!==LAN.id){u.x=-60;u.z=60;u.target=null;u.cd=999;}if(u.kind!=='hero'){u.alive=false;u.respawn=Infinity;}}const p=m.players.find(u=>u.id===LAN.id);p.x=p.z=0;p.alive=true;p.level=18;p.skillLv=[0,0,0];p.points=18;p.skillCd=[0,0,0];p.items=[];p.buffs={};p.theresis=null;p.target=null;p.input={x:0,z:0};p.cd=999;p.stun=0;m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;__PRESENTATION.test.freeze(true);document.getElementById('retreatQA149e').hidden=true;__ARKDBG.teleport(0,0);__ARKDBG.zoom(2.2);gameSpeed=0;return true;})()`);
  await prepareNativeSnapshot();await sync();
  let synced=false;for(let n=0;n<100;n++){await sync();const state=await read();if(state.lanActive&&state.skeletonReady&&state.clientLevel===18&&state.snapshotLevel===18&&state.clientMaxHp===state.maxHp){synced=true;break;}await page.waitForTimeout(50);}
  assert(synced,'Native fixture snapshot did not reach client level, stats and skeletons');assertSynced(await read());
  let initial;
  for(let i=0;i<5;i++){
    assert(await E('canLearn(1)'));assert(await E('learnSkill(1)'));
    for(let wait=0;wait<80;wait++){await sync();if(await E('skillLv[1]')===i+1)break;await page.waitForTimeout(50);}assert.equal(await E('skillLv[1]'),i+1);
    if(i===0){
      assert(await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);beginAim(1);return !!p.theresis.shield;})()`));await sync();await page.waitForTimeout(250);await sync();initial=await read();assertSynced(initial);
      near(initial.shield.value,initial.maxHp*.30);near(initial.client,initial.shield.value);near(initial.shieldHp,initial.shield.value);assert(initial.description.includes('30%最大生命护盾'));
      await page.screenshot({path:path.join(out,label+'-e1-shield.png')});good(label+' E1 actual learn and beginAim give 30 percent maximum HP in shield, snapshot and HUD',{maxHp:initial.maxHp,shield:initial.shield.value});
    }
  }
  assert.equal(await E('canLearn(1)'),false);await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);p.skillCd[1]=0;})()`);await sync();good(label+' actual client learn command reaches E5 without bypassing learn rules');
  assert(await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);beginAim(1);return !!p.theresis.shield;})()`));await sync();await page.waitForTimeout(300);await sync();
  const start=await read();assertSynced(start);near(start.shield.value,start.maxHp*.5);near(start.snapshot,start.shield.value);near(start.client,start.shield.value);near(start.shieldHp,start.shield.value);near(start.debug.display.shield.value,start.shield.value);assert(start.description.includes('50%最大生命护盾'));assert(start.hud.includes(String(Math.ceil(start.shield.value))));
  const file=path.join(out,label+'-e5-shield.png');await page.screenshot({path:file});Object.assign(run,{initial,start,screen:file});good(label+' E5 actual beginAim input gives 50 percent shield in rules, snapshot, LAN.me, shieldHp and HUD',{maxHp:start.maxHp,shield:start.shield.value,ordinaryShield:start.rawOrdinaryShield,hud:start.hud});
  await E(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id),u=m.players.find(u=>u.team!==p.team);u.items=[];u.theresis=null;m.damage(u,p,200,false,true,0,true);})()`);await sync();
  const damaged=await read();assertSynced(damaged);near(damaged.hp,start.hp);near(damaged.shield.value,start.shield.value-200);near(damaged.client,damaged.shield.value);near(damaged.shieldHp,damaged.shield.value);near(damaged.debug.display.shield.value,damaged.shield.value);run.afterHit=damaged;good(label+' actual incoming true damage reduces dedicated shield and live client HUD without HP loss');
  await context.close();
}

(async()=>{
  try{os.setPriority(0,os.constants.priority.PRIORITY_BELOW_NORMAL);}catch{}
  await assertPortFree();
  child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port),'--managed-host'],{cwd:game,windowsHide:true,env:{...process.env,ARK_OPEN_BROWSER:'0',ARK_BALANCE_SETTINGS_DIR:path.join(out,'settings'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays'),ARK_LAN_LOG:path.join(out,'server.log')},stdio:'ignore'});
  let ready=false;for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error('Owned host stopped '+child.exitCode);try{if((await fetch(url+'/api/status',{signal:AbortSignal.timeout(600)})).ok){ready=true;break;}}catch{}await delay(100);}assert(ready,'Owned host startup timeout');
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--mute-audio','--num-raster-threads=1','--disable-features=CalculateNativeWinOcclusion','--renderer-process-limit=1','--no-first-run','--disable-component-update','--disable-sync']});
  await boot(false);await boot(true);assert.deepEqual(report.errors,[]);assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.missing,[]);report.passed=true;
})().catch(async error=>{report.error=error.stack;process.exitCode=1;if(page)try{await page.screenshot({path:path.join(out,'failure.png')});report.failure=await read();}catch{}}).finally(async()=>{
  if(browser)await browser.close();if(child&&child.exitCode===null)child.kill();report.hashes=hashes();report.sourceUnchanged=JSON.stringify(report.hashes)===JSON.stringify(before);if(!report.sourceUnchanged){report.passed=false;process.exitCode=1;}
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,out,error:report.error}));
});
