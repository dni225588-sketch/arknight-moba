'use strict';
// Node art-source/duke234/visual-browser.cjs bN pc|mobile
// Use existing expTest helpers to create a deterministic skill fixture. A direct
// Match.skill call verifies the visual path, NOT click/touch targeting.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('../../tools/browser-dependencies.cjs');
const W=require('../../tools/workflow.cjs');
const [tag,device]=process.argv.slice(2),mobile=device==='mobile';
assert(/^b[1-9][0-9]*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'../..'),info=require(path.join(root,'.local/duke234/'+tag+'.json'));
const dest='reports/duke234/'+tag+'/visual-'+device+'/'+Date.now(),dir=path.resolve(root,dest);
const port=19936+Number(mobile),origin='http://127.0.0.1:'+port;
const fp=info.fingerprint,meta=require(path.resolve(root,info.source)),report={
 task:'BOSS-234-02',tag,device,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'simulated-mobile':'headless-desktop',
 method:'Isolated headless Edge, normal roster and quick deployment. expTest match fixture: manually positioned and leveled heroes, injected ally minion death via the Match death handler, bot AI off, local Match casts and sync. WebAudio buffer playback measured on a silent software sink, not the default audio device. No Android, hardware or physical speaker claims.',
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
  const {p,q,m}=window.courtTest;
  return {label,time:m.t,v:__DUKE234_VISUAL.status(),hero:p.hero,hp:p.hp,blood:p.mp,enemy:q.hero,enemyHP:q.hp,
   audio:window.visualTest234Audio.map(x=>[x.length,x.nonzero,x.state,x.rate])};
 },label);
 report.checks.push(row);console.log(label,row.time,row.v.events,'sounds',row.v.sounds);return row;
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
 page.setDefaultTimeout(80000);
 page.on('pageerror',e=>{if(report.errors.length<6){report.errors.push(String(e.stack||e).slice(0,560));console.error(report.errors.at(-1));}});
 await page.addInitScript(()=>{
  localStorage.setItem('ark-scheme-chosen','1');
  localStorage.setItem('ark-duke234-trial-v1',JSON.stringify({version:1,unlocked:true,matchId:'duke234-test'}));
  // Use the Web Audio silent sink on headless hosts with no running speaker clock.
  const RealContext=window.AudioContext;
  window.AudioContext=class extends RealContext{constructor(opts){super({...opts,sinkId:{type:'none'}})}};
  const play=AudioBufferSourceNode.prototype.start;
  window.visualTest234Audio=[];
  AudioBufferSourceNode.prototype.start=function(...args){
   const out=play.apply(this,args),b=this.buffer;
   if(b&&b.duration<=1.25){
    window.visualTest234Audio.push({length:b.length,rate:b.sampleRate,state:this.context.state,nonzero:b.getChannelData(0).some(n=>Math.abs(n)>.001)});
   }return out;
  };
 });
 const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body());
 await page.goto(origin+'/moba_single.html?expTest=1&fxAudit=30'+(mobile?'&mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 const served=await bytes;
 report.servedSHA256=W.sha(served);assert.equal(report.servedSHA256,fp.runtimeSHA256);
 // BOSS-234-06. Only pin the original column artwork, not the model binding or event routing.
 const block=served.toString().split('/* DUKE234_VISUAL_BEGIN */')[1].split('/* DUKE234_VISUAL_END */')[0];
 const column=block.slice(block.indexOf('function column('),block.indexOf('function draw('));
 report.columnSHA256=W.sha(column.trim().replace(/\r\n/g,'\n'));
 const revised=Number(tag.slice(1))>=8;
 assert.equal(report.columnSHA256,revised?'69d132546c96c3284325e296cda629d408d4273ee00a21e0ec450a4233d035b7':'b1e6884d1222e110207577bed67024dc2869cc696734f7af6cbf963b128f555f','custom R drawing changed');
 const tap=loc=>mobile?loc.tap():loc.click();
 await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^血魔大君$/})}).first());
 await tap(page.locator('#draftQuick149s'));
 await page.locator('#matchDeployment .deployCard.mine[data-hero="duke234"]').waitFor({state:'visible'});
 await page.locator('#matchDeployment').waitFor({state:'hidden'});
 await page.waitForFunction(()=>window.__SKADI210_CLIENT?.status().hero==='duke234'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP.status().active);
 console.log('deployed',tag,device);
 report.setup=await page.evaluate(()=>{
  const api=window.__V23.test,m=api.match(),p=m.players.find(u=>u.id==='local23');
  const foes=m.players.filter(u=>u.team!==p.team&&!['duke234','surtr','mudrock','ascln'].includes(u.hero)),[q,v]=foes;
  m.wave=999999;m.ai=()=>{};m.t=40;
  for(const u of m.players){
   Object.assign(u,{bot:false,input:{x:0,z:0},target:null,auto:null,moveTo:null,cd:999,level:18,items:[],skillLv:[5,5,3],skillCd:[0,0,0]});
   m.stats(u);Object.assign(u,{hp:u.maxHp,mp:u.maxMp});
  }
  window.__FX30.moveCaster(0,0);
  Object.assign(q,{x:0,z:10});Object.assign(v,{x:14,z:0});
  for(const u of m.units)if(!m.players.includes(u)&&Math.hypot(u.x,u.z)<26)u.cd=999;
  window.courtTest={p,q,v,m,api};api.sync();
  return {actor:p.hero,foes:[q.hero,v.hero],models:__DUKE234_VISUAL.status().ready};
 });
 assert.deepEqual([...report.setup.models].sort(),['amber234','duke234','gift','spawn234','touch']);
 report.rigs=await page.evaluate(()=>Object.fromEntries(__DUKE234_VISUAL.status().ready.map(key=>{
  const {data}=__DUKE234_VISUAL.rig(key);
  return [key,data.animations.map(a=>({name:a.name,duration:a.duration}))];
 })));
 for(const [key,clips] of Object.entries(report.rigs)){
  for(const name of key==='amber234'?['Idle','Die']:['Idle','Move','Attack','Die']){
   assert(clips.some(clip=>clip.name===name&&clip.duration>0),key+' missing '+name);
  }
 }
 const wait=(fn)=>page.waitForFunction(fn,null,{timeout:15000});
 const original=require('./library-inventory.json');
 const keys={boss:'duke234',amber:'amber234',spawn:'spawn234',touch:'touch',gift:'gift'};
 for(const row of original.rows){
  const clips=report.rigs[keys[row.role]];
  for(const anim of row.actions)assert(clips.some(c=>c.name===anim.name&&Math.abs(c.duration-anim.seconds)<.003),row.id+' '+anim.name);
 }
 await wait(()=>__DUKE234_VISUAL.status().nativeAudio.ready.length===6);
 await page.waitForTimeout(500);
 await shot('idle');const startRow=await status('idle');
 if(revised)assert.deepEqual(startRow.v.materials.sort(),['AVG_blood_07','AVG_flow_01','ray_78_2','star_05','trail_05','trail_47_AVG']);
 await page.evaluate(()=>{const {p,q,m,api}=courtTest;p.cd=0;m.attack(p,q);p.cd=999;api.sync()});
 await wait(()=>__DUKE234_VISUAL.status().events.attack>0);await shot('flight');
 await wait(()=>__DUKE234_VISUAL.status().events.hit>0);
 await shot('attack');await status('attack');
 assert(await page.evaluate(()=>{const {p,q,m,api}=courtTest;const ok=m.skill(p,0,q);api.sync();return ok}));
 await wait(()=>__DUKE234_VISUAL.status().events.q>0);
 await page.waitForTimeout(500);await shot('fog');await status('q');
 await wait(()=>__DUKE234_VISUAL.status().events.stun>0);
 // Exercise real summon conversion, not just the empty-field fallback.
 await page.evaluate(()=>{
  const {p,m,api}=courtTest;
  m.dukeDeath234({id:'fixture-caster',kind:'minion',team:p.team,x:p.x+1,z:p.z-5},null);
  api.sync();
 });
 await wait(()=>__DUKE234_VISUAL.status().events.amber>0);
 await page.waitForTimeout(640);await shot('amber');await status('amber');
 assert(await page.evaluate(()=>{const {p,m,api}=courtTest;const ok=m.skill(p,1);api.sync();return ok}));
 await wait(()=>__DUKE234_VISUAL.status().events.spawn>0);
 await page.waitForTimeout(390);await shot('spawn');await status('e');
 await page.evaluate(()=>{const {p,v,m,api}=courtTest;for(const u of m.bloodCourt234.pets)u.cd=999;v.hp=130;p.mp=100;api.sync()});
 await page.waitForTimeout(220);
 assert(await page.evaluate(()=>{
  const {p,v,m,api}=courtTest;
  // Count actual Canvas strokes only during the VFX overlay. Never change rendering or clocks.
  const fx=__DUKE234_VISUAL,paint=fx.paint,proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
  const phases=courtTest.column={charge:0,beam:0,after:0};
  fx.paint=function(...args){
   proto.stroke=function(...a){
    if(this.strokeStyle==='#ff7e66')phases.charge++;
    if(this.strokeStyle==='#ffe0a2')phases.beam++;
    if(m.t-start>1.2&&(this.strokeStyle==='#ffe0a2'||this.strokeStyle==='#ff7e66'))phases.after++;
    return stroke.apply(this,a);
   };
   try{return paint.apply(this,args)}finally{proto.stroke=stroke}
  };
  const start=m.t,ok=m.skill(p,2,v);api.sync();return ok;
 }));
 await wait(()=>courtTest.column.charge>0);
 await wait(()=>__DUKE234_VISUAL.status().events.take>0);
 await shot('r');await status('r');
 await page.waitForTimeout(600);
 await shot('control');await status('control');
 await wait(()=>__DUKE234_VISUAL.status().events.return>0);
 await shot('returned');
 await page.waitForTimeout(1250);
 const tail=await status('returned');
 report.column=await page.evaluate(()=>courtTest.column);
 assert.equal(tail.hero,'duke234');
 if(Number(tag.slice(1))>=14){
  assert(tail.v.events.basicSuppressed>0,'generic orb suppression');
  assert(tail.v.events.basicPaint>0,'red projectile draw');
 }
 assert(report.column.charge>0&&report.column.beam>0,'R must draw charge and beam');
 assert.equal(report.column.after,0,'R still drawing after the effect ends');
 for(const key of ['r','take','return'])assert.equal(tail.v.events[key],1,key);
 assert.equal(tail.v.active,0,'effect cleanup');
 assert.equal(tail.v.playing,0,'audio cleanup');
 for(const k of ['attack','hit','q','stun','e','spawn','r','take','return'])assert(tail.v.events[k]>0,k);
 assert(tail.v.sounds>=6);
 const native=tail.v.nativeAudio;
 assert.equal(native.stalled,0,'audio clock did not advance');
 assert.deepEqual(native.failed,[]);assert.deepEqual(native.fallback,{});
 for(const key of ['attack','q','e','spawn','amber'])assert(native.played[key]>0,'missing sound '+key);
 for(const {clip,duration} of native.last){
  assert(tail.audio.some(([n,nonzero,st,rate])=>Math.abs(n/rate-duration)<.0001&&nonzero&&st==='running'),'native playback '+clip);
 }
 assert.deepEqual(tail.v.motion,{attack:'A_Attack',q:'A_Skill_1',e:'A_Skill_2',r:'B_Skill_2_3'});
 for(const len of [.19,.97,.85,.66]){
  assert(tail.audio.some(([n,nonzero,st])=>n===Math.floor(22050*len)&&nonzero&&st==='running'),'audio '+len);
 }
 assert.deepEqual(report.errors,[]); report.passed=true;
}
run().catch(async e=>{
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page){await shot('failure').catch(()=>{});await status('failure').catch(()=>{});}
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();child.kill();
});
