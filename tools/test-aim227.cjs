'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs');
const [tag,device,hero,style,label]=process.argv.slice(2);
const root=path.resolve(__dirname,'..'),mobile=device==='mobile';
assert(/^(a[1-9][0-9]*|base)$/.test(tag)&&['pc','mobile'].includes(device)&&['laterano216','crown216'].includes(style)&&/^[a-z0-9-]+$/.test(label));
const pointer=tag==='base'?require('../docs/project-state.json').latestNativeDelivery:require('../.local/aim227/'+tag+'.json');
const river=process.argv[7]==='river';
const {meta,fp}=W.context(root,pointer);
const cwd=path.join(root,meta.game),dir=path.join(root,'reports/aim227',label);
fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
const heroes=require(path.join(cwd,'lan-config.json')).heroes;
const name=heroes[hero].name;
const port=19880+(mobile?1:0)+(tag==='base'?2:0);
const origin='http://127.0.0.1:'+port;
const report={riverFixture:river,task:'AIM-227',tag,device,hero,style,runtimeSHA256:meta.runtimeSHA256,fingerprint:fp,
  harnessSHA256:W.fileHash(__filename),environment:'Edge headless / offline quick practice / '+(mobile?'simulated landscape touch':'desktop'),
  errors:[],shots:[],passed:false};
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(dir,'session',f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});
let browser,page,logs='';
child.stdout.on('data',s=>logs+=s);child.stderr.on('data',s=>logs+=s);
async function run(){
  for(let n=0;n<120;n++){
    assert.equal(child.exitCode,null,logs);
    const html=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
    if(html){assert(html.includes(meta.runtime));break;}
    assert(n<119,logs);await new Promise(resolve=>setTimeout(resolve,150));
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  const viewport=mobile?{width:940,height:440}:{width:1440,height:900};
  page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(50000);
  page.on('pageerror',e=>{console.error(e.message);if(report.errors.length<8)report.errors.push(e.message)});
  await page.addInitScript(s=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark-map-art184',s)},style);
  const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  const click=async el=>mobile?el.tap():el.click();
  const shoot=async id=>{
    await page.waitForTimeout(200);
    const p=path.join(dir,id+'.png'),b=await page.screenshot({path:p});
    const info=await page.evaluate(()=>({aim:window.__TACTICALUI.indicator(),slot:window.__TACTICALUI.state().aiming,
      q:window.__TACTICALUI.state().skills[0],talulah:window.__HUD003_STAGE?.inspect()?.pending,doctor:window.__KALTSIT_INPUT201.state()?.skill?.moved===true}));
    report.shots.push({path:path.relative(root,p).split(path.sep).join('/'),sha256:W.sha(b),...info});
    console.log(id,info.aim?.shape,info.aim?.clamped,info.slot,info.talulah);
  };
  await page.goto(origin+'/moba_single.html?'+new URLSearchParams({...mobile?{mobile:'1'}:{},...river?{expTest:'1',fxAudit:'30'}:{}}),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
  assert.equal(await bytes,meta.runtimeSHA256);
  await click(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:new RegExp('^'+name+'$')})}).first());
  await click(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="'+hero+'"]').waitFor({state:'visible'});
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(k=>window.__SKADI210_CLIENT?.status().hero===k&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active,hero);
  report.match=await page.evaluate(()=>{
    const gl=[...document.querySelectorAll('canvas')].map(el=>el.getContext('webgl2')||el.getContext('webgl')).find(Boolean);
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),style:window.MAP_ART184.active,testMode:!!window.__V23.test};
  });
  assert.equal(report.match.style,style);assert.equal(report.match.testMode,river);
  if (river) {
    report.fixture=await page.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(a=>a.id==='local23');
      m.t=40;window.__FX30.moveCaster(27,-30);
      if(p.hero==='wang'){p.xp+=14700;m.levelUp(p)}
      window.__V23.test.sync();
      return {x:p.x,z:p.z,hero:p.hero,level:p.level};
    });
    await page.waitForTimeout(1200);
    const live=await page.evaluate(()=>window.__V23.test.match().players.find(a=>a.id==='local23').x);
    assert(Math.abs(live-27)<3, 'River position did not persist: '+live);
  }
  await page.waitForTimeout(420);
  const check=async fn=>page.waitForFunction(fn,null,{timeout:6000});
  if(river && hero==='wang'){
    await page.keyboard.press('Control+r');
    await check(()=>window.__TACTICALUI.state().skills[2].level===1);
    await page.mouse.move(868,433);await page.keyboard.press('r');
    await check(()=>window.__TACTICALUI.indicator()?.shape==='square');
    await shoot('aim');await page.keyboard.press('Escape');
    await check(()=>!window.__TACTICALUI.indicator());await shoot('cancel');
  }else if(hero==='talulah'){
    const skill=page.locator('[data-talulah-skill=extra]');
    await page.mouse.move(915,345);await click(skill);
    await check(()=>window.__HUD003_STAGE.inspect().pending==='extra');
    await shoot('aim');await page.mouse.click(910,345,{button:'right'});
    await check(()=>!window.__HUD003_STAGE.inspect().pending);await shoot('cancel');
  }else{
    const q=page.locator('#mobileSkill0');
    const center=async el=>{const b=await el.boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
    const cdp=mobile&&await page.context().newCDPSession(page);
    const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    if(mobile)await q.tap();else await page.keyboard.press('Control+q');
    await check(()=>window.__TACTICALUI.state().skills[0].level===1);
    const start=async()=>{
      if(mobile){
        const p=await center(q);await touch('touchStart',p);await page.waitForTimeout(150);
        await touch('touchMove',{x:p.x-41,y:p.y-21});
      }else{
        await page.mouse.move(853,371);await page.keyboard.press('q');
      }
      if (mobile&&hero==='kaltsit') await check(()=>window.__KALTSIT_INPUT201.state()?.skill?.moved);
      else await check(()=>window.__TACTICALUI.indicator()?.slot===0);
    };
    await start();await shoot('aim');
    if(!mobile){
      await page.mouse.move(1210,155);await shoot('far');
      await page.mouse.click(1210,155,{button:'right'});
    } else {
      const p=await center(page.locator('#mobileCancel149o'));
      await touch('touchMove',p);await check(()=>document.querySelector('#mobileControls149o').classList.contains('cancel149o'));await touch('touchEnd');
    }
    await check(()=>!window.__KALTSIT_INPUT201.state()?.skill&&window.__TACTICALUI.indicator()===null&&window.__TACTICALUI.state().aiming<0);
    await shoot('cancel');
    assert.equal(report.shots.at(-1).q.cooldown,0);
    await start();
    if(mobile)await touch('touchEnd');else await page.mouse.click(853,371);
    await check(()=>!window.__KALTSIT_INPUT201.state()?.skill&&window.__TACTICALUI.indicator()===null&&window.__TACTICALUI.state().aiming<0);
    await shoot('cast');
  }
  assert.deepEqual(report.errors,[]);
  report.passed=true;
}
run().catch(async e=>{console.error(e.message);report.error=e.stack;process.exitCode=1;
  if(page)try{await page.screenshot({path:path.join(dir,'failure.png')})}catch{}
}).finally(async()=>{try{await browser?.close()}finally{if(child.exitCode===null)child.kill()}
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(label,report.passed);
});
