'use strict';
// node tools/combat254/wisadel-browser.cjs GAME OUTPUT_DIR
// Normal quick-practice entry, then place the player on the mid lane to keep
// these tower-target tests independent from the AI roster and walking time.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),net=require('node:net');
const {chromium}=require('../browser-dependencies.cjs'), W=require('../workflow.cjs');
const game=path.resolve(process.argv[2]),dir=path.resolve(process.argv[3]);
const runtime=fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="(assets\/[^"]+)"/)[1];
const runtimeSHA256=W.fileHash(path.join(game,runtime));
const baseline=runtimeSHA256==='7507cac27c49f2f50a9c9ee09499bbe2bd86137d69fdae8c9737db5dc268d3f3';
const result={task:'COMBAT254-03',baseline,runtimeSHA256,harnessSHA256:W.fileHash(__filename),passed:false,
  method:'Edge headless, normal quick practice. Test harness moves only the player to the enemy mid outer tower, holds the minion wave and AI; actual pointer events, tower collision and attack resolution.',
  runs:[]};
async function check(browser,origin,mobile,hero='wisdel'){
  const device=mobile?'mobile-simulated':'pc',errors=[],run={device,errors};
  run.hero=hero;
  result.runs.push(run);
  const page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  page.setDefaultTimeout(75000);
  page.on('pageerror',e=>errors.push(String(e.stack)));
  page.on('console',e=>{
    if(e.type()==='error'&&e.text().includes('[ARK]')&&errors.length<5){
      errors.push(e.text());console.warn(e.text());
    }
  });
  await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();});
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const url=origin+'/'+runtime;
  const served=page.waitForResponse(r=>r.url()===url&&r.ok()).then(r=>r.body()).then(W.sha);
  let f;
  try{
    await page.goto(origin+'/moba_single.html?expTest=1'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
    run.servedSHA256=await served;assert.equal(run.servedSHA256,runtimeSHA256);
    const wrapper=await page.$('#game252');
    f=wrapper?await wrapper.contentFrame():page.mainFrame();
    await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__V23.test?.match&&window.__SCHEME21);
    await f.evaluate(()=>window.__SCHEME21.set('ark'));
    const tap=selector=>mobile?f.locator(selector).first().tap():f.locator(selector).first().click();
    await tap('.heroCard[data-search234*="'+hero+'"]');
    await tap('#draftQuick149s');
    await f.locator('#matchDeployment .deployCard.mine[data-hero="'+hero+'"]').waitFor({state:'visible'});
    await f.locator('#matchDeployment').waitFor({state:'hidden'});
    await f.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
    if(mobile&&!baseline){
      const id=hero==='logos'?'#logosSkillDetails195':'#ewSkillDetails195';
      await tap('#mobileMenu149o');
      await tap(id+' summary');
      run.details=await f.locator(id).evaluate(d=>({
        title:d.querySelector('summary').textContent,open:d.open,
        text:[...d.querySelectorAll('p')].map(p=>p.textContent.split('\n')[0]).slice(-3)
      }));
      assert(run.details.open&&run.details.title.includes(hero==='logos'?'逻各斯':'维什戴尔'));
      assert.deepEqual(run.details.text,hero==='logos'
        ?['Q · 殁亡','E · 提喻','R · 延异视阈']
        :['Q · 定点清算','E · 饱和复仇','R · 爆裂黎明']);
      const file=path.join(dir,hero+'-details.png');
      await page.screenshot({path:file});run.detailsShot={file,sha256:W.fileHash(file)};
      run.closeVisibleWhenExpanded=await f.locator('#mobileMore149o [data-mobile-action="close"]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight);
      assert(run.closeVisibleWhenExpanded,'Expanded menu should keep the return button in view');
      run.details.scroll=await f.locator(id).evaluate(el=>{
        el.scrollTop=el.scrollHeight;
        return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,height:el.clientHeight};
      });
      assert.equal(run.details.scroll.top,run.details.scroll.max);
      await tap('#mobileMore149o [data-mobile-action="close"]');
      await f.locator('#mobileMore149o').waitFor({state:'hidden',timeout:3000});
      await page.waitForTimeout(300);
      assert.deepEqual(errors,[]);
      if(hero==='logos')return;
    }
    await f.waitForFunction(()=>window.__V23.test.match().t>5.1);
    run.fixture=await f.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(u=>!u.bot),u=m.units.find(u=>u.id==='towerE5');
      if(!u||p.hero!=='wisdel'||p.team!=='A')throw Error('Expected Wisadel facing E5');
      m.wave=1e9;m.ai=()=>{};
      Object.assign(p,{x:u.x-7,z:u.z-7,path:null,dest:null,goal:null,target:null});
      window.__V23.test.sync();
      window.read254=()=>({time:m.t,x:p.x,z:p.z,alive:p.alive,hp:u.hp,locked:window.__FEEDBACK_TARGETING199?.manualTarget(),chase:p.autoAttackChase200?.target,phase:p.attack188?.phase,
        events:m.events.filter(e=>e.from===p.id&&['attackCancel188','ew195','attackWindup188','attack','hit'].includes(e.type)).map(e=>[e.type,e.action,e.to??e.target,e.n,e.reason])});
      return {id:u.id,map:m.map.id,hp:u.hp,clear:m.nav.walkClear24(p.x,p.z),range:p.range};
    });
    assert(run.fixture.clear);
    await page.waitForTimeout(500);
    const pos=await f.evaluate(id=>{
      let pts=[];
      for(let y=15;y<innerHeight-10;y+=12)for(let x=15;x<innerWidth-10;x+=12){
        if(document.elementFromPoint(x,y)?.tagName!=='CANVAS')continue;
        const v=window.__CONTROLS194.targetAt(x,y);if((v?.net?.id??v?.id)===id)pts.push({x,y});
      }
      if(!pts.length)throw Error('No tower hitbox in viewport');
      const x=pts.reduce((n,q)=>n+q.x,0)/pts.length,y=pts.reduce((n,q)=>n+q.y,0)/pts.length;
      return pts.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
    },run.fixture.id);
    const offset=wrapper?await wrapper.boundingBox():{x:0,y:0};
    run.point={x:pos.x+offset.x,y:pos.y+offset.y};
    if(mobile)await page.touchscreen.tap(run.point.x,run.point.y);
    else await page.mouse.click(run.point.x,run.point.y,{button:'right'});
    await f.waitForFunction(()=>window.read254().events.some(e=>e[0]==='attackCancel188'||e[0]==='hit'),null,{timeout:3500});
    run.first=await f.evaluate(()=>window.read254());
    if(mobile)await tap('#mobileAttack149o');
    await page.waitForTimeout(1600);
    run.last=await f.evaluate(()=>window.read254());
    const shot=path.join(dir,device+'.png');
    await page.screenshot({path:shot});run.screenshot={file:shot,sha256:W.fileHash(shot)};
    assert.equal(run.first.chase,run.fixture.id);
    if(baseline){
      assert.equal(run.last.hp,run.fixture.hp);
      assert(run.first.events.some(e=>e[0]==='attackCancel188'&&e[4]==='invalid-target'));
    }else{
      assert(run.first.hp<run.fixture.hp&&run.last.hp<run.first.hp,'Initial and repeated shots must both deal damage');
      assert(run.first.events.some(e=>e[0]==='ew195'&&e[1]==='hit'&&e[2]===run.fixture.id));
    }
    if(baseline&&mobile)assert(errors.length&&errors.every(e=>e.includes('returnlabel251')));
    else assert.deepEqual(errors,[]);
    console.log(device,run.fixture.hp,run.first.hp,run.last.hp);
  }catch(e){
    if(f)run.probe=await f.evaluate(()=>window.read254?.()).catch(()=>undefined);
    await page.screenshot({path:path.join(dir,device+'-'+hero+'-error.png')}).catch(()=>{});
    throw e;
  }finally{await page.close();}
}
async function main(){
  fs.mkdirSync(dir,{recursive:true});
  const srv=net.createServer();
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const port=srv.address().port;await new Promise(ok=>srv.close(ok));
  const origin='http://127.0.0.1:'+port;
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
  const child=spawn(process.execPath,['lan-server.cjs','--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
  let browser;
  try{
    const until=Date.now()+20000;
    while(Date.now()<until){try{if((await fetch(origin+'/api/status')).ok)break;}catch{}await new Promise(r=>setTimeout(r,70));}
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
    result.browser=browser.version();
    const tests=await Promise.allSettled([check(browser,origin,false),check(browser,origin,true),...(baseline?[]:[check(browser,origin,true,'logos')])]);
    const failure=tests.find(t=>t.status==='rejected');
    if(failure)throw failure.reason;
    result.passed=true;
  }catch(e){result.error=e.stack;throw e;}
  finally{await browser?.close();child.kill();fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(result,null,2)+'\n');}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
