'use strict';

/* Real bootstrap and map composition verification. No production files are changed.
 * node verification/verify-hero-scenes179.cjs <label> [--mobile]
 * Optional: --settle-ms=400 --timeout-ms=180000 --game=<directory>
 * --sites=tower-a,core-a,fountain-a,tower-e,core-e,fountain-e,baron-pit,dragon-pit,scan-node179,supply-node179
 * Terrain sites: jungle-west,jungle-east,lane-mid,lane-top,lane-bot,river-upper,river-lower
 * --map-art=verdant184|legacy183 overrides the persisted cosmetic profile.
 * --map-id=sanctuary-forest-185|summoners-rift-14-1 selects actual gameplay geometry.
 * --church-art=sample|all|off selects original church modules for the expanded map.
 * Church samples: wall035,wall036; preserved low facility seats: wall026,wall064.
 * Exterior sites: boundary-east,boundary-north. New map defaults when available.
 * --shots=normal,close,battle,aim,far,entry-left,entry-right
 * --extra-field-nodes adds one normal view of each actual field-node type.
 * --empty-pits adds normal empty-pit comparison views by hiding only its Boss view.
 * Example pit regression: <label> --sites=baron-pit,dragon-pit --shots=normal,close,entry-left,entry-right
 * Edge is headless, uses SwiftShader, and receives local files from an ephemeral loopback HTTP server.
 * The normal camera is the production projection at camZoom 2.2; close is 3.2, far .4.
 * A screenshot or draw-call count is not a hardware FPS benchmark or visual approval.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),os=require('node:os'),http=require('node:http');
const {chromium}=require('../browser-dependencies.cjs');
const args=process.argv.slice(2),flag=name=>args.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3);
const W=path.resolve(__dirname,'../..'),dir=path.resolve(flag('game')||path.join(W,'game'));
const mobile=args.includes('--mobile'),label=args.find(a=>!a.startsWith('--'))||('hero-scenes179'+(mobile?'-mobile':'-desktop'));
const settleMs=Number(flag('settle-ms')||400),timeoutMs=Number(flag('timeout-ms')||180000);
let origin,server;
const selectedSites=(flag('sites')||'tower-a,core-a,fountain-a,tower-e,core-e,fountain-e,baron-pit,dragon-pit').split(',');
const selectedShots=(flag('shots')||'normal,close,battle,aim,far').split(',');
const requestedMapArt=flag('map-art');
const requestedChurchArt=flag('church-art');
const requestedHero=flag('hero')||'ulpian';assert(/^[a-z0-9_]+$/.test(requestedHero),'Invalid --hero.');
assert(requestedChurchArt===undefined||['sample','all','off'].includes(requestedChurchArt),'Invalid --church-art.');
assert(requestedMapArt===undefined||['legacy183','verdant184'].includes(requestedMapArt),'Invalid --map-art.');
assert(selectedSites.length&&selectedSites.every(s=>['tower-a','core-a','fountain-a','tower-e','core-e','fountain-e','baron-pit','dragon-pit','scan-node179','supply-node179','seal-a-east','seal-a-north','seal-e-west','seal-e-south','jungle-west','jungle-east','lane-mid','lane-top','lane-bot','river-upper','river-lower','boundary-east','boundary-north','wall026','wall035','wall036','wall064'].includes(s))&&new Set(selectedSites).size===selectedSites.length,'Invalid or duplicate --sites.');
assert(selectedShots.length&&selectedShots.every(s=>['normal','close','battle','aim','far','entry-left','entry-right'].includes(s))&&new Set(selectedShots).size===selectedShots.length,'Invalid or duplicate --shots.');
assert(/^[a-zA-Z0-9_-]{1,80}$/.test(label),'Label must contain only letters, numbers, underscores or hyphens.');
assert(Number.isFinite(settleMs)&&settleMs>=100&&settleMs<=1500,'settle-ms must be 100..1500.');
assert(Number.isFinite(timeoutMs)&&timeoutMs>=30000&&timeoutMs<=300000,'timeout-ms must be 30000..300000.');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const htmlFile=path.join(dir,'moba_single.html'),htmlBytes=fs.readFileSync(htmlFile),html=htmlBytes.toString('utf8');
const runtime=html.match(/assets\/(runtime-05-[^"']+\.js)/)?.[1];assert(runtime,'No runtime-05 reference in current HTML.');
const runtimeFile=path.join(dir,'assets',runtime),runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8'),hook='\ninitClient23();';
assert.equal(runtimeSource.split(hook).length-1,1,'Expected one initClient23 eval-hook insertion point.');
const configFile=path.join(dir,'lan-config.json'),configBytes=fs.readFileSync(configFile),config=JSON.parse(configBytes);
assert(config.heroes[requestedHero],'Unknown --hero.');
const watched=new Map([htmlFile,runtimeFile,configFile].map(file=>[file,{file,sha256:hash(fs.readFileSync(file))}]));
const requestedMapId=flag('map-id')||(config.maps17['sanctuary-forest-185']?'sanctuary-forest-185':'summoners-rift-14-1');
assert(['sanctuary-forest-185','summoners-rift-14-1'].includes(requestedMapId)&&config.maps17[requestedMapId],'Unknown/unbuilt --map-id.');
const expanded185=requestedMapId==='sanctuary-forest-185',authoritativeMap183=config.maps17[requestedMapId].map;
assert.equal(authoritativeMap183.halfX,expanded185?147.2:128,'Selected authoritative world width is incorrect.');
const farZoom=.4*(128/authoritativeMap183.halfX);
const expectedMapDataSHA256=hash(JSON.stringify({id:authoritativeMap183.id,halfX:authoritativeMap183.halfX,halfZ:authoritativeMap183.halfZ,walls:authoritativeMap183.walls23,solids:authoritativeMap183.solids23,surfaces:authoritativeMap183.surfaces28,brushes:authoritativeMap183.brushes,towersA:authoritativeMap183.towersA,towersE:authoritativeMap183.towersE,allyBase:authoritativeMap183.allyBase,enemyBase:authoritativeMap183.enemyBase,fountains:authoritativeMap183.fountains28,lanes:authoritativeMap183.lanes,camps:authoritativeMap183.camps,objectives:authoritativeMap183.objectives}));
const mapDataExpression="JSON.stringify({id:MAP.id,halfX:MAP.halfX,halfZ:MAP.halfZ,walls:MAP.walls23,solids:MAP.solids23,surfaces:MAP.surfaces28,brushes:MAP.brushes,towersA:MAP.towersA,towersE:MAP.towersE,allyBase:MAP.allyBase,enemyBase:MAP.enemyBase,fountains:MAP.fountains28,lanes:MAP.lanes,camps:MAP.camps,objectives:MAP.objectives})";
const collisionExpression="JSON.stringify({walls:MAP.walls23,solids:MAP.solids23,navigation:SOLIDS})";
const missing=new Set(),external=new Set(),failed=new Set(),responseErrors=new Set(),assets=new Set();
const modelAssets=[],verification=path.join(W,'reports/sanctuary');
fs.mkdirSync(verification,{recursive:true});
const report={label,mobile,game:dir,runtime,runtimeSHA256:hash(runtimeBytes),startedAt:new Date().toISOString(),passed:false,errors:[],consoleErrors:[],shaderErrors:[],routeErrors:[],views:[],headless:true,foregroundUsed:false,hardwareFPSBenchmark:false,expectedMapDataSHA256,normalCamZoom:2.2,closeCamZoom:3.2,farCamZoom:.4,visualReview:{status:'pending-independent-image-review',gates:['real volume and silhouette','materials and ground contact','clear friendly/enemy identity','characters and native skills remain readable','distinct baron and dragon spatial compositions','bright readable exposure','no white placeholder or noisy surfaces']},sceneSetup:'Actual production bootstrap, actual map and structure instances. Existing Match units are repositioned; scene art, materials, geometry, lights and rendering are not replaced. Clean captures hide DOM HUD only. Production fog and Spine remain active except the explicitly marked far map overview.'};
let browser,page,runtimeScriptId,closing=false,finished=false,expectedViews=0;
let firstPageErrorReject;const firstPageError=new Promise((resolve,reject)=>{firstPageErrorReject=reject;});firstPageError.catch(()=>{});
const diagnosticTasks=[];report.pageErrorDetails=[];report.scriptParseFailures=[];report.browserExceptions=[];report.deliveredScripts=[];
report.selectedSites=selectedSites;report.selectedShots=selectedShots;report.requestedMapArt=requestedMapArt||null;
report.requestedMapId=requestedMapId;report.expanded185=expanded185;report.farCamZoom=farZoom;
report.requestedChurchArt=requestedChurchArt||null;
report.extras={fieldNodes:args.includes('--extra-field-nodes'),emptyPits:args.includes('--empty-pits')};
try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL);report.testPriority=os.getPriority(process.pid);}catch(error){report.priorityError=error.message;}
const mime=n=>({'.html':'text/html','.js':'application/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.wav':'audio/wav','.ogg':'audio/ogg','.mp3':'audio/mpeg','.txt':'text/plain','.atlas':'text/plain','.glb':'model/gltf-binary','.gltf':'model/gltf+json'}[path.extname(n)]||'application/octet-stream');

async function capture(name,run,site,zoom,{hud=false,far=false}={}){
 const screenshot=path.join(verification,label+'-'+name+'.png');
 const previousFrame=await run('window.__HERO_MAINRENDER179?.frame??-1');
 await page.waitForFunction(({zoom,previousFrame})=>{const r=window.__HERO_MAINRENDER179;return r&&r.frame>previousFrame&&r.zoom===zoom;},{zoom,previousFrame},{timeout:timeoutMs});
 if(hud)await page.waitForFunction(()=>{const e=document.getElementById('objectiveBanner163');return !e||getComputedStyle(e).opacity==='0';},null,{timeout:timeoutMs});
 await page.waitForTimeout(settleMs);
 const state=await run(`(()=>{
  const p=local23.players.find(u=>u.id===LAN.id),shown=e=>!!e&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0';
  const nearby=LAN.snapshot.units.filter(u=>u.alive&&Math.hypot(u.x-(${site.x}),u.z-(${site.z}))<36).map(u=>({id:u.id,kind:u.kind,team:u.team,hero:u.hero,role:u.role,epic:u.epic163,x:u.x,z:u.z,hp:u.hp,screen:worldToScreen(u.x,u.kind==='tower'?7:u.kind==='base'?6:3,u.z),footScreen:worldToScreen(u.x,0,u.z),headScreen:worldToScreen(u.x,8.2,u.z),spine:u.id===LAN.id?!!battle?.skeleton:!!LAN.views.get(u.id)?.skeleton}));
  const facilityLOD={registered:ARENA_HERO179.instances.size,low:camZoom<.8,correct:[...ARENA_HERO179.instances].every(g=>(g.userData.heroParts179||[]).every(m=>m.visible===(m.userData.heroLOD179===(camZoom<.8))))};
  return {map:MAP.id,time:local23.t,viewport:{width:cssW,height:cssH},site:${JSON.stringify(site)},camera:{zoom:camZoom,near:camera.near,far:camera.far,follow,mapView,position:camera.position.toArray(),projection:'production orthographic / cameraBasis() orientation',center:window.__HERO_CAMERA179||null},facilityLOD,hiddenBossViews:[...(window.__HERO_HIDE_BOSS179||[])],placement:window.__HERO_PLACEMENT179||null,player:{id:p.id,team:p.team,hero:p.hero,x:p.x,z:p.z},hudCanvasVisible:shown(document.getElementById('ui')),fogVisible:FOG.mesh?.visible,spine:{player:!!battle?.skeleton,overlayVisible:shown(fxCanvas),width:fxCanvas.width,height:fxCanvas.height},nearby,nativeAim:{slot:aiming,range:rangeRing.visible,target:tgtRing.visible,line:tgtLine.visible},events:local23.events.filter(e=>['attack','hit','skill'].includes(e.type)).slice(-12).map(e=>({id:e.id,type:e.type,from:e.from,to:e.to,hero:e.hero,slot:e.slot})),render:{...window.__HERO_MAINRENDER179,scope:'one automatic production main scene render; excludes bloom postprocessing and Spine; no FPS claim'},objects:window.__HERO_INSPECT179(${JSON.stringify(site)}),uiError:document.getElementById('err')?.textContent||''};
 })()`);
 assert.equal(state.camera.zoom,zoom,name+': camera zoom differs.');
 assert(state.spine.player&&state.spine.overlayVisible&&state.spine.width>0&&state.spine.height>0,name+': real Spine overlay is missing.');
 assert.equal(state.hudCanvasVisible,hud,name+': HUD visibility differs.');
 assert.equal(state.fogVisible,!far,name+': fog visibility differs.');
 assert(state.render.calls>0&&state.render.triangles>0,name+': no main scene render recorded.');
 assert(state.facilityLOD.registered>0&&state.facilityLOD.correct,name+': global registered facility LOD visibility is incorrect.');
 if(site.kind==='tower'||site.kind==='core')assert(state.objects.actualStructureInstances.length>0,name+': no actual structure instance at map location.');
 if(site.kind==='tower'||site.kind==='core')assert(state.objects.actualStructureInstances.every(o=>o.mesh.facilityKey===site.kind),name+': legacy structure present instead of new model.');
 if(site.kind==='fountain'||site.kind==='objective')assert(state.objects.facilities.some(f=>f.facilityKey===(site.kind==='fountain'?'fountain179':site.objective+'-pit179')),name+': new facility model absent from actual map location.');
 assert(state.objects.facilities.every(f=>f.lod.correct),name+': production facility LOD visibility is incorrect.');
 if(site.kind==='fountain'){
  assert(state.objects.fountains.length>0,name+': no actual fountain instance.');
  const team=state.nearby.filter(u=>u.kind==='hero'&&u.team===site.team);
  assert.equal(team.length,5,name+': all five team members are required.');
  assert(team.every(u=>u.spine),name+': a fountain hero has no Spine model.');
  const onScreen=q=>q.x>=0&&q.x<state.viewport.width&&q.y>=0&&q.y<state.viewport.height;
  assert(team.every(u=>onScreen(u.footScreen)&&onScreen(u.headScreen)),name+': a fountain hero is clipped out of frame.');
  assert(state.placement.slots.every(q=>q.walkClear&&q.inside),name+': a deployment slot violates actual fountain navigation.');
 }
 if(site.kind==='objective')assert(state.nearby.some(u=>u.id===site.id&&u.spine),name+': native boss Spine model is absent.');
 if(site.kind==='fieldnode')assert(state.objects.fieldNodes.some(f=>f.key===site.facility&&f.attached&&f.activeInstancedMeshes>0),name+': actual instanced field node is absent at recorded location.');
 if(site.kind==='terrain')assert(state.placement.actors?.length===2&&state.placement.actors.every(u=>u.walkClear),name+': terrain actors were not placed on actual walkable ground.');
 if(site.kind==='terrain'&&site.theme==='original church modules'){
  const team=state.nearby.filter(u=>state.placement.actors.some(p=>p.id===u.id)),onScreen=p=>p.x>=0&&p.x<state.viewport.width&&p.y>=0&&p.y<state.viewport.height;
  assert(team.length===2&&team.every(u=>onScreen(u.footScreen)&&onScreen(u.headScreen)),name+': sample character is clipped.');
 }
 await page.screenshot({path:screenshot,animations:'allow'});
 report.views.push({name,screenshot,hud,far,...state});
 console.log(JSON.stringify({label,view:name,path:screenshot,zoom,mainRenderCalls:state.render.calls,mainRenderTriangles:state.render.triangles,nearbyHeroes:state.nearby.filter(u=>u.kind==='hero').length,actualStructures:state.objects.actualStructureInstances.length}));
 return state;
}

async function finish(){
 if(finished)return;finished=true;closing=true;
 try{await browser?.close();report.browserClosed=true;}catch(error){report.browserClosed=false;report.errors.push('Browser close: '+error.message);}
 if(server){await new Promise(resolve=>server.close(resolve));report.localServerClosed=true;}
 report.missing=[...missing];report.external=[...external];report.requestFailures=[...failed];report.responseErrors=[...responseErrors];report.assetRequests=[...assets];report.modelAssets=modelAssets;
 report.sourceFiles=[...watched.values()].map(before=>{try{const after=hash(fs.readFileSync(before.file));return{...before,afterSHA256:after,unchanged:after===before.sha256};}catch(error){return{...before,unchanged:false,error:error.message};}});
 report.sourceUnchanged=report.sourceFiles.every(f=>f.unchanged);
 const signals=[...report.errors,...report.consoleErrors,...report.shaderErrors,...report.routeErrors,...report.missing,...report.external,...report.requestFailures,...report.responseErrors,...(report.unhandled||[]),...(report.error?[report.error]:[]),...(!report.sourceUnchanged?['Source changed during test']:[])];
 report.totalErrors=new Set(signals).size;
 report.passed=report.totalErrors===0&&report.browserClosed&&report.views.length===expectedViews&&report.mapDataSHA256===expectedMapDataSHA256&&report.collisionDataUnchanged===true;
 report.runtimeVerificationPassed=report.passed;report.visualApprovalGranted=false;report.finishedAt=new Date().toISOString();
 const file=path.join(verification,label+'.json');fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({label,passed:report.passed,visualApprovalGranted:false,totalErrors:report.totalErrors,mapDataSHA256:report.mapDataSHA256,collisionSHA256:report.collisionSHA256,collisionDataUnchanged:report.collisionDataUnchanged,sourceUnchanged:report.sourceUnchanged,browserClosed:report.browserClosed,report:file,screenshots:report.views.map(v=>v.screenshot),error:report.error}));
 if(!report.passed)process.exitCode=1;
}
process.once('SIGINT',()=>{report.error='Interrupted by SIGINT';finish().finally(()=>process.exit(130));});
process.once('SIGTERM',()=>{report.error='Interrupted by SIGTERM';finish().finally(()=>process.exit(143));});

(async()=>{
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-webgl','--mute-audio','--autoplay-policy=document-user-activation-required','--disable-features=CalculateNativeWinOcclusion','--renderer-process-limit=1','--num-raster-threads=1','--no-first-run','--disable-component-update','--disable-sync']});
 const ctx=await browser.newContext(mobile?{viewport:{width:960,height:540},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; PKD110) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'}:{viewport:{width:1440,height:900},deviceScaleFactor:1});
 await ctx.addInitScript(()=>{if(location.origin!=='null'){localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));}window.__HERO_UNHANDLED179=[];window.addEventListener('unhandledrejection',e=>window.__HERO_UNHANDLED179.push(String(e.reason?.stack||e.reason)));});
 page=await ctx.newPage();page.setDefaultTimeout(timeoutMs);
 page.on('pageerror',error=>{if(!closing){report.errors.push(error.stack||error.message);report.pageErrorDetails.push({name:error.name,message:error.message,stack:error.stack});firstPageErrorReject(error);}});
 page.on('console',message=>{if(closing)return;const value=message.text();if(message.type()==='error'){report.consoleErrors.push(value);firstPageErrorReject(new Error('Production console error: '+value));}if(/shader\s*error|VALIDATE_STATUS|GL_INVALID_OPERATION|Error compiling|THREE\.WebGLProgram.*error|program.*not valid/i.test(value))report.shaderErrors.push(value);});
 page.on('requestfailed',request=>{if(!closing)failed.add(request.url()+' '+(request.failure()?.errorText||''));});
 page.on('response',response=>{if(!closing&&response.status()>=400){responseErrors.add(response.status()+' '+response.url());if(response.status()===404)missing.add(new URL(response.url()).pathname);}});
 const cdp=await ctx.newCDPSession(page);
 cdp.on('Runtime.exceptionThrown',event=>{const e=event.exceptionDetails;report.browserExceptions.push({url:e.url,lineNumber:e.lineNumber,columnNumber:e.columnNumber,text:e.text,scriptId:e.scriptId,exception:e.exception?.description||e.exception?.value,stackTrace:e.stackTrace});});
 cdp.on('Debugger.scriptFailedToParse',event=>{
  const row={url:event.url,scriptId:event.scriptId,startLine:event.startLine,startColumn:event.startColumn,endLine:event.endLine,endColumn:event.endColumn,hash:event.hash};report.scriptParseFailures.push(row);
  diagnosticTasks.push(cdp.send('Debugger.getScriptSource',{scriptId:event.scriptId}).then(result=>{const source=result.scriptSource;row.sourceBytes=Buffer.byteLength(source);row.sourceSHA256=hash(source);row.leadingSnippet=source.slice(0,250);row.trailingSnippet=source.slice(-250);const issue=report.browserExceptions.find(e=>e.scriptId===event.scriptId),line=issue?.lineNumber;if(Number.isInteger(line)){const lines=source.split('\n'),col=issue.columnNumber||0;row.failureSnippet=lines.slice(Math.max(0,line-1),line+2).map((s,i)=>({line:Math.max(0,line-1)+i+1,text:s.slice(Math.max(0,col-160),col+240)}));}}).catch(error=>{row.sourceReadError=error.message;}));
 });
 cdp.on('Debugger.scriptParsed',event=>{if(event.url.endsWith('/'+runtime))runtimeScriptId=event.scriptId;});
 await cdp.send('Debugger.enable');await cdp.send('Runtime.enable');
 const serveResource=async route=>{
  try{
   const u=new URL(route.request().url());if(['data:','blob:'].includes(u.protocol))return route.continue();
   if(u.origin!==origin){external.add(u.href);return route.abort();}
   if(/^(\/game)?\/api\//.test(u.pathname))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,build:'ark-moba-release-179',rooms:[],maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name})),joinUrls:[]})});
   if(u.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
   const relative=decodeURIComponent(u.pathname).replace(/^\/game\//,'').replace(/^\//,''),file=path.resolve(dir,relative);
   assert(file.startsWith(dir+path.sep),'Resource escaped game directory: '+u.pathname);
   if(!fs.existsSync(file)){missing.add(u.pathname);return route.fulfill({status:404,body:'missing'});}
   if(relative.startsWith('assets/'))assets.add(relative);
   let body=file===runtimeFile?runtimeBytes:fs.readFileSync(file);
   if(!watched.has(file)&&(/\.(json|glb|gltf)$/i.test(file)||/hero179|scenery179|structure179/i.test(relative))){
    watched.set(file,{file,sha256:hash(body)});
    if(/\.json$/i.test(file))try{const o=JSON.parse(body.toString());if(o.groups?.some(g=>Array.isArray(g.positions)&&Array.isArray(g.indices))){modelAssets.push({file:relative,name:o.name,sha256:hash(body),bytes:body.length,type:'indexed BufferGeometry JSON with vertex normals / UV / AO colours',format:o.format||o.schema||o.version||null,metadata:o.metadata||o.meta||null,groups:o.groups.length,triangles:o.groups.reduce((s,g)=>s+g.indices.length/3,0),nodes:[...new Set(o.groups.map(g=>g.node))],materials:[...new Set(o.groups.map(g=>g.material))]});}}catch{}
    else if(/\.(glb|gltf)$/i.test(file))modelAssets.push({file:relative,sha256:hash(body),bytes:body.length,type:path.extname(file).slice(1)});
   }
   // Transfer the large runtime over loopback HTTP, outside CDP response fulfillment.
   if(file===runtimeFile)body=runtimeSource.replace(hook,'\nwindow.__HERO_SCENES179=s=>eval(s);\ninitClient23();');
   if(/\.(js|html)$/i.test(file))report.deliveredScripts.push({url:u.href,file,bytes:Buffer.byteLength(body),sha256:hash(body),injected:file===runtimeFile});
   return route.fulfill({status:200,contentType:mime(file),body});
  }catch(error){report.routeErrors.push(error.stack||error.message);try{await route.abort();}catch{}}
 };
 server=http.createServer((req,res)=>{
  const adapter={request:()=>({url:()=>origin+req.url}),fulfill:({status=200,contentType,body=''})=>{const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);res.writeHead(status,{'Content-Type':(contentType||'application/octet-stream')+(contentType?.startsWith('text/')||contentType==='application/javascript'?'; charset=utf-8':''),'Content-Length':bytes.length,'Cache-Control':'no-store'});res.end(bytes);},abort:()=>res.destroy(),continue:()=>res.end()};
  serveResource(adapter).catch(error=>{report.routeErrors.push(error.stack||error.message);res.destroy();});
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 origin='http://127.0.0.1:'+server.address().port;report.fixtureOrigin=origin;report.resourceTransport='loopback HTTP; production files unchanged; mobile is emulated, not native APK';
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(['data:','blob:'].includes(u.protocol)||u.origin===origin)return route.continue();external.add(u.href);return route.abort();});
 const run=source=>{new Function(source);return page.evaluate(s=>window.__HERO_SCENES179(s),source);};
 await page.goto(origin+'/game/moba_single.html?hero='+encodeURIComponent(requestedHero)+'&map='+encodeURIComponent(requestedMapId)+'&expTest=1'+(mobile?'&mobile=1':'')+(requestedMapArt?'&mapArt184='+encodeURIComponent(requestedMapArt):'')+(requestedChurchArt?'&church186='+encodeURIComponent(requestedChurchArt):''),{waitUntil:'domcontentloaded',timeout:timeoutMs});
 await Promise.race([page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&typeof window.__HERO_SCENES179==='function'&&window.__HERO_SCENES179("!!local23 && !!LAN.active && !!LAN.me && document.getElementById('matchDeployment')?.hidden === true")&&!window.__MOBILE_BOOT177?.status()?.waiting,null,{timeout:timeoutMs}),firstPageError]);
 await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:timeoutMs});
 const deliveredSource=await cdp.send('Debugger.getScriptSource',{scriptId:runtimeScriptId});
 report.browserRuntimeSHA256=hash(deliveredSource.scriptSource);assert.equal(report.browserRuntimeSHA256,hash(runtimeSource.replace(hook,'\nwindow.__HERO_SCENES179=s=>eval(s);\ninitClient23();')),'Browser runtime differs from local injected source');
 report.initial=await run(`({map:MAP.id,arena:MAP.arena160,players:local23.players.length,hero:hero.key,camera:{zoom:camZoom,follow,mapView},fogVisible:FOG.mesh?.visible,gl:renderer.getContext().getParameter(renderer.getContext().VERSION),mobile:MOBILE149O.enabled,audit:buildArena160.audit161,actualObjects:{towers:MAP_OBJS.filter(o=>o.isTower).length,cores:MAP_OBJS.filter(o=>o.isBase).length,fountains:STRUCTURES18.fountains.length},windowModelHooks:Object.keys(window).filter(k=>/HERO179|HERO_ASSET|STRUCTURE179|SCENERY179/.test(k))})`);
 assert(report.initial.arena);assert.equal(report.initial.players,10);assert.equal(report.initial.camera.zoom,2.2);
 assert.equal(report.initial.hero,requestedHero,'Actual player hero differs from requested hero');
 if(requestedHero==='jian'){const probe=require('./probe-jian186.cjs');report.jian186=await run(probe.expression({expectedMobile:mobile,requireActualPlayer:true}));assert(report.jian186.passed,'Real Jian model/animation probe failed');}
 report.initial.facilityModels=await run(`({ready:ARENA_HERO179.ready,modelKeys:[...ARENA_HERO179.models.keys()],geometries:ARENA_HERO179.geometries.size,materials:ARENA_HERO179.materials.size,instances:ARENA_HERO179.instances.size,assets:ARENA_HERO179.assets,atlas:!!ARENA_HERO179.atlas})`);assert(report.initial.facilityModels.ready,'New production facility models are not ready.');
 report.mapDataSHA256=hash(await run(mapDataExpression));assert.equal(report.mapDataSHA256,expectedMapDataSHA256,'Map data differs from selected authoritative map '+requestedMapId+'.');
 report.collisionSHA256=hash(await run(collisionExpression));
 const towerProbe=require('./probe-sentinel-tower183.cjs');
 report.sentinel183=await run(towerProbe.expression({expectedMobile:mobile}));
 assert(report.sentinel183.passed);
 const coreProbe=require('./probe-sanctum-core183.cjs');
 report.sanctumCore183=await run(coreProbe.expression({expectedMobile:mobile}));
 assert(report.sanctumCore183.passed);
 const verdantProbe=require('./probe-verdant184.cjs');
 const layoutProbe=require('./probe-layout185.cjs');
 const churchProbe=require('./probe-church186.cjs');
 const hasChurch186=await run("typeof CHURCH186!=='undefined'");
 if(requestedChurchArt)assert(hasChurch186,'Requested native church art but runtime API missing.');
 const hasLayout185=await run("typeof MAP_LAYOUT185!=='undefined' && typeof VERDANT185!=='undefined'");
 if(expanded185)assert(hasLayout185,'Selected expanded map but its runtime/layout APIs are missing.');
 const hasVerdant=await run("typeof MAP_ART184!=='undefined'");
 if(requestedMapArt)assert(hasVerdant,'Requested a map art profile, but the current runtime has no profile selector.');
 if(hasVerdant){
  report.activeMapArt=await run('MAP_ART184.active');
  assert.equal(report.activeMapArt,requestedMapArt||'verdant184','Fresh test profile should use the requested URL or the new default.');
 }
 report.sites=await run(`(()=>{
  const out=[];for(const team of ['A','E']){const list=team==='A'?MAP.towersA:MAP.towersE,tower=list.filter(t=>t.lane==='mid'&&t.tier28==='inhibitor').sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0]||list[0],base=team==='A'?MAP.allyBase:MAP.enemyBase,f=FOUNTAIN18.source28(MAP,team);if(!tower||!base||!f)throw Error('Missing actual map tower/base/fountain for '+team);out.push({name:'tower-'+team.toLowerCase(),kind:'tower',team,id:tower.id,x:tower.x,z:tower.z,lane:tower.lane},{name:'core-'+team.toLowerCase(),kind:'core',team,id:base.id,x:base.x,z:base.z},{name:'fountain-'+team.toLowerCase(),kind:'fountain',team,id:f.id,x:f.x,z:f.z,radius:f.radius});}
  for(const kind of ['baron','dragon']){const o=MAP.objectives.find(o=>o.epic163===kind||new RegExp(kind,'i').test(o.id||o.label28||''));if(!o)throw Error('No actual '+kind+' objective.');out.push({name:kind+'-pit',kind:'objective',objective:kind,id:o.id,x:o.x,z:o.z});}
  for(const w of MAP.walls23.filter(w=>w.sanctuarySeal183)){const center=w.points.reduce((a,p)=>({x:a.x+p.x/w.points.length,z:a.z+p.z/w.points.length}),{x:0,z:0});out.push({name:'seal-'+w.id.replace('sanctuary-gate-seal183-',''),kind:'seal',id:w.id,...center});}
  for(const root of ARENA_HERO179.instances)for(const key of ['scan-node179','supply-node179']){const points=root.userData.fieldPlacements179?.[key];if(points?.length){const q=points[0];out.push({name:key,kind:'fieldnode',facility:key,id:key+'-instance0',x:q.x,z:q.z,y:q.y,rotation:q.rotation,instanceIndex:0});}}return out;
 })()`);
 if(selectedSites.some(name=>/^(jungle-|lane-|river-)/.test(name)))report.sites.push(...await run(verdantProbe.sitesExpression()));
 if(selectedSites.some(name=>/^wall0(26|35|36|64)$/.test(name)))report.sites.push(...await run(churchProbe.sitesExpression()));
 if(selectedSites.some(name=>/^boundary-/.test(name)))report.sites.push(...await run(layoutProbe.sitesExpression()));
 assert(report.sites.length>=8);report.allSites=report.sites.slice();report.sites=selectedSites.map(name=>report.sites.find(s=>s.name===name));assert(report.sites.every(Boolean),'A selected actual map site was not found.');
 expectedViews=report.sites.length*selectedShots.filter(s=>s==='normal'||s==='close').length+selectedShots.filter(s=>['battle','aim','far'].includes(s)).length+report.sites.filter(s=>s.kind==='objective').length*selectedShots.filter(s=>s==='entry-left'||s==='entry-right').length;
 if(report.extras.emptyPits)expectedViews+=report.sites.filter(s=>s.kind==='objective').length;
 if(report.extras.fieldNodes){assert.equal(report.allSites.filter(s=>s.kind==='fieldnode').length,2,'Both actual field-node types are required.');expectedViews+=2;}
 report.expectedViews=expectedViews;
 assert(expectedViews>0,'No captures selected by sites/shots.');
 await run(`(()=>{
  const original=renderer.render;renderer.render=function(s,c){const result=original.apply(this,arguments);if(s===scene&&c===camera)window.__HERO_MAINRENDER179={calls:this.info.render.calls,triangles:this.info.render.triangles,geometries:this.info.memory.geometries,textures:this.info.memory.textures,programs:this.info.programs.length,frame:this.info.render.frame,zoom:c.zoom,center:window.__HERO_CAMERA179||null};return result;};
  window.__HERO_HIDE_BOSS179=new Set();const overlayBase=renderOverlay;renderOverlay=function(){const hidden=[...window.__HERO_HIDE_BOSS179].map(id=>LAN.views.get(id)).filter(Boolean),alive=hidden.map(v=>v.alive);hidden.forEach(v=>v.alive=false);try{return overlayBase.apply(this,arguments);}finally{hidden.forEach((v,i)=>v.alive=alive[i]);}};
  window.__HERO_INSPECT179=site=>{
   const safe=v=>{try{return JSON.parse(JSON.stringify(v,(k,x)=>typeof x==='function'||k==='heroParts179'||k==='heroNodes179'?undefined:x));}catch{return '[cyclic metadata]';}};
   const inspect=root=>{
    const meshes=[],geometries=new Map(),materials=new Map(),textures=new Map(),activeBox=new THREE.Box3();root.updateMatrixWorld(true);
    root.traverse(o=>{if(!o.isMesh)return;let active=true;for(let a=o;a;a=a.parent)if(!a.visible){active=false;break;}const g=o.geometry;geometries.set(g.uuid,g);if(active)activeBox.expandByObject(o);for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;materials.set(m.uuid,m);for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[key])textures.set(m[key].uuid,m[key]);}meshes.push({name:o.name,type:o.type,geometryType:g.type,vertices:g.attributes.position?.count||0,triangles:(g.index?.count||g.attributes.position?.count||0)/3,visible:o.visible,activeIncludingAncestors:active,userData:safe(o.userData),materials:(Array.isArray(o.material)?o.material:[o.material]).filter(Boolean).map(m=>({name:m.name,type:m.type,color:m.color?.getHexString(),roughness:m.roughness,metalness:m.metalness,vertexColors:m.vertexColors,transparent:m.transparent,opacity:m.opacity,map:!!m.map,emissive:m.emissive?.getHexString(),emissiveIntensity:m.emissiveIntensity}))});});
    const b=new THREE.Box3().setFromObject(root),sz=b.getSize(new THREE.Vector3()),active=meshes.filter(m=>m.activeIncludingAncestors),parts=root.userData.heroParts179||[];return{name:root.name,type:root.type,facilityKey:root.userData.heroFacility179||null,lod:{low:camZoom<.8,parts:parts.length,correct:parts.every(m=>m.visible===(m.userData.heroLOD179===(camZoom<.8)))},userData:safe(root.userData),worldBounds:{min:b.min.toArray(),max:b.max.toArray(),size:sz.toArray()},activeWorldBounds:activeBox.isEmpty()?null:{min:activeBox.min.toArray(),max:activeBox.max.toArray()},meshes:meshes.length,activeMeshes:active.length,trianglesIncludingHiddenLOD:meshes.reduce((s,m)=>s+m.triangles,0),activeTriangles:active.reduce((s,m)=>s+m.triangles,0),uniqueGeometries:geometries.size,uniqueMaterials:materials.size,uniqueTextures:textures.size,meshDetails:meshes.slice(0,40)};
   };
   const near=(x,z)=>Math.hypot(x-site.x,z-site.z)<.25,actualStructureInstances=MAP_OBJS.filter(o=>(o.isTower||o.isBase)&&near(o.x,o.z)).map(o=>({kind:o.isTower?'tower':'core',team:o.team,x:o.x,z:o.z,alive:o.alive,netId:o.net?.id,mesh:inspect(o.mesh),hasTurret:!!o.turret,hasCrystal:!!o.crys}));
   const fountains=STRUCTURES18.fountains.filter(f=>near(f.x,f.z)).map(f=>({team:f.team,x:f.x,z:f.z,radius:f.radius,mesh:inspect(f.group)}));
   const dressing=[];mapDecor.traverse(o=>{if(o===mapDecor||!o.isGroup)return;const p=o.getWorldPosition(new THREE.Vector3());if(Math.hypot(p.x-site.x,p.z-site.z)<18&&(o.name||Object.keys(o.userData).length))dressing.push(inspect(o));});
   const facilities=[...ARENA_HERO179.instances].filter(g=>{const q=g.getWorldPosition(new THREE.Vector3());return Math.hypot(q.x-site.x,q.z-site.z)<.25;}).map(inspect);
   const fieldNodes=[];for(const root of ARENA_HERO179.instances)for(const [key,points]of Object.entries(root.userData.fieldPlacements179||{}))for(const [index,q]of points.entries())if(near(q.x,q.z))fieldNodes.push({key,index,position:q,attached:!!root.parent,root:root.name,activeInstancedMeshes:root.userData.heroParts179.filter(m=>m.isInstancedMesh&&m.visible&&m.userData.heroFacilityMesh179===key).length});
   return {actualStructureInstances,fountains,facilities,fieldNodes,dressing:dressing.slice(0,18)};
  };
  window.__HERO_PLACE179=(u,x,z,navigate=true)=>{const q=navigate?local23.nav.resolve(x,z):{x,z};u.x=q.x;u.z=q.z;u.dest=null;u.goal=null;u.path=null;u.pathGoal=null;u.pathTime=0;u.input={x:0,z:0};u.target=null;u.attackUntil=0;u.attackMoveUntil153=0;u.attackDuration153=0;u.walkAttackTick153=-1;u.cd=0;u.stun=0;u.root23=0;u.slow=0;u.anim='idle';u.animUntil=0;u.alive=true;u.hp=u.maxHp;u.mp=u.maxMp;return q;};
  window.__HERO_POSE179=(site,zoom)=>{window.__HERO_CAMERA179={x:site.x,z:site.z};camZoom=zoom;follow=true;mapView=false;updateCamPose=function(){az=MAP.view9?.az??Math.PI*.25;el=MAP.view9?.el??.78;const q=window.__HERO_CAMERA179,tgt=new THREE.Vector3(q.x,0,q.z);camera.position.copy(tgt).add(cameraBasis().off.clone().multiplyScalar(320));camera.lookAt(tgt);heroLOD179();};resize();FOG.last=-Infinity;fogTick();};
  gameSpeed=0;stopAim();if(typeof noticeClose21==='function')noticeClose21();local23.ai=()=>{};local23.t=Math.max(local23.t,6);local23.tick(.001);
 })()`);
 report.combat=await run(`(async()=>{
  const m=local23,p=m.players.find(u=>u.id===LAN.id),ally=m.players.find(u=>u.team===p.team&&u.id!==p.id),enemy=m.players.find(u=>u.team!==p.team),tower=(p.team==='A'?MAP.towersA:MAP.towersE).filter(t=>t.lane==='mid'&&t.tier28==='inhibitor').sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0],len=Math.hypot(tower.x,tower.z)||1,f={x:-tower.x/len,z:-tower.z/len},r={x:-f.z,z:f.x};
  if(typeof mobileEnsureHero177==='function')for(const h of new Set(m.players.map(u=>u.hero)))await mobileEnsureHero177(h);
  const at=__HERO_PLACE179(p,tower.x+f.x*8,tower.z+f.z*8);__HERO_PLACE179(ally,at.x-f.x*2.4+r.x*3,at.z-f.z*2.4+r.z*3);__HERO_PLACE179(enemy,at.x+f.x*8,at.z+f.z*8);if(!p.skillLv[0]&&p.points>0)m.learn(p,0);p.skillCd[0]=0;m.spawnWave();const wave=[];for(const team of ['A','E'])for(const [i,u]of m.units.filter(u=>u.kind==='minion'&&u.team===team&&u.lane==='mid').slice(-3).entries()){__HERO_PLACE179(u,at.x+f.x*(team===p.team?3.4+i*.8:6.4+i*.8)+r.x*(i-1)*1.3,at.z+f.z*(team===p.team?3.4+i*.8:6.4+i*.8)+r.z*(i-1)*1.3);wave.push(u.id);}
  if(typeof mobilePrepareSnapshot177==='function')await mobilePrepareSnapshot177(m.snapshot(p.team));const attackAccepted=m.intent(p.id,{type:'attack',p:{x:enemy.x,z:enemy.z}});LAN.pos41?.clear();syncLocal23();charX=p.x;charZ=p.z;camZoom=2.2;follow=true;mapView=false;resize();FOG.last=-Infinity;fogTick();return{site:{name:'combat',kind:'combat',x:p.x,z:p.z},player:p.id,ally:ally.id,enemy:enemy.id,wave,attackAccepted};
 })()`);
 if(selectedShots.includes('battle')||selectedShots.includes('aim')){await run('gameSpeed=1;');await page.waitForTimeout(settleMs);await run('gameSpeed=0;');}
 if(selectedShots.includes('battle')){
  assert(report.combat.attackAccepted,'Production Match rejected the battle attack.');
  const battle=await capture('battle-hud-normal',run,report.combat.site,2.2,{hud:true}),onScreen=u=>u.screen.x>=0&&u.screen.x<battle.viewport.width&&u.screen.y>=0&&u.screen.y<battle.viewport.height;
  assert(battle.nearby.some(u=>u.id===report.combat.ally&&u.spine&&onScreen(u)),'Friendly Spine hero absent from battle viewport.');
  assert(battle.nearby.some(u=>u.id===report.combat.enemy&&u.spine&&onScreen(u)),'Enemy Spine hero absent from battle viewport.');
  assert(battle.nearby.some(u=>u.kind==='minion'&&onScreen(u)),'Native minions absent from battle viewport.');
 }
 if(selectedShots.includes('aim')){
 report.aim=await run(`(()=>{const p=local23.players.find(u=>u.id===LAN.id),enemy=local23.players.find(u=>u.id===${JSON.stringify(report.combat.enemy)}),target={x:enemy.x,z:enemy.z};p.skillCd[0]=0;syncLocal23();mobileMouse149o(target);const native=__HOTFIX31.test.aim(0,target);return{target,slot:aiming,skill:hero.skills[0].name,native};})()`);
 const aim=await capture('battle-hud-skill-aim',run,report.combat.site,2.2,{hud:true});assert.equal(aim.nativeAim.slot,0);assert(aim.nativeAim.range||aim.nativeAim.target||aim.nativeAim.line,'No native skill indicator visible.');
 }
 await run(`stopAim();document.documentElement.classList.add('heroSceneClean179');`);
 await page.addStyleTag({content:'html.heroSceneClean179 body > :not(canvas), html.heroSceneClean179 #ui {display:none!important;}'});
 for(const site of report.sites){
  await run(`(async()=>{
   gameSpeed=0;stopAim();const site=${JSON.stringify(site)},m=local23,p=m.players.find(u=>u.id===LAN.id),d=Math.hypot(site.x,site.z)||1;let front={x:-site.x/d,z:-site.z/d};window.__HERO_PLACEMENT179={};
   if(site.kind==='terrain'){const ally=m.players.find(u=>u.team===p.team&&u.id!==p.id);__HERO_PLACE179(p,site.actor.x,site.actor.z,false);__HERO_PLACE179(ally,site.ally.x,site.ally.z,false);window.__HERO_PLACEMENT179={method:'actual map feature with Match navigation-resolved actor points',source:site.source,actors:[p,ally].map(u=>({id:u.id,x:u.x,z:u.z,walkClear:m.nav.walkClear24(u.x,u.z)}))};}
   else if(site.kind==='fountain'){const f=FOUNTAIN18.source28(MAP,site.team),team=m.players.filter(u=>u.team===site.team),slots=fountainSlots166(MAP,site.team,team.length,m.nav);for(let i=0;i<team.length;i++)__HERO_PLACE179(team[i],slots[i].x,slots[i].z,false);window.__HERO_PLACEMENT179={method:'production fountainSlots166 with actual Match navigation',slots:slots.map(q=>({...q,walkClear:m.nav.walkClear24(q.x,q.z),inside:fountainInside166(MAP,f,q)}))};if(p.team!==site.team)__HERO_PLACE179(p,site.x+front.x*10,site.z+front.z*10);}
   else{
    if(site.kind==='objective'){
     const open=[];for(let deg=0;deg<360;deg++){const a=deg*Math.PI/180,v={x:Math.cos(a),z:Math.sin(a)};let clear=true;for(let r=1;r<=14;r+=.5)if(!m.nav.walkClear24(site.x+v.x*r,site.z+v.z*r)){clear=false;break;}if(clear)open.push(deg);}
     if(!open.length)throw Error('Actual pit has no clear navigation mouth: '+site.name);let best=[],run=[];for(let deg=0;deg<720;deg++){if(open.includes(deg%360)){run.push(deg);if(run.length>best.length)best=run.slice();}else run=[];if(run.length>=360)break;}const angle=best[Math.floor(best.length/2)]%360*Math.PI/180;front={x:Math.cos(angle),z:Math.sin(angle)};
     const boss=m.units.find(u=>u.id===site.id);if(!boss||!boss.epic163)throw Error('No production boss unit for '+site.id);m.t=Math.max(m.t,boss.first163+.1);boss.respawn=.00001;boss.alive=false;m.tick(.05);if(!boss.alive)throw Error('Production boss respawn failed for '+site.id);window.__HERO_PLACEMENT179={method:'actual navigation mouth ray sweep and production boss respawn tick',mouthDegrees:angle*180/Math.PI,clearMouthDegrees:open,boss:{id:boss.id,role:boss.role,epic:boss.epic163,alive:boss.alive}};
    }
    __HERO_PLACE179(p,site.x+front.x*(site.kind==='core'?11:site.kind==='tower'?8:7.5),site.z+front.z*(site.kind==='core'?11:site.kind==='tower'?8:7.5));const ally=m.players.find(u=>u.team===p.team&&u.id!==p.id);__HERO_PLACE179(ally,p.x+front.z*2.5,p.z-front.x*2.5);
   }
   if(typeof mobilePrepareSnapshot177==='function')await mobilePrepareSnapshot177(m.snapshot(p.team));LAN.pos41?.clear();syncLocal23();charX=p.x;charZ=p.z;__HERO_POSE179(site,2.2);FOG.mesh.visible=true;NEUTRAL_VIEW163.banner.length=0;NEUTRAL_VIEW163.at=0;obBanner163.classList.remove('on');window.__HERO_PLACEMENT179.spawnAnnouncementDismissed=true;
  })()`);
  for(const [suffix,zoom]of [['normal',2.2],['close',3.2]]){
   if(!selectedShots.includes(suffix))continue;
   const hud=suffix==='normal'&&['fountain','objective'].includes(site.kind);
   await run(`document.documentElement.classList.toggle('heroSceneClean179',${!hud});__HERO_POSE179(${JSON.stringify(site)},${zoom});`);
   await capture(site.name+'-'+suffix,run,site,zoom,{hud});
   if(args.includes('--core-mask')&&site.kind==='core'&&suffix==='close'){
    await run(`(()=>{window.__CORE_MASK183=[];for(const g of ARENA_HERO179.instances)if(g.userData.sanctumCore183)for(const p of g.userData.heroParts179){const key=p.material.userData.sanctumMaterial183.key;const m=new THREE.MeshBasicMaterial({color:key==='whiteArmor'?0xff00ff:key==='graphite'?0x00ffff:key==='gold'?0xffff00:0x555555});__CORE_MASK183.push([p,p.material,m]);p.material=m;}})()`);
    await page.waitForTimeout(settleMs);await page.screenshot({path:path.join(verification,label+'-'+site.name+'-material-mask.png')});
    await run('__CORE_MASK183.forEach(([p,old,m])=>{p.material=old;m.dispose();});__CORE_MASK183=[];');
   }
  }
  if(site.kind==='objective'&&report.extras.emptyPits){
   const before=await run(`JSON.stringify(local23.units.find(u=>u.id===${JSON.stringify(site.id)}))`);
   await run(`stopAim();document.documentElement.classList.add('heroSceneClean179');window.__HERO_HIDE_BOSS179.add(${JSON.stringify(site.id)});__HERO_POSE179(${JSON.stringify(site)},2.2);`);
   const empty=await capture(site.name+'-empty-normal',run,site,2.2);assert(empty.hiddenBossViews.includes(site.id),'Empty comparison did not hide only the selected Boss view.');
   await run(`window.__HERO_HIDE_BOSS179.delete(${JSON.stringify(site.id)});`);
   const after=await run(`JSON.stringify(local23.units.find(u=>u.id===${JSON.stringify(site.id)}))`);assert.equal(after,before,'Empty comparison changed authoritative Boss state.');
  }
  if(site.kind==='objective')for(const side of ['entry-left','entry-right']){
   if(!selectedShots.includes(side))continue;
   report.entryCombat=report.entryCombat||[];
   const setup=await run(`(async()=>{
    gameSpeed=0;stopAim();const site=${JSON.stringify(site)},m=local23,p=m.players.find(u=>u.id===LAN.id),ally=m.players.find(u=>u.team===p.team&&u.id!==p.id),boss=m.units.find(u=>u.id===site.id),a=window.__HERO_PLACEMENT179.mouthDegrees*Math.PI/180,side=${side==='entry-left'?-1:1},offset=18*Math.PI/180;
    const point=(sign,r=7.5)=>({x:site.x+Math.cos(a+sign*offset)*r,z:site.z+Math.sin(a+sign*offset)*r});let q=point(side),other=point(-side);if(!m.nav.walkClear24(q.x,q.z)||!m.nav.walkClear24(other.x,other.z))throw Error('Entry side positions are not actually walkable: '+site.name);
    __HERO_PLACE179(p,q.x,q.z,false);__HERO_PLACE179(ally,other.x,other.z,false);if(!p.skillLv[0]&&p.points>0)m.learn(p,0);p.skillCd[0]=0;const attackAccepted=m.intent(p.id,{type:'attack',p:{x:boss.x,z:boss.z}});m.tick(.12);if(typeof mobilePrepareSnapshot177==='function')await mobilePrepareSnapshot177(m.snapshot(p.team));LAN.pos41?.clear();syncLocal23();charX=p.x;charZ=p.z;mobileMouse149o({x:boss.x,z:boss.z});const aim=__HOTFIX31.test.aim(0,{x:boss.x,z:boss.z});NEUTRAL_VIEW163.banner.length=0;NEUTRAL_VIEW163.at=0;obBanner163.classList.remove('on');document.documentElement.classList.remove('heroSceneClean179');__HERO_POSE179(site,2.2);
    const actors=[p,ally].map(u=>({id:u.id,hero:u.hero,x:u.x,z:u.z,bossDistance:Math.hypot(u.x-boss.x,u.z-boss.z),walkClear:m.nav.walkClear24(u.x,u.z)}));window.__HERO_PLACEMENT179={...window.__HERO_PLACEMENT179,side:${JSON.stringify(side)},method:'actual navigation mouth side positions at 7.5 units; native Match attack and Q aim',actors,attackAccepted,aim,spawnAnnouncementDismissed:true};return window.__HERO_PLACEMENT179;
   })()`);
   assert(setup.attackAccepted,'Native entry combat attack rejected.');assert(setup.actors.every(u=>u.walkClear&&u.bossDistance>=6.5&&u.bossDistance<=8),'Entry actors are outside required reachable 6.5..8 range.');report.entryCombat.push({site:site.name,side,...setup});
   const state=await capture(site.name+'-'+side,run,site,2.2,{hud:true});assert.equal(state.nativeAim.slot,0,'Native entry Q aim did not activate.');
   await run('stopAim();');
  }
 }
 if(report.extras.fieldNodes)for(const site of report.allSites.filter(s=>s.kind==='fieldnode')){
  await run(`(async()=>{stopAim();const p=local23.players.find(u=>u.id===LAN.id),site=${JSON.stringify(site)},d=Math.hypot(site.x,site.z)||1;__HERO_PLACE179(p,site.x-site.x/d*5,site.z-site.z/d*5);if(typeof mobilePrepareSnapshot177==='function')await mobilePrepareSnapshot177(local23.snapshot(p.team));LAN.pos41?.clear();syncLocal23();charX=p.x;charZ=p.z;document.documentElement.classList.add('heroSceneClean179');__HERO_POSE179(site,2.2);FOG.mesh.visible=true;})()`);
  await capture(site.name+'-normal',run,site,2.2);
 }
 if(selectedShots.includes('far')){
 const overview={name:'map-overview',kind:'overview',x:0,z:0};await run(`document.documentElement.classList.add('heroSceneClean179');__HERO_POSE179(${JSON.stringify(overview)},${farZoom});FOG.mesh.visible=false;`);
 await capture('map-overview-far',run,overview,farZoom,{far:true});
 }

 if(hasChurch186){report.church186Before=await run(churchProbe.expression({phase:'before',expectedMode:requestedChurchArt,expectedMobile:mobile}));assert(report.church186Before.passed);}
 if(hasLayout185){report.layout185Before=await run(layoutProbe.expression({phase:'before',expectedMapId:requestedMapId}));assert(report.layout185Before.passed);}
 if(hasVerdant&&!expanded185){report.verdant184Before=await run(verdantProbe.expression({phase:'before',expectedProfile:requestedMapArt||'verdant184'}));assert(report.verdant184Before.passed);}
 report.sanctuary = await run(`(()=>{
   if(!SANCTUARY183.ready||!SANCTUARY183.cacheKey)throw Error('Sanctuary resources not ready');
   const ctx=SANCTUARY183.canvas.getContext('2d'),surfaces=MAP.surfaces28.filter(s=>s.kind==='base');
   const atlasSide=SANCTUARY183.atlasSide,atlasOrigin=MAP.layout185?151.2:132;const mask=p=>{const team=p.x+p.z>=0?1:0,sign=team?-1:1,x=(p.x*sign+atlasOrigin)/100,z=(p.z*sign+atlasOrigin)/100;if(x<0||x>1||z<0||z>1)return 0;return ctx.getImageData(team*atlasSide+Math.min(atlasSide-1,Math.max(0,Math.floor(x*atlasSide))),Math.min(atlasSide-1,Math.max(0,Math.floor(z*atlasSide))),1,1).data[3];};
   const probes=[[-20,-70],[0,-80],[10,-90],[20,-100],[-70,-20],[-80,0],[-90,10],[-100,20],[20,70],[0,80],[-10,90],[-20,100],[0,0]].map(([x,z])=>({x,z}));
   const outside=probes.map(p=>({...p,inside:surfaces.some(s=>Arena160.inside(p,s.points)),alpha:mask(p)}));
   if(outside.some(p=>p.inside||p.alpha!==0))throw Error('Non-highground is receiving sanctuary atlas');
   const inside=[MAP.allyBase,MAP.enemyBase].map(p=>({...p,alpha:mask(p)}));if(inside.some(p=>p.alpha<250))throw Error('Core plaza is missing');
   const atlasUUID=SANCTUARY183.atlas.uuid,slabUUID=SANCTUARY183.slab.uuid;
   const watched=[SANCTUARY183.atlas,SANCTUARY183.slab,...ARENA_HERO179.materials.entries()].filter(r=>r?.isTexture||Array.isArray(r)&&r[0].startsWith('sanctuary183/')).map(r=>Array.isArray(r)?r[1]:r);
   const disposals=new Map(watched.map(r=>[r,0]));for(const r of watched)r.addEventListener('dispose',()=>disposals.set(r,disposals.get(r)+1));
   const sample=()=>{renderer.setRenderTarget(null);renderer.render(scene,camera);const gl=renderer.getContext();gl.finish();const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('GPU error '+error);return{textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length,atlas:SANCTUARY183.atlas.uuid,slab:SANCTUARY183.slab.uuid,materials:ARENA_HERO179.materials.size,tiles:ARENA_HERO179.tiles.size};};
   const boot=sample(),cycles=[];for(let i=0;i<4;i++){buildArena160();cycles.push(sample());}
   if(cycles.some(r=>r.atlas!==atlasUUID||r.slab!==slabUUID))throw Error('Shared sanctuary texture identity changed');
   const warm=cycles[0];if(cycles.some(r=>r.textures!==warm.textures||r.geometries!==warm.geometries||r.materials!==warm.materials||r.tiles!==warm.tiles))throw Error('Map rebuild resource growth '+JSON.stringify({boot,cycles}));
   if([...disposals.values()].some(n=>n!==0))throw Error('Shared sanctuary resource was disposed');
   return{outside,inside,boot,cycles,sharedNeverDisposed:true,additionalFloorDrawCalls:0,additionalFloorTriangles:0,texturePayloadMiB:(atlasSide*atlasSide*2+1024*1024*2)*4*4/3/(1024*1024)};
 })()`);
 assert(report.sanctuary.sharedNeverDisposed);
const columnsProbe = require('./probe-columns183.cjs');
 report.columns183 = await run(columnsProbe.expression({cycles:4,warmup:2}));
 assert(report.columns183.passed);
 const gatesProbe=require('./probe-gate-seals183.cjs');
 report.gates183=await run(gatesProbe.expression({expectedMapId:requestedMapId,baseTranslations:authoritativeMap183.layout185?.baseTranslations,expectedSeals:authoritativeMap183.walls23.filter(w=>w.sanctuarySeal183)}));
 assert(report.gates183.passed);
 if(hasVerdant&&!expanded185){report.verdant184=await run(verdantProbe.expression({phase:'after',expectedProfile:requestedMapArt||'verdant184'}));assert(report.verdant184.passed);}
 if(hasChurch186){report.church186=await run(churchProbe.expression({phase:'after',expectedMode:requestedChurchArt,expectedMobile:mobile}));assert(report.church186.passed);}
 if(hasLayout185){report.layout185=await run(layoutProbe.expression({phase:'after',expectedMapId:requestedMapId}));assert(report.layout185.passed);}
 report.cache=await run(`(()=>{const refs={geometries:0,materials:0,textures:0},g=new Set(),m=new Set(),t=new Set(),kinds={};scene.traverse(o=>{if(!o.isMesh)return;kinds[o.geometry.type]=(kinds[o.geometry.type]||0)+1;refs.geometries++;g.add(o.geometry.uuid);for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(!mat)continue;refs.materials++;m.add(mat.uuid);for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(mat[key]){refs.textures++;t.add(mat[key].uuid);}}});return{scope:'actual scene identity reuse; GPU renderer counters also included',references:refs,unique:{geometries:g.size,materials:m.size,textures:t.size},geometryTypes:kinds,sharedGeometryReferences:refs.geometries-g.size,sharedMaterialReferences:refs.materials-m.size,sharedTextureReferences:refs.textures-t.size,legacyStructureMaterialCache:STRUCTURES18.materials.size,renderer:{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}};})()`);
 report.unhandled=await page.evaluate(()=>window.__HERO_UNHANDLED179||[]);
 report.finalFacilityCache=await run(`({ready:ARENA_HERO179.ready,models:ARENA_HERO179.models.size,geometries:ARENA_HERO179.geometries.size,materials:ARENA_HERO179.materials.size,instances:ARENA_HERO179.instances.size,atlas:!!ARENA_HERO179.atlas,parts:[...ARENA_HERO179.instances].reduce((s,g)=>s+g.userData.heroParts179.length,0)})`);
 report.requiredModelAssets=Object.entries(report.initial.facilityModels.assets).filter(([name])=>!name.endsWith('-lod')).map(([name,url])=>({name,url,loaded:modelAssets.some(a=>path.basename(a.file)===path.basename(url))}));
 assert(report.requiredModelAssets.every(a=>a.loaded),'One or more new production model JSON assets were never loaded.');
 report.finalMapDataSHA256=hash(await run(mapDataExpression));assert.equal(report.finalMapDataSHA256,report.mapDataSHA256,'Scene setup changed map data.');
 report.finalCollisionSHA256=hash(await run(collisionExpression));report.collisionDataUnchanged=report.finalCollisionSHA256===report.collisionSHA256;assert(report.collisionDataUnchanged,'Scene setup changed collision/navigation data.');
})().catch(async error=>{report.error=error.stack||error.message;console.error(report.error);try{report.bootDiagnostics=await page?.evaluate(()=>({url:location.href,ready:!!window.__V23?.ready,loadUI:window.__LOAD_UI?{blocking:window.__LOAD_UI.blocking}:null,evalHook:typeof window.__HERO_SCENES179,deployment:{hidden:document.getElementById('matchDeployment')?.hidden,text:document.getElementById('matchDeployment')?.textContent?.slice(0,800)},error:document.getElementById('err')?.textContent,bodyText:document.body?.innerText?.slice(-1600),scriptURLs:[...document.scripts].map(s=>s.src||'(inline)')}));}catch(diagnosticError){report.diagnosticError=diagnosticError.message;}await Promise.allSettled(diagnosticTasks);}).finally(finish);
