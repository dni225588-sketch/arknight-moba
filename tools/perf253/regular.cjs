'use strict';
// PERF253-02: node tools/perf253/regular.cjs base|b1 [profile]
// Same-origin #game252 + normal quick practice. V8 installs a temporary measurement
// hook without rewriting the runtime payload. No changes to packages or user saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const net=require('node:net'),cp=require('node:child_process');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs');
const {setupSkirmish,finishSkirmish}=require('../warm214-skirmish.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const tag=process.argv[2],baseline=tag==='base';
assert(baseline||/^b[1-9]\d*$/.test(tag),'expected base or b<number>');
const json=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const info=baseline?{...json('docs/releases/2.5.2.json'),source:'docs/releases/2.5.2-source.json'}:json('.local/perf253/'+tag+'.json');
const meta=json(info.source),game=path.resolve(meta.game),fp=info.fingerprint;
assert.equal(W.fileHash(info.source),info.sourceSHA256);
assert.equal(meta.runtimeSHA256,fp.runtimeSHA256);
for(const [file,record] of Object.entries(meta.roots))assert.equal(W.fileHash(path.join(game,file)),record.sha256,file);
const runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
const profile=process.argv[3]==='profile';
assert(!process.argv[3]||/^repeat[1-9]$|^uploads$/.test(process.argv[3])||profile,'unexpected argument');
const dir='reports/perf253/'+tag+'/'+(process.argv[3]||'regular'),out=dir+'/report.json';
fs.mkdirSync(dir,{recursive:true});
const roster=['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];
const report={task:'PERF253-02',tag,baseline,passed:false,started:new Date().toISOString(),
  version:meta.version,sourceSHA256:info.sourceSHA256,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,
  harnessSHA256:W.fileHash(__filename),fixtureSHA256:W.fileHash(require.resolve('../warm214-skirmish.cjs')),
  method:'Edge headless, clean profile, loopback, real WebGL2. Quick practice through #game252. Fixed roster at match creation. 4 s opening, 5 s WASD walk, 8 s controlled 5v5 fight. Screenshots outside measured periods. Timing wrappers are inclusive and may nest. Frame intervals are wall time, JS timing excludes asynchronous GPU completion. No physical Android or installed native client claims.',
  stages:{},shots:[],errors:[]};
async function run(probe){
  const listener=net.createServer();
  await new Promise(ok=>listener.listen(0,'127.0.0.1',ok));
  const port=listener.address().port;
  await new Promise(ok=>listener.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.resolve(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.resolve(dir,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
  let browser;
  try{
    const until=Date.now()+22000;while(Date.now()<until){try{if((await fetch(base+'/api/status')).ok)break;}catch{}await new Promise(r=>setTimeout(r,70));}
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
    await probe(browser,base);
  }finally{await browser?.close();host.kill();}
}

// Runs once in the startLocal23 closure. Returning false never pauses the clock.
function install(options,heroes){
  try{
    if(window.perf253)return false;
    const q=window.perf253={active:false,rows:[],work:{},last:0};
    options.draftRoster149s=heroes.map((hero,i)=>({id:i?'qa253-'+i:'local23',hero,name:'QA '+i,
      team:i<5?'A':'E',bot:i!==0,summons:['flash','ignite']}));
    const timed=(key,fn)=>{
      if(typeof fn!=='function')throw Error('Unknown stage '+key);
      return function(){
        if(!q.active)return fn.apply(this,arguments);
        const t=performance.now();
        try{return fn.apply(this,arguments);}
        finally{q.work[key]=(q.work[key]||0)+(performance.now()-t);}
      };
    };
    q.metrics=()=>({warming:__PERFORMANCE204_WARMUP.status(),init:typeof renderer.initTexture,held:NATIVE10.textures.size,uploads:q.uploads,fresh:q.resident?[...NATIVE10.textures].filter(([id,t])=>!q.resident.has(t)&&renderer.properties.get(t)?.__webglInit).map(([id,t])=>[id,t.image?.width,t.image?.height]):null});
    q.readTextures=()=>{
      q.resident=new Set([...NATIVE10.textures.values()].filter(t=>renderer.properties.get(t)?.__webglInit));q.uploads=[];
      const gl=renderer.getContext(), names=new Map([...NATIVE10.textures].map(([id,tex])=>[tex.image?.src,id]));
      for(const k of ['texImage2D','texSubImage2D']){
        const prev=gl[k];gl[k]=function(...args){
          const source=args.at(-1),at=performance.now();
          try{return prev.apply(this,args)}finally{
           const d=performance.now()-at;
           q.uploads.push({at,ms:d,w:source?.width,h:source?.height,src:source?.src?.slice(-90),tag:source?.tagName,id:names.get(source?.src)});
          }
        }
      }
    };
    const p=CORE23.Match.prototype;
    p.tick=timed('tick',p.tick);
    p.snapshot=timed('snapshot',p.snapshot);
    lanSync=timed('lanSync',lanSync);
    syncLocal23=timed('syncLocal23',syncLocal23);
    updateEntities23=timed('entities',updateEntities23);
    skeletonLanTick1513=timed('skeletons',skeletonLanTick1513);
    fx3update=timed('fx3update',fx3update);
    nTick10=timed('nTick10',nTick10);
    combatTick=timed('combatTick',combatTick);
    bloomRender=timed('webGL',bloomRender);
    renderOverlay=timed('overlay',renderOverlay);
    drawUI=timed('drawUI',drawUI);
    drawMinimap=timed('minimap',drawMinimap);
    updateHud=timed('hud',updateHud);
    updateIndicator=timed('indicator',updateIndicator);
    const original=lanFrame;
    lanFrame=function(){
      if(!q.active)return original.apply(this,arguments);
      const t=performance.now();
      try{return original.apply(this,arguments);}
      finally{
        q.rows.push({at:t,dt:q.last?t-q.last:0,cpu:performance.now()-t,work:q.work,
          x:charX,z:charZ,gameTime:local23?.t,drawCalls:renderer.info.render.calls});
        q.work={};q.last=t;
      }
    };
    q.state=()=>{
      const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');
      return {renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],
        canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],online:!!LAN.token,map:MAP.id,
        heroes:local23.players.map(p=>p.hero),bots:local23.players.filter(p=>p.bot).length,
        x:charX,z:charZ,t:local23.t,dom:document.getElementsByTagName('*').length,
        programs:renderer.info.programs.length,...renderer.info.memory,jsHeap:performance.memory?.usedJSHeapSize};
    };
    q.start=()=>{
      const state=q.state();q.last=0;q.rows=[];q.work={};q.active=true;return state;
    };
    q.stop=()=>{q.active=false;return{rows:q.rows,end:q.state()};};
  }catch(e){window.error253=String(e.stack);}
  return false;
}
const round=x=>Math.round(x*100)/100;
function stats(samples){
  const list=[...samples].sort((a,b)=>a-b),n=list.length;
  const p=f=>round(list[Math.max(0,Math.ceil(f*n)-1)]);
  return {n,mean:round(list.reduce((s,v)=>s+v,0)/n),p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}
function summarize(name,start,{end,rows}){
  assert(rows.length>5,'Missing frames '+name);
  const file=dir+'/'+name+'.json';
  fs.writeFileSync(file,JSON.stringify(rows));
  const elapsed=rows.at(-1).at-rows[0].at;
  const dt=rows.slice(1).map(r=>r.dt),cpu=rows.map(r=>r.cpu);
  const stages=[...new Set(rows.flatMap(r=>Object.keys(r.work)))].map(k=>{
    const calls=rows.filter(r=>k in r.work).map(r=>r.work[k]);
    return [k,{...stats(calls),perFrame:round(calls.reduce((a,b)=>a+b,0)/rows.length)}];
  }).sort((a,b)=>b[1].perFrame-a[1].perFrame);
  const worst=rows.slice(1).map((r,i)=>({gap:round(r.dt),i,previousMs:round(cpu[i]),
    work:Object.fromEntries(Object.entries(rows[i].work).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>[k,round(v)]))}))
    .sort((a,b)=>b.gap-a.gap).slice(0,6);
  return {start,end,raw:file,sha256:W.fileHash(file),elapsed:round(elapsed),fps:round(1000*dt.length/elapsed),
    path:round(rows.slice(1).reduce((s,r,i)=>s+Math.hypot(r.x-rows[i].x,r.z-rows[i].z),0)),
    frameMs:stats(dt),over25:dt.filter(v=>v>25).length,over33:dt.filter(v=>v>1000/30).length,over50:dt.filter(v=>v>50).length,
    lanFrameMs:stats(cpu),drawCalls:stats(rows.map(r=>r.drawCalls)),workMs:Object.fromEntries(stages),worst};
}
function summarizeCPU(raw,scriptURL){
  const file=dir+'/combat.cpuprofile';
  fs.writeFileSync(file,JSON.stringify(raw));
  const nodes=new Map(raw.nodes.map(n=>[n.id,n])),parents=new Map();
  for(const node of raw.nodes)for(const child of node.children||[])parents.set(child,node.id);
  const source=runtime.split('\n'),calls=new Map(),stacks=new Map();
  const label=({functionName,url,lineNumber:l,columnNumber:c,scriptId})=>{
    const where=url===scriptURL?'runtime':url?url.split('/').pop():'script'+scriptId;
    return (functionName||'(anonymous)')+(l<0?'':'@'+where+':'+(l+1)+':'+(c+1));
  };
  let total=0;
  for(const [i,id] of raw.samples.entries()){
    const ms=raw.timeDeltas[i]/1000;
    total+=ms;
    const chain=[],seen=new Set();
    let key=id;
    while(key!==undefined){
      const f=nodes.get(key).callFrame,k=label(f);
      if(!calls.has(k))calls.set(k,{key:k,selfMs:0,inclusiveMs:0,
        src:f.url===scriptURL?source[f.lineNumber]?.slice(f.columnNumber,f.columnNumber+120):undefined});
      const entry=calls.get(k);
      if(!chain.length)entry.selfMs+=ms;
      if(!seen.has(k))entry.inclusiveMs+=ms;
      seen.add(k);chain.push(k);key=parents.get(key);
    }
    const path=chain.reverse().join(' > ');
    stacks.set(path,(stacks.get(path)||0)+ms);
  }
  function top(field){return [...calls.values()].sort((a,b)=>b[field]-a[field]).slice(0,100)
    .map(e=>({...e,selfMs:round(e.selfMs),inclusiveMs:round(e.inclusiveMs)}));}
  return {file,sha256:W.fileHash(file),intervalUs:500,samples:raw.samples.length,sampledMs:round(total),
    note:'Only the controlled skirmish is sampled. Timing includes profiler overhead. Sample weights are wall-time estimates from V8 timeDeltas, inclusive rows can overlap.',
    self:top('selfMs'),inclusive:top('inclusiveMs'),
    stacks:[...stacks].sort((a,b)=>b[1]-a[1]).slice(0,100).map(([stack,ms])=>({ms:round(ms),stack}))};
}
run(async(browser,base)=>{
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>report.errors.push(String(e.stack)));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    return u.origin===base||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();
  });
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const url=base+'/assets/'+meta.runtime;
  const served=page.waitForResponse(r=>r.url()===url&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(base+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded'});
  report.servedSHA256=await served;assert.equal(report.servedSHA256,fp.runtimeSHA256);
  const f=await(await page.waitForSelector('#game252')).contentFrame();
  await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__V23.test?.match&&window.__SCHEME21);
  await f.evaluate(()=>window.__SCHEME21.set('ark'));
  report.browser=await browser.version();
  const cdp=await page.context().newCDPSession(page);
  const marker='c.squads166=validSquads166(options.squads166);const seats149s=options.draftRoster149s';
  assert.equal(runtime.split(marker).length,2);
  const where=runtime.slice(0,runtime.indexOf(marker)).split('\n');
  await cdp.send('Debugger.enable');
  const bp=await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,
    condition:'('+install.toString()+')(options,'+JSON.stringify(roster)+')'});
  assert(bp.locations.length,'Missing script breakpoint');
  await f.locator('.heroCard[data-search234*="wisdel"]').first().click({timeout:12000});
  await f.locator('#draftQuick149s').click();
  await f.locator('#matchDeployment .deployCard.mine[data-hero="wisdel"]').waitFor({state:'visible',timeout:12000});
  await cdp.send('Debugger.disable');await cdp.detach();
  const err=await f.evaluate(()=>window.error253||(!window.perf253&&'Missing scope'));
  assert(!err,String(err));
  await f.locator('#matchDeployment').waitFor({state:'hidden'});
  await f.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active);
  const shot=async name=>{
    const file=dir+'/'+name+'.png';await page.screenshot({path:file});
    report.shots.push({name,file,sha256:W.fileHash(file)});
  };
  const measure=async(name,act)=>{
    const start=await f.evaluate(()=>window.perf253.start());
    if(name==='opening'){
      report.renderer=start.renderer;
      console.log('Renderer',report.renderer,'roster',start.heroes);
      assert(start.renderer&&!/swiftshader|software|llvmpipe|warp|basic render driver|softpipe/i.test(start.renderer),'Hardware GPU required');
      assert.deepEqual([...start.heroes].sort(),[...roster].sort());assert.equal(start.bots,9);assert(!start.online);
    }
    await act();
    const result=await f.evaluate(()=>window.perf253.stop());
    const s=report.stages[name]=summarize(name,start,result);
    console.log(name,s.frameMs,s.fps,'fps',s.over33,'>33ms',s.path,'distance');
  };
  await measure('opening',()=>page.waitForTimeout(4000));
  await f.evaluate(()=>document.activeElement?.blur());
  await measure('walk',async()=>{
    for(const key of ['KeyW','KeyD','KeyS','KeyA']){
      await page.keyboard.down(key);try{await page.waitForTimeout(1250);}finally{await page.keyboard.up(key);}
    }
  });
  await shot('walk');
  if(process.argv[3]==='uploads')await f.evaluate(()=>perf253.readTextures());
  if(profile){
    const trace=await page.context().newCDPSession(page);
    await trace.send('Profiler.enable');
    await trace.send('Profiler.setSamplingInterval',{interval:500});
    await trace.send('Profiler.start');
    await f.evaluate(setupSkirmish);
    let raw;
    await measure('combat',async()=>{
      await page.waitForTimeout(8000);
      raw=(await trace.send('Profiler.stop')).profile;
    });
    await trace.send('Profiler.disable');await trace.detach();
    report.profile=summarizeCPU(raw,url);
    assert(report.profile.samples>1000,'Insufficient samples');
  }else{
    await f.evaluate(setupSkirmish);
    await measure('combat',()=>page.waitForTimeout(8000));
  }
  report.diagnostics=await f.evaluate(()=>perf253.metrics());
  report.combat=await f.evaluate(finishSkirmish);
  await shot('combat');
  assert(report.stages.walk.path>1,'Insufficient walk');
  assert(report.combat.hits>0&&report.combat.attackers>=3&&report.combat.teams===2,'Insufficient combat');
  assert.equal(report.errors.length,0,report.errors[0]);
  if(process.argv[3]==='repeat2'){
    await f.locator('#exitMatchButton149x').click({timeout:5000});
    await f.locator('[data-exit-confirm149x]').click({timeout:5000});
    await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&!window.__EXPANSION.inspect().lan.active&&document.querySelector('#dukeTrialEntry234')?.getClientRects().length,null,{timeout:35000});
    report.afterExit=await f.evaluate(()=>({warm:__PERFORMANCE204_WARMUP.status(),fx:__DUKE234_VISUAL.status(),active:__EXPANSION.inspect().lan.active}));
    const w=report.afterExit.warm;
    assert(!report.afterExit.active&&!w.active&&!w.cleanupPending&&!w.ownedGpuTextures&&!w.leases);
  }
  report.passed=true;
}).catch(e=>{report.errors.push(String(e.stack));console.error(e);process.exitCode=1;}).finally(()=>{
  report.ended=new Date().toISOString();fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
  console.log(out,report.passed);
});

