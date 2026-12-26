// PERF-003 same-context lifecycle probe, based on preserved PERF-002 tool.
'use strict';
// Maintenance QA in one document/main WebGL context, not normal UI restart or
// frame-rate acceptance. Only the private loopback runtime response exposes run.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),{chromium}=require('./browser-dependencies.cjs');
const args={};for(const a of process.argv.slice(2)){const m=/^--(game|source|out|port|mode|observe-seconds|roster)=(.+)$/.exec(a);assert(m&&!Object.hasOwn(args,m[1]),'Unknown/duplicate option '+a);args[m[1]]=m[2];}
const roster=args.roster||'original';assert(['original','perf005'].includes(roster),'Unknown lifecycle roster');
const game=path.resolve(root,args.game||'.local/performance204/game'),sourceFile=path.resolve(root,args.source||'docs/releases/2.0.4-preview-source.json'),out=path.resolve(root,args.out||'reports/perf002/lifecycle-'+Date.now()),port=Number(args.port||19530);
const mode=args.mode||'lifecycle',observeSeconds=Number(args['observe-seconds']||30);assert(['lifecycle','attribution','resource-observation'].includes(mode));assert(Number.isFinite(observeSeconds)&&observeSeconds>=1&&observeSeconds<=60);assert(Number.isInteger(port)&&port>=1024&&port<=65533);assert(!fs.existsSync(out),'Fresh evidence directory required');fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),wait=ms=>new Promise(r=>setTimeout(r,ms)),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const meta=read(sourceFile),runtime=meta.runtime,runtimeFile=path.join(game,'assets',runtime),source=fs.readFileSync(runtimeFile,'utf8');assert.equal(sha(source),meta.runtimeSHA256);
for(const[n,m]of Object.entries(meta.roots||{}))assert.equal(sha(fs.readFileSync(path.join(game,n))),m.sha256,'Frozen root '+n);
const qaAnchor='window.__PERFORMANCE204_WARMUP=Object.freeze({status,cancel});',accessAnchor='window.__EXPANSION.ready=true;',foregroundAnchor="const output=new THREE.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'high-performance'});";for(const anchor of[qaAnchor,accessAnchor,foregroundAnchor])assert.equal(source.split(anchor).length,2);
const payload=source.replace(qaAnchor,'window.__PERFORMANCE204_WARMUP=Object.freeze({status,cancel,qaRun:run});').replace(accessAnchor,'window.__PERF204_EVAL=s=>eval(s);\n'+accessAnchor).replace(foregroundAnchor,foregroundAnchor+'window.__LIFECYCLE204_ATTACH?.(output);');new vm.Script(payload);
// Reuse frozen roster/RNG and native GL/audio probes without editing/running the
// performance runner. This extraction executes declarations only, no browser.
const harnessFile=path.join(root,'tools',roster==='perf005'?'measure-perf005-browser.cjs':'test-performance205-browser.cjs'),harness=fs.readFileSync(harnessFile,'utf8'),start=harness.indexOf('function initProbe(){'),end=harness.indexOf('async function free(',start);assert(start>=0&&end>start);
const shared={};vm.runInNewContext(harness.slice(start,end)+'\nglobalThis.probeInit=initProbe;globalThis.probeInstall=install;',shared);
const report={schema:1,taskId:'PERF-003',mode,kind:mode==='attribution'?'live post-entry GL owner attribution; not an FPS A/B':'same-document maintenance lifecycle QA; not normal menu restart or FPS test',passed:false,createdAt:new Date().toISOString(),runtimeSHA256:meta.runtimeSHA256,payloadSHA256:sha(payload),sourceReceiptSHA256:sha(fs.readFileSync(sourceFile)),harnessSHA256:sha(harness),sharedProbeSHA256:sha(harness.slice(start,end)),toolSHA256:sha(fs.readFileSync(__filename)),coreSHA256:meta.coreSHA256,configSHA256:meta.configSHA256,privateResponseChanges:['Expose only qaRun:run on private warmup API','Read-only scope accessor before ready','Attach current-draw semantic probe immediately after original foreground renderer construction'],rounds:[],errors:[],consoleErrors:[],telemetry:[],limitations:['A real menu/quick-game entrance is used before private maintenance calls. Repeated qaRun/combatClear are maintenance API QA, not user UI replay.','Main document/context identity is preserved. The original combatClear intentionally disposes the private foreground context, which may be recreated by the next run.','Retained map/character renderer resources need not be zero. Temporary warmup groups, leases, targets and retired foreground resources must release; persistent main resources must stay bounded.','Draw attribution wraps renderBufferDirect only to retain temporary material/object pointers during native calls, then records names/shader prefixes when a program-info query occurs. This has measurement overhead and is not a frame-rate measurement.','Desktop Edge on hardware GPU only, not physical Android or packaged host acceptance.']};
let child,proxy,browser,page;
report.limitations.push('Lifecycle verifies identical attempted prefab rows and stable retained materials; per-row covered/uncovered may differ across native factory state. Every actual difference remains in rounds.coverageDifference and uncovered is not promoted to passed. This does not prove every attempted particle effect is prepared.');
const evaluate=code=>page.evaluate(s=>window.__PERF204_EVAL(s),code);
const linkedProgramProbe=String.raw`(()=>{
 const shaders=new WeakMap(),programs=new WeakMap(),ids=new WeakMap();let nextId=0;window.__LIFECYCLE204_PROGRAMS={};
 const textureIds=new WeakMap(),contexts=new WeakMap();let nextTexture=0;window.__LIFECYCLE204_TEXTURES={};
 const context=gl=>{let s=contexts.get(gl);if(!s)contexts.set(gl,s={active:33984,bound:new Map()});return s;};
 const bindingTarget=t=>t>=34069&&t<=34074?34067:t;
 for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C){
  const wrap=(name,fn)=>{const old=C.prototype[name];if(old)C.prototype[name]=fn(old);};
  wrap('createTexture',old=>function(){const t=old.apply(this,arguments);if(t){const id=++nextTexture;textureIds.set(t,id);window.__LIFECYCLE204_TEXTURES[id]={id,canvas:this.canvas?.id||'(offscreen)',created:performance.now(),createdPhase:window.__PERF204_GL?.phase,deleted:false,uploads:0,images:{}};}return t;});
  wrap('deleteTexture',old=>function(t){const out=old.apply(this,arguments),r=window.__LIFECYCLE204_TEXTURES[textureIds.get(t)];if(r){r.deleted=true;r.deletedPhase=window.__PERF204_GL?.phase;}return out;});
  wrap('activeTexture',old=>function(t){const out=old.apply(this,arguments);context(this).active=t;return out;});
  wrap('bindTexture',old=>function(target,t){const out=old.apply(this,arguments),s=context(this);s.bound.set(s.active+':'+bindingTarget(target),textureIds.get(t)||null);return out;});
  wrap('texImage2D',old=>function(){const out=old.apply(this,arguments),args=[...arguments],s=context(this),id=s.bound.get(s.active+':'+bindingTarget(args[0])),r=window.__LIFECYCLE204_TEXTURES[id];if(r){const image=args.length===6?args[5]:args[8],width=args.length===6?image?.videoWidth||image?.naturalWidth||image?.width:args[3],height=args.length===6?image?.videoHeight||image?.naturalHeight||image?.height:args[4];r.uploads++;r.images[args[0]+':'+args[1]]={target:args[0],level:args[1],width,height,source:image?.currentSrc||image?.src||null,sourceType:image?.constructor?.name||null,phase:window.__PERF204_GL?.phase};}return out;});
  wrap('texStorage2D',old=>function(target,levels,format,width,height){const out=old.apply(this,arguments),s=context(this),id=s.bound.get(s.active+':'+bindingTarget(target)),r=window.__LIFECYCLE204_TEXTURES[id];if(r)r.storage={target,levels,format,width,height};return out;});
  wrap('texSubImage2D',old=>function(){const out=old.apply(this,arguments),args=[...arguments],s=context(this),id=s.bound.get(s.active+':'+bindingTarget(args[0])),r=window.__LIFECYCLE204_TEXTURES[id];if(r){const image=args.length===7?args[6]:args[8],width=args.length===7?image?.videoWidth||image?.naturalWidth||image?.width:args[4],height=args.length===7?image?.videoHeight||image?.naturalHeight||image?.height:args[5];r.uploads++;r.images[args[0]+':'+args[1]]={target:args[0],level:args[1],width,height,source:image?.currentSrc||image?.src||null,sourceType:image?.constructor?.name||null,phase:window.__PERF204_GL?.phase};}return out;});
  wrap('createShader',old=>function(type){const s=old.apply(this,arguments);if(s)shaders.set(s,{type,source:null});return s;});
  wrap('shaderSource',old=>function(shader,source){const item=shaders.get(shader);if(item)item.source=source;return old.apply(this,arguments);});
  wrap('attachShader',old=>function(program,shader){let list=programs.get(program);if(!list)programs.set(program,list=[]);list.push(shader);return old.apply(this,arguments);});
  wrap('getProgramInfoLog',old=>function(program){const prior=window.__LIFECYCLE204_CURRENT_PROGRAM;let id=ids.get(program);if(!id){id=++nextId;ids.set(program,id);window.__LIFECYCLE204_PROGRAMS[id]=(programs.get(program)||[]).map(s=>({...shaders.get(s)}));}window.__LIFECYCLE204_CURRENT_PROGRAM=id;try{return old.apply(this,arguments)}finally{window.__LIFECYCLE204_CURRENT_PROGRAM=prior;}});
 }
})()`;
const attribution=String.raw`(()=>{
 let current=null;const seen=new WeakSet();window.__LIFECYCLE204_ATTACH=r=>{if(seen.has(r))return r;seen.add(r);const original=r.renderBufferDirect;r.renderBufferDirect=function(cam,sc,geo,mat,obj){const previous=current;current={renderer:r,mat,obj};try{return original.apply(this,arguments)}finally{current=previous}};return r;};
 window.__LIFECYCLE204_ATTACH(renderer);const rows=window.__PERF204_GL.rows,push=rows.push;rows.push=function(row){if(row.name==='getProgramInfoLog'){row.linkedProgram=window.__LIFECYCLE204_CURRENT_PROGRAM||null;row.warmupActive=!!window.__PERFORMANCE204_WARMUP?.status?.().active;if(current){const chain=[];for(let o=current.obj;o&&chain.length<8;o=o.parent)chain.push({name:o.name||'',type:o.type||''});const r=current.renderer,target=r.getRenderTarget(),m=current.mat,sys=NATIVE10.systems.find(s=>s.mesh===current.obj);row.owner={canvas:r.domElement?.id,chain,nativeSourcePath:sys?.r?.path||null,renderer:{outputEncoding:r.outputEncoding,target:target?{cube:!!target.isWebGLCubeRenderTarget,textureEncoding:target.texture?.encoding}:null},material:{name:m?.name||'',type:m?.type||'',vertexPrefix:m?.vertexShader?.slice(0,120)||null,fragmentPrefix:m?.fragmentShader?.slice(0,120)||null}};}}return push.apply(this,arguments);};
})()`;
const maintenance=String.raw`(()=>{
 const L=window.__LIFECYCLE204={match:local23,savedSpeed:gameSpeed,timeOrigin:performance.timeOrigin,main:renderer,mainContext:renderer.getContext(),foregrounds:[],job:null,jobError:null};
 const info=r=>({memory:{...r.info.memory},programs:r.info.programs?.length||0,contextLost:r.getContext().isContextLost()});
 L.resources=()=>{const fg=window.__NATIVE_FOREGROUND193?.state?.();if(fg?.active){const r=window.__JIAN193.performance204.ensureForeground();if(!L.foregrounds.includes(r))L.foregrounds.push(r);}const textures=Object.values(window.__LIFECYCLE204_TEXTURES||{}).filter(t=>!t.deleted&&t.canvas===renderer.domElement.id);return{timeOrigin:performance.timeOrigin,sameMainRenderer:renderer===L.main,sameMainContext:renderer.getContext()===L.mainContext,sameMatch:local23===L.match,gameSpeed,main:info(renderer),foreground:fg,foregroundContexts:L.foregrounds.map(info),liveMainTextures:textures,native:{groups:NATIVE10.groups.length,systems:NATIVE10.systems.length,jianGroups:window.__JIAN193.performance204.S.groups.size,cacheMaterials:NATIVE_CACHE173.materials.size,cacheGeometry:NATIVE_CACHE173.geometry.length,cacheBytes:NATIVE_CACHE173.bytes,textureObjects:NATIVE10.textures.size},warmup:window.__PERFORMANCE204_WARMUP.status(),audioStarts:window.__PERF204_GL.audio.length,sceneChildren:scene.children.length,cameraMask:camera.layers.mask,mainTarget:renderer.getRenderTarget()?.uuid||null};};
 L.capture=()=>({authority:JSON.stringify(['A','E',null].map(team=>local23.snapshot(team))),publicSnapshot:JSON.stringify(LAN.snapshot),players:JSON.stringify(local23.players.map(p=>({id:p.id,hp:p.hp,mp:p.mp,alive:p.alive,x:p.x,z:p.z,skillCd:p.skillCd,buffs:p.buffs,items:p.items}))),map:JSON.stringify(local23.map),solids:JSON.stringify(local23.c.solids)});
 L.begin=()=>{gameSpeed=0;return L.resources();};
 L.clear=()=>{combatClear();return L.resources();};
 L.run=()=>{L.jobError=null;const p=window.__PERFORMANCE204_WARMUP.qaRun(LAN.snapshot);L.job=p;p.catch(e=>{L.jobError=String(e)});return L.resources();};
 L.cancel=()=>{window.__PERFORMANCE204_WARMUP.cancel();return L.resources();};
 L.resume=()=>{if(local23===L.match)gameSpeed=L.savedSpeed;return L.resources();};
 return L.resources();
})()`;
async function free(p){await new Promise((yes,no)=>{const s=net.createServer();s.once('error',no);s.listen(p,'127.0.0.1',()=>s.close(yes));});}
async function telemetry(label){if(!page||page.isClosed())return;try{const data=await Promise.race([page.evaluate(()=>({gl:window.__PERF204_GL?.rows||[],audio:window.__PERF204_GL?.audio||[],status:window.__PERFORMANCE204_WARMUP?.status?.(),jobError:window.__LIFECYCLE204?.jobError,linkedPrograms:window.__LIFECYCLE204_PROGRAMS||{}})),wait(4000).then(()=>{throw Error('telemetry timeout');})]);for(const row of data.gl){if(row.linkedProgram&&data.linkedPrograms[row.linkedProgram])row.linkedProgramSHA256=sha(JSON.stringify(data.linkedPrograms[row.linkedProgram]));}data.linkedPrograms=Object.fromEntries(Object.entries(data.linkedPrograms).map(([id,shaders])=>[id,{sha256:sha(JSON.stringify(shaders)),shaders}]));report.telemetry.push({label,...data});}catch(e){report.telemetry.push({label,error:String(e)});}}
async function clean(){await page.waitForFunction(()=>{const s=window.__PERFORMANCE204_WARMUP?.status?.();return s&&!s.active&&!s.cleanupPending&&s.queue===0;},null,{timeout:15000});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
function captureHash(value){return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,sha(v)]));}
function attemptedRows(status){return [...new Set([...status.covered,...status.uncovered].filter(x=>/^(jian|particle|ordinary)\//.test(x)).map(x=>x.replace(/: \d+\/\d+ layers retained$/,'')))].sort();}
function stable(before,after,label){assert.deepEqual(captureHash(after),captureHash(before),label+' authority/public snapshot/vision/HP state');}
function released(resources,base,label){
 report.lastReleaseCheck={label,resources,baseline:base};
 assert(resources.sameMainRenderer&&resources.sameMainContext&&resources.sameMatch,label+' must remain in one main context and Match');assert.equal(resources.timeOrigin,base.timeOrigin);assert.equal(resources.warmup.cleanupPending,false);assert.equal(resources.warmup.queue,0,label+' warmup queue');assert.equal(resources.warmup.leases,0);assert.equal(resources.warmup.errors.length,0);assert.equal(resources.native.jianGroups,0);assert.equal(resources.native.groups,base.native.groups);assert.equal(resources.native.systems,base.native.systems);assert.equal(resources.foreground.active,false);assert.equal(resources.foreground.canvasCount,0);assert.equal(resources.foreground.trackedGeometry,0);
 // Three's renderer.dispose() does not reset WebGLInfo.memory or its historical
 // programs-array reference. Keep those raw counters, but use the actual lost
 // context plus no active/tracked canvas/geometry as retirement evidence.
 for(const r of resources.foregroundContexts)assert.equal(r.contextLost,true,label+' retired FG context must really be lost');
 assert(resources.main.memory.geometries<=base.main.memory.geometries+4,label+' main geometry bound');assert(resources.main.memory.textures<=base.main.memory.textures+4,label+' main texture bound');assert(resources.main.programs<=base.main.programs+8,label+' main program bound');assert.equal(resources.cameraMask,base.cameraMask);assert.equal(resources.mainTarget,base.mainTarget);assert.equal(resources.audioStarts,base.audioStarts,label+' must not start audio');
}
function verifyReleased(resources,base,label){try{released(resources,base,label);}catch(e){if(mode!=='resource-observation'||!/main (geometry|texture|program) bound/.test(e.message))throw e;(report.resourceBoundViolations??=[]).push({label,error:String(e),resources,baseline:base});}}
function retainedPeak(status) {
 return {leases:status.leases, ownedGpuTextures:status.ownedGpuTextures};
}
async function settleCleared(label) {
 // A paused match still completes asynchronous image registration and renderer uploads.
 // Require the same live resource counts for a quiet interval before comparing snapshots.
 const result=await evaluate(`(async()=>{
  const start=performance.now(), changes=[];
  let previous, stableSince=start, resources;
  while(performance.now()-start<10000){
   resources=__LIFECYCLE204.resources();
   const r=resources, elapsed=Math.round(performance.now()-start);
   const counts={main:r.main,liveGLTextures:r.liveMainTextures.length,native:r.native,children:r.sceneChildren,
    leases:r.warmup.leases,ownedGpuTextures:r.warmup.ownedGpuTextures,queued:r.warmup.queue,
    active:r.warmup.active,cleanupPending:r.warmup.cleanupPending,
    foreground:[r.foreground.active,r.foreground.canvasCount,r.foreground.trackedGeometry]};
   const key=JSON.stringify(counts);
   if(key!==previous){changes.push({elapsed,counts});previous=key;stableSince=performance.now();}
   if(performance.now()-stableSince>=750)return {stable:true,changes,resources};
   await new Promise(resolve=>setTimeout(resolve,75));
  }
  return {stable:false,changes,resources};
 })()`);
 (report.cleanupSettling??=[]).push({label,stable:result.stable,changes:result.changes});
 assert(result.stable,label+' must reach a stable resource count within 10 seconds');
 return result.resources;
}
function exactRelease(resources, baseline, label) {
 verifyReleased(resources, baseline, label);
 assert.deepEqual(retainedPeak(resources.warmup), {leases:0, ownedGpuTextures:0}, label+' temporary resources');
 assert.equal(resources.native.groups,0,label+' temporary native groups');
 assert.equal(resources.native.systems,0,label+' temporary native systems');
 assert.deepEqual(resources.native,baseline.native,label+' native cache and live resources');
 assert.deepEqual(resources.main,baseline.main,label+' live main renderer resources');
 assert.equal(resources.liveMainTextures.length,baseline.liveMainTextures.length,label+' live GL textures');
 assert.equal(resources.sceneChildren,baseline.sceneChildren,label+' scene children');
}
async function comparableRounds(unchanged,baseline) {
 const resources=()=>evaluate('__LIFECYCLE204.resources()');
 const snapshot=()=>evaluate('__LIFECYCLE204.capture()');
 const cold=report.entry.warmup;
 report.coldEntryPeak=retainedPeak(cold);
 for(let i=0;i<3;i++) {
  const label='round '+i;
  const round={index:i,before:null,warmed:null,after:null};
  report.rounds.push(round);
  await page.evaluate(n=>window.__PERF204_GL.phase='maintenance-run-'+n,i);
  let warmSnapshot;
  try {
   round.before=await resources();
   exactRelease(round.before,baseline,label+' before');
   await evaluate('__LIFECYCLE204.run()');
   await clean();
   round.warmed=await resources();
   warmSnapshot=await snapshot();
  } finally {
   // Keep the actual observed state even when the run times out or an assertion fails.
   if(!round.warmed) round.warmed=await resources().catch(()=>null);
   try {
    await evaluate('__LIFECYCLE204.clear()');
    await clean();
   } finally {
    round.after=await resources().catch(()=>null);
    round.after=await settleCleared(label+' clear');
   }
  }
  const warmed=round.warmed.warmup;
  round.peak=retainedPeak(warmed);
  round.coldEntryDelta=Object.fromEntries(Object.entries(round.peak).map(([k,v])=>[k,v-report.coldEntryPeak[k]]));
  if(i) round.previousRoundDelta=Object.fromEntries(Object.entries(round.peak).map(([k,v])=>[k,v-report.rounds[i-1].peak[k]]));
  round.attemptedRows=attemptedRows(warmed).length;
  round.coverageDifference={lost:cold.covered.filter(x=>!warmed.covered.includes(x)),gained:warmed.covered.filter(x=>!cold.covered.includes(x))};
  stable(unchanged,warmSnapshot,label+' warmup');
  assert(warmed.leases>0&&warmed.leases<=warmed.maxLeases);
  assert.equal(warmed.queue,0);assert.equal(warmed.timedOut,0);assert.equal(warmed.errors.length,0);
  assert.deepEqual(attemptedRows(warmed),attemptedRows(cold),'same roster must attempt the same exact prefab rows');
  assert(warmed.covered.length>0);
  assert.equal(round.warmed.audioStarts,round.before.audioStarts);
  exactRelease(round.after,baseline,label+' clear');
  stable(unchanged,await snapshot(),label+' clear');
  await telemetry('round-'+i);
  fs.writeFileSync(path.join(out,'report.partial.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({round:i,peak:round.peak,coldEntryDelta:round.coldEntryDelta,main:round.after.main}));
 }
 const peaks=report.rounds.map(round=>round.peak);
 report.rewarmComparison={
  peaks,
  equalLeasePeaks:peaks.every(peak=>peak.leases===peaks[0].leases),
  equalTexturePeaks:peaks.every(peak=>peak.ownedGpuTextures===peaks[0].ownedGpuTextures),
 };
}
async function main(){
 await free(port);await free(port+1);child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port),'--managed-host'],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(out,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays')}});
 let ready=false;for(let i=0;i<100;i++){ready=await new Promise(r=>http.get('http://127.0.0.1:'+port+'/api/status',s=>{s.resume();r(s.statusCode===200)}).on('error',()=>r(false)));if(ready)break;await wait(100);}assert(ready,'Local server unavailable');
 proxy=http.createServer((req,res)=>{if(req.url.split('?')[0]==='/assets/'+runtime){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(payload)});return res.end(payload);}const r=http.request({host:'127.0.0.1',port,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+port,...(req.headers.origin?{origin:'http://127.0.0.1:'+port}:{})}},s=>{res.writeHead(s.statusCode,s.headers);s.pipe(res);});r.on('error',e=>{res.writeHead(502);res.end(String(e));});req.pipe(r);});await new Promise(r=>proxy.listen(port+1,'127.0.0.1',r));
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});report.browserVersion=browser.version();const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1.5,serviceWorkers:'block'});
 await ctx.route('**/*',route=>{const u=new URL(route.request().url());return['127.0.0.1','localhost'].includes(u.hostname)||['data:','blob:'].includes(u.protocol)?route.continue():route.abort();});await ctx.addInitScript({content:'('+shared.probeInit.toString()+')();\n'+linkedProgramProbe});page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.stack||String(e)));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text().slice(0,600));});
 await page.goto('http://127.0.0.1:'+(port+1)+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__PERF204_EVAL&&window.__PERFORMANCE204_WARMUP?.qaRun,null,{timeout:150000});await evaluate('window.__PERF204_RANDOM_ROSTER=false');await evaluate(shared.probeInstall);await evaluate(attribution);await page.evaluate(()=>window.__SCHEME21.set('lol'));
 await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();await page.locator('#draftQuick149s').click();await page.waitForFunction(()=>{const d=document.getElementById('matchDeployment'),s=window.__PERFORMANCE204_WARMUP?.status?.();return window.__V23?.test?.match?.()&&(!d||d.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&s&&!s.active&&!s.cleanupPending;},null,{timeout:150000});
 report.entry=await page.evaluate(()=>window.__PERF204.state());assert(report.entry.gl&&!/SwiftShader|llvmpipe|software/i.test(report.entry.gl.renderer),'Hardware GPU required');assert(report.entry.local&&!report.entry.online&&report.entry.hero==='wisdel');assert.equal(report.entry.roster.length,10);assert(report.entry.roster.some(p=>p.hero==='jian'));
 if(mode==='attribution'){
  await page.evaluate(()=>window.__PERF204_GL.phase='attribution-live');report.observation={seconds:observeSeconds,before:await page.evaluate(()=>window.__PERF204.state())};await wait(observeSeconds*1000);report.observation.after=await page.evaluate(()=>window.__PERF204.state());await telemetry('live-attribution');const rows=report.telemetry.at(-1).gl.filter(r=>r.phase==='attribution-live'&&r.name==='getProgramInfoLog');report.observation.queries=rows.length;report.observation.owners=Object.values(rows.reduce((all,r)=>{const key=JSON.stringify({canvas:r.canvas,owner:r.owner});const item=all[key]??=( {key:JSON.parse(key),count:0,totalMs:0,maxMs:0} );item.count++;item.totalMs+=r.dt;item.maxMs=Math.max(item.maxMs,r.dt);return all;},{})).sort((a,b)=>b.totalMs-a.totalMs);await page.screenshot({path:path.join(out,'live-attribution.png')});assert.equal(report.errors.length,0);report.passed=true;return;
 }
 await evaluate(maintenance);await evaluate('__LIFECYCLE204.begin()');await clean();
 const unchanged=await evaluate('__LIFECYCLE204.capture()');await evaluate('__LIFECYCLE204.clear()');await clean();const baseline=roster==='perf005'&&mode==='lifecycle'?await settleCleared('baseline'):await evaluate('__LIFECYCLE204.resources()');report.baseline=baseline;report.snapshotHashes=captureHash(unchanged);stable(unchanged,await evaluate('__LIFECYCLE204.capture()'),'initial combatClear');verifyReleased(baseline,baseline,'baseline');
 if(roster==='perf005'&&mode==='lifecycle') await comparableRounds(unchanged,baseline);
 else for(let i=0;i<3;i++){
  await page.evaluate(n=>window.__PERF204_GL.phase='maintenance-run-'+n,i);const before=await evaluate('__LIFECYCLE204.resources()');await evaluate('__LIFECYCLE204.run()');await clean();const warmed=await evaluate('__LIFECYCLE204.resources()');stable(unchanged,await evaluate('__LIFECYCLE204.capture()'),'round '+i+' warmup');assert(warmed.warmup.leases>0&&warmed.warmup.leases<=warmed.warmup.maxLeases);assert.equal(warmed.warmup.queue,0);assert.equal(warmed.warmup.timedOut,0);assert.equal(warmed.warmup.errors.length,0);assert.deepEqual(attemptedRows(warmed.warmup),attemptedRows(report.entry.warmup),'same roster must attempt the same exact prefab rows');assert.equal(warmed.warmup.leases,report.entry.warmup.leases,'same roster must retain a stable material bound');assert(warmed.warmup.covered.length>0);assert.equal(warmed.audioStarts,before.audioStarts);await evaluate('__LIFECYCLE204.clear()');await clean();const after=await evaluate('__LIFECYCLE204.resources()');verifyReleased(after,baseline,'round '+i);stable(unchanged,await evaluate('__LIFECYCLE204.capture()'),'round '+i+' clear');report.rounds.push({index:i,before,warmed,after,attemptedRows:attemptedRows(warmed.warmup).length,coverageDifference:{lost:report.entry.warmup.covered.filter(x=>!warmed.warmup.covered.includes(x)),gained:warmed.warmup.covered.filter(x=>!report.entry.warmup.covered.includes(x))}});await telemetry('round-'+i);fs.writeFileSync(path.join(out,'report.partial.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({round:i,leases:warmed.warmup.leases,main:after.main,foreground:after.foreground}));
 }
 await page.evaluate(()=>window.__PERF204_GL.phase='maintenance-cancel');await evaluate('__LIFECYCLE204.run()');await page.waitForFunction(()=>{const s=window.__PERFORMANCE204_WARMUP.status();return s.active&&s.cleanupPending&&s.leases>0;},null,{timeout:10000});const pending=await evaluate('__LIFECYCLE204.resources()'),immediate=await evaluate('__LIFECYCLE204.cancel()');report.cancellation={pending,immediate};await clean();const cancelled=await evaluate('__LIFECYCLE204.resources()');report.cancellation.afterCleanup=cancelled;assert.equal(cancelled.warmup.leases,0);assert.equal(cancelled.warmup.cleanupPending,false);assert.equal(cancelled.native.jianGroups,0);stable(unchanged,await evaluate('__LIFECYCLE204.capture()'),'cancel after async cleanup');await evaluate('__LIFECYCLE204.clear()');await clean();const afterCancelClear=await evaluate('__LIFECYCLE204.resources()');verifyReleased(afterCancelClear,baseline,'cancel clear');report.cancellation.afterClear=afterCancelClear;
 if(roster==='perf005'&&mode==='lifecycle') {
  report.cancellation.afterSettledClear=await settleCleared('cancel clear');
  exactRelease(report.cancellation.afterSettledClear,baseline,'cancel clear');
  assert(report.rewarmComparison.equalLeasePeaks,'three cleared runs must reach identical retained-material peaks');
 }
 report.restored=await evaluate('__LIFECYCLE204.resume()');assert.equal(report.restored.gameSpeed,report.entry.gameSpeed);await telemetry('complete');await page.screenshot({path:path.join(out,'same-context-final.png')});report.shaderErrors=report.consoleErrors.filter(s=>/THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID|ERROR:\s*\d+:\d+/i.test(s));assert.equal(report.shaderErrors.length,0);assert.equal(report.errors.length,0);report.passed=mode!=='resource-observation';if(mode==='resource-observation'){report.diagnosticOnly=true;process.exitCode=report.resourceBoundViolations?.length?1:0;}
}
main().catch(async e=>{report.error=e.stack;process.exitCode=1;console.error(e.stack);await telemetry('failure');try{await page?.screenshot({path:path.join(out,'failure.png'),timeout:5000});}catch{}}).finally(async()=>{try{if(page&&!page.isClosed()){await evaluate('if(window.__LIFECYCLE204){__LIFECYCLE204.cancel();__LIFECYCLE204.clear();__LIFECYCLE204.resume()}');await telemetry('finally');}}catch(e){report.finalCleanupError=String(e);}await browser?.close().catch(()=>{});proxy?.closeAllConnections();if(proxy)await new Promise(r=>proxy.close(r));child?.kill();report.productSourceUnchanged=sha(fs.readFileSync(runtimeFile))===meta.runtimeSHA256;if(!report.productSourceUnchanged){report.passed=false;process.exitCode=1;}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,out,productSourceUnchanged:report.productSourceUnchanged,error:report.error}));});
