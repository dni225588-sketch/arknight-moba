'use strict';
// BOSS-234-10. node art-source/duke234/amber-browser.cjs bN pc|mobile
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('../../tools/browser-dependencies.cjs');
const W=require('../../tools/workflow.cjs');
const [tag,device]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9][0-9]*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'../..'),info=require(path.join(root,'.local/duke234/'+tag+'.json'));
const dest='reports/duke234/'+tag+'/amber-'+device+'/'+Date.now(),dir=path.resolve(root,dest);
const port=19776+Number(mobile),origin='http://127.0.0.1:'+port;
const fp=info.fingerprint,meta=require(path.resolve(root,info.source)),report={
 task:'BOSS-234-10',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'mobile-simulated':'headless-desktop',
 method:'Edge. Real quick practice entry, expTest fixed positions, heroes leveled, bots off and a synthetic minion death through dukeDeath234 with the resulting amber assigned to the enemy team. Observe Match intent and damage while right-clicking the visible enemy blood amber or tapping the blood amber then the attack button with a competing hero nearby. No direct damage or attack calls. Not Android or WAN.',
 shots:[],checks:[],errors:[],passed:false
};
fs.mkdirSync(dir,{recursive:true});
const child=spawn(process.execPath,['tools/start-duke234.cjs',String(port),tag,'--managed-host'],{cwd:root,windowsHide:true,stdio:'ignore'});
let browser,page;
async function shot(label){
 const file=path.join(dir,label+'.png');
 await page.screenshot({path:file,timeout:10000});
 report.shots.push({path:dest+'/'+label+'.png',sha256:W.fileHash(file)});
}
async function status(label){
 const row=await page.evaluate(label=>{
  const {p,g,m,commands,hits}=window.amberTest;
  const seen=__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id===g.id);
  const target=__COMBAT_POLISH200.select(),foot=__COMBAT_POLISH200.screenPoint(g.x,g.z);
  return {label,t:m.t,alive:g.alive,hp:g.hp,maxHp:g.maxHp,decayOnlyHP:g.maxHp*(1-.04*(m.t-g.created234)),shown:!!seen,
   visible:seen?.visible,selected:target?.net?.id,size:target?.sizeMul,foot:{x:foot.x,y:foot.y},
   center:target?.net?.id===g.id?__COMBAT_POLISH200.hitPoint(target):null,
   targeting:__PR8_CLIENT1951.state(),attack:p.attack188?.phase,target:p.target,commands:[...commands],hits:[...hits],
   inMatch:m.units.includes(g),inPets:m.bloodCourt234.pets.includes(g),summons:__DUKE234_VISUAL.status().summons,breaks:__DUKE234_VISUAL.status().events.amberBreak||0,
   player:{hero:p.hero,x:p.x,z:p.z,range:p.range,cd:p.cd}};
 },label);
 report.checks.push(row);console.log(label,row.t.toFixed(2),row.hp.toFixed(1),row.hits.length,row.breaks,row.targeting.hardLock);return row;
}
async function run(){
 for(let i=0;i<90;i++){
  assert.equal(child.exitCode,null);
  const text=await fetch(origin+'/moba_single.html').then(r=>r.text()).catch(()=>null);
  if(text){assert(text.includes(meta.runtime));break}
  assert(i<89);await new Promise(r=>setTimeout(r,200));
 }
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(70000);
 page.on('pageerror',e=>{if(report.errors.length<6){report.errors.push(String(e.stack||e).slice(0,560));console.error(report.errors.at(-1));}});
 // This input regression needs the owned operator in a disposable browser profile.
 // It does not test unlocking or write to the user's real save.
 report.fixture='Isolated test profile with a previously unlocked Duke';
 await page.addInitScript(()=>{
  localStorage.setItem('ark-scheme-chosen','1');
  localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'amber-input-fixture'}));
 });
 const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body());
 const tap=loc=>mobile?loc.tap():loc.click();
 await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
 await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first());
 await tap(page.locator('#draftQuick149s'));
 await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
 await page.locator('#matchDeployment').waitFor({state:'hidden'});
 report.servedSHA256=W.sha(await bytes);assert.equal(report.servedSHA256,fp.runtimeSHA256);
 await page.waitForFunction(()=>window.__SKADI210_CLIENT?.status().hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
 console.log('deployed',tag,device);
 report.setup=await page.evaluate(()=>{
  const api=__V23.test,m=api.match(),p=m.players.find(u=>u.id==='local23'),q=m.players.find(u=>u.team!==p.team);
  m.t=40;
  m.wave=999999;m.ai=()=>{};
  for(const u of m.players){
   Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:u===q?7:18,items:[]});
   m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
  }
  __FX30.moveCaster(0,0);
  m.dukeDeath234({id:'fixture-amber',kind:'minion',team:p.team,x:0,z:5},null);
  const g=m.bloodCourt234.pets.find(u=>u.kind==='amber234');
  if(!g)throw Error(JSON.stringify({summons:m.bloodCourt234.pets.map(g=>[g.kind,g.id,g.ownerId]),p:p.id,alive:p.alive,hero:p.hero,x:p.x,z:p.z,q:q.id,owners:m.bloodCourt234.owners.map(u=>u.id)}));
  Object.assign(g,{team:q.team,ownerId:q.id});
  const hits=[],commands=[],orig=m.damage,intent=m.intent;
  m.damage=function(from,to,...args){
   const before=to?.hp,res=orig.call(this,from,to,...args);
   if(to===g)hits.push({from:from?.id,t:this.t,before,after:g.hp,alive:g.alive});return res;
  };
  m.intent=function(id,c,...args){
   const res=intent.call(this,id,c,...args);
   if(id===p.id&&['attack','moveTo'].includes(c?.type))commands.push({t:this.t,type:c.type,id:c.target199??c.target,p:c.p,accepted:!!res,target:p.target});return res;
  };
  window.amberTest={m,p,q,g,hits,commands,api};api.sync();
  return {actor:p.hero,team:p.team,enemy:q.hero,enemyTeam:q.team,amber:g.id,teamOfAmber:g.team,created:g.created234,x:g.x,z:g.z};
 });
 assert.notEqual(report.setup.team,report.setup.teamOfAmber);
 await page.waitForTimeout(1600);
 const before=await status('before');await shot('before');
 assert(before.shown&&before.alive&&before.hp>0&&Math.abs(before.hp-before.decayOnlyHP)<2);
 const pt=before.center||{x:before.foot.x,y:before.foot.y-12};
 await page.evaluate(()=>{const {q,api}=amberTest;Object.assign(q,{x:-4,z:8});api.sync()});
 await page.waitForTimeout(500);
 if(mobile){
  await page.touchscreen.tap(pt.x,pt.y);
  await page.waitForTimeout(120);await status('manual');await shot('manual');
 }
 await page.evaluate(()=>{amberTest.p.cd=0;amberTest.api.sync()});
 if(mobile)await page.locator('#mobileAttack149o').tap();
 else await page.mouse.click(pt.x,pt.y,{button:'right'});
 await page.waitForTimeout(150);const lock=await status('lock');await shot('lock');
 assert.equal(lock.targeting.hardLock,report.setup.amber);
 await page.waitForFunction(()=>amberTest.hits.length>0,null,{timeout:5500});
 const impact=await status('hit');await shot('hit');
 for(let i=0;i<18;i++){
  if(!await page.evaluate(()=>amberTest.g.alive))break;
  if(mobile)await page.locator('#mobileAttack149o').tap();
  try{await page.waitForFunction(()=>!amberTest.g.alive,null,{timeout:310});break}
  catch(e){if(e.name!=='TimeoutError')throw e}
 }
 await shot('break');await status('break');
 await page.waitForTimeout(1100);
 const after=await status('after');await shot('after');
 assert(impact.hp<impact.decayOnlyHP-15&&impact.hits.some(h=>h.from==='local23'&&h.before-h.after>15));
 assert(after.commands.some(c=>c.type==='attack'&&c.accepted));
 assert(after.decayOnlyHP>50&&after.hits.some(h=>h.from==='local23'&&!h.alive));
 assert(!after.alive&&!after.inMatch&&!after.inPets&&!after.shown&&!after.summons);
 assert(!after.targeting.hardLock);
 assert.equal(after.breaks,tag==='b7'?0:1);
 if(tag!=='b7')assert(before.size>.6);
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}
run().catch(async e=>{
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page){await shot('failure').catch(()=>{});await status('failure').catch(()=>{});}
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();child.kill();console.log(dest,report.passed);
});
