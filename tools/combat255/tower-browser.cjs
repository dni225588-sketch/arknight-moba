'use strict';
// node tools/combat255/tower-browser.cjs GAME OUTPUT_DIR
// COMBAT255-03. Baseline passes only if the old blocked path is reproduced.
// No navigation, destruction or movement code is replaced in the test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),net=require('node:net');
const {chromium}=require('../browser-dependencies.cjs'), W=require('../workflow.cjs');
const game=path.resolve(process.argv[2]),dir=path.resolve(process.argv[3]);
const runtime=fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="(assets\/[^"]+)"/)[1];
const runtimeSHA256=W.fileHash(path.join(game,runtime));
const baseline=runtimeSHA256===require('../../docs/releases/COMBAT254-b4-source.json').runtimeSHA256;
const immediate=process.argv.includes('--immediate');
const result={task:'COMBAT255-03',baseline,immediate,runtimeSHA256,harnessSHA256:W.fileHash(__filename),passed:false,
  method:'Headless Edge quick practice. Freeze bots and waves, place Wisadel in range, set mid outer tower HP to 15. Real basic attack with mouse/touch. After destruction right-click the tower centre on desktop or hold the simulated touch stick towards it.',
  runs:[]};
// Read the actual runtime closures through CDP. No hooks or modifications
// to the game's map, snapshot or movement handlers are needed.
async function probeClient(page,tower){
  const cdp=await page.context().newCDPSession(page);
  const props=objectId=>cdp.send('Runtime.getProperties',{objectId,ownProperties:true});
  try{
    const entry=await cdp.send('Runtime.evaluate',{expression:"(document.querySelector('#game252')?.contentWindow||window).__V23.test.sync"});
    const ref=(await props(entry.result.objectId)).internalProperties.find(x=>x.name==='[[Scopes]]');
    const slots=(await props(ref.value.objectId)).result;
    const found={};
    for(const slot of slots){
      if(!slot.value?.objectId||slot.value.description==='Global') continue;
      for(const p of (await props(slot.value.objectId)).result)
        if(['SOLIDS','playSolids255','resolveSolids'].includes(p.name)&&p.value?.objectId)found[p.name]=p.value;
      if(found.SOLIDS&&found.resolveSolids&&(baseline||found.playSolids255)) break;
    }
    assert(found.SOLIDS&&found.resolveSolids&&(baseline||found.playSolids255),
      'Client geometry unavailable '+JSON.stringify({found:Object.keys(found),scope:slots.map(s=>s.value?.description)}));
    const res=await cdp.send('Runtime.callFunctionOn',{
      objectId:found.SOLIDS.objectId,returnByValue:true,
      arguments:[{value:tower.x},{value:tower.z},{objectId:found.resolveSolids.objectId},
        found.playSolids255?{objectId:found.playSolids255.objectId}:{value:null}],
      functionDeclaration:`function(x,z,resolve,play){
        const active=play?play():this,near=s=>Math.hypot(s.x-x,s.z-z)<5;
        const center=resolve(x,z);
        return {total:this.length,active:active.length,near:active.filter(near).length,
          center,displacement:Math.hypot(center.x-x,center.z-z),
          blockers:[...new Set(active.filter(near).map(s=>s.sourceWall28))]};
      }`
    });
    if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
    return res.result.value;
  }finally{await cdp.detach();}
}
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
    await f.evaluate(m=>window.__SCHEME21.set(m?'ark':'lol'),mobile);
    const tap=selector=>mobile?f.locator(selector).first().tap():f.locator(selector).first().click();
    await tap('.heroCard[data-search234*="'+hero+'"]');
    await tap('#draftQuick149s');
    await f.locator('#matchDeployment .deployCard.mine[data-hero="'+hero+'"]').waitFor({state:'visible'});
    await f.locator('#matchDeployment').waitFor({state:'hidden'});
    await f.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
    await f.waitForFunction(()=>window.__V23.test.match().t>5.1);
    run.shots=[];
    const shot=async phase=>{
      const file=path.join(dir,device+'-'+phase+'.png');
      await page.screenshot({path:file});run.shots.push({file,sha256:W.fileHash(file)});
    };
    run.fixture=await f.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(u=>!u.bot),u=m.units.find(u=>u.id==='towerE5');
      if(!u||p.hero!=='wisdel'||p.team!=='A')throw Error('Expected Wisadel facing E5');
      m.wave=1e9;m.ai=()=>{};
      // Approach on one axis so a held stick cannot slide diagonally along
      // the side of a still-solid tower and exit behind it.
      Object.assign(p,{x:u.x-9,z:u.z,path:null,dest:null,goal:null,target:null});
      u.hp=15;u.cd=90;
      const start={x:p.x,z:p.z}, project=window.__HOTFIX31.project;
      window.__V23.test.sync();
      window.read255=()=>{
        const c=project(u.x,u.z),v=window.__CONTROLS194.targetAt(c.x,c.y);
        return {time:m.t,x:p.x,z:p.z,distance:Math.hypot(u.x-p.x,u.z-p.z),alive:p.alive,towerHP:u.hp,towerAlive:u.alive,
          lock:window.__FEEDBACK_TARGETING199.manualTarget(),touchLock:window.__CONTROLS194.state().locked,
          chase:p.autoAttackChase200?.target,projected:c,atCenter:v?.net?.id??v?.id??null,
          walkCenter:m.nav.walkClear24(u.x,u.z),walkLine:m.nav.walkLine24(start,u),clearLine:m.clearLine23(start,u),
          events:m.events.filter(e=>e.from===p.id&&['attackCancel188','ew195','attackWindup188','attack','hit'].includes(e.type)).map(e=>[e.type,e.action,e.to??e.target,e.n,e.reason])};
      };
      return {id:u.id,map:m.map.id,x:u.x,z:u.z,clear:m.nav.walkClear24(p.x,p.z),range:p.range,scheme:window.__SCHEME21.get()};
    });
    assert(run.fixture.clear);
    assert.equal(run.fixture.scheme,mobile?'ark':'lol');
    await page.waitForTimeout(650);
    run.live=await f.evaluate(()=>window.read255());
    if(!baseline)run.clientLive=await probeClient(page,run.fixture);
    assert(!run.live.walkLine&&run.live.towerAlive);
    await shot('live');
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
    await f.waitForFunction(()=>!window.read255().towerAlive,null,{timeout:6000});
    run.hit=await f.evaluate(()=>window.read255());
    assert(run.hit.towerHP<=0);
    assert(run.hit.events.some(e=>e[0]==='ew195'&&e[1]==='hit'&&e[2]===run.fixture.id),'Tower should die from the shot');
    await f.waitForFunction(t=>window.read255().time>t+1.1,run.hit.time);
    run.destroyed=await f.evaluate(()=>window.read255());
    if(!baseline)run.clientDestroyed=await probeClient(page,run.fixture);
    await shot('destroyed');
    // Measure closest approach as well as final position. Holding a stick
    // against a curved obstruction can slide around and past it.
    await f.evaluate(()=>{
      const route=window.route255={nearest:Infinity,points:[]};
      const sample=()=>{
        const s=window.read255();
        route.nearest=Math.min(route.nearest,s.distance);
        if(!route.points.length||s.time-route.points.at(-1).t>=.049)
          {
            const p=window.__V23.test.match().players.find(u=>!u.bot),vec=v=>v&&[v.x,v.z];
            route.points.push({t:s.time,x:s.x,z:s.z,d:s.distance,input:vec(p.input),goal:vec(p.goal),dest:vec(p.dest)});
          }
        if(!route.done)requestAnimationFrame(sample);
      };
      sample();
    });
    let cdp;
    if(mobile){
      const stick=await f.locator('#mobileStick149o').boundingBox(),x=stick.x+stick.width/2,y=stick.y+stick.height/2;
      // Orthographic projection foreshortens the screen Y axis. Recover the
      // camera basis from the projected world-space unit vectors.
      const dir=await f.evaluate(t=>{
        const p=window.__HOTFIX31.project,a=p(t.x,t.z),b=p(t.x+1,t.z),c=p(t.x,t.z+1),s=window.read255();
        const comp=k=>((b[k]-a[k])*(t.x-s.x)+(c[k]-a[k])*(t.z-s.z))/Math.hypot(b[k]-a[k],c[k]-a[k])/s.distance;
        return {x:comp('x'),y:comp('y')};
      },run.fixture);
      cdp=await page.context().newCDPSession(page);
      run.move={kind:'stick',x,y,dir};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+48*dir.x,y:y+48*dir.y}]});
    }else{
      const center=run.destroyed.projected;
      run.move={kind:'right-click',x:center.x+offset.x,y:center.y+offset.y};
      if(!immediate){
        await page.mouse.move(run.move.x,run.move.y);
        await f.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
      }
      await page.mouse.click(run.move.x,run.move.y,{button:'right'});
    }
    try{
      await f.waitForFunction(start=>{const s=window.read255();return s.distance<1.3||s.time-start>2.5},run.destroyed.time,{timeout:10000});
    }finally{if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    await page.waitForTimeout(mobile?250:1500);
    run.route=await f.evaluate(()=>{window.route255.done=true;return window.route255;});
    run.finish=await f.evaluate(()=>window.read255());
    await shot('move');
    console.log(device,JSON.stringify({live:run.live.walkLine,destroyed:run.destroyed.walkLine,nearest:run.route.nearest,finish:run.finish.distance}));
    assert(run.finish.alive&&run.route.nearest<run.live.distance-1,'Movement input reached player');
    assert.notEqual(run.destroyed.atCenter,run.fixture.id);
    assert.notEqual(run.destroyed.touchLock,run.fixture.id);
    assert.notEqual(run.destroyed.lock,run.fixture.id);
    if(baseline){
      assert(!run.destroyed.walkLine&&!run.destroyed.walkCenter&&run.route.nearest>1.5,'COMBAT254 must reproduce the collision');
    }else{
      assert(run.destroyed.walkLine&&run.destroyed.walkCenter&&run.destroyed.clearLine,'Old tower spot must be open');
      assert(run.route.nearest<1.5,'Movement must enter the old tower centre');
      run.stoppedAtCenter=run.finish.distance<1.7;
      assert(run.stoppedAtCenter,'Stop at the intended location, not the old cursor');
      if(!mobile){
        const [x,z]=run.route.points.find(q=>q.dest)?.dest||[];
        run.commandOffset=Math.hypot(x-run.fixture.x,z-run.fixture.z);
        assert(run.commandOffset<.2,'Actual right-click command must point to the tower centre');
      }
      const a=run.clientLive,b=run.clientDestroyed;
      assert.equal(a.total,b.total,'Map definition unchanged');
      assert(b.active<a.active&&b.near<a.near,'Tower removed from playSolids255');
      assert(b.displacement<1e-6,'resolveSolids should keep the old tower centre');
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    if(f)run.probe=await f.evaluate(()=>window.read255?.()).catch(()=>undefined);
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
    for(const mobile of [false,true])await check(browser,origin,mobile);
    result.passed=true;
  }catch(e){result.error=e.stack;throw e;}
  finally{await browser?.close();child.kill();fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(result,null,2)+'\n');}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
