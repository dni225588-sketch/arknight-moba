'use strict';
// This camera is confined to a disposable offline renderer. It is never installed in the game.
const {chromium}=require('./browser-dependencies.cjs'),{arenaFromServer}=require('./test-map216.cjs');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),info=require('../.local/map216/current.json'),game=path.join(root,info.game);
const get=f=>fs.readFileSync(path.join(game,f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(get('lan-config.json')),arena=arenaFromServer(get('lan-server.cjs').toString());
const draft=fs.readFileSync(path.join(root,'.local/map216',info.tag,'map.json'));assert.equal(sha(draft),info.mapFileSHA256);
const map=arena.normalize(JSON.parse(draft),cfg.map),dir=path.join(root,'reports/map216',info.tag);
const editor='window.ARK_EDITOR_MAP25=null;window.ARK_EDITOR_MAPS157='+JSON.stringify({[map.sourceMapId157]:map}).replace(/</g,'\\u003c')+';';
const manifest=JSON.parse(get('assets-manifest.json')),size=Number(process.argv[2]||4608);
const report={runtimeSHA256:info.fingerprint.runtimeSHA256,mapFileSHA256:info.mapFileSHA256};
function photo(N){
  const keep=new Set([mapDecor,sun,ambient]);
  const H=MAP.halfX+1.3;
  const cam=new THREE.OrthographicCamera(-H,H,H,-H,.1,720);
  cam.position.set(0,360,0);cam.up.set(1,0,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  const count={};const standalone=[];
  for(const child of scene.children){
    if(child.isLight||child.userData.fountain18||child.userData.structure18)keep.add(child);
    if(child.visible)standalone.push([child.name||child.type,...child.position.toArray().map(Math.round),Object.keys(child.userData).slice(0,4)]);
  }
  for(const obj of MAP_OBJS)if((obj.isTower||obj.isBase)&&obj.mesh){keep.add(obj.mesh);obj.mesh.visible=true}
  let facilities=MAP_OBJS.filter(o=>o.isTower||o.isBase).length;
  for(const child of scene.children)if(!keep.has(child))child.visible=false;
  if(!facilities)for(const team of ['A','E']){
    const pos=team==='A'?MAP.allyBase:MAP.enemyBase;
    let c=makeBaseMesh(team);c.g.position.set(pos.x,0,pos.z);c.g.visible=true;facilities++;
    for(const p of MAP['towers'+team]){let o=makeTowerMesh(team,p.inner);o.g.position.set(p.x,0,p.z);o.g.visible=true;facilities++}
  }
  mapDecor.visible=true;mapDecor.traverse(o=>{if(o.isMesh)count[o.name||o.type]=(count[o.name||o.type]||0)+1;});
  scene.fog=null;scene.updateMatrixWorld(true);performanceFullMap167();
  renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(N,N,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.needsUpdate=true;renderer.info.reset();renderer.clear();renderer.render(scene,cam);
  const stats={facilities,sky:scene.background?.getHexString?.(),standalone:standalone.slice(0,45),meshes:count,
   diag:mapDecor.getObjectByName('卡西米尔竞技场 / stadium')?.userData?.tide216,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,width:renderer.domElement.width,height:renderer.domElement.height};
  return new Promise(resolve=>renderer.domElement.toBlob(blob=>{const a=document.createElement('a');a.download='field.png';a.href=URL.createObjectURL(blob);a.click();resolve(stats)},'image/png'));
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--disable-gpu-watchdog']});
 try{
 const page=await browser.newPage({viewport:{width:1300,height:800},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:true});page.setDefaultTimeout(140000);
 page.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,800)));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 await page.route('**/*',async route=>{
 const u=new URL(route.request().url());if(u.hostname!=='tide216.invalid')return route.abort();
 const f=decodeURIComponent(u.pathname.slice(1))||'moba_single.html';
 if(f==='editor-map.js')return route.fulfill({contentType:'text/javascript;charset=utf-8',body:editor});
 if(f==='moba_single.html')return route.fulfill({contentType:'text/html;charset=utf-8',body:get(f)});
 if(f.startsWith('assets/')&&manifest[f.slice(7)]){
  let body=await fs.promises.readFile(path.join(game,f));
  if(f.endsWith(info.fingerprint.runtimeSHA256.slice(0,16)+'.js')){
   assert.equal(sha(body),report.runtimeSHA256);
   let anchor='window.__EXPANSION.ready=true;',s=body.toString();assert.equal(s.split(anchor).length,2);
   body=Buffer.from(s.replace(anchor,()=>('window.__PHOTO216='+photo.toString()+';\n'+anchor)));report.instrumentedSHA256=sha(body);
  }
  return route.fulfill({contentType:manifest[f.slice(7)].mime,body})
 }
 return route.fulfill({json:{}})
 });
 await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}))});
 await page.goto('https://tide216.invalid/?map='+map.id+'&mobile=0&expTest=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__PHOTO216);
 console.log('ready',size);
 const [dl,stats]=await Promise.all([page.waitForEvent('download'),page.evaluate(n=>window.__PHOTO216(n),size)]);
 const file=path.join(dir,'俯视全景-'+size+'.png');await dl.saveAs(file);
 console.log('rendered',stats.facilities,stats.triangles,stats.diag);assert.equal(stats.facilities,24);
 fs.writeFileSync(path.join(dir,'overhead-'+size+'.json'),JSON.stringify({...report,stats,pngSHA256:sha(fs.readFileSync(file))},null,2));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
