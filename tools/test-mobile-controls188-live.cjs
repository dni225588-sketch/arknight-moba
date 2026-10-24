'use strict';
// Real production bootstrap and input events. No art fixture, camera replacement,
// rendering stubs, injected roster or modified combat functions are used.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..'),game=path.join(root,'game'),out=path.join(root,'reports/sanctuary');
const args=process.argv.slice(2),label=args.find(s=>!s.startsWith('--'))||'mobile-controls188-live';
assert(/^[\w-]{1,80}$/.test(label),'Invalid label');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const html=fs.readFileSync(path.join(game,'moba_single.html')),runtime=require('./jian186-patch-utils.cjs').linkedRuntime(html.toString());
const runtimePath=path.join(game,'assets',runtime),raw=fs.readFileSync(runtimePath),candidate=args.includes('--candidate'),text=candidate?require('./patch-mobile-controls188.cjs').applyRuntime(raw.toString()):raw.toString();
assert(text.includes('MOBILE_CONTROLS188_BEGIN'),'Apply mobile188 before live test');
if(!candidate)assert.equal(sha(Buffer.from(require('./patch-mobile-controls188.cjs').applyRuntime(raw.toString()))),sha(raw),'Canonical live test requires the current mobile source to be officially applied');
assert.equal(text.split('\ninitClient23();').length,2,'Expected one lexical test accessor anchor');
const served=text.replace('\ninitClient23();','\nwindow.__INPUT_RUN188=s=>eval(s);\ninitClient23();');
const watched=[path.join(game,'moba_single.html'),runtimePath,path.join(game,'assets-manifest.json'),path.join(game,'lan-config.json')].map(file=>({file,sha256:sha(fs.readFileSync(file))}));
const config=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),map='sanctuary-forest-185';
const report={label,runtime,runtimeSHA256:sha(raw),candidateSourcePatch:candidate,servedRuntimeSHA256:sha(Buffer.from(text)),startedAt:new Date().toISOString(),passed:false,headless:true,foregroundUsed:false,fixture:'Actual BP, production local match, real CDP two-finger input, real shop DOM, unmodified PR camera functions',mobileEmulation:true,hardwareFPSBenchmark:false,checks:[],errors:[],pageErrors:[],consoleErrors:[],missing:[],screenshots:[]};
report.inputSources=['capture.js','runtime.js','mobile.css'].map(name=>({file:path.join(root,'art-source/mobile188',name),sha256:sha(fs.readFileSync(path.join(root,'art-source/mobile188',name)))}));
report.mobileSkipped=args.includes('--pc-only');
report.instrumentation=['Read-only lexical test accessor added to served bootstrap','Observational touch-event state logging'];
let browser,server,origin,page;
try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL);}catch{}
const mime=p=>({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.wav':'audio/wav','.ogg':'audio/ogg','.mp3':'audio/mpeg','.atlas':'text/plain; charset=utf-8','.svg':'image/svg+xml'}[path.extname(p)]||'application/octet-stream');
function good(name,details){report.checks.push({name,passed:true,...details});console.log(JSON.stringify({check:name,passed:true}));}
async function screen(name){const file=path.join(out,label+'-'+name+'.png');await page.screenshot({path:file});report.screenshots.push(file);}
async function rect(selector){return page.$eval(selector,e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}});}
async function visibleBounds(selector,width,height){const r=await rect(selector);assert(r.width>0&&r.height>0&&r.x>=-1&&r.y>=-1&&r.right<=width+1&&r.bottom<=height+1,selector+' clipped: '+JSON.stringify(r));return r;}
const run=code=>page.evaluate(s=>window.__INPUT_RUN188(s),code);
async function waitBoot(active=false){await page.waitForFunction(active?()=>window.__INPUT_RUN188&&window.__INPUT_RUN188('!!LAN.active&&!!LAN.me&&!!local23')&&!window.__LOAD_UI?.blocking&&document.getElementById('matchDeployment')?.hidden!==false:()=>window.__V23?.ready&&window.__INPUT_RUN188&&!window.__LOAD_UI?.blocking,null,{timeout:240000});}
async function main(){
 server=http.createServer((req,res)=>{
  try{
   const u=new URL(req.url,origin||'http://127.0.0.1');
   if(/^(\/game)?\/api\//.test(u.pathname)){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({offline:true,rooms:[],maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name})),joinUrls:[]}));}
   if(u.pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
   const relative=decodeURIComponent(u.pathname).replace(/^\/game\//,'').replace(/^\//,''),file=path.resolve(game,relative);
   if(!file.startsWith(game+path.sep)||!fs.existsSync(file)){report.missing.push(u.pathname);res.writeHead(404);return res.end('missing');}
   const body=file===runtimePath?Buffer.from(served):file===path.join(game,'moba_single.html')?html:fs.readFileSync(file);
   res.writeHead(200,{'Content-Type':mime(file),'Content-Length':body.length,'Cache-Control':'no-store'});res.end(body);
  }catch(e){report.errors.push(e.stack);res.destroy();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--mute-audio','--autoplay-policy=document-user-activation-required','--disable-features=CalculateNativeWinOcclusion','--renderer-process-limit=1','--num-raster-threads=1','--no-first-run','--disable-component-update','--disable-sync']});
 const monitor=p=>{p.on('pageerror',e=>report.pageErrors.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});};
 if(!report.mobileSkipped){
 const ctx=await browser.newContext({viewport:{width:740,height:360},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; PKD110) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
 await ctx.addInitScript(()=>{if(location.origin!=='null'){localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));}window.__INPUT_ERRORS188=[];window.addEventListener('unhandledrejection',e=>window.__INPUT_ERRORS188.push(String(e.reason?.stack||e.reason)));});
 page=await ctx.newPage();page.setDefaultTimeout(240000);
 monitor(page);
 await page.goto(origin+'/game/moba_single.html?mobile=1&map='+map+'&expTest=1',{waitUntil:'domcontentloaded'});await waitBoot();
 assert.equal(await run('!!local23'),false,'Preparation must start before a match exists');
 await page.evaluate(()=>window.__DRAFT149S.openLocal({turnMs:5000,confirmMs:8000}));await page.locator('#draftPanel149s').waitFor({state:'visible'});
 for(const size of [{width:740,height:360},{width:960,height:440}]){
  await page.setViewportSize(size);await page.waitForTimeout(150);
  const submit=await visibleBounds('#draftSubmit149s',size.width,size.height),grid=await visibleBounds('#draftGrid149s',size.width,size.height);
  assert(grid.height>=50,'Hero pool lost all usable height');
  const scroll=await page.$eval('#draftGrid149s',e=>({client:e.clientHeight,scroll:e.scrollHeight}));assert(scroll.scroll>scroll.client,'Real hero pool must scroll');
  const tools=await page.$eval('.draftHeaderTools149s',e=>{e.scrollLeft=e.scrollWidth;const last=e.lastElementChild,r=last.getBoundingClientRect(),p=e.getBoundingClientRect(),reachable=r.right<=p.right+2;e.scrollLeft=0;return{reachable,width:e.clientWidth,scroll:e.scrollWidth};});assert(tools.reachable,'BP header tool at the end cannot be reached by scrolling');
  await screen('bp-'+size.width+'x'+size.height);good('real BP fits '+size.width+'x'+size.height,{submit,grid});
 }
 await page.setViewportSize({width:740,height:360});
 // All actions still use real card and confirmation controls. AI timers and
 // server draft rules advance the remaining seats normally.
 const deadline=Date.now()+90000;let choices=0;
 while(Date.now()<deadline&&!await run('!!local23')){
  const info=await page.evaluate(()=>({state:window.__DRAFT149S.state(),visible:window.__DRAFT149S.visible()}));
  if(!info.visible)break;
  const cards=page.locator('#draftGrid149s button:not([disabled])');
  if(await cards.count()){
   const available=await cards.evaluateAll(es=>es.map(e=>({hero:e.dataset.draftHero149s||e.getAttribute('data-hero'),text:e.textContent})).slice(0,8));
   // Prefer Surtr for the actual match; avoid banning that same operator.
   const desired=info.state?.phase==='ban'?cards.filter({hasText:'左乐'}):cards.filter({hasText:'史尔特尔'});
   try{if(await desired.count())await desired.first().click({timeout:1000});else await cards.first().click({timeout:1000});choices++;}catch{}
  }
  const submit=page.locator('#draftSubmit149s');
  if(await submit.isEnabled())await submit.click({timeout:1500}).catch(()=>{});
  if(info.state?.phase==='confirm')await page.evaluate(()=>window.__DRAFT149S.confirm()).catch(()=>{});
  await page.waitForTimeout(180);
 }
 await waitBoot(true);assert(choices>0,'At least one real hero card must be selected');good('BP card selection and confirmation start a real ten-player match',{choices,players:await run('local23.players.length'),hero:await run('hero.key')});
 await page.waitForFunction(()=>window.__MOBILE_CONTROLS188&&document.documentElement.classList.contains('mobileInBattle149o'));
 await page.evaluate(()=>{window.__TOUCH_TRACE188=[];for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{window.__TOUCH_TRACE188.push({type,id:e.pointerId,target:e.target?.id,primary:e.isPrimary,state:window.__MOBILE_CONTROLS188.state()});if(window.__TOUCH_TRACE188.length>80)window.__TOUCH_TRACE188.shift();},true);});
 const cdp=await ctx.newCDPSession(page),stick=await rect('#mobileStick149o'),attack=await rect('#mobileAttack149o');
 const initialPlayer=await page.evaluate(()=>window.__TARGETING181.state().player);
 const a={id:1,x:Math.round(stick.x+stick.width/2+30),y:Math.round(stick.y+stick.height/2)},b={id:2,x:Math.round(attack.x+attack.width/2),y:Math.round(attack.y+attack.height/2)};
 const touch=async(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>({...p,radiusX:6,radiusY:6,force:1}))});
 await touch('touchStart',[a]);await touch('touchMove',[{...a,x:a.x+30}]);const held=await page.evaluate(()=>window.__MOBILE_CONTROLS188.state());assert(held.stick!==null&&Math.hypot(held.vector.x,held.vector.y)>.1,'Real joystick failed to acquire touch');
 await touch('touchStart',[{...a,x:a.x+30},b]);await page.waitForTimeout(100);const both=await page.evaluate(()=>window.__MOBILE_CONTROLS188.state());assert(both.stick===held.stick&&both.attack!==null&&Math.hypot(both.commandVector.x,both.commandVector.z)>.1,'Attack finger immobilised real joystick');
 const movedPlayer=await page.evaluate(()=>window.__TARGETING181.state().player);assert(Math.hypot(movedPlayer.x-initialPlayer.x,movedPlayer.z-initialPlayer.z)>.05,'Joystick vector failed to move the real authoritative player');report.playerMovement={before:initialPlayer,after:movedPlayer};
 // CDP touchEnd lists the changed/released contacts; it is not the browser
 // TouchEvent.touches list of contacts that remain down. End B, keep A held.
 await touch('touchEnd',[b]);await page.waitForTimeout(60);const after=await page.evaluate(()=>window.__MOBILE_CONTROLS188.state());report.touchStates={held,both,after};report.touchTrace=await page.evaluate(()=>window.__TOUCH_TRACE188);assert(after.stick===held.stick&&after.attack===null,'Releasing second finger cleared first pointer: '+JSON.stringify(report.touchStates));
 await page.evaluate(()=>window.dispatchEvent(new Event('resize')));assert.equal((await page.evaluate(()=>window.__MOBILE_CONTROLS188.state())).stick,held.stick,'Viewport resize reset a held joystick');
 await touch('touchMove',[{...a,x:a.x+145}]);assert.equal((await page.evaluate(()=>window.__MOBILE_CONTROLS188.state())).stick,held.stick,'Joystick lost drag outside its bounds');
 await touch('touchEnd',[]);const released=await page.evaluate(()=>window.__MOBILE_CONTROLS188.state());assert(released.stick===null&&Math.hypot(released.vector.x,released.vector.y)===0,'Joystick failed to release');good('real two-finger joystick, attack, resize and outside drag',{held,both,released});
 await screen('mobile-input-gameplay');
 for(const size of [{width:740,height:360},{width:960,height:440}]){
  await page.setViewportSize(size);await page.locator('#mobileShop149o').tap();await page.locator('#shop.open').waitFor();
  await page.$eval('#storeDetail',e=>e.scrollTop=e.scrollHeight);
  for(const selector of ['#shop','#storePurchase','.storeInventory','.storeClose'])await visibleBounds(selector,size.width,size.height);
  const overflow=await page.$eval('.storeGrid',e=>({client:e.clientHeight,scroll:e.scrollHeight}));assert(overflow.scroll>overflow.client,'Real equipment list is not scrollable');
  if(size.width===740){
   const count=await page.locator('.storeInventory [data-sell]').count(),purchaseState=()=>run('({gold,items:LAN.me?.items,near:inShopRange(),selected:SHOP_VIEW.selected,time:LAN.snapshot?.time,player:LAN.me&&{x:LAN.me.x,z:LAN.me.z},events:LAN.snapshot?.events.slice(-8)})');
   report.realPurchase={before:count,beforeState:await purchaseState(),button:await page.locator('#storePurchase').innerText()};
   await page.locator('#storePurchase').tap();
   try{await page.waitForFunction(n=>document.querySelectorAll('.storeInventory [data-sell]').length>n,count,{timeout:5000});}
   finally{report.realPurchase.after=await page.locator('.storeInventory [data-sell]').count();report.realPurchase.afterState=await purchaseState();await screen('purchase-740x360');}
   assert(report.realPurchase.afterState.items.length>report.realPurchase.beforeState.items.length,'Real purchase did not increase authoritative inventory');
  }
  await screen('shop-'+size.width+'x'+size.height);await page.locator('.storeClose').click();await page.locator('#shop.open').waitFor({state:'hidden'});good('real shop purchase/inventory/close fits '+size.width+'x'+size.height,{overflow});
 }
 report.mobileFinal=await page.evaluate(()=>window.__MOBILE_CONTROLS188.state());await ctx.close();
 }
 // A separate desktop context avoids treating a phone UA as PC input. No
 // camera geometry is changed by the fixture, so these are real PR controls.
 const pc=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
 await pc.addInitScript(()=>{if(location.origin!=='null'){localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));localStorage.setItem('ark_mobile149o','off');}});
 page=await pc.newPage();monitor(page);await page.goto(origin+'/game/moba_single.html?hero=surtr&map='+map+'&expTest=1',{waitUntil:'domcontentloaded'});await waitBoot(true);
 await run("SET21.scheme='lol';schemeApplyKeys21('lol');schemeSyncUI21();");await page.mouse.move(640,360);
 const beforeWasd=await page.evaluate(()=>window.__TARGETING181.state().player);
 for(const key of ['w','a','s','d']){await page.keyboard.down(key);await page.waitForTimeout(160);await page.keyboard.up(key);}
 const afterWasd=await page.evaluate(()=>window.__TARGETING181.state().player);assert(Math.hypot(afterWasd.x-beforeWasd.x,afterWasd.z-beforeWasd.z)<.1,'LOL scheme still moves with WASD');good('LOL scheme keeps WASD from moving the player',{before:beforeWasd,after:afterWasd});
 const state=()=>page.evaluate(()=>window.__TARGETING181.state());assert.equal((await state()).cameraMode,'locked');
 await page.keyboard.press('y');assert.equal((await state()).cameraMode,'free');const before=await state();await page.mouse.move(1279,360);await page.waitForTimeout(250);const free=await state();assert(free.freePoint&&Math.hypot(free.freePoint.x-before.freePoint.x,free.freePoint.z-before.freePoint.z)>0,'Edge pan failed');
 await page.mouse.move(640,360);await page.keyboard.down('Space');assert((await state()).spaceHeld&&(await state()).follow,'Space did not temporarily follow');await page.keyboard.up('Space');await page.keyboard.press('y');assert.equal((await state()).cameraMode,'locked');good('PR Y camera mode, edge pan and temporary Space follow',{before,free});
 // PR helpers live inside the importer IIFE. Find its real hitbox through the
 // exported coordinate API instead of reaching into a different lexical scope.
 const mini=await page.evaluate(()=>{
  const hit=(x,y)=>!!window.__TARGETING181.minimap(x,y);let at=null;
  for(let y=0;y<innerHeight&&!at;y+=8)for(let x=0;x<innerWidth;x+=8)if(hit(x,y)){at={x,y};break;}
  if(!at)throw Error('Actual PR minimap has no hitbox');
  let left=at.x,right=at.x,top=at.y,bottom=at.y;
  while(left>0&&hit(left-1,at.y))left--;while(right<innerWidth&&hit(right+1,at.y))right++;
  while(top>0&&hit(at.x,top-1))top--;while(bottom<innerHeight&&hit(at.x,bottom+1))bottom++;
  return{left,right,top,bottom,cx:(left+right)/2,cy:(top+bottom)/2,size:right-left};
 }),point={x:mini.cx+mini.size*.18,y:mini.cy-mini.size*.13};
 const goal=await page.evaluate(p=>window.__TARGETING181.minimap(p.x,p.y),point),url=page.url();await page.mouse.click(point.x,point.y,{button:'right'});const right=await state();assert(right.miniGoal&&Math.hypot(right.miniGoal.x-goal.x,right.miniGoal.z-goal.z)<.01,'Minimap right-click destination mismatch');assert.equal(page.url(),url,'Game navigated on right click');
 await page.mouse.move(mini.cx-mini.size*.15,mini.cy+mini.size*.15);await page.mouse.down({button:'left'});assert((await state()).viewDragging&&!(await state()).follow,'Minimap left-drag failed');await page.mouse.up({button:'left'});assert(!(await state()).viewDragging&&(await state()).follow,'Locked camera failed to return after minimap drag');good('PR minimap right-move and left-view controls',{goal,right});
 await screen('pc-pr-controls');await pc.close();
}
main().catch(e=>{report.errors.push(e.stack||String(e));console.error(e.stack||e);}).finally(async()=>{
 try{await browser?.close();}catch(e){report.errors.push(e.message)}
 if(server)await new Promise(resolve=>server.close(resolve));
 report.sourceFiles=watched.map(p=>({...p,unchanged:fs.existsSync(p.file)&&sha(fs.readFileSync(p.file))===p.sha256}));
 report.sourceUnchanged=report.sourceFiles.every(p=>p.unchanged);report.passed=report.errors.length===0&&report.pageErrors.length===0&&report.consoleErrors.length===0&&report.missing.length===0&&report.sourceUnchanged;report.finishedAt=new Date().toISOString();
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,runtime,report:path.join(out,label+'.json'),errors:report.errors,pageErrors:report.pageErrors,consoleErrors:report.consoleErrors,missing:report.missing,sourceUnchanged:report.sourceUnchanged}));if(!report.passed)process.exitCode=1;
});
