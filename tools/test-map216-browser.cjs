'use strict';
// Browser fixtures are entirely in memory. No listening socket. The map response
// is the serialized native Arena160 output, as served by studioRoute157.
const {chromium}=require('./browser-dependencies.cjs'),{arenaFromServer}=require('./test-map216.cjs');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),info=require('../.local/map216/current.json'),game=path.join(root,info.game);
const get=f=>fs.readFileSync(path.join(game,f)),text=f=>get(f).toString(),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(text('lan-config.json')),arena=arenaFromServer(text('lan-server.cjs'));
const draft=fs.readFileSync(path.join(root,'.local/map216',info.tag,'map.json'));assert.equal(sha(draft),info.mapFileSHA256);
const map=arena.normalize(JSON.parse(draft),cfg.map);
const editor='window.ARK_EDITOR_MAP25=null;window.ARK_EDITOR_MAPS157='+JSON.stringify({[map.sourceMapId157]:map}).replace(/</g,'\\u003c')+';';
const mobile=process.argv.includes('--mobile'),theme=process.argv.find(v=>v.startsWith('--theme='))?.slice(8)||'prts';
const dir=path.join(root,'reports/map216',info.tag,(mobile?'mobile-':'pc-')+theme);fs.mkdirSync(dir,{recursive:true});
const manifest=JSON.parse(text('assets-manifest.json'));
let report={schema:1,previewId:'MAP-216',runtimeSHA256:info.fingerprint.runtimeSHA256,fingerprint:info.fingerprint,customMapSHA256:sha(draft),theme,mobile,environment:'Offline Chromium / SwiftShader / intercepted local asset files and editor JS. No LAN server, WAN or device claim.',errors:[],shots:[],passed:false};
async function main(){
 const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--disable-gpu-watchdog']});
 let page;
 try{
 const vp=mobile?{width:920,height:440}:{width:1440,height:850};
 page=await browser.newPage({viewport:vp,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
 page.on('pageerror',e=>{report.errors.push(e.stack||e.message);console.log('ERROR',e.stack?.slice(0,700))});
 page.on('console',msg=>{if(msg.type()==='error'||/未加载|awaiting menu/.test(msg.text()))console.log(msg.type(),msg.text().slice(0,215))});
 await page.route('**/*',async route=>{
  try{
   const u=new URL(route.request().url());if(u.hostname!=='tide216.invalid')return route.abort();
   let file=decodeURIComponent(u.pathname.slice(1))||'moba_single.html';
   if(file==='editor-map.js')return await route.fulfill({contentType:'text/javascript;charset=utf-8',body:editor});
   if(file==='moba_single.html')return await route.fulfill({contentType:'text/html;charset=utf-8',body:get(file)});
   if(file.startsWith('assets/')&&manifest[file.slice(7)]){
    const mime=manifest[file.slice(7)].mime,buf=await fs.promises.readFile(path.join(game,file));
    if(file.endsWith(info.fingerprint.runtimeSHA256.slice(0,16)+'.js'))report.actualRuntime=sha(buf);
    return await route.fulfill({contentType:mime,body:buf})
   }
   if(file==='assets-manifest.json')return await route.fulfill({contentType:'application/json',body:get(file)});
   if(file.startsWith('api/'))return await route.fulfill({status:200,json:{}});
   console.log('missing',file.slice(0,110));return await route.fulfill({status:404,body:''})
  }catch(e){if(!page.isClosed())console.log('route',e.message.slice(0,120))}
 });
 await page.addInitScript(theme=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark-ui-theme',theme);localStorage.setItem('ark-ui-theme23',theme)},theme);
 page.setDefaultTimeout(90000);
 const shot=async file=>{const bytes=await page.screenshot({path:path.join(dir,file+'.png'),timeout:80000});report.shots.push({file:file+'.png',sha256:sha(bytes)})};
 const url='https://tide216.invalid/?map='+map.id+'&mobile='+(mobile?1:0)+'&expTest=1&fxAudit=30';
 console.log('navigate',url);
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.querySelector('#trainingEntry176'),null,{timeout:60000});
 assert.equal(report.actualRuntime,report.runtimeSHA256);report.studio=await page.evaluate(()=>window.__STUDIO157.state());
 console.log('catalog',JSON.stringify(report.studio));
 assert.equal(report.studio.map,map.id);assert(report.studio.catalog.some(m=>m.id==='sanctuary-forest-185'));
 await page.evaluate(()=>window.__SCHEME21.set('ark'));
 const entry=page.locator('[data-map17="'+map.id+'"]');
 report.entry=await entry.count();console.log('map buttons',report.entry);
 if(await entry.count()&&await entry.first().isVisible())await entry.first().click();
 report.menuTheme=await page.evaluate(()=>document.documentElement.className);await shot('01-menu');
 if(process.argv.includes('--menu')){report.passed=true;return}
 const training=page.locator('#trainingEntry176');
 if(!(await training.isVisible()))throw Error('Training button not visible');
 if(mobile)await training.tap();else await training.click();
 await page.waitForFunction(()=>window.__TRAINING176_UI?.state().active&&!window.__LOAD_UI?.blocking&&(!document.querySelector('#matchDeployment')||document.querySelector('#matchDeployment').hidden),null,{timeout:155000});
 if(await page.locator('#trainingClose176').isVisible())await page.locator('#trainingClose176').click();
 report.play=await page.evaluate(()=>{const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');return{id:m.map.id,roster:m.players.length,walls:m.map.walls23.length,hero:[p.x,p.z],towers:m.units.filter(u=>u.kind==='tower').length,t:m.t,theme:document.documentElement.className}});
 console.log('in battle',JSON.stringify(report.play));assert.equal(report.play.id,map.id);
 await shot('02-base');if(process.argv.includes('--short')){report.passed=!report.errors.length;return}
 for(let [label,x,z] of [['03-center',0,0],['04-bay',58,-52],['05-road',16,-115]]){
  await page.evaluate(({x,z})=>{const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');m.t=Math.max(m.t,31);Object.assign(p,{x,z,input:{x:0,z:0},path:null,dest:null,goal:null,target:null});window.__FX30.moveCaster(x,z)}, {x,z});
  await page.waitForFunction(({x,z})=>{let p=window.__COMBAT_POLISH200.screenPoint(x,z);return Math.abs(p.x-innerWidth/2)<65&&Math.abs(p.y-innerHeight/2)<100},{x,z},{timeout:45000});
  await page.waitForTimeout(400);await shot(label);console.log(label);
 }
 report.passed=!report.errors.length;assert(report.passed);
 }catch(e){report.failure=e.stack;console.log(e.stack);process.exitCode=1;
   if(page&&!page.isClosed()){console.log(await page.evaluate(()=>[document.body.innerText.slice(-550),window.__ANDROID_DATA1954?.status?.(),window.__STUDIO157?.state?.()]).catch(()=>''));await page.screenshot({path:path.join(dir,'failure.png'),timeout:15000}).catch(()=>{})}
 }finally{fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2));await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});


