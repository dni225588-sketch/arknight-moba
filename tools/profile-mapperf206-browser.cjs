'use strict';
// MAP-PERF-206 diagnostic only. The runtime scope accessor is streamed through
// a private loopback proxy; no product, source receipt, or historical tool is edited.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const options = {};
for (const a of process.argv.slice(2)) {
  const m = /^--(game|source|out|port|scheme|warmup|seconds|dpr|scene-only)=(.+)$/.exec(a);
  assert(m && !Object.hasOwn(options, m[1]), 'Unknown or duplicate option: ' + a);
  options[m[1]] = m[2];
}
const sourceFile = path.resolve(root, options.source || 'docs/releases/HEX-007-b1-source.json');
const meta = JSON.parse(fs.readFileSync(sourceFile, 'utf8'));
const game = path.resolve(root, options.game || meta.game);
const out = path.resolve(root, options.out || 'reports/mapperf206/profile-' + Date.now());
const port = Number(options.port || 19744), warmup = Number(options.warmup || 30);
const seconds = Number(options.seconds || 20), dpr = Number(options.dpr || 1.5);
const scheme = options.scheme || 'ark';
const sceneOnly = options['scene-only'] === '1';
assert(options['scene-only'] === undefined || ['0', '1'].includes(options['scene-only']));
assert(Number.isInteger(port) && port >= 1024 && port <= 65533);
assert(warmup >= 0 && warmup <= 120 && seconds >= 5 && seconds <= 60);
assert(dpr >= .5 && dpr <= 3 && ['ark', 'lol'].includes(scheme));
assert(!fs.existsSync(out), 'Fresh diagnostic evidence directory required');
fs.mkdirSync(out, { recursive: true });
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const source = fs.readFileSync(path.join(game, 'assets', meta.runtime), 'utf8');
assert.equal(sha(source), meta.runtimeSHA256, 'Runtime must match its locked source receipt');
for (const [n, m] of Object.entries(meta.roots || {})) {
  assert.equal(sha(fs.readFileSync(path.join(game, n))), m.sha256, 'Root differs: ' + n);
}
const anchor = 'window.__EXPANSION.ready=true;';
assert.equal(source.split(anchor).length, 2);
const access = 'window.__MAP_PERF206_EVAL=s=>eval(s);\n';
const payload = Buffer.from(source.replace(anchor, access + anchor));
const report = {
  schema: 1, taskId: 'MAP-PERF-206', kind: sceneOnly ? 'Single actual-frame render submissions; not FPS A/B' : 'Independent CPU attribution profile, not FPS A/B',
  createdAt: new Date().toISOString(), passed: false, game,
  sourceReceipt: path.relative(root, sourceFile).replaceAll('\\', '/'),
  sourceReceiptSHA256: sha(fs.readFileSync(sourceFile)), runtimeSHA256: meta.runtimeSHA256,
  harnessSHA256: sha(fs.readFileSync(__filename)), payloadSHA256: sha(payload),
  scheme, warmupSeconds: warmup, requestedProfileSeconds: sceneOnly ? 0 : seconds, sceneOnly,
  instrumentation: { productFilesWritten: false, privateResponseScopeAccessor: true,
    controlledLegalRoster: true, coreRandomSeed: '0x2468ace1', samplingIntervalMicroseconds: sceneOnly ? null : 1000,
    shaderValidationUnchanged: true, visualQualityChanged: false, gameSpeedChanged: false,
    noTeleport: true, softwareGPUForbidden: true },
  limitations: [
    'CPU sampling and timing wrappers add overhead. This run attributes CPU work and is not an FPS improvement comparison.',
    'Profile samples and timed frames trim their first and last one second to exclude profiler start/stop boundaries.',
    'Hardware headless Edge is not a packaged-launcher or Android measurement. Audio is muted and not listening-tested.',
    'Main Three.js draw statistics exclude independent Spine/foreground renderers. Their CPU scopes are measured separately.',
    'Nested timing scopes overlap and must not be added as disjoint CPU categories.',
    'Scene counts are checkpoint potential geometry/material counts, not GPU execution time or physical VRAM.',
    'The normal offline menu starts a real Match with a disclosed fixed legal roster/RNG; real variable dt can diverge combat.',
    'No Hex selection/loadout fixture or mode comparison is performed.'
  ], stages: [], errors: [], consoleErrors: [], blockedExternal: []
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const summary = values => {
  const a = values.filter(Number.isFinite).sort((a, b) => a - b);
  const p = n => a[Math.min(a.length - 1, Math.floor(a.length * n))] || 0;
  return { n: a.length, mean: a.reduce((s, x) => s + x, 0) / Math.max(1, a.length),
    p50: p(.5), p95: p(.95), p99: p(.99), max: a.at(-1) || 0,
    over33: a.filter(x => x > 33.333).length, over50: a.filter(x => x > 50).length,
    over100: a.filter(x => x > 100).length };
};
function topCPU(profile) {
  const nodes = new Map(profile.nodes.map(n => [n.id, n]));
  const parents = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parents.set(c, n.id);
  const self = new Map(), inclusive = new Map();
  let time = 0, kept = 0;
  const end = (profile.endTime - profile.startTime) / 1000;
  for (let i = 0; i < (profile.samples || []).length; i++) {
    const fullUs = profile.timeDeltas?.[i] || 0, intervalStart = time; time += fullUs / 1000;
    const us = Math.max(0, Math.min(time, end - 1000) - Math.max(intervalStart, 1000)) * 1000;
    if (!us) continue;
    kept += us;
    let id = profile.samples[i]; self.set(id, (self.get(id) || 0) + us);
    const seen = new Set();
    while (id && !seen.has(id)) {
      seen.add(id); inclusive.set(id, (inclusive.get(id) || 0) + us); id = parents.get(id);
    }
  }
  const sourceLines = source.split('\n');
  const list = map => [...map].map(([id, us]) => {
    const n = nodes.get(id), f = n?.callFrame || {};
    return { name: f.functionName || '(anonymous)', url: f.url || '', line: (f.lineNumber || 0) + 1,
      column: (f.columnNumber || 0) + 1, milliseconds: us / 1000,
      percentOfKeptSamples: 100 * us / Math.max(1, kept),
      sourceHint: f.url?.includes(meta.runtime) ? (sourceLines[f.lineNumber] || '').trim().slice(0, 190) : '' };
  }).sort((a, b) => b.milliseconds - a.milliseconds).slice(0, 45);
  return { requestedIntervalMicroseconds: 1000, profilerDurationMs: end,
    keptSampleTimeMs: kept / 1000, trimEachBoundaryMs: 1000,
    self: list(self), inclusive: list(inclusive) };
}
function initProbe() {
  localStorage.setItem('ark-scheme-chosen', '1');
  localStorage.setItem('ark_music_v2', JSON.stringify({ enabled: false }));
  const q = window.__MAP_PERF206_GL = { rectReads: 0, foregroundClears: 0 };
  const rect = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (...a) {
    if (this.id === 'map') q.rectReads++; return rect.apply(this, a);
  };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) {
    const clear = C.prototype.clear;
    if (!clear || clear.__mapPerf206) continue;
    const wrapped = function (...a) {
      if (this.canvas?.id === 'jianForeground193') q.foregroundClears++;
      return clear.apply(this, a);
    };
    Object.defineProperty(wrapped, '__mapPerf206', { value: true }); C.prototype.clear = wrapped;
  }
}
const install = String.raw`(()=>{
 if(window.__MAP_PERF206)throw Error('Probe already installed');
 const q=window.__MAP_PERF206={active:false,rows:[],calls:{},last:0,long:[],start:0,constructorCalls:0};
 const timed=(key,fn)=>function(...a){if(!q.active)return fn.apply(this,a);const t=performance.now();try{return fn.apply(this,a)}finally{(q.calls[key]||(q.calls[key]=[])).push({t,dt:performance.now()-t})}};
 let seed=0x2468ace1,depth=0;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),rng=fn=>function(...a){if(depth)return fn.apply(this,a);const old=Math.random;Math.random=rand;depth++;try{return fn.apply(this,a)}finally{depth--;Math.random=old}};
 const p=CORE23.Match.prototype;p.intent=timed('core.intent',rng(p.intent));p.tick=timed('core.tick',rng(p.tick));p.snapshot=timed('core.snapshot',p.snapshot);
 CORE23.Match=new Proxy(CORE23.Match,{construct(target,args,newTarget){q.constructorCalls++;return rng(()=>Reflect.construct(target,args,newTarget))();}});
 const start=startLocal23;startLocal23=function(options={}){const keys=['wisdel','nearl2','bagpipe','gladiia','silence2','jian','dionysus','exusiai','wisdel','ulpian'];return start.call(this,{...options,draftRoster149s:keys.map((hero,i)=>({id:i===0?'local23':'qa204-'+i,name:'QA '+i,hero,team:i<5?'A':'E',bot:i!==0,summons:['flash','ignite']}))})};
 for(const k of ['lanSync','syncLocal23','updateEntities23','drawMinimap','bloomRender','nTick10','skeletonLanTick1513']){try{const fn=eval(k);if(typeof fn==='function')eval(k+'=timed(k,fn)')}catch{}}
 if(typeof fxRenderer!=='undefined'&&typeof fxRenderer.drawSkeleton==='function')fxRenderer.drawSkeleton=timed('spine.drawSkeleton',fxRenderer.drawSkeleton);
 renderer.render=timed('three.main.render',renderer.render);
 const original=frame;frame=function(now){if(!q.active)return original.apply(this,arguments);const old=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();const t=performance.now();try{return original.apply(this,arguments)}finally{q.rows.push({time:performance.now(),gameTime:local23?.t,x:charX,z:charZ,dt:q.last?now-q.last:0,cpu:performance.now()-t,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});q.last=now;renderer.info.autoReset=old}};
 const compact=(x,depth=0)=>{if(x===null||typeof x==='string'||typeof x==='number'||typeof x==='boolean')return x;if(Array.isArray(x))return {arrayLength:x.length};if(typeof x!=='object')return String(x);if(depth>=4)return {objectKeys:Object.keys(x).length};return Object.fromEntries(Object.entries(x).slice(0,70).filter(([,v])=>typeof v!=='function').map(([k,v])=>[k,compact(v,depth+1)]))};
 q.scene=()=>{
   const totals={objects:0,meshes:0,instancedMeshes:0,instances:0,visibleMeshes:0,frustumVisibleMeshes:0,potentialTriangles:0,visiblePotentialTriangles:0,castShadowMeshes:0,receiveShadowMeshes:0,transparentMeshes:0};
   const materials=new Map(),geometries=new Set(),categories={},roots=[],proj=new THREE.Matrix4(),frustum=new THREE.Frustum();
   camera.updateMatrixWorld();proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(proj);
   const hasFlag=(o,k)=>{for(let p=o;p;p=p.parent)if(p.userData?.[k])return true;return false};
   const cat=o=>hasFlag(o,'grass188')?'grass188':hasFlag(o,'city187Boundary')?'city187Boundary':hasFlag(o,'city187')||hasFlag(o,'cityGround187')?'city187Other':hasFlag(o,'board188')?'board188':hasFlag(o,'brush9')?'brushOther':'other';
   scene.updateMatrixWorld();scene.traverse(o=>{totals.objects++;if(!o.isMesh)return;totals.meshes++;const group=cat(o),c=categories[group]||(categories[group]={meshes:0,visibleMeshes:0,frustumVisibleMeshes:0,potentialTriangles:0,visiblePotentialTriangles:0,materials:new Set(),geometries:new Set()});c.meshes++;
     let visible=true;for(let p=o;p;p=p.parent)if(p.visible===false){visible=false;break;}const count=o.isInstancedMesh?o.count:1;const triangles=(o.geometry?.index?.count||o.geometry?.attributes?.position?.count||0)/3*count;
     totals.potentialTriangles+=triangles;c.potentialTriangles+=triangles;
     if(o.isInstancedMesh){totals.instancedMeshes++;totals.instances+=count;}
     if(visible){totals.visibleMeshes++;c.visibleMeshes++;totals.visiblePotentialTriangles+=triangles;c.visiblePotentialTriangles+=triangles;if(!o.frustumCulled||frustum.intersectsObject(o)){totals.frustumVisibleMeshes++;c.frustumVisibleMeshes++;}}
     if(o.castShadow)totals.castShadowMeshes++;if(o.receiveShadow)totals.receiveShadowMeshes++;
     if(o.geometry){geometries.add(o.geometry.uuid);c.geometries.add(o.geometry.uuid);}
     const list=Array.isArray(o.material)?o.material:[o.material];if(list.some(m=>m?.transparent))totals.transparentMeshes++;
     for(const m of list)if(m){c.materials.add(m.uuid);const mm=materials.get(m.uuid)||{type:m.type,name:m.name||'',uses:0,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side};mm.uses++;materials.set(m.uuid,mm);}
   });
   for(const [k,c]of Object.entries(categories)){c.materials=c.materials.size;c.geometries=c.geometries.size;}
   for(const o of scene.children){let meshes=0;o.traverse(p=>{if(p.isMesh)meshes++});if(meshes||Object.keys(o.userData||{}).length)roots.push({name:o.name,type:o.type,visible:o.visible,meshes,userData:compact(o.userData)});}
   const city=[];scene.traverse(o=>{if(o.userData?.city187&&o.userData.city187.revision)city.push({name:o.name,metadata:compact(o.userData.city187)});});
   return{totals,uniqueGeometries:geometries.size,uniqueMaterials:materials.size,categories,topMaterials:[...materials.values()].sort((a,b)=>b.uses-a.uses).slice(0,30),roots:roots.slice(0,50),mapPerformance:compact(window.__MAP_PERFORMANCE167?.stats?.()||null),grass:compact(typeof grassReport188==='function'?grassReport188():null),city};
 };
 q.state=()=>{const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return{timeOrigin:performance.timeOrigin,gameTime:local23?.t,gameSpeed,scheme:SET21.scheme,local:!!local23,testMatch:!!window.__V23?.test?.match?.(),online:!!LAN.token,hero:hero.key,constructorCalls:q.constructorCalls,position:{x:charX,z:charZ},canvas:{width:renderer.domElement.width,height:renderer.domElement.height,dpr:renderer.getPixelRatio()},gl:ex?{vendor:gl.getParameter(ex.UNMASKED_VENDOR_WEBGL),renderer:gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)}:null,checkShaderErrors:renderer.debug?.checkShaderErrors,bloom:bloomOn,shadows:{enabled:renderer.shadowMap.enabled,autoUpdate:renderer.shadowMap.autoUpdate,needsUpdate:renderer.shadowMap.needsUpdate},programs:renderer.info.programs?.length,counts:{players:local23?.players?.length,minions:local23?.units?.filter(u=>u.alive&&u.kind==='minion').length,totalUnits:local23?.units?.length,visibleUnits:LAN.snapshot?.units?.length,dom:document.getElementsByTagName('*').length},roster:local23?.players?.map(p=>({hero:p.hero,team:p.team,bot:p.bot})),warmup:compact(window.__PERFORMANCE204_WARMUP?.status?.()||null),foreground:compact(window.__NATIVE_FOREGROUND193?.state?.()||null),mapRectReads:window.__MAP_PERF206_GL.rectReads,foregroundClears:window.__MAP_PERF206_GL.foregroundClears};};
 q.captureFrame=()=>new Promise((resolve,reject)=>{
   const records=[],passes=[],saved=[],oldRender=renderer.render,oldFrame=frame;let active=false,currentPass=null,done=false;
   const target=()=>{const t=renderer.getRenderTarget();return t?{id:t.uuid||null,width:t.width,height:t.height,name:t.texture?.name||''}:{id:'screen',width:renderer.domElement.width,height:renderer.domElement.height};};
   const capture=(kind,o,r,s,c,g,m,group)=>{if(!active)return;const total=g?.index?.count||g?.attributes?.position?.count||0,range=g?.drawRange||{start:0,count:Infinity};const start=Math.max(0,range.start||0,group?.start||0),end=Math.min(total,Number.isFinite(range.count)?(range.start||0)+range.count:total,group?(group.start||0)+group.count:total),count=Math.max(0,end-start),instances=o.isInstancedMesh?o.count:1;const ancestors=[];for(let p=o.parent;p&&ancestors.length<12;p=p.parent)ancestors.push({name:p.name,type:p.type,flags:Object.keys(p.userData||{})});records.push({kind,pass:currentPass,objectUUID:o.uuid,name:o.name,type:o.type,ancestors,material:{uuid:m?.uuid||null,name:m?.name||'',type:m?.type||null,transparent:!!m?.transparent,depthWrite:m?.depthWrite},geometry:{uuid:g?.uuid||null,indexCount:g?.index?.count||null,positionCount:g?.attributes?.position?.count||0,drawRange:{start:range.start||0,count:Number.isFinite(range.count)?range.count:null},group:group?{start:group.start,count:group.count,materialIndex:group.materialIndex}:null,effectiveElementCount:count},instances,submittedTriangles:count/3*instances,frustumCulled:o.frustumCulled,castShadow:o.castShadow,receiveShadow:o.receiveShadow,camera:{name:c?.name||'',type:c?.type||null},target:target()});};
   scene.traverse(o=>{if(!o.isMesh)return;const before=o.onBeforeRender,shadow=o.onBeforeShadow;const renderWrapper=function(r,s,c,g,m,group){capture('color',this,r,s,c,g,m,group);return before.apply(this,arguments);};const shadowWrapper=function(r,s,c,shadowCamera,g,depthMaterial,group){capture('shadow',this,r,s,shadowCamera,g,depthMaterial,group);return typeof shadow==='function'?shadow.apply(this,arguments):undefined;};saved.push({o,before,shadow,renderWrapper,shadowWrapper});o.onBeforeRender=renderWrapper;o.onBeforeShadow=shadowWrapper;});
   const restore=()=>{if(done)return;done=true;active=false;if(frame===frameWrapper)frame=oldFrame;if(renderer.render===renderWrapper)renderer.render=oldRender;for(const x of saved){if(x.o.onBeforeRender===x.renderWrapper)x.o.onBeforeRender=x.before;if(x.o.onBeforeShadow===x.shadowWrapper)x.o.onBeforeShadow=x.shadow;}clearTimeout(timer);};
   const renderWrapper=function(s,c){const prior=currentPass;currentPass=passes.length;passes.push({id:currentPass,input:{name:s?.name||'',type:s?.type||null},camera:{name:c?.name||'',type:c?.type||null},target:target()});try{return oldRender.apply(this,arguments);}finally{currentPass=prior;}};
   const frameWrapper=function(){active=true;try{const result=oldFrame.apply(this,arguments);restore();resolve({capturedNormalFrame:true,manualFrameCalled:false,oldCallbacksPreserved:true,objectsExistingAtStart:saved.length,passes,records,limitations:['All bloom/render passes of one actual scheduled frame are recorded separately. Do not sum those triangles as unique scene geometry.','Requested triangle counts honor drawRange/group and instance counts; clipping/alpha discard and GPU execution time are not measured.','Only scene meshes existing before the captured frame are hooked; meshes created during that frame are not included.','Shadow callbacks, if this Three.js version invokes them, are separated from color submission callbacks.']});return result;}catch(e){restore();reject(e);throw e;}};
   const timer=setTimeout(()=>{restore();reject(Error('Actual frame submission capture timed out'));},10000);renderer.render=renderWrapper;frame=frameWrapper;
 });
 q.begin=name=>{q.rows=[];q.calls={};q.last=0;q.start=performance.now();q.active=true;return {state:q.state(),start:q.start}};
 const takeLong=entries=>{for(const e of entries)q.long.push({start:e.startTime,duration:e.duration})};q.observer=new PerformanceObserver(l=>takeLong(l.getEntries()));q.observer.observe({type:'longtask',buffered:true});
 q.end=()=>{q.active=false;takeLong(q.observer.takeRecords());const end=performance.now();return{rows:q.rows,calls:q.calls,state:q.state(),start:q.start,long:q.long.filter(t=>t.start>=q.start&&t.start<end),elapsed:end-q.start}};
 return q.state();
})()`;
let child, proxy, browser, page, closing = false;
async function free(p) {
  await new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(p, '127.0.0.1', () => s.close(ok)); });
}
async function main() {
  await free(port); await free(port + 1);
  child = cp.spawn(process.execPath, [path.join(game, 'lan-server.cjs'), '--port', String(port), '--managed-host'], {
    cwd: game, windowsHide: true, stdio: 'ignore', env: { ...process.env,
      ARK_BIND_HOST: '127.0.0.1', ARK_OPEN_BROWSER: '0', ARK_LAN_LOG: path.join(out, 'server.log'),
      ARK_BALANCE_SETTINGS_DIR: path.join(out, 'balance'), ARK_UI_SETTINGS_DIR: path.join(out, 'ui'),
      ARK_MAP_STUDIO_DIR: path.join(out, 'maps'), ARK_REPLAY_DIR: path.join(out, 'replays') }
  });
  for (let i = 0; i < 100; i++) {
    const ready = await new Promise(r => http.get('http://127.0.0.1:' + port + '/api/status', s => { s.resume(); r(s.statusCode === 200); }).on('error', () => r(false)));
    if (ready) break; assert(i < 99, 'Local candidate server unavailable'); await wait(100);
  }
  proxy = http.createServer((req, res) => {
    if (req.url.split('?')[0] === '/assets/' + meta.runtime) {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': payload.length, 'Cache-Control': 'no-store' }); return res.end(payload);
    }
    const request = http.request({ host: '127.0.0.1', port, path: req.url, method: req.method,
      headers: { ...req.headers, host: '127.0.0.1:' + port, ...(req.headers.origin ? { origin: 'http://127.0.0.1:' + port } : {}) }
    }, upstream => { if (res.destroyed || res.writableEnded) { upstream.resume(); return; } res.writeHead(upstream.statusCode, upstream.headers); upstream.pipe(res); });
    request.on('error', e => {
      const clientClosed = res.destroyed || res.writableEnded;
      (report.proxyErrors ||= []).push({ code: e.code || null, url: req.url, clientClosed, closing, headersSent: res.headersSent });
      if (!closing && !clientClosed) report.errors.push('Proxy upstream failure ' + (e.code || e.message));
      if (clientClosed) return; if (res.headersSent) { res.destroy(e); return; } res.writeHead(502); res.end(String(e));
    }); req.pipe(request);
  });
  await new Promise(r => proxy.listen(port + 1, '127.0.0.1', r));
  browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  report.browserVersion = browser.version();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dpr, serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if (['127.0.0.1', 'localhost'].includes(u.hostname) || ['data:', 'blob:'].includes(u.protocol)) return route.continue();
    if (report.blockedExternal.length < 15) report.blockedExternal.push(u.origin + u.pathname); return route.abort();
  });
  await ctx.addInitScript(initProbe); page = await ctx.newPage();
  page.on('pageerror', e => report.errors.push(e.stack || String(e)));
  page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 600)); });
  await page.goto('http://127.0.0.1:' + (port + 1) + '/?expTest=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking && window.__MAP_PERF206_EVAL && window.__SCHEME21, null, { timeout: 150000 });
  await page.evaluate(s => window.__MAP_PERF206_EVAL(s), install);
  await page.evaluate(s => window.__SCHEME21.set(s), scheme);
  const entryAt = Date.now();
  await page.locator('.heroCard').filter({ hasText: '维什戴尔' }).first().click(); await page.locator('#draftQuick149s').click();
  await page.waitForFunction(() => {
    const d = document.getElementById('matchDeployment');
    return window.__V23?.test?.match?.() && (!d || d.hidden) && getComputedStyle(document.getElementById('select')).display === 'none' && !window.__LOAD_UI?.blocking && !window.__PERFORMANCE204_WARMUP?.status?.().active;
  }, null, { timeout: 150000 });
  report.entryMs = Date.now() - entryAt;
  report.initial = await page.evaluate(() => __MAP_PERF206.state());
  assert(report.initial.gl && !/SwiftShader|llvmpipe|software/i.test(report.initial.gl.renderer), 'Actual hardware GPU required');
  assert.notEqual(report.initial.checkShaderErrors, false, 'Shader validation must remain enabled');
  assert(report.initial.local && report.initial.testMatch && !report.initial.online, 'Real offline Match required');
  assert.equal(report.initial.constructorCalls, 1); assert.equal(report.initial.hero, 'wisdel'); assert.equal(report.initial.scheme, scheme);
  assert.deepEqual(report.initial.roster.map(x => x.hero), ['wisdel', 'nearl2', 'bagpipe', 'gladiia', 'silence2', 'jian', 'dionysus', 'exusiai', 'wisdel', 'ulpian']);
  assert.deepEqual(report.initial.roster.map(x => x.bot), [false, true, true, true, true, true, true, true, true, true]);
  assert.equal(report.initial.gameSpeed, 1);
  console.log(JSON.stringify({ phase: 'normal-entry', entryMs: report.entryMs, gl: report.initial.gl, canvas: report.initial.canvas }));
  await wait(warmup * 1000);
  report.sceneBefore = await page.evaluate(() => __MAP_PERF206.scene());
  if (sceneOnly) {
    report.singleFrame = await page.evaluate(() => __MAP_PERF206.captureFrame());
    const aggregate = new Map();
    for (const x of report.singleFrame.records) {
      const key = x.kind + '|' + x.pass + '|' + x.objectUUID;
      const row = aggregate.get(key) || { kind: x.kind, pass: x.pass, objectUUID: x.objectUUID, name: x.name,
        ancestors: x.ancestors.map(p => p.name).filter(Boolean), calls: 0, triangles: 0, instances: x.instances, frustumCulled: x.frustumCulled };
      row.calls++; row.triangles += x.submittedTriangles; aggregate.set(key, row);
    }
    report.submissionSummary = { totalRecords: report.singleFrame.records.length,
      colorRecords: report.singleFrame.records.filter(x => x.kind === 'color').length,
      shadowRecords: report.singleFrame.records.filter(x => x.kind === 'shadow').length,
      byPass: report.singleFrame.passes.map(p => ({ ...p,
        records: report.singleFrame.records.filter(x => x.pass === p.id).length,
        colorTriangles: report.singleFrame.records.filter(x => x.pass === p.id && x.kind === 'color').reduce((n, x) => n + x.submittedTriangles, 0),
        shadowTriangles: report.singleFrame.records.filter(x => x.pass === p.id && x.kind === 'shadow').reduce((n, x) => n + x.submittedTriangles, 0) })),
      topObjects: [...aggregate.values()].sort((a, b) => b.triangles - a.triangles).slice(0, 60) };
    report.sceneAfter = await page.evaluate(() => __MAP_PERF206.scene());
    await page.screenshot({ path: path.join(out, 'normal-game.png') });
    report.passed = report.errors.length === 0;
    console.log(JSON.stringify({ phase: 'single-frame-submissions', totalRecords: report.submissionSummary.totalRecords,
      colorRecords: report.submissionSummary.colorRecords, shadowRecords: report.submissionSummary.shadowRecords,
      byPass: report.submissionSummary.byPass, topObjects: report.submissionSummary.topObjects.slice(0, 14) }));
    return;
  }
  const cdp = await ctx.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  await cdp.send('Profiler.start');
  const before = await page.evaluate(() => __MAP_PERF206.begin('profile-walk'));
  await page.evaluate(() => document.activeElement?.blur());
  if (scheme === 'ark') {
    for (const key of ['KeyW', 'KeyD', 'KeyS', 'KeyA']) { await page.keyboard.down(key); try { await wait(seconds * 250); } finally { await page.keyboard.up(key); } }
  } else {
    for (const point of [[1130, 430], [1130, 690], [750, 690], [750, 430]]) { await page.mouse.click(...point, { button: 'right' }); await wait(seconds * 250); }
  }
  const data = await page.evaluate(() => __MAP_PERF206.end());
  const { profile } = await cdp.send('Profiler.stop');
  const rows = data.rows.filter(x => x.time >= data.start + 1000 && x.time <= data.start + data.elapsed - 1000);
  const stage = { name: 'profile-walk', profileSampling: true, notFPSComparison: true, trimEachBoundaryMs: 1000,
    before: before.state, after: data.state, elapsedMs: data.elapsed, retainedWindowMs: data.elapsed - 2000,
    frames: summary(rows.filter(x => x.dt > 0).map(x => x.dt)), frameCpu: summary(rows.map(x => x.cpu)),
    drawCalls: summary(rows.map(x => x.calls)), triangles: summary(rows.map(x => x.triangles)),
    longTasks: data.long.filter(x => x.start >= data.start + 1000 && x.start <= data.start + data.elapsed - 1000),
    scopes: Object.fromEntries(Object.entries(data.calls).map(([key, values]) => {
      const a = values.filter(x => x.t >= data.start + 1000 && x.t <= data.start + data.elapsed - 1000).map(x => x.dt);
      return [key, { ...summary(a), totalMs: a.reduce((x, y) => x + y, 0) }];
    })), cpuProfile: topCPU(profile), mapRectReads: data.state.mapRectReads - before.state.mapRectReads,
    foregroundClears: data.state.foregroundClears - before.state.foregroundClears };
  const positions = [before.state.position, ...data.rows.map(r => ({ x: r.x, z: r.z })), data.state.position];
  stage.movement = { netDistance: Math.hypot(data.state.position.x - before.state.position.x, data.state.position.z - before.state.position.z),
    pathDistance: positions.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - positions[i].x, p.z - positions[i].z), 0),
    maxDistance: Math.max(...positions.map(p => Math.hypot(p.x - before.state.position.x, p.z - before.state.position.z))) };
  assert(stage.movement.maxDistance > 1 && stage.movement.pathDistance > 1, 'Actual movement required');
  report.stages.push(stage);
  fs.writeFileSync(path.join(out, 'profile-walk.cpuprofile'), JSON.stringify(profile));
  fs.writeFileSync(path.join(out, 'profile-walk-frames.json'), JSON.stringify(data.rows));
  report.sceneAfter = await page.evaluate(() => __MAP_PERF206.scene());
  await page.screenshot({ path: path.join(out, 'normal-game.png') });
  report.shaderErrors = report.consoleErrors.filter(s => /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID|ERROR:\s*\d+:\d+/i.test(s));
  assert.equal(report.shaderErrors.length, 0, 'Actual shader/GL errors fail'); report.passed = report.errors.length === 0;
  console.log(JSON.stringify({ phase: stage.name, retainedMs: stage.retainedWindowMs, frames: stage.frames, cpu: stage.frameCpu,
    scopes: Object.fromEntries(Object.entries(stage.scopes).map(([k, v]) => [k, { n: v.n, totalMs: v.totalMs, p95: v.p95 }])),
    topSelf: stage.cpuProfile.self.slice(0, 12).map(x => ({ name: x.name, milliseconds: x.milliseconds, percent: x.percentOfKeptSamples, line: x.line })),
    sceneCounts: report.sceneAfter.totals, mapPerformance: report.sceneAfter.mapPerformance }));
}
main().catch(async e => {
  report.error = e.stack; report.passed = false; process.exitCode = 1; console.error(e.stack);
  try { await page?.screenshot({ path: path.join(out, 'failure.png'), timeout: 5000 }); } catch {}
}).finally(async () => {
  closing = true; await browser?.close().catch(() => {}); proxy?.closeAllConnections();
  if (proxy) await new Promise(r => proxy.close(r)); child?.kill(); await wait(100);
  report.productSourceUnchanged = sha(fs.readFileSync(path.join(game, 'assets', meta.runtime))) === meta.runtimeSHA256;
  if (!report.productSourceUnchanged) { report.passed = false; process.exitCode = 1; }
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: report.passed, out, productSourceUnchanged: report.productSourceUnchanged, error: report.error }));
});
