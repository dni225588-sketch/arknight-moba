'use strict';
// Isolated supplemental GPU test. Uses the existing local debug fixture, unchanged game files.
// Keep separate from the real quick-practice/menu and uninstrumented audio runs.
const path=require('path'),fs=require('fs'),assert=require('assert/strict'),http=require('http');
const {chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),ctx=W.context(root,require('../.local/rel225/candidate.json'));
const game=path.join(root,ctx.meta.game),manifest=JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json')));
const [mode,tag]=process.argv.slice(2),mobile=mode==='mobile';
assert(['pc','mobile'].includes(mode)&&/^[a-z0-9-]+$/.test(tag));
const out=path.join(root,'reports/rel225/shot-'+mode+'-'+tag);fs.mkdirSync(out);
const r={device:mode,supplemental:true,runtimeSHA256:ctx.fp.runtimeSHA256,method:'Local stock FX30 stepping, player and target placed by fixture. Not a control or frame time test.',harnessSHA256:W.fileHash(__filename),errors:[],frames:[],passed:false};
const original=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8');
assert.equal(W.sha(original),ctx.fp.runtimeSHA256);
const anchor='window.__EXPANSION.ready=true;';
assert.equal(original.split(anchor).length,2);
const diagnostic=original.replace(anchor,'window.freezeForQA225=()=>{gameSpeed=0;};'+anchor);
r.diagnosticSHA256=W.sha(diagnostic);
r.instrumentation='One disposable hook to freeze simulation speed, no changes to rendering or attack logic';
const server=http.createServer((req,res)=>{
 const k=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1))||'moba_single.html';
 if(!Object.hasOwn(ctx.inventory.files,k))return res.writeHead(404).end();
 const mime=manifest[k.slice(7)]?.mime||({'moba_single.html':'text/html;charset=utf-8','assets-manifest.json':'application/json','editor-map.js':'text/javascript'})[k];
 if(!mime)return res.writeHead(403).end();
 res.writeHead(200,{'Content-Type':mime});if(k==='assets/'+ctx.meta.runtime)return res.end(diagnostic);fs.createReadStream(path.join(game,k)).on('error',()=>res.destroy()).pipe(res);
});
async function run(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,viewport:mobile?{width:930,height:434}:{width:1480,height:884}});
 page.on('pageerror',e=>r.errors.push(e.message));
 page.setDefaultTimeout(100000);
 try{
  const loaded=page.waitForResponse(x=>x.url().endsWith(ctx.meta.runtime)||x.url().includes(ctx.meta.runtime+'?')).then(v=>v.body()).then(W.sha);
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?expTest=1&fxAudit=30&mobile='+Number(mobile),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.test&&window.__FX30&&!window.__LOAD_UI.blocking);
  r.served=await loaded;assert.equal(r.served,r.diagnosticSHA256);
  const click=async a=>mobile?a.tap():a.click();
  await click(page.locator('.heroCard').filter({hasText:'新约能天使'}).first());await click(page.locator('#draftQuick149s'));
  await page.waitForFunction(()=>window.__V23?.test?.match()?.t>6);
  await page.waitForFunction(()=>!window.__LOAD_UI.blocking&&!window.__PERFORMANCE204_WARMUP.status().active&&!document.querySelector('#matchDeployment:not([hidden])')&&getComputedStyle(document.querySelector('#select')).display==='none');
  await page.waitForTimeout(1400);
  r.ids=await page.evaluate(()=>{
   window.freezeForQA225();const m=__V23.test.match();
   const p=m.players.find(a=>a.id==='local23'),q=m.players.find(a=>a.team!==p.team);
   if(p.hero!=='exusiai')throw Error('Unexpected hero '+p.hero);
   m.wave=99999;m.pending13=[];m.fields23=[];
   for(const u of m.units){u.bot=false;u.input={x:0,z:0};u.target=null;u.auto=null;u.dest=null;u.path=null;if(u!==p&&u!==q){u.alive=false;u.respawn=99999}}
   m.t=40;p.level=12;p.skillLv=[4,4,2];m.stats(p);p.cd=0;p.mp=99999;p.skillCd=[0,0,0];
   Object.assign(q,{x:0,z:6,hp:99999,maxHp:99999,mr:0,armor:0});
   __FX30.moveCaster(0,0);__FX30.clear();m.events=[];__V23.test.sync();
   return [p.id,q.id];
  });
  await page.waitForTimeout(600);
  const capture=async (file,steps)=>{
   const obs=await page.evaluate(n=>{
     for(let i=0;i<n;i++) __FX30.step(.025);
     const s=__FX30.status(),m=__V23.test.match(),p=m.players.find(u=>u.id==='local23'),q=m.players.find(u=>u.team!==p.team);
     const project=u=>({x:u.x,z:u.z,screen:__COMBAT_POLISH200.screenPoint(u.x,u.z)});
     return {time:m.t,hp:q.hp,attacker:project(p),target:project(q),finite:s.finite,groups:s.groups.map(a=>[a.h,a.phase,a.particles]),shots:s.shotsData,events:m.events.slice(-6).map(e=>[e.type,e.from,e.to,e.damage])};
   },steps);
   assert(obs.finite);await page.waitForTimeout(50);
   const sha256=W.sha(await page.screenshot({path:path.join(out,file+'.png')}));
   r.frames.push({file,sha256,...obs});
   console.log(mode,file,obs.time,obs.hp,obs.shots.length,obs.groups.length);
  };
  await capture('ready',0);
  r.windup=await page.evaluate(()=>__FX30.action(-1).events.find(e=>e.type==='attackWindup188'));
  assert(r.windup?.from===r.ids[0]&&r.windup.to===r.ids[1]);
  for(const [idx,n]of [1,2,2,2,2,2,2,2,3,4,4,6].entries())await capture('frame-'+idx,n);
  r.attack=await page.evaluate(()=>__V23.test.match().events.filter(e=>e.type==='attack'||e.type==='hit'));
  assert(r.attack.some(e=>e.type==='attack'&&e.from===r.ids[0]&&e.to===r.ids[1]));
  assert(r.frames.some(v=>v.hp<r.frames[0].hp),'No hit');
  assert(r.frames.some(v=>v.shots.length),'No projectile');
  r.clear=await page.evaluate(()=>{__FX30.expire();return __FX30.clear()});
  assert.equal(r.clear.shotsData.length,0);assert.equal(r.clear.groups.length,0);
  assert.deepEqual(r.errors,[]);r.passed=true;
 }catch(e){await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e;}
 finally {await browser.close()}
}
run().catch(e=>{console.error(e);r.error=e.stack;process.exitCode=1}).finally(()=>{server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(r,null,2))});
