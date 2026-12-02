'use strict';
// Private render QA for PERF-004. Normal offline menu first; same-turn static
// Three scene comparisons afterwards. This is neither gameplay nor FPS acceptance.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const net = require('node:net'), cp = require('node:child_process'), crypto = require('node:crypto');
const assert = require('node:assert/strict'), { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..'), args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--(source|out|port)=(.+)$/.exec(a); assert(m && !Object.hasOwn(args, m[1])); args[m[1]] = m[2];
}
const sourceFile = path.resolve(root, args.source || 'docs/releases/PERF-004-b2-source.json');
const meta = JSON.parse(fs.readFileSync(sourceFile)), game = path.resolve(root, meta.game);
const out = path.resolve(root, args.out || 'reports/mapperf206/map-visual-' + Date.now()), port = Number(args.port || 19744);
assert(Number.isInteger(port) && port >= 1024 && port <= 65533); assert(!fs.existsSync(out), 'Fresh evidence directory required');
fs.mkdirSync(out, { recursive: true });
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), wait = ms => new Promise(r => setTimeout(r, ms));
const runtimeFile = path.join(game, 'assets', meta.runtime), source = fs.readFileSync(runtimeFile, 'utf8');
assert.equal(sha(source), meta.runtimeSHA256);
for (const [file, row] of Object.entries(meta.roots)) assert.equal(sha(fs.readFileSync(path.join(game, file))), row.sha256);
const config = JSON.parse(fs.readFileSync(path.join(game, 'lan-config.json')));
assert.equal(sha(JSON.stringify(config.map)), meta.mapSHA256); assert.equal(sha(JSON.stringify(config.solids)), meta.solidsSHA256);
const base = JSON.parse(fs.readFileSync(path.join(root, 'docs/releases/HEX-007-b1-source.json')));
assert.equal(meta.mapSHA256, base.mapSHA256); assert.equal(meta.solidsSHA256, base.solidsSHA256);
const anchor = 'window.__EXPANSION.ready=true;', access = 'window.__MAP_QA206_EVAL=s=>eval(s);\n';
assert.equal(source.split(anchor).length, 2); assert(!source.includes('__MAP_QA206_EVAL'), 'QA accessor must not be in product');
const payload = Buffer.from(source.replace(anchor, access + anchor));
const report = { schema: 1, taskId: 'PERF-004', kind: 'Static map RGBA equivalence QA, not FPS acceptance',
  createdAt: new Date().toISOString(), passed: false, sourceReceipt: path.relative(root, sourceFile).replaceAll('\\', '/'),
  sourceReceiptSHA256: sha(fs.readFileSync(sourceFile)), runtimeSHA256: meta.runtimeSHA256,
  harnessSHA256: sha(fs.readFileSync(__filename)), payloadSHA256: sha(payload), mapSHA256: meta.mapSHA256,
  solidsSHA256: meta.solidsSHA256, mapAndSolidsMatchHEX007: true, errors: [], consoleErrors: [], blockedExternal: [],
  limitations: ['Headless Edge must report the actual hardware GPU; this is not packaged-launcher or Android acceptance.',
    'Normal menu entry is followed by private, synchronous, offscreen static-map rendering. No simulation positions, time, speed, quality or product files are changed.',
    'Meshes outside mapDecor are temporarily hidden. Map mesh before/after-render callbacks are temporarily suppressed; the original Scene.onBeforeRender culler chain is retained.',
    'Cached shadow maps are held fixed for each comparison; autoUpdate and needsUpdate flags are restored afterwards. Main Three map render is covered, not Spine, HUD, audio, native effects or bloom composition.',
    'Full/full and full/culled raw RGBA are compared exactly, with no pixel tolerance. Render timing includes synchronous readPixels and is not gameplay FPS.',
    'Two same-context synchronous map rebuilds check culler registry/backup allocation only; they do not prove physical VRAM disposal or long-session stability.'] };
let child, proxy, browser, page, closing = false;
const seedInstall = String.raw`(()=>{
 let seed=0x2468ace1,depth=0;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),rng=fn=>function(...a){if(depth)return fn.apply(this,a);const old=Math.random;Math.random=rand;depth++;try{return fn.apply(this,a)}finally{depth--;Math.random=old}};
 const p=CORE23.Match.prototype;p.tick=rng(p.tick);p.intent=rng(p.intent);CORE23.Match=new Proxy(CORE23.Match,{construct(t,a,n){return rng(()=>Reflect.construct(t,a,n))();}});
 const start=startLocal23;startLocal23=function(options={}){const keys=['wisdel','nearl2','bagpipe','gladiia','silence2','jian','dionysus','exusiai','wisdel','ulpian'];return start.call(this,{...options,draftRoster149s:keys.map((hero,i)=>({id:i===0?'local23':'qa204-'+i,name:'QA '+i,hero,team:i<5?'A':'E',bot:i!==0,summons:['flash','ignite']}))})};return true;
})()`;
const visualQA = String.raw`(()=>{
 const api=window.__MAP_PERFORMANCE206;if(!api?.setEnabled||!api?.scan)throw Error('Candidate culler QA API missing');
 const W=1280,H=720,rt=new THREE.WebGLRenderTarget(W,H,{format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
 const saved={enabled:api.stats().enabled,target:renderer.getRenderTarget(),viewport:renderer.getViewport(new THREE.Vector4()),scissor:renderer.getScissor(new THREE.Vector4()),scissorTest:renderer.getScissorTest(),autoReset:renderer.info.autoReset,shadowAuto:renderer.shadowMap.autoUpdate,shadowNeeds:renderer.shadowMap.needsUpdate,sceneCallback:scene.onBeforeRender};
 const visibility=[],callbacks=[],snapshots=[],results=[];let callbackSuppression=0,hiddenMeshes=0;
 const belongs=o=>{for(let p=o;p;p=p.parent)if(p===mapDecor)return true;return false};
 const equalBytes=(a,b)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true};
 const delta=(a,b)=>Object.fromEntries(['cameraChecks','cachedFrames','maskChanges','indexUploads','writtenEntries','cullMs','scanMs','fallback','registered','disposed'].map(k=>[k,(b[k]||0)-(a[k]||0)]));
 const compare=(a,b)=>{let channels=0,pixels=0,max=0;const diff=new Uint8Array(a.length);for(let i=0;i<a.length;i+=4){let changed=false;for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);if(d){channels++;changed=true;}max=Math.max(max,d);diff[i+j]=j===3?255:d;}if(changed)pixels++;}return{equal:channels===0,changedPixels:pixels,changedChannels:channels,maxAbsoluteChannelDelta:max,diff};};
 const png=bytes=>{const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d'),image=ctx.createImageData(W,H);for(let y=0;y<H;y++)image.data.set(bytes.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);ctx.putImageData(image,0,0);return c.toDataURL('image/png').split(',')[1];};
 const image=(cam)=>{const before=api.stats(),t=performance.now();renderer.setRenderTarget(rt);renderer.setViewport(0,0,W,H);renderer.setScissorTest(false);renderer.info.autoReset=false;renderer.info.reset();renderer.clear(true,true,true);renderer.render(scene,cam);const bytes=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,bytes);return{bytes,stats:api.stats(),renderDelta:delta(before,api.stats()),elapsedIncludingReadPixelsMs:performance.now()-t,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};};
 api.setEnabled(false);
 mapDecor.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!g)return;snapshots.push({o,g,material:o.material,index:g.index,indexArray:g.index?.array,indexFull:g.index?.array.slice(),range:{...g.drawRange},attributes:Object.entries(g.attributes).map(([name,a])=>({name,a,array:a.array,copy:a.array.slice(),version:a.version}))});});
 scene.traverse(o=>{if(!o.isMesh)return;if(!belongs(o)){visibility.push([o,o.visible]);o.visible=false;hiddenMeshes++;}else{callbacks.push([o,o.onBeforeRender,o.onAfterRender]);o.onBeforeRender=()=>{};o.onAfterRender=()=>{};callbackSuppression++;}});
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
 const baseCamera=camera.clone(),origin={x:charX,z:charZ},hx=MAP.halfX||MAP.half,hz=MAP.halfZ||MAP.half;
 const views=[{id:'blue-fountain',x:MAP.allyBase.x,z:MAP.allyBase.z},{id:'red-fountain',x:MAP.enemyBase.x,z:MAP.enemyBase.z},{id:'river-center',x:0,z:0},{id:'river-wall-upper',x:-hx*.45,z:hz*.45},{id:'blue-jungle',x:-hx*.36,z:hz*.08},{id:'outer-wall',x:-hx*.78,z:0}];
 let identity,restored;
 try{
   for(const v of views){const cam=baseCamera.clone();cam.name='Static map QA / '+v.id;cam.position.add(new THREE.Vector3(v.x-origin.x,0,v.z-origin.z));cam.updateMatrixWorld(true);
     const original=api.stats();api.setEnabled(false);const full=image(cam),fullControl=image(cam),control=compare(full.bytes,fullControl.bytes);
     api.setEnabled(true);const cull=image(cam),repeat=image(cam),pixels=compare(fullControl.bytes,cull.bytes),repeatPixels=compare(cull.bytes,repeat.bytes);
     cam.position.x+=.5;cam.updateMatrixWorld(true);const move=image(cam);
     results.push({id:v.id,target:{x:v.x,z:v.z},camera:{position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),left:cam.left,right:cam.right,top:cam.top,bottom:cam.bottom,zoom:cam.zoom},
       fullControl:{equal:control.equal,changedPixels:control.changedPixels,maxAbsoluteChannelDelta:control.maxAbsoluteChannelDelta},
       fullVsCulled:{equal:pixels.equal,changedPixels:pixels.changedPixels,changedChannels:pixels.changedChannels,maxAbsoluteChannelDelta:pixels.maxAbsoluteChannelDelta},
       culledRepeat:{equal:repeatPixels.equal,changedPixels:repeatPixels.changedPixels,renderDelta:repeat.renderDelta},
       draw:{full:{calls:fullControl.drawCalls,triangles:fullControl.triangles,elapsedIncludingReadPixelsMs:fullControl.elapsedIncludingReadPixelsMs},culled:{calls:cull.drawCalls,triangles:cull.triangles,elapsedIncludingReadPixelsMs:cull.elapsedIncludingReadPixelsMs}},
       cullRenderDelta:cull.renderDelta,cameraMovedHalfUnitDelta:move.renderDelta,statsBefore:original,statsAfter:cull.stats,
       fullPNG:png(fullControl.bytes),culledPNG:png(cull.bytes),diffPNG:pixels.equal?null:png(pixels.diff)});
   }
   api.setEnabled(false);
   identity={meshes:snapshots.length,materialObjectIdentityUnchanged:true,geometryObjectIdentityUnchanged:true,indexAttributeIdentityUnchanged:true,indexArrayIdentityUnchanged:true,fullIndexBytesRestored:true,vertexAttributeObjectAndArrayIdentityUnchanged:true,vertexAttributeBytesUnchanged:true,drawRangesRestored:true,checkedAttributeBytes:0};
   for(const s of snapshots){identity.materialObjectIdentityUnchanged&&=s.o.material===s.material;identity.geometryObjectIdentityUnchanged&&=s.o.geometry===s.g;identity.indexAttributeIdentityUnchanged&&=s.g.index===s.index;identity.indexArrayIdentityUnchanged&&=s.g.index?.array===s.indexArray;if(s.indexFull)identity.fullIndexBytesRestored&&=equalBytes(s.g.index.array,s.indexFull);identity.drawRangesRestored&&=s.g.drawRange.start===s.range.start&&s.g.drawRange.count===s.range.count;for(const a of s.attributes){const current=s.g.getAttribute(a.name);identity.vertexAttributeObjectAndArrayIdentityUnchanged&&=current===a.a&&current.array===a.array;identity.vertexAttributeBytesUnchanged&&=equalBytes(current.array,a.copy);identity.checkedAttributeBytes+=a.copy.byteLength;}}
 }finally{
   api.setEnabled(saved.enabled);for(const[o,v]of visibility)o.visible=v;for(const[o,b,a]of callbacks){o.onBeforeRender=b;o.onAfterRender=a;}renderer.setRenderTarget(saved.target);renderer.setViewport(saved.viewport);renderer.setScissor(saved.scissor);renderer.setScissorTest(saved.scissorTest);renderer.info.autoReset=saved.autoReset;renderer.shadowMap.autoUpdate=saved.shadowAuto;renderer.shadowMap.needsUpdate=saved.shadowNeeds;rt.dispose();restored={sceneCallbackSame:scene.onBeforeRender===saved.sceneCallback,visibilityRestored:visibility.every(([o,v])=>o.visible===v),callbacksRestored:callbacks.every(([o,b,a])=>o.onBeforeRender===b&&o.onAfterRender===a),rendererTargetRestored:renderer.getRenderTarget()===saved.target};
 }
 const lifecycle=[];const initial=api.stats();for(let i=0;i<2;i++){const t=performance.now();buildArena160();lifecycle.push({cycle:i+1,elapsedMs:performance.now()-t,stats:api.stats()});}
 return{width:W,height:H,normalState:{mapId:MAP.id,gameSpeed,hero:hero.key,gameTime:local23?.t},frozenScope:{oneSynchronousEvalTurn:true,simulationOrGameClockModified:false,nonMapMeshesTemporarilyHidden:hiddenMeshes,mapMeshCallbacksTemporarilySuppressed:callbackSuppression,sceneCullerCallbackPreserved:true,cachedShadowsFrozen:true,rendererOutputEncoding:renderer.outputEncoding},initialRegistry:initial,results,identity,restored,lifecycle};
})()`;
async function free(p) { await new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(p, '127.0.0.1', () => s.close(ok)); }); }
async function main() {
  await free(port); await free(port + 1);
  child = cp.spawn(process.execPath, [path.join(game, 'lan-server.cjs'), '--port', String(port), '--managed-host'], { cwd: game, windowsHide: true, stdio: 'ignore', env: { ...process.env, ARK_BIND_HOST: '127.0.0.1', ARK_OPEN_BROWSER: '0', ARK_LAN_LOG: path.join(out, 'server.log'), ARK_BALANCE_SETTINGS_DIR: path.join(out, 'balance'), ARK_UI_SETTINGS_DIR: path.join(out, 'ui'), ARK_MAP_STUDIO_DIR: path.join(out, 'maps'), ARK_REPLAY_DIR: path.join(out, 'replays') } });
  for (let i = 0; i < 100; i++) { const ready = await new Promise(r => http.get('http://127.0.0.1:' + port + '/api/status', s => { s.resume(); r(s.statusCode === 200); }).on('error', () => r(false))); if (ready) break; assert(i < 99); await wait(100); }
  proxy = http.createServer((req, res) => {
    if (req.url.split('?')[0] === '/assets/' + meta.runtime) { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': payload.length, 'Cache-Control': 'no-store' }); return res.end(payload); }
    const request = http.request({ host: '127.0.0.1', port, path: req.url, method: req.method, headers: { ...req.headers, host: '127.0.0.1:' + port, ...(req.headers.origin ? { origin: 'http://127.0.0.1:' + port } : {}) } }, upstream => { if (res.destroyed || res.writableEnded) return upstream.resume(); res.writeHead(upstream.statusCode, upstream.headers); upstream.pipe(res); });
    request.on('error', e => { if (closing || res.destroyed || res.writableEnded) return; report.errors.push('Proxy ' + e.message); if (res.headersSent) return res.destroy(e); res.writeHead(502); res.end(String(e)); }); req.pipe(request);
  });
  await new Promise(r => proxy.listen(port + 1, '127.0.0.1', r));
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] }); report.browserVersion = browser.version();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' });
  await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (['127.0.0.1', 'localhost'].includes(u.hostname) || ['data:', 'blob:'].includes(u.protocol)) return route.continue(); if (report.blockedExternal.length < 12) report.blockedExternal.push(u.origin + u.pathname); return route.abort(); });
  await ctx.addInitScript(() => { localStorage.setItem('ark-scheme-chosen', '1'); localStorage.setItem('ark_music_v2', JSON.stringify({ enabled: false })); });
  page = await ctx.newPage(); page.on('pageerror', e => report.errors.push(e.stack || String(e))); page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 500)); });
  await page.goto('http://127.0.0.1:' + (port + 1) + '/?expTest=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking && window.__MAP_QA206_EVAL && window.__SCHEME21, null, { timeout: 150000 });
  await page.evaluate(s => __MAP_QA206_EVAL(s), seedInstall); await page.evaluate(() => __SCHEME21.set('ark'));
  await page.locator('.heroCard').filter({ hasText: '维什戴尔' }).first().click(); await page.locator('#draftQuick149s').click();
  await page.waitForFunction(() => { const d = document.getElementById('matchDeployment'); return window.__V23?.test?.match?.() && (!d || d.hidden) && getComputedStyle(document.getElementById('select')).display === 'none' && !window.__LOAD_UI?.blocking && !window.__PERFORMANCE204_WARMUP?.status?.().active; }, null, { timeout: 150000 });
  report.hardware = await page.evaluate(() => __MAP_QA206_EVAL(`(()=>{const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return{vendor:e?gl.getParameter(e.UNMASKED_VENDOR_WEBGL):null,renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,canvas:{width:renderer.domElement.width,height:renderer.domElement.height,dpr:renderer.getPixelRatio()},shaderValidation:renderer.debug.checkShaderErrors,local:!!local23,online:!!LAN.token,map:MAP.id,registry:window.__MAP_PERFORMANCE206.stats()};})()`));
  assert(report.hardware.renderer && !/SwiftShader|llvmpipe|software/i.test(report.hardware.renderer)); assert.notEqual(report.hardware.shaderValidation, false); assert(report.hardware.local && !report.hardware.online); assert(report.hardware.registry.activeMeshes > 0);
  const data = await page.evaluate(s => __MAP_QA206_EVAL(s), visualQA);
  for (const row of data.results) for (const [key, suffix] of [['fullPNG', 'full'], ['culledPNG', 'culled'], ['diffPNG', 'diff']]) {
    if (row[key]) { const file = row.id + '-' + suffix + '.png', bytes = Buffer.from(row[key], 'base64'); fs.writeFileSync(path.join(out, file), bytes, { flag: 'wx' }); row[key] = { file, sha256: sha(bytes), bytes: bytes.length }; }
  }
  report.visual = data;
  const booleans = Object.values(data.identity).filter(x => typeof x === 'boolean');
  report.checks = { allFullControlsExact: data.results.every(x => x.fullControl.equal), allFullVsCulledExact: data.results.every(x => x.fullVsCulled.equal), allCulledRepeatsExact: data.results.every(x => x.culledRepeat.equal), attributesMaterialsIndicesPreserved: booleans.every(Boolean), stateRestored: Object.values(data.restored).every(Boolean), stationaryCullerDidNotUpload: data.results.every(x => x.culledRepeat.renderDelta.indexUploads === 0), sameRegistryAfterTwoRebuilds: data.lifecycle.every(x => x.stats.activeMeshes === data.initialRegistry.activeMeshes && x.stats.backupBytes === data.initialRegistry.backupBytes), reducedTriangles: data.results.some(x => x.draw.culled.triangles < x.draw.full.triangles) };
  report.shaderErrors = report.consoleErrors.filter(s => /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID|ERROR:\s*\d+:\d+/i.test(s));
  report.passed = report.errors.length === 0 && report.shaderErrors.length === 0 && Object.values(report.checks).every(Boolean);
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks, registry: { activeMeshes: data.initialRegistry.activeMeshes, cells: data.initialRegistry.cells, backupBytes: data.initialRegistry.backupBytes }, views: data.results.map(x => ({ id: x.id, exact: x.fullVsCulled.equal, changedPixels: x.fullVsCulled.changedPixels, triangles: [x.draw.full.triangles, x.draw.culled.triangles], cullMs: x.cullRenderDelta.cullMs, uploads: x.cullRenderDelta.indexUploads, fixedUploads: x.culledRepeat.renderDelta.indexUploads, movedCullMs: x.cameraMovedHalfUnitDelta.cullMs })) }));
  assert(report.passed, 'Static map equivalence or registry check failed; retain evidence and inspect differences');
}
main().catch(async e => { report.error = e.stack; report.passed = false; process.exitCode = 1; console.error(e.stack); try { await page?.screenshot({ path: path.join(out, 'failure.png'), timeout: 5000 }); } catch {} }).finally(async () => {
  closing = true; await browser?.close().catch(() => {}); proxy?.closeAllConnections(); if (proxy) await new Promise(r => proxy.close(r)); child?.kill(); await wait(100);
  report.productSourceUnchanged = sha(fs.readFileSync(runtimeFile)) === meta.runtimeSHA256; report.sourceReceiptUnchanged = sha(fs.readFileSync(sourceFile)) === report.sourceReceiptSHA256;
  if (!report.productSourceUnchanged || !report.sourceReceiptUnchanged) { report.passed = false; process.exitCode = 1; }
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify({ passed: report.passed, out, unchanged: report.productSourceUnchanged, error: report.error }));
});
