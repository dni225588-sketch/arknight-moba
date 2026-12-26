'use strict';
const fs=require('fs'),path=require('path'),net=require('net'),cp=require('child_process'),assert=require('assert/strict');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
process.chdir(path.join(__dirname,'../..'));
const [tag,label='one',mode='normal']=process.argv.slice(2);
assert(/^(base|b[1-9]\d*)$/.test(tag)&&/^[a-z0-9-]+$/.test(label));
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const info=json(tag==='base'?'.local/rel252/b1.json':'.local/perf253/'+tag+'.json'),meta=json(info.source),game=path.resolve(info.game),fp=info.fingerprint;
const dir='reports/perf253/'+tag+'/trial/'+label;fs.mkdirSync(dir,{recursive:true});
const report={task:'PERF253-01',mode,tag,version:meta.version,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),passed:false,errors:[],shots:[]};
assert.equal(W.fileHash(game+'/assets/'+meta.runtime),report.runtimeSHA256);
let host,browser,page,gameFrame,cdp;
const now=()=>new Date().toISOString();
async function run(){
 const srv=net.createServer();await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const port=srv.address().port;
 await new Promise(ok=>srv.close(ok));const base='http://127.0.0.1:'+port;
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.resolve(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.resolve(dir,k);
 host=cp.spawn(process.execPath,['lan-server.cjs','--port',String(port)],{env,cwd:game,windowsHide:true,stdio:'ignore'});
 for(let i=0;i<120;i++){if(await fetch(base+'/api/status').then(x=>x.ok).catch(()=>false))break;await new Promise(ok=>setTimeout(ok,100))}
 const mobile=mode==='mobile';
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--no-first-run']});
 page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1600,height:900},hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(80000);page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{
   localStorage.setItem('ark-scheme-chosen','1');
   if(!location.search.includes('dukeTrial234=1'))return;
   const ob=window.meter={rows:[],long:[],q:[],times:{},ping:[],lost:0,events:[],opens:[]};
   new PerformanceObserver(ls=>{for(let a of ls.getEntries())ob.long.push({at:a.startTime,d:a.duration})}).observe({type:'longtask',buffered:true});
   const raf=requestAnimationFrame;
   let prev=0,lastQ=0,total,frameIndex=0;
   const sample=t=>{
     const n=performance.now(),dt=n-prev;prev=n;
     const m=window.__DUKE_TRIAL234?.state?.();
     let q=window.__DUKE234_VISUAL?.status?.()?.events.q||0;
     if(m?.active){
       if(!ob.start&&m.time>.02)ob.start=n;
       if(q!==lastQ){
         performance.mark('FirstQ'+q);ob.q.push({at:n,t:m.time,q,id:frameIndex,status:window.__DUKE234_VISUAL.status()});lastQ=q;
         console.log('PERF253 Q '+q+' @'+n.toFixed(1)+' ms, match '+m.time.toFixed(1));
       }
       ob.rows.push({at:n,dt,t:m.time,id:frameIndex,q,cpu:ob.cpu||0,paint:ob.paint||0,sync:ob.sync||0,active:window.__DUKE234_VISUAL?.status()?.active||0});
       if(!ob.hook&&window.__DUKE234_VISUAL?.paint){
         ob.hook=true;const a=window.__DUKE234_VISUAL,p=a.paint;
         a.paint=function(){let n=performance.now();try{return p.apply(this,arguments)}finally{ob.paint=performance.now()-n}};
       }
       ob.cpu=ob.paint=ob.sync=0;
     }
     frameIndex++;raf(sample);
   };
   raf(sample);
   window.requestAnimationFrame=function(cb){return raf(t=>{let t0=performance.now();try{return cb(t)}finally{ob.cpu=(ob.cpu||0)+performance.now()-t0}})};
   document.addEventListener('webglcontextlost',()=>ob.lost++,true);
 });
 page.on('console',m=>{if(m.text().startsWith('PERF253'))console.log(now(),m.text())});
 await page.goto(base+'/moba_single.html?'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
 const f=gameFrame=await (await page.waitForSelector('iframe#game252')).contentFrame();
 const act=l=>l.first()[mobile?'tap':'click']();
 await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 await act(f.locator('.heroCard').filter({has:f.locator('.hcName',{hasText:/^乌尔比安$/})}));
 const served=page.waitForResponse(r=>r.url()===base+'/assets/'+meta.runtime&&r.ok());
 console.log(now(),'enter trial');await act(f.locator('#dukeTrialEntry234'));await f.waitForURL(/dukeTrial234=1/);
 report.served=W.sha(await(await served).body());assert.equal(report.served,report.runtimeSHA256);
 await f.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&window.__DUKE_TRIAL234.state().time>.15&&!window.__LOAD_UI?.blocking);
 const getInfo=()=>f.evaluate(()=>{let m=__EXPANSION.inspect().lan.snapshot;return {time:m.time,players:m.units.filter(u=>u.kind==='hero').map(p=>[p.hero,p.x,p.z,p.skillLv,p.hp]),fx:__DUKE234_VISUAL.status(),q:meter.q.length,rows:meter.rows.length,status:window.__PERF253?.status?.()}});
 report.initial=await getInfo();
 report.renderer=await f.evaluate(()=>{for(let c of document.querySelectorAll('canvas')){let g=c.getContext('webgl2')||c.getContext('webgl');if(g)return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}});
 console.log(now(),report.renderer,report.initial.players,report.initial.time);
 if(mode==='profile'){
  cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});report.pstart=await f.evaluate(()=>performance.now());await cdp.send('Profiler.start');
 }
 if(mode==='trace'){
   cdp=await browser.newBrowserCDPSession();

 }
 await page.mouse.click(mobile?63:1485,mobile?63:785,{button:'right'});
 if(mode==='trace'){await f.waitForFunction(()=>__DUKE_TRIAL234.state().time>7);await cdp.send('Tracing.start',{categories:'gpu,cc,blink,devtools.timeline,viz,blink.user_timing,disabled-by-default-gpu.service',transferMode:'ReturnAsStream'})}
 const shot=async name=>{const p=dir+'/'+name+'.png';await page.screenshot({path:p,timeout:15000});report.shots.push({name,path:p,sha256:W.fileHash(p)})};
 for(let i=0;i<2;i++){
   await f.waitForFunction(n=>meter.q.length>n||__DUKE_TRIAL234.state().time>45,i,{timeout:65000,polling:170});
   if((await getInfo()).q<=i){console.log((await getInfo()).players);throw Error('Q not observed')}
   await page.waitForTimeout(2200);
   if(i===0&&mode==='trace'){
     const end=new Promise(ok=>cdp.once('Tracing.tracingComplete',ok));await cdp.send('Tracing.end');const {stream}=await end;
     const fd=fs.openSync(dir+'/gpu.json','w');while(true){let x=await cdp.send('IO.read',{handle:stream});fs.writeSync(fd,x.data);if(x.eof)break}
     fs.closeSync(fd);await cdp.send('IO.close',{handle:stream});cdp=null;
   }
   if(i===0&&cdp){report.pend=await f.evaluate(()=>performance.now());let {profile}=await cdp.send('Profiler.stop');fs.writeFileSync(dir+'/first.cpuprofile',JSON.stringify(profile));await cdp.send('Profiler.disable')}
   if(mode==='visual'||mobile)await shot('q'+i);
   console.log((await getInfo()).players);
 }
 await page.waitForTimeout(3400);report.end=await getInfo();
 if(mode==='visual'||mobile)await shot('end');
 assert.equal(await f.evaluate(()=>meter.lost),0);
 if(mode==='visual'){
  report.data=await f.evaluate(()=>meter);
  await act(f.locator('#exitMatchButton149x'));await act(f.locator('[data-exit-confirm149x]'));
  await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&!window.__DUKE_TRIAL234?.state?.()?.active&&document.querySelector('#dukeTrialEntry234')?.getClientRects().length,null,{timeout:35000});
  report.afterExit=await f.evaluate(()=>({warm:__PERFORMANCE204_WARMUP.status(),fx:__DUKE234_VISUAL.status(),active:__EXPANSION.inspect().lan.active}));
  assert(!report.afterExit.active&&!report.afterExit.fx.playing&&!report.afterExit.fx.active&&!report.afterExit.warm.ownedGpuTextures);
 }
 report.passed=report.end.q>=2&&!report.errors.length&&report.end.fx.nativeAudio.played.q>=2&&report.end.fx.events.stun>0;
}
run().catch(e=>{console.error(e);report.failure=e.message;process.exitCode=1}).finally(async()=>{
 try{if(gameFrame&&!report.data)report.data=await gameFrame.evaluate(()=>window.meter);
 if(report.data?.rows?.length){
 const d=report.data;report.peaks=d.q.map(({id,at,t})=>{let list=d.rows.filter(r=>r.at>=at-80&&r.at<=at+1800);const max=k=>Math.max(...list.map(r=>r[k]));return {t,dt:max('dt'),cpu:max('cpu'),paint:max('paint'),first:list.find(r=>r.id===id)?.dt,slow:list.filter(r=>r.dt>33.34).length,n:list.length}});
 console.log('Q peaks',report.peaks,'long',d.long.filter(x=>x.at>d.start).slice(0,8),'top',d.rows.filter(r=>r.at>d.start+500).sort((a,b)=>b.dt-a.dt).slice(0,3));
 }}finally{fs.writeFileSync(dir+'/report.json',JSON.stringify(report));await browser?.close();host?.kill()}
})

