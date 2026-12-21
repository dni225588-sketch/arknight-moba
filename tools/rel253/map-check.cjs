'use strict';
// REL253-03. Real menu + game on both devices. Exercise each gate with Match ticks
// in a second world created with the live engine and selected map configuration.
// Main world uses captured gate crossings as reproducible observation points.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),net=require('node:net');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const state=require('../../docs/project-state.json'),c=state.candidate;
assert.equal(c.version,'2.5.3');assert.equal(c.status,'frozen');
const {fp,meta}=W.context(process.cwd(),c),game=path.resolve(c.game),dir=path.resolve('reports/rel253',c.tag,'map','final');
const runtime='assets/'+meta.runtime,runtimeSHA256=fp.runtimeSHA256;
const cfg=require(game+'/lan-config.json'),Core=require(game+'/lan-core.cjs');
for(const [name,sha]of [[runtime,runtimeSHA256],['lan-config.json',fp.configSHA256],['lan-core.cjs',fp.coreSHA256]])assert.equal(W.fileHash(path.join(game,name)),sha);
const result={task:'REL253-03',runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),passed:false,
  method:'Headless Edge ANGLE D3D11. Map menu for sanctuary. Retained arena only via built-in watch199 map restoration route without a spectator token. Select hero and quick exercise in both. Both teams walk out through all three gates and back with towers alive, then again after both teams lose all towers in a separate Match using the game engine. Browser runs use the selected map config. View checks place player on observed gate paths and beside the shoulder of the base wall and a jungle wall, with bots and waves on hold. No geometry, renderer or input code changes. Mobile is simulated.',
  runs:[],server:{}};
function routes(m){
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z}),units=m.players,start=units.map(pos),out=[];
  m.wave=1e9;
  for(let i=0;i<105;i++)m.tick(.05);
  for(const [l,lane] of m.map.lanes.entries()){
    const ends=units.map((p,i)=>{const a=lane.points.at(i?-2:1);return m.nav.resolve(a.x,a.z);});
    for(const [label,targets] of [['out',ends],['in',start]]){
      const travelled=units.map(()=>[]),origin=units.map(pos);
      for(const [i,p]of units.entries())if(!m.intent(p.id,{type:'moveTo',...targets[i]}))throw Error('route');
      let t=0;
      for(;t<300;t++){
        m.tick(.05);
        for(const [i,p] of units.entries())if(t%5===0)travelled[i].push([+p.x.toFixed(2),+p.z.toFixed(2)]);
        if(units.every((p,i)=>d(p,targets[i])<1.2))break;
      }
      for(const [i,p] of units.entries()){
        if(t>=300||!p.alive||d(origin[i],p)<40)throw Error('Failed to traverse '+m.map.id+'/'+label+'/'+l+'/'+i);
        out.push({lane:l,direction:label,team:p.team,from:origin[i],target:targets[i],ticks:t+1,miss:d(p,targets[i]),points:travelled[i]});
      }
    }
  }
  return out;
}
function exercise(C,cfg){
  const m=new C(cfg,[{id:'p',team:'A',hero:'wisdel'},{id:'q',team:'E',hero:'wisdel'}],{fillAI:false});
  const initial=routes(m),towers=m.units.filter(u=>u.kind==='tower');
  if(towers.length!==22)throw Error('Unexpected tower count');
  for(let n=0;n<5&&towers.some(t=>t.alive);n++)for(const t of towers.filter(t=>t.alive)){
    m.damage(m.players.find(p=>p.team!==t.team),t,1e5,false,true);
  }
  if(towers.some(t=>t.alive||!m.nav.walkClear24(t.x,t.z)))throw Error('Blocked after tower loss');
  return {initial,after:routes(m)};
}
async function check(browser,origin,mobile,id,name){
  const device=mobile?'mobile-simulated':'pc',run={device,id,name,errors:[],shots:[]};result.runs.push(run);
  const page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1280,height:780},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>run.errors.push(String(e.stack)));
  page.on('console',e=>{if(e.type()==='error'&&e.text().includes('[ARK]'))run.errors.push(e.text());});
  await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();});
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const served=page.waitForResponse(r=>r.url()===origin+'/'+runtime&&r.ok()).then(r=>r.body()).then(W.sha);
  try{
    console.log('Starting',id,device);
    await page.goto(origin+'/moba_single.html?expTest=1'+(name==='arena'?'&watch199=1&map='+id:'')+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
    run.servedSHA256=await served;assert.equal(run.servedSHA256,runtimeSHA256);
    const wrapper=await page.$('#game252');
    let f=wrapper?await wrapper.contentFrame():page.mainFrame();
    await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__V23.test?.match&&window.__SCHEME21);
    await f.evaluate(m=>window.__SCHEME21.set(m?'ark':'lol'),mobile);
    const tap=selector=>mobile?f.locator(selector).first().tap():f.locator(selector).first().click();
    await tap('.heroCard[data-search234*="wisdel"]');
    const card='#mapPicker17 [data-map17="'+id+'"]';
    run.mode=name==='forest'?'visible-menu':'legacy-map-link';
    if(name==='arena')assert.equal(await f.locator(card).count(),0);
    else {
    if(mobile&&!await f.locator(card).isVisible())await tap('#mobileMap152');
    await tap(card);assert.equal(await f.locator(card).getAttribute('aria-pressed'),'true');
    if(mobile&&await f.locator('#mobileDrawerBack152 button').isVisible())await tap('#mobileDrawerBack152 button');
    }
    await page.waitForTimeout(220);await tap('#draftQuick149s');
    const loader='#matchDeployment .deployCard.mine[data-hero="wisdel"]';
    const deadline=Date.now()+75000;
    while(Date.now()<deadline){
      const found=await Promise.all(page.frames().map(async fr=>await fr.locator(loader).isVisible().catch(()=>false)?fr:null));
      if(found.some(Boolean)){f=found.find(Boolean);break;}
      await page.waitForTimeout(100);
    }
    await f.locator(loader).waitFor({state:'visible',timeout:3500});
    await f.locator('#matchDeployment').waitFor({state:'hidden'});
    await f.waitForFunction(()=>window.__V23.test.match()&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active&&window.__V23.test.match().t>5.05);
    run.map=await f.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(p=>!p.bot);
      if(p.hero!=='wisdel'||p.team!=='A')throw Error('Hero mismatch');
      m.wave=1e9;m.ai=()=>{};
      const gl=[...document.querySelectorAll('canvas')].map(c=>c.getContext('webgl2')||c.getContext('webgl')).find(Boolean);
      return {id:m.map.id,team:p.team,hero:p.hero,renderer:gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)};
    });
    assert.equal(run.map.id,id);console.log('Entered',run.map);
    run.walk=await f.evaluate('(()=>{'+routes.toString()+'\n'+exercise.toString()+'\nconst m=window.__V23.test.match();return exercise(m.constructor,{...m.c,map:m.map});})()');
    for(const k of ['initial','after'])assert.equal(run.walk[k].length,12);
    const spots=await f.evaluate(walk=>{
      const m=window.__V23.test.match();
      const pts=walk.initial.filter(r=>r.team==='A'&&r.direction==='out').map(r=>{
        const t=m.units.find(t=>t.id==='towerA'+[8,3,0][r.lane]);
        const [x,z]=r.points.filter(([x,z])=>m.nav.walkClear24(x,z)).sort(([x,z],[a,b])=>Math.hypot(t.x-x,t.z-z)-Math.hypot(t.x-a,t.z-b))[0];
        return {x,z,label:'gate'+r.lane};
      });
      for(const [wall,label] of [['sr-wall-013','basewall'],['sr-wall-046','wall']]){
      const w=m.nav.arenaWalls160.find(w=>w.id===wall);
      const z=(w.maxZ+w.minZ)/2;
      for(let x=w.minX-4;x<=w.maxX;x+=.25)if(!m.nav.walkClear24(x,z)){
        if(!m.nav.walkClear24(x-1,z))throw Error('jungle viewpoint unavailable');
        pts.push({x:x-1,z,label});break;
      }
      }
      return pts;
    },run.walk);
    assert.equal(spots.length,5);
    for(const spot of spots){
      await f.evaluate(({x,z})=>{
        const m=window.__V23.test.match(),p=m.players.find(p=>!p.bot);
        Object.assign(p,{x,z,path:null,dest:null,goal:null,target:null});
        window.__V23.test.sync();
      },spot);
      await f.waitForFunction(({x,z})=>{const s=window.__HOTFIX31.project(x,z);return Math.abs(s.x-innerWidth/2)<innerWidth*.19&&Math.abs(s.y-innerHeight/2)<innerHeight*.22},spot,{timeout:15000});
      await f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
      const file=path.join(dir,[device,name,spot.label].join('-')+'.png');
      await page.screenshot({path:file});
      const viewed=await f.evaluate(()=>{
        const m=window.__V23.test.match(),p=m.players.find(p=>!p.bot);
        return {x:p.x,z:p.z,projected:window.__HOTFIX31.project(p.x,p.z),alive:p.alive,walkable:m.nav.walkClear24(p.x,p.z)};
      });
      run.shots.push({file,sha256:W.fileHash(file),spot,viewed});
      assert(viewed.walkable&&viewed.alive&&Math.hypot(viewed.x-spot.x,viewed.z-spot.z)<1);
    }
    assert.deepEqual(run.errors,[]);
    console.log(name,device,'ok');
  }catch(e){
    await page.screenshot({path:path.join(dir,device+'-'+name+'-error.png')}).catch(()=>{});
    throw e;
  }finally{await page.close();}
}
async function main(){
  fs.mkdirSync(dir,{recursive:true});
  const srv=net.createServer();
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const port=srv.address().port;await new Promise(ok=>srv.close(ok));
  const origin='http://127.0.0.1:'+port;
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
  const child=spawn(process.execPath,['lan-server.cjs','--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
  let browser;
  try{
    const until=Date.now()+20000;
    while(Date.now()<until){try{if((await fetch(origin+'/api/status')).ok)break;}catch{}await new Promise(r=>setTimeout(r,70));}
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--use-angle=d3d11']});
    result.browser=browser.version();
    for(const [id,name] of [['summoners-rift-14-1','arena'],['sanctuary-forest-185','forest']]){
      result.server[id]=exercise(Core.Match,{...cfg,...cfg.maps17[id]});
      await Promise.all([false,true].map(mobile=>check(browser,origin,mobile,id,name)));
    }
    result.passed=true;
  }catch(e){result.error=e.stack;throw e;}
  finally{await browser?.close();child.kill();fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(result)+'\n');}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
