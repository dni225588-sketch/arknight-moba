'use strict';
// node tools/combat255/test-gladiia-browser.cjs <gameDir> [mobile]
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process');
const assert=require('node:assert/strict'),W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const game=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(game,f),'utf8');
const name=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1],src=read(name),runtimeSHA256=W.sha(src);
const dir=path.resolve(__dirname,'../../reports/combat255/gladiia',runtimeSHA256.slice(0,12),Date.now().toString());
fs.mkdirSync(dir,{recursive:true});
const mobile=process.argv[3]==='mobile';
const report={task:'COMBAT255-04',device:mobile?'mobile-simulated':'pc',runtimeSHA256,coreSHA256:W.sha(read('lan-core.cjs')),harnessSHA256:W.fileHash(__filename),
  method:'Headless Edge via game252, normal selection and quick practice. Paired test positions and levels, no AI. CDP references for projection and UI inspection. In-game control23 applies silence. '+(mobile?'Simulated touch.':'PC keyboard and mouse.'),
  errors:[],shots:[],passed:false};
let host,browser,page,frame;
async function shot(key) {
  const file=path.join(dir,key+'.png');
  await page.screenshot({path:file});report.shots.push({key,file,sha256:W.fileHash(file)});
}
async function main(){
  const server=net.createServer();
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const port=server.address().port;
  await new Promise(ok=>server.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
  host=cp.spawn(process.execPath,['lan-server.cjs','--port',String(port)],{env,cwd:game,windowsHide:true,stdio:'ignore'});
  for(let i=0;i<150;i++){assert.equal(host.exitCode,null);if(await fetch(base+'/api/status').then(x=>x.ok).catch(()=>false))break;await new Promise(ok=>setTimeout(ok,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--no-first-run']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(60000);page.on('pageerror',e=>report.errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
  const url=base+'/'+name, served=page.waitForResponse(r=>r.url()===url&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(base+'/moba_single.html?expTest=1'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
  report.servedSHA256=await served;assert.equal(report.servedSHA256,runtimeSHA256);
  const wrap=await page.waitForSelector('#game252'),f=frame=await wrap.contentFrame();
  await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__V23.test?.match&&window.__SCHEME21);
  await f.evaluate(()=>window.__SCHEME21.set('ark'));
  const marker="const s=local23.snapshot('A');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++";
  assert.equal(src.split(marker).length,2);
  const where=src.slice(0,src.indexOf(marker)).split('\n'),cdp=await page.context().newCDPSession(page);
  await cdp.send('Debugger.enable');
  const condition='(window.hook254??={m:local23,lan:LAN,sync:syncLocal23,project:worldToScreen,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()},read(){return {aim:tacticalAimSnapshot,hero:hero.key,hint:tacticalUI?.hint?.textContent,toast:tacticalUI?.toast?.textContent,width:indicatorSkill(0).width,ui:__TACTICALUI.state(),events:local23.events.filter(e=>e.type==="gladiia171"&&e.from===LAN.id)}}},false)';
  const bp=await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,condition});
  assert(bp.locations.length);
  const act=l=>mobile?l.tap():l.click();
  await act(f.locator('.heroCard[data-search234*="gladiia"]').first());
  await act(f.locator('#draftQuick149s'));
  await f.locator('#matchDeployment .deployCard.mine[data-hero="gladiia"]').waitFor({state:'visible'});
  await f.locator('#matchDeployment').waitFor({state:'hidden'});
  await f.waitForFunction(()=>window.hook254?.lan.me?.hero==='gladiia'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
  await cdp.send('Debugger.disable');await cdp.detach();
  const offset=await wrap.boundingBox();
  report.talent=await f.evaluate(()=>hook254.m.c.heroes.gladiia.mechanics171.talents.survival);
  assert.equal(report.talent.perLevelDamageBonus,.07);
  assert.equal(report.talent.maxBonus,.35);
  report.setup=await f.evaluate(()=>{
    const api=window.hook254,m=api.m;
    m.wave=999999;m.ai=()=>{};m.t=40;
    const p=api.p=m.players.find(u=>u.id===api.lan.id),u=api.u=m.players.find(u=>u.team!==p.team&&
      !['surtr','ascln','skadi','crownslayer','mudrock','hellagur','duke234','theresis'].includes(u.hero))||m.players.find(u=>u.team!==p.team);
    for(const v of m.players){
      Object.assign(v,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,path:null,dest:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0],points:0});
      m.stats(v);Object.assign(v,{hp:v.maxHp,mp:v.maxMp});
    }
    u.level=13;m.stats(u);u.hp=u.maxHp;
    api.place=()=>{
      Object.assign(p,{x:-6,z:0,cd:999,target:null});
      Object.assign(u,{x:3,z:1.95,cd:999,target:null,hp:u.maxHp});
      api.focus(p.x,p.z);api.sync();
      return {p:[p.x,p.z],u:[u.x,u.z],name:u.hero};
    };
    return api.place();
  });
  const touch=mobile?await page.context().newCDPSession(page):null;
  const down=async i=>{
    const r=await f.locator('#mobileSkill'+i).boundingBox();assert(r);
    const src={x:r.x+r.width/2,y:r.y+r.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[src]});
    await f.waitForFunction(i=>window.__TACTICALUI.indicator()?.slot===i,i,{timeout:5000});
    await page.waitForTimeout(130);
    return f.evaluate(()=>hook254.read());
  };
  const release=key=>mobile?touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.keyboard.press(key);
  const aim=async(x,z,key)=>{
    const pos=await f.evaluate(([x,z])=>hook254.project(x,0,z),[x,z]);
    await page.mouse.move(offset.x+pos.x,offset.y+pos.y);
    await page.waitForTimeout(120);
    if(key)await page.keyboard.press(key);
    await page.waitForTimeout(230);
    return f.evaluate(()=>hook254.read());
  };
  await page.waitForTimeout(700);
  report.q=mobile?await down(0):await aim(0,0,'q');
  assert.equal(report.q.aim?.slot,0);assert.equal(report.q.width,4.4);assert(report.q.aim.targets>0);
  await shot('q');
  await release('q');
  await f.waitForFunction(()=>hook254.read().events.some(e=>e.stage==='qHit'&&e.to===hook254.u.id),null,{timeout:4000});
  await page.waitForTimeout(600);
  report.qHit=await f.evaluate(()=>hook254.read());
  await f.evaluate(()=>hook254.place());await page.waitForTimeout(370);
  if(!mobile){
    report.rEmpty=await aim(-10,-7,'r');
    assert.equal(report.rEmpty.aim?.slot,2);assert.match(report.rEmpty.hint,/不能选防御塔或核心/);
    await shot('r-empty');
  }
  report.rLock=mobile?await down(2):await aim(3,1.95);
  assert.equal(report.rLock.aim.radius,6);assert.match(report.rLock.hint,/锁定目标当前位置/);
  await shot('r-lock');
  await release('r');
  await f.waitForFunction(()=>hook254.p.gladiiaState171.r?.phase==='channel',null,{timeout:4000});
  await page.waitForTimeout(450);await shot('r-start');
  await f.evaluate(()=>{hook254.m.control23(hook254.p,'silence23',.75);hook254.sync()});
  await page.waitForTimeout(120);
  report.cancel=await f.evaluate(()=>hook254.read());
  assert.match(report.cancel.toast,/碎漩狂舞中断 · 沉默/);
  assert(report.cancel.events.some(e=>e.stage==='rCancel'&&e.cause254==='沉默'));
  await shot('r-cancel');
  assert.deepEqual(report.errors,[]);report.passed=true;
}
main().catch(async err=>{
  console.error(err);process.exitCode=1;report.failure=err.message;
  if(frame)report.current=await frame.evaluate(()=>window.hook254?.read()).catch(()=>null);
  if(page)await shot('error').catch(()=>{});
}).finally(async()=>{
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(dir,report.passed);await browser?.close();host?.kill();
});

