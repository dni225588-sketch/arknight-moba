'use strict';
// node tools/combat255/test-lee-browser.cjs <gameDir> [mobile]
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process');
const assert=require('node:assert/strict'),W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const game=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(game,f),'utf8');
const name=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1],src=read(name),runtimeSHA256=W.sha(src);
const dir=path.resolve(__dirname,'../../reports/combat255/lee',runtimeSHA256.slice(0,12),Date.now().toString());
fs.mkdirSync(dir,{recursive:true});
const mobile=process.argv[3]==='mobile';
const report={task:'COMBAT255-02',device:mobile?'mobile-simulated':'pc',runtimeSHA256,coreSHA256:W.sha(read('lan-core.cjs')),harnessSHA256:W.fileHash(__filename),
  method:'Headless Edge via game252, normal selection and quick practice. Use CDP for level setup, projection and inspection. Real Q/E inputs. '+(mobile?'Simulated touch.':'PC keyboard and mouse.'),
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
  const condition='(window.leeTest255??={m:local23,lan:LAN,sync:syncLocal23,project:worldToScreen,read(){return {aim:tacticalAimSnapshot,hero:hero.key,hp:LAN.me.maxHp,mana:skills.map(s=>s.mana),cd:[0,1,2].map(i=>skillCdBase(i)),cost:tacticalUI?.slots?.[0]?.cost?.textContent,ui:__TACTICALUI.state(),events:local23.events.filter(e=>e.type==="trio209"&&e.from===LAN.id).map(e=>e.action+"-"+e.mode)}}},false)';
  const bp=await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,condition});
  assert(bp.locations.length);
  const act=l=>mobile?l.tap():l.click();
  await act(f.locator('.heroCard').filter({has:f.locator('.hcName',{hasText:/^老鲤$/})}).first());
  await act(f.locator('#draftQuick149s'));
  await f.locator('#matchDeployment .deployCard.mine[data-hero="lee"]').waitFor({state:'visible'});
  await f.locator('#matchDeployment').waitFor({state:'hidden'});
  await f.waitForFunction(()=>window.leeTest255?.lan.me?.hero==='lee'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
  await cdp.send('Debugger.disable');await cdp.detach();
  const offset=await wrap.boundingBox();
  await page.waitForTimeout(550);
  const readUI=()=>f.evaluate(()=>leeTest255.read());
  report.spawn=await readUI();
  assert.equal(report.spawn.hp,1100);assert.deepEqual(report.spawn.cd,[10,16,120]);
  assert.equal(report.spawn.mana[0],50);
  const active=await f.evaluate(()=>{
    const a=leeTest255,m=a.m,p=a.p=m.players.find(u=>u.id===a.lan.id);
    m.ai=()=>{};m.wave=999999;
    Object.assign(p,{level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0],points:0});
    m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;a.sync();
    return a.project(p.x+5,0,p.z+3);
  });
  await f.waitForFunction(()=>leeTest255.read().ui.skills[0].level===5,null,{timeout:5000});
  await page.waitForTimeout(400);
  report.max=await readUI();assert.equal(report.max.hp,2630);
  assert.deepEqual(report.max.mana,[70,60,100]);assert.deepEqual(report.max.cd,[6,12,80]);
  if(!mobile)assert.equal(report.max.cost,'70');
  await shot('full');
  const touch=mobile?await page.context().newCDPSession(page):null;
  const aim=async i=>{
    if(mobile){
      const r=await f.locator('#mobileSkill'+i).boundingBox();assert(r);
      const pos={x:r.x+r.width/2,y:r.y+r.height/2};
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]});
      await page.waitForTimeout(130);
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pos.x+36,y:pos.y-20}]});
    }else{
      await page.mouse.move(offset.x+active.x,offset.y+active.y);
      await page.keyboard.press(['q','e','r'][i]);
    }
    await f.waitForFunction(i=>__TACTICALUI.indicator()?.slot===i,i,{timeout:4500});
    await page.waitForTimeout(200);return readUI();
  };
  const release=key=>mobile?touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.keyboard.press(key);
  report.q=await aim(0);await shot('q');await release('q');
  await f.waitForFunction(()=>leeTest255.p.skillCd[0]>0,null,{timeout:3500});
  report.qCast=await readUI();await page.waitForTimeout(500);
  report.e=await aim(1);await shot('e');await release('e');
  await f.waitForFunction(()=>leeTest255.read().events.includes('leeBlink-land'),null,{timeout:3500});
  await shot('land');report.eCast=await readUI();
  console.log(JSON.stringify({cost:report.max.cost,cd:report.max.cd,indicator:report.e.aim}));
  assert.equal(report.e.aim.range,9);assert.equal(report.e.aim.radius,3.5);
  await page.waitForTimeout(500);
  report.r=await aim(2);await shot('r');
  assert.equal(report.r.aim.range,28);assert.equal(report.r.aim.radius,8);
  if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  else await page.keyboard.press('Escape');
  assert.deepEqual(report.errors,[]);report.passed=true;
}
main().catch(async err=>{
  console.error(err);process.exitCode=1;report.failure=err.message;
  if(frame)report.current=await frame.evaluate(()=>window.leeTest255?.read()).catch(()=>null);
  if(page)await shot('error').catch(()=>{});
}).finally(async()=>{
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(dir,report.passed);await browser?.close();host?.kill();
});



