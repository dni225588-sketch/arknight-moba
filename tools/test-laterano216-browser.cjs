'use strict';
// Use unmodified editor data and offline Chromium. No listening socket.
const {chromium}=require('./browser-dependencies.cjs');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),info=require('../.local/laterano216/current.json'),game=path.join(root,info.game);
const get=f=>fs.readFileSync(path.join(game,f)),text=f=>get(f).toString(),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(get('lan-config.json')),map=cfg.map,editor=get('editor-map.js').toString();
const style=process.argv.includes('--before')?'verdant184':'laterano216';
const mobile=process.argv.includes('--mobile'),theme=process.argv.find(v=>v.startsWith('--theme='))?.slice(8)||'prts';
const settled=process.argv.includes('--settled-pits');
const dir=path.join(root,'reports/laterano216',info.tag,(settled?'settled-':'')+(mobile?'mobile-':'pc-')+theme);fs.mkdirSync(dir,{recursive:true});
const manifest=JSON.parse(text('assets-manifest.json'));
let report={schema:1,previewId:'MAP-216',runtimeSHA256:info.fingerprint.runtimeSHA256,fingerprint:info.fingerprint,mapSHA256:info.fingerprint.mapSHA256,theme,mobile,environment:'Offline Chromium / SwiftShader / intercepted local asset files and editor JS. No LAN server, WAN or device claim.',errors:[],shots:[],passed:false};
// Inject only into the disposable diagnostic page after the shipping bytes are verified.
function auditTowers216() {
  const units = LAN.snapshot.units.filter(unit=>unit.kind==='tower');
  const roots = new Set(), geometry = new Map();
  const counts = {};
  let visibleParts = 0;
  for (const unit of units) {
    const view = LAN.views.get(unit.id);
    const mesh = view.mesh, data = mesh.userData;
    const stamp = data.crownTower216;
    const source = MAP['towers'+unit.team].find(p=>Math.hypot(p.x-unit.x,p.z-unit.z)<.01);
    if (!source || !stamp || stamp.team!==view.team || stamp.variant!==(source.inner?'reinforced':'outer')) {
      throw Error('Incorrect visual for '+unit.id);
    }
    if (Math.hypot(mesh.position.x-source.x,mesh.position.z-source.z)>.01 ||
        !ARENA_HERO179.instances.has(mesh) || !mesh.parent || view.hp!==unit.hp) throw Error('Tower state '+unit.id);
    roots.add(mesh);
    const key = [stamp.team,stamp.variant].join('/');
    counts[key]=(counts[key]||0)+1;
    if (!data.heroParts179.some(m=>m.visible)) throw Error('Missing visible LOD');
    for(const part of data.heroParts179) {
      if (part.visible)visibleParts++;
      if (!part.geometry.userData.heroShared179 || !part.material.userData.heroShared179) throw Error('Unshared mesh data');
      const id=key+'/'+part.userData.sentinelLOD183+'/'+part.parent.name+'/'+part.material.uuid;
      if (geometry.has(id) && geometry.get(id)!==part.geometry) throw Error('Repeated tower geometry '+id);
      geometry.set(id,part.geometry);
    }
  }
  const view=LAN.views.get(units[0].id), state=view.mesh.userData.sentinelState183;
  const angle=state.turret.rotation.y, callbacks=state.parts.map(m=>m.onBeforeRender);
  const started=state.started, frame=state.lastFrame, attacks=SENTINEL_TOWER183.attacks;
  const energy=state.nodes.Energy_Core;
  const rest=energy.scale.x;
  try {
    const start=sentinelFire183(view,{x:view.x+5,z:view.z});
    if (![start.x,start.y,start.z].every(Number.isFinite) || Math.abs(state.turret.rotation.y-Math.PI/2)>1e-5) throw Error('Aiming pose');
    sentinelPose183(state,.23);
    if (energy.scale.x<=rest*1.2 || !energy.children.length) throw Error('Missing energy animation');
    sentinelPose183(state,state.clip.duration);
    if (Math.abs(energy.scale.x-rest)>1e-5) throw Error('Missing rest pose');
    return {roots:roots.size,counts,visibleParts,sharedGeometries:geometry.size,animation:true};
  } finally {
    sentinelRestore183(state);
    state.turret.rotation.y=angle;
    state.started=started;state.lastFrame=frame;SENTINEL_TOWER183.attacks=attacks;
    state.parts.forEach((m,i)=>m.onBeforeRender=callbacks[i]);
    state.root.updateMatrixWorld(true);
  }
}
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
   const u=new URL(route.request().url());if(u.hostname!=='laterano216.invalid')return route.abort();
   let file=decodeURIComponent(u.pathname.slice(1))||'moba_single.html';
   if(file==='editor-map.js')return await route.fulfill({contentType:'text/javascript;charset=utf-8',body:editor});
   if(file==='moba_single.html')return await route.fulfill({contentType:'text/html;charset=utf-8',body:get(file)});
   if(file.startsWith('assets/')&&manifest[file.slice(7)]){
    const mime=manifest[file.slice(7)].mime,buf=await fs.promises.readFile(path.join(game,file));
    if(file.endsWith(info.fingerprint.runtimeSHA256.slice(0,16)+'.js')){
      report.actualRuntime=sha(buf);
      if(process.argv.includes('--tower-audit')){
        const anchor='window.__EXPANSION.ready=true;';
        const script=buf.toString();
        assert.equal(script.split(anchor).length,2);
        const body=script.replace(anchor,()=> 'window.__towerAudit216='+auditTowers216.toString()+';\n'+anchor);
        report.instrumentedSHA256=sha(body);
        return await route.fulfill({contentType:mime,body});
      }
    }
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
 const url='https://laterano216.invalid/?map='+map.id+'&mapArt184='+style+'&mobile='+(mobile?1:0)+'&expTest=1&fxAudit=30';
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
 report.menuTheme=await page.evaluate(()=>document.documentElement.className);report.profile=await page.evaluate(()=>[window.MAP_ART184.active,Object.keys(window.MAP_ART184.profiles)]);assert.equal(report.profile[0],style);await shot('01-menu');
 report.installed=await page.evaluate(()=>window.__LATERANO216);assert.equal(report.installed?.city,true);assert(report.installed.sky>0&&report.installed.gardens.walls===46&&report.installed.gardens.trees>0&&report.installed.skyline&&report.installed.sanctum);
 const settings=page.locator('button.settingsToggle21:visible,button:visible').filter({hasText:/^\s*(?:游戏)?设置\s*$/}).first();
 if(await settings.count()){
   await settings.click({timeout:6500});const styles=page.locator('[data-map-art184-select]:visible').first();
   await styles.waitFor({timeout:6500});await styles.scrollIntoViewIfNeeded();
   report.menuStyles=await styles.evaluate(el=>Array.from(el.options,o=>o.textContent));assert.equal(await styles.inputValue(),style);
   await styles.selectOption('verdant184');assert(await page.locator('[data-map-art184-apply]:visible').first().isEnabled());
   await styles.selectOption(style);assert(await page.locator('[data-map-art184-apply]:visible').first().isDisabled());
   await shot('01-art');
   if(process.argv.includes('--switch')){
     report.switches=[];
     for(const next of ['crown216','laterano216']){
       await styles.selectOption(next);
       await page.locator('[data-map-art184-apply]:visible').first().click();
       await page.waitForURL(u=>u.searchParams.get('mapArt184')===next,{timeout:40000});
       await page.waitForFunction(id=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.MAP_ART184?.active===id&&(id==='crown216'?window.__CROWN216:window.__LATERANO216)?.city,next,{timeout:100000});
       const state=await page.evaluate(()=>({active:window.MAP_ART184.active,old:!!window.__CROWN216?.city,city:!!window.__LATERANO216?.city}));
       assert.deepEqual(state,{active:next,old:next==='crown216',city:next==='laterano216'});report.switches.push(state);
       await settings.click({timeout:15000});await styles.waitFor({state:'visible',timeout:12000});assert.equal(await styles.inputValue(),next);
       await shot('switch-'+next);
     }
   }
   await page.locator('#settings21 .st21x').first().click({timeout:6000});
 }
 if(process.argv.includes('--switch'))assert.equal(report.switches?.length,2);
 if(process.argv.includes('--menu')){report.passed=true;return}
 const training=page.locator('#trainingEntry176');
 if(!(await training.isVisible()))throw Error('Training button not visible');
 if(mobile)await training.tap();else await training.click();
 await page.waitForFunction(()=>window.__TRAINING176_UI?.state().active&&!window.__LOAD_UI?.blocking&&(!document.querySelector('#matchDeployment')||document.querySelector('#matchDeployment').hidden),null,{timeout:155000});
 if(await page.locator('#trainingClose176').isVisible())await page.locator('#trainingClose176').click();
 report.play=await page.evaluate(()=>{const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');return{id:m.map.id,roster:m.players.length,walls:m.map.walls23.length,hero:[p.x,p.z],towers:m.units.filter(u=>u.kind==='tower').length,t:m.t,theme:document.documentElement.className}});
 console.log('in battle',JSON.stringify(report.play));assert.equal(report.play.id,map.id);assert.equal(report.play.roster,10);assert.equal(report.play.towers,22);assert.equal(report.play.walls,map.walls23.length);
 await shot('02-base');if(process.argv.includes('--short')){report.passed=!report.errors.length;return}
 const generalViews = [['03-center',0,0],['04-bay',60,-48],['05-road',10,-71],['06-sun',-59,48],['07-rim',-125,14]];
 const gateViews = [['08-blue-mid',-77,-78],['09-blue-side',-63,-126],['10-red-mid',78,77],['11-red-side',64,126]];
 const checkGates = process.argv.includes('--gates') || process.argv.includes('--gates-only');
 if(checkGates){
   assert.equal(report.installed.highland?.midPosts,4);
   assert.equal(report.installed.highland?.walls,8);
   assert.equal(report.installed.thresholds,4);
 }
 const viewpoints = settled ? [] : process.argv.includes('--gates-only') ? gateViews : generalViews.concat(checkGates ? gateViews : []);
 if (process.argv.includes('--tower-audit')) {
   report.towerAudit=await page.evaluate(()=>window.__towerAudit216());
   assert.equal(report.towerAudit.roots,22);
   assert.equal(report.towerAudit.visibleParts,22*8);
   assert.deepEqual(report.towerAudit.counts,{'A/outer':3,'A/reinforced':8,'E/outer':3,'E/reinforced':8});
 }
 if (process.argv.includes('--towers')) {
   viewpoints.push(['12-sentinel',-26,-25],['13-ember',18,34]);
 }
 for(let [label,x,z] of viewpoints){
  await page.evaluate(({x,z})=>{const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');m.t=Math.max(m.t,31);Object.assign(p,{x,z,input:{x:0,z:0},path:null,dest:null,goal:null,target:null});window.__FX30.moveCaster(x,z)}, {x,z});
  await page.waitForFunction(({x,z})=>{let p=window.__COMBAT_POLISH200.screenPoint(x,z);return Math.abs(p.x-innerWidth/2)<65&&Math.abs(p.y-innerHeight/2)<100},{x,z},{timeout:45000});
  await page.waitForTimeout(400);await shot(label);console.log(label);
 }
 if(process.argv.includes('--pit-audit')||settled){
   // Exercise the real neutral respawn path in this disposable training match.
   // The ordinary training shots above precede this timer change.
   report.pitFixture={method:'Shortened initial neutral respawn timers in local training only',bosses:[]};
   const stages=report.installed.pits.courts;
   assert.equal(stages.length,2);
   for(const [id,file] of [['baron','14-codex'],['dragon','15-matins']]){
     const stage=stages.find(q=>q.id===id);assert(stage);assert.equal(stage.outside,0);
     const o=map.objectives.find(q=>q.epic163===id);assert.deepEqual(stage.center,[o.x,o.z]);
     const target=await page.evaluate(({id,angle})=>{
       const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');
       // Match the general camera fixture once the opening gate has released.
       m.t=Math.max(m.t,31);
       const u=m.units.find(v=>v.epic163===id&&v.boss23);
       const x=u.home.x-4.65*Math.cos(angle),z=u.home.z-4.65*Math.sin(angle);
       Object.assign(p,{x,z,input:{x:0,z:0},path:null,dest:null,goal:null,target:null});
       if(!u.alive)u.respawn=.065;
       window.__FX30.moveCaster(x,z);
       return {x,z,id,spawn:u.first163,home:[u.home.x,u.home.z]};
     },{id,angle:stage.angle});
     assert.equal(target.spawn,id==='baron'?1200:300);
     assert(Math.hypot(o.x-target.home[0],o.z-target.home[1])<.001);
     await page.waitForFunction(({x,z,id})=>{
       const b=window.__V23.test.match().units.find(v=>v.epic163===id&&v.boss23);
       const p=window.__COMBAT_POLISH200.screenPoint(x,z);
       return b.alive&&b.hp>0&&Math.abs(p.x-innerWidth/2)<65&&Math.abs(p.y-innerHeight/2)<100;
     },target,{timeout:45000});
     // Let the standard objective announcement expire, without hiding any HUD.
     if(settled){
       const start=await page.evaluate(()=>window.__V23.test.match().t);
       await page.waitForFunction(t=>window.__V23.test.match().t>t+7.2,start,{timeout:85000});
       const state=await page.evaluate(id=>{const m=window.__V23.test.match(),b=m.units.find(u=>u.epic163===id&&u.boss23);return{alive:b.alive,time:m.t}},id);
       assert(state.alive);target.settled=state;
     }else await page.waitForTimeout(4400);
     await shot(file);
     report.pitFixture.bosses.push({...target,aliveAtCheck:true});
   }
 }
 report.passed=!report.errors.length;assert(report.passed);
 }catch(e){report.failure=e.stack;console.log(e.stack);process.exitCode=1;
   if(page&&!page.isClosed()){console.log(await page.evaluate(()=>[document.body.innerText.slice(-550),window.__ANDROID_DATA1954?.status?.(),window.__STUDIO157?.state?.()]).catch(()=>''));await page.screenshot({path:path.join(dir,'failure.png'),timeout:15000}).catch(()=>{})}
 }finally{fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2));await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});


