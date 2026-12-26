'use strict';
// AIM-229-01: exercise the independent Talulah layer and Swire's snapped Q.
// All gameplay input uses the desktop interface. Stock test helpers only
// position the combatants and supply experience for normal skill upgrades.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const [tag,label=tag]=process.argv.slice(2);
assert(/^(t1|b[1-9][0-9]*)$/.test(tag)&&/^[a-z0-9-]+$/.test(label));
const root=path.resolve(__dirname,'..'),out='reports/aim229/special-'+label,dir=path.join(root,out);
const pointer=require('../.local/'+(tag==='t1'?'tal228':'aim229')+'/'+tag+'.json');
const {meta,fp}=W.context(root,pointer),cwd=path.join(root,meta.game);
const heroes=require(path.join(cwd,'lan-config.json')).heroes;
const port=19926,origin='http://127.0.0.1:'+port;
const report={task:'AIM-229-01',tag,device:'pc',runtimeSHA256:meta.runtimeSHA256,fingerprint:fp,
  harnessSHA256:W.fileHash(__filename),environment:'Edge headless / offline quick practice / Mouse and PRTS keys',
  method:'Unchanged served runtime. Isolated players, supplied level XP via stock expTest. Observe overlay alpha and Q stroke coordinates, compare to the only injured ally. Screenshots require visual review.',
  fixtures:[],shots:[],errors:[],passed:false};
fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [k,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[k]=path.join(dir,'session',f);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(env[k]):env[k],{recursive:true});
}
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
let browser,page;
const check=async(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000});
async function start(hero){
  page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,hasTouch:false});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{if(report.errors.length<8)report.errors.push(e.message)});
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark-map-art184','laterano216')});
  const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
  const servedSHA256=await bytes;assert.equal(servedSHA256,meta.runtimeSHA256);
  await page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:new RegExp('^'+heroes[hero].name+'$')})}).first().click();
  await page.locator('#draftQuick149s').click();
  await page.locator('#matchDeployment .deployCard.mine[data-hero="'+hero+'"]').waitFor({state:'visible'});
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(k=>window.__SKADI210_CLIENT?.status().hero===k&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active,hero);
  const info=await page.evaluate(()=>{
    const m=window.__V23.test.match(),p=m.players.find(a=>a.id==='local23'),ally=m.players.find(a=>a.team===p.team&&a!==p);
    m.t=40;m.wave=1e8;
    for(const unit of m.players){unit.bot=false;unit.input={x:0,z:0};unit.target=null;unit.moveTo=null;unit.cd=40}
    window.__FX30.moveCaster(0,0);
    if(p.hero==='talulah'){p.xp+=14700;m.levelUp(p)}
    else Object.assign(ally,{x:0,z:-8,hp:Math.round(.35*ally.maxHp),alive:true});
    window.__V23.test.sync();
    return {hero:p.hero,style:window.MAP_ART184.active,ally:ally.id,level:p.level,skillLv:p.skillLv};
  });
  assert.equal(info.hero,hero);assert.equal(info.style,'laterano216');
  report.fixtures.push({...info,servedSHA256});
  await page.waitForTimeout(800);
}
async function shoot(id){
  await page.waitForTimeout(180);
  const info=await page.evaluate(()=>{
    const c=document.querySelector('#talulah202-preview-aim');
    const m=window.__V23.test.match(),p=m.players.find(a=>a.id==='local23'),ally=m.players.find(a=>a.team===p.team&&a!==p);
    let pixels=0;
    if(p.hero==='talulah'){
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let i=3;i<d.length;i+=4)if(d[i]>1)pixels++;
    }
    return {hero:p.hero,skillCd:p.skillCd,aim:window.__TACTICALUI.indicator(),pending:window.__HUD003_STAGE.inspect().pending,pixels,
      actor:[p.x,p.z,p.hp,p.maxHp],ally:[ally.x,ally.z,ally.hp,ally.maxHp],allyScreen:window.__COMBAT_POLISH200.screenPoint(ally.x,ally.z)};
  });
  const file=path.join(dir,id+'.png');await page.screenshot({path:file,timeout:16000});
  const result={id,path:out+'/'+id+'.png',sha256:W.fileHash(file),...info};
  report.shots.push(result);console.log(id,result.pending,result.pixels,result.aim?.shape);
  return result;
}
async function talulah(){
  await start('talulah');
  await check(()=>window.__HUD003_STAGE.inspect().enabled);
  await page.keyboard.press('Control+r');
  await check(()=>document.querySelector('[data-talulah-skill=r]').dataset.rank201==='1');
  await page.keyboard.press('Control+Space');
  await check(()=>document.querySelector('[data-talulah-skill=w]').dataset.rank201==='1');
  await page.mouse.move(846,379);
  await page.keyboard.press('r');
  await check(()=>window.__HUD003_STAGE.inspect().pending==='r');
  await page.mouse.move(1036,307);
  const r=await shoot('r');
  assert(r.pixels>2000&&r.pending==='r');
  await page.mouse.move(466,550);
  const rotated=await shoot('r-rotated');
  assert(rotated.pixels>2000&&rotated.pending==='r'&&r.sha256!==rotated.sha256);
  await page.keyboard.press('Escape');
  const cancel=await shoot('r-cancel');
  assert(!cancel.pending&&cancel.pixels===0&&cancel.skillCd[2]===0);
  await page.keyboard.press('Space');
  await check(()=>document.querySelector('[data-talulah-skill=w]').dataset.state201==='active');
  await page.keyboard.press('Space');
  await check(()=>window.__HUD003_STAGE.inspect().pending==='w');
  await page.mouse.move(932,362);
  const w=await shoot('w');
  assert(w.pixels>500&&w.pending==='w');
  await page.mouse.click(932,362,{button:'right'});
  const stop=await shoot('w-cancel');
  assert(!stop.pending&&stop.pixels===0);
  await page.close();page=null;
}
async function swire(){
  await start('swire2');
  await page.keyboard.press('Control+q');
  await check(()=>window.__TACTICALUI.state().skills[0].level===1);
  await page.mouse.move(874,356);
  await page.keyboard.press('q');
  await check(()=>window.__TACTICALUI.indicator()?.slot===0);
  const q=await shoot('swire');
  assert(q.actor[2]===q.actor[3]&&q.ally[2]<q.ally[3]);
  q.cursorToAlly=Math.hypot(q.aim.x-q.ally[0],q.aim.z-q.ally[1]);
  // Observe canvas draw calls after dispatch. The UI layer and skill geometry
  // are not rewritten, and all wrappers are removed before cancel input.
  q.outlines=await page.evaluate(async()=>{
    const ctx=document.getElementById('ui').getContext('2d'),methods=['beginPath','moveTo','lineTo','arc','stroke'];
    const saved=new Map(methods.map(k=>[k,ctx[k]])),paths=[];
    let pts=[];
    try{
      for(const k of methods)ctx[k]=function(...a){
        if(k==='beginPath')pts=[];
        if(k==='moveTo'||k==='lineTo')pts.push([a[0],a[1]]);
        if(k==='arc')pts.push([a[0]-a[2],a[1]-a[2]],[a[0]+a[2],a[1]+a[2]]);
        if(k==='stroke'&&pts.length>1&&paths.length<90){
          const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
          if(x1-x0>5&&x1-x0<160&&y1-y0>5&&y1-y0<160)paths.push({n:pts.length,x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:y1-y0,color:this.strokeStyle});
        }
        return saved.get(k).apply(this,a);
      };
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }finally{for(const [k,f] of saved)ctx[k]=f}
    return paths;
  });
  q.nearest=q.outlines.length?Math.min(...q.outlines.map(o=>Math.hypot(o.x-q.allyScreen.x,o.y-q.allyScreen.y))):null;
  await page.keyboard.press('Escape');
  const cancelled=await shoot('swire-cancel');
  assert.equal(cancelled.aim,null);assert.equal(cancelled.skillCd[0],0);
  assert(q.nearest!==null&&q.nearest<4,'No HUD stroke centered on the injured ally: '+q.nearest);
}
async function run(){
  for(let n=0;n<120;n++){
    assert.equal(child.exitCode,null);
    const html=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
    if(html){assert(html.includes(meta.runtime));break;}
    assert(n<119);await new Promise(resolve=>setTimeout(resolve,150));
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  await talulah();await swire();assert.deepEqual(report.errors,[]);report.passed=true;
}
run().catch(async e=>{console.error(e.message);report.error=e.stack;process.exitCode=1;
  if(page)try{await page.screenshot({path:path.join(dir,'failure.png')})}catch{}
}).finally(async()=>{try{await browser?.close()}finally{if(child.exitCode===null)child.kill()}
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(label,report.passed);
});
