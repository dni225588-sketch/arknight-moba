'use strict';
// node tools/combat255/test-texas-browser.cjs <gameDir> [mobile]
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process');
const assert=require('node:assert/strict'),W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const game=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(game,f),'utf8');
const name=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1],src=read(name),runtimeSHA256=W.sha(src);
const dir=path.resolve(__dirname,'../../reports/combat255/texas',runtimeSHA256.slice(0,12),Date.now().toString());
fs.mkdirSync(dir,{recursive:true});
const mobile=process.argv[3]==='mobile';
const report={task:'COMBAT255-01',device:mobile?'mobile-simulated':'pc',runtimeSHA256,coreSHA256:W.sha(read('lan-core.cjs')),configSHA256:W.sha(read('lan-config.json')),harnessSHA256:W.fileHash(__filename),
  method:'Headless Edge via game252, normal selection and quick practice. Read live local match config after quick practice, grant points at 18 for skill learning via intent. '+(mobile?'Simulated touch.':'PC keyboard and mouse.'),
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
  const act=l=>mobile?l.tap():l.click();
  const hero=JSON.parse(read('lan-config.json')).heroes.texas2,expected=hero.skills.map(s=>s.desc);
  const bases=[[75,100,125,150,175],[85,105,125,145,165],[175,225,275]];
  expected.forEach((s,i)=>assert(s.includes(bases[i].join('/'))));
  await act(f.locator('.heroCard[data-search234*="texas2"]').first());
  await f.locator('#selDetail .ddName').filter({hasText:'缄默德克萨斯'}).first().waitFor({state:'attached'});
  if(mobile)await act(f.locator('#mobileDetails152'));
  const lines=f.locator('#selDetail .ddLine');
  report.selection=await lines.allTextContents();
  assert.equal(report.selection.filter(s=>s.includes(hero.talents[0].desc)).length,1);
  for(const text of hero.desc.slice(1))assert(report.selection.includes(text),text);
  for(const [i,skill] of expected.entries()){
    const entry=lines.filter({hasText:skill}).first();
    await entry.evaluate(e=>e.scrollIntoView({block:'center'}));await page.waitForTimeout(160);
    await shot('selection-'+hero.skills[i].label);
  }
  if(mobile)await act(f.locator('#mobileDetailClose152'));
  await act(f.locator('#draftQuick149s'));
  await f.locator('#matchDeployment .deployCard.mine[data-hero="texas2"]').waitFor({state:'visible'});
  await f.locator('#matchDeployment').waitFor({state:'hidden'});
  await f.waitForFunction(()=>window.__V23.test.match()?.players.some(p=>p.id==='local23'&&p.hero==='texas2')&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
  report.live=await f.evaluate(()=>{
    const m=__V23.test.match(),p=m.players.find(p=>p.id==='local23');
    const skills=m.c.heroes.texas2.skills;
    p.level=18;p.points=18;m.stats(p);
    for(const [i,max] of [5,5,3].entries()) for(let j=p.skillLv[i];j<max;j++) {
      if(!m.intent(p.id,{type:'learn',i}))throw Error('Skill learn rejected '+i+':'+j);
    }
    __V23.test.sync();
    return {hero:p.hero,skills:skills.map(s=>s.desc),ranks:p.skillLv,rules:m.texasRules193()};
  });
  const v=report.live.rules;
  assert.equal(report.live.hero,'texas2');assert.deepEqual(report.live.skills,expected);
  assert.deepEqual(report.live.ranks,[5,5,3]);
  assert.deepEqual([v.q.base,v.e.base,v.r.base],bases);
  assert.deepEqual([v.r.rain,v.r.ticks,v.r.cap],[[30,50,70],5,600]);
  await page.waitForTimeout(400);
  if(mobile){
    for(const i of [0,1,2])await f.locator('#mobileSkill'+i).waitFor({state:'visible'});
    await shot('live-mobile');
  }else{
    report.hover=[];report.cooldown=[];
    for(const [i,text] of expected.entries()) {
      await f.locator('#combatDock .dockSkills .skillAction').nth(i).hover();
      const tooltip=f.locator('#skillTooltip');await tooltip.waitFor({state:'visible'});
      const value=await tooltip.locator('p').first().innerText();
      assert.equal(value,text);report.hover.push(value);
      const meta=await tooltip.locator('small').first().innerText();
      const seconds=Number(meta.match(/冷却\s*([\d.]+)\s*秒/)?.[1]);
      assert.equal(seconds,[5,12,45][i]);report.cooldown.push(seconds);
      await shot('tooltip-'+hero.skills[i].label);
    }
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
}
main().catch(async err=>{
  console.error(err);process.exitCode=1;report.failure=err.message;
  if(frame)report.current=await frame.evaluate(()=>({hero:window.__TACTICALUI?.state(),selection:document.querySelector('#selDetail')?.innerText?.slice(-900)})).catch(()=>null);
  if(page)await shot('error').catch(()=>{});
}).finally(async()=>{
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(dir,report.passed);await browser?.close();host?.kill();
});



