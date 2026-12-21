'use strict';
// node tools/combat256/test-blood-browser.cjs <gameDir> [pc|mobile] [--baseline]
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const game=path.resolve(process.argv[2]),mobile=process.argv[3]==='mobile',baseline=process.argv.includes('--baseline');
const read=f=>fs.readFileSync(path.join(game,f),'utf8'),cfg=JSON.parse(read('lan-config.json'));
const name=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1],runtimeSHA256=W.sha(read(name)),device=mobile?'mobile-simulated':'pc';
const dir=path.resolve(__dirname,'../../reports/bloodview256',runtimeSHA256.slice(0,12),device,Date.now().toString());
fs.mkdirSync(dir,{recursive:true});
const report={id:'COMBAT256-02',runtimeSHA256,coreSHA256:W.sha(read('lan-core.cjs')),configSHA256:W.sha(read('lan-config.json')),harnessSHA256:W.fileHash(__filename),device,baseline,
 method:'Headless Edge. Isolated unlocked local save, real hero selection, offline training, E upgrade and cast, training level button. DOM values and game snapshots. Simulated touch when mobile. No hardware or physical-device claims.',errors:[],shots:[],passed:false};
let browser,host,page,f;
const shot=async label=>{const file=path.join(dir,label+'.png');await page.screenshot({path:file});report.shots.push({label,file,sha256:W.fileHash(file)});};
const readHud=()=>f.evaluate(()=>{
 const s=__EXPANSION.inspect().lan.snapshot;
 const p=s.units.find(u=>u.hero==='duke234'&&u.team==='A');
 const text=document.getElementById('dockMp'),fill=document.getElementById('dockMpFill');
 const r=text.getBoundingClientRect(),style=getComputedStyle(text);
 return {time:s.time,level:p.level,blood:p.duke234.blood,mp:p.mp,maxMp:p.maxMp,hp:p.hp,maxHp:p.maxHp,charges:p.duke234.charges,
   text:text.textContent,box:[r.x,r.y,r.width,r.height],visible:text.checkVisibility({opacityProperty:true,visibilityProperty:true}),
   barVisible:fill.checkVisibility({opacityProperty:true,visibilityProperty:true}),barBox:fill.getBoundingClientRect().toJSON(),container:fill.parentElement.getBoundingClientRect().toJSON(),font:style.fontSize,width:fill.style.width,color:getComputedStyle(fill).backgroundImage,hero:__TACTICALUI.state().hero,levelE:__TACTICALUI.state().skills[1].level};
});
async function main(){
 const srv=net.createServer();await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 const port=srv.address().port,base='http://127.0.0.1:'+port;
 await new Promise(ok=>srv.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
 host=cp.spawn(process.execPath,['lan-server.cjs','--port',String(port)],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 for(let i=0;i<150;i++){assert.equal(host.exitCode,null);if(await fetch(base+'/api/status').then(x=>x.ok).catch(()=>false))break;await new Promise(ok=>setTimeout(ok,100));}
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--no-first-run']});
 page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1600,height:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
 page.setDefaultTimeout(70000);page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{
   localStorage.setItem('ark-scheme-chosen','1');
   localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'combat256-hud-test'}));
 });
 const launched=page.waitForResponse(r=>r.url()===base+'/'+name&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto(base+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 f=await (await page.waitForSelector('iframe#game252')).contentFrame();
 const act=l=>l.first()[mobile?'tap':'click'](),click=s=>act(f.locator(s));
 await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=await launched;assert.equal(report.servedSHA256,runtimeSHA256);
 await act(f.locator('.heroCard').filter({has:f.locator('.hcName',{hasText:/^血魔大君$/})}));
 await click('#trainingEntry176');
 await f.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
 await f.locator('#matchDeployment').waitFor({state:'hidden'});
 await f.waitForFunction(()=>window.__TACTICALUI?.state?.()?.hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active&&window.__EXPANSION?.inspect()?.lan?.snapshot?.training176?.enabled&&__EXPANSION.inspect().lan.snapshot.time>.2);
 await page.waitForTimeout(380);
 if(await f.locator('#trainingClose176').isVisible()){await click('#trainingClose176');await page.waitForTimeout(460);}
 report.initial=await readHud();await shot('level1');
 console.log('level1',report.initial);
 if(mobile)await click('#mobileSkill1');else await page.keyboard.press('Control+e');
 await f.waitForFunction(()=>__TACTICALUI.state().skills[1].level===1,null,{timeout:5500});
 await page.waitForTimeout(360);
 if(mobile)await click('#mobileSkill1');else await page.keyboard.press('e');
 await f.waitForFunction(()=>__DUKE234_VISUAL.status().events.e>=1,null,{timeout:5500});
 await page.waitForTimeout(200);
 report.cast=await readHud();await shot('cast');
 await f.waitForFunction(t=>__EXPANSION.inspect().lan.snapshot.time>t,report.cast.time+1.5,{timeout:10000});
 report.regen=await readHud();await shot('regen');
 await click('#trainingToggle176');
 await click('[data-training-action="levelMax"]');
 await f.waitForFunction(()=>__EXPANSION.inspect().lan.snapshot.units.some(p=>p.hero==='duke234'&&p.team==='A'&&p.level===18));
 await click('#trainingClose176');await page.waitForTimeout(400);
 report.level18=await readHud();await shot('level18');
 console.log('level18',report.level18);
 const a=report.initial,b=report.cast,c=report.regen,d=report.level18;
 assert.equal(a.level,1);assert.equal(a.blood,100);assert.equal(a.maxMp,100);
 assert.equal(d.level,18);assert.equal(d.maxMp,baseline?100:168);
 assert.equal(b.levelE,1);assert(b.blood<a.blood);assert(c.blood>b.blood);assert(d.blood>=c.blood);
 report.observedPerSecond=(c.blood-b.blood)/(c.time-b.time);
 assert(Math.abs(report.observedPerSecond-(baseline?1.5:2.5))<.1,'regen');
 assert.equal(cfg.heroes.duke234.skills[1].blood[0],baseline?15:14);
 assert(b.blood>=(baseline?70:76)-.001&&b.blood<(baseline?75:81),'forced E cost');
 for(const v of [a,b,c,d]){
   assert(v.text.includes(' / '+v.maxMp),'displayed cap');
   assert(Math.abs(parseFloat(v.width)-100*v.blood/v.maxMp)<1,'displayed fill');
   assert.match(v.color,/225, 38, 76/);
   assert(v.barVisible&&v.barBox.width>0&&v.barBox.height>0,'bar visible');
   if(!mobile)assert(v.visible,'digits visible');
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
}
main().catch(async e=>{
 console.error(e);process.exitCode=1;report.failure=e.message;
 if(f)report.latest=await readHud().catch(()=>null);
 if(page)await shot('error').catch(()=>{});
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(dir,report.passed);await browser?.close();host?.kill();
});
