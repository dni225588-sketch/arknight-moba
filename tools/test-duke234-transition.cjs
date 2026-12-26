'use strict';
// BOSS-234-14. node tools/test-duke234-transition.cjs bN pc|mobile quick|bp
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs');
const [tag,device,route]=process.argv.slice(2),mobile=device==='mobile';
assert(['quick','bp'].includes(route));
assert(/^b[1-9][0-9]*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'..'),info=require(path.join(root,'.local/duke234/'+tag+'.json'));
const dest='reports/duke234/'+tag+'/transition-'+route+'-'+device+'/'+Date.now(),dir=path.resolve(root,dest);
const port=19866+Number(mobile)+(route==='bp'?2:0),origin='http://127.0.0.1:'+port;
const fp=info.fingerprint,meta=require(path.resolve(root,info.source)),report={
 task:'BOSS-234-14',tag,device,route,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
 environment:mobile?'mobile-simulated':'headless-desktop',
 method:'Headless Edge. Fresh browser session, stock offline quick practice or completed local draft. Actual click to a painted frame with visible deployment cards, before game start. Random AI roster. Not Android or WAN.',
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
 await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
 const bytes=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok()).then(r=>r.body());
 const tap=loc=>mobile?loc.tap():loc.click();
 await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=W.sha(await bytes);assert.equal(report.servedSHA256,fp.runtimeSHA256);
 await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
 if(route==='bp'){
  await tap(page.locator('#startBtn'));
  await page.waitForFunction(()=>window.__DRAFT149S?.visible());
  for(let turn=0;turn<4;turn++){
   await page.waitForFunction(()=>window.__DRAFT149S.state()?.turn?.seatId==='local23');
   const pick=await page.evaluate(()=>{
    const {phase,available}=__DRAFT149S.state();
    return phase==='ban'?available.find(k=>!['ulpian','duke234','wisdel','theresis'].includes(k)):['ulpian','wisdel','surtr','ines','typhon'].find(k=>available.includes(k))||available.find(k=>k!=='duke234');
   });
   await tap(page.locator('#draftGrid149s [data-draft-hero149s="'+pick+'"]').first());
   await tap(page.locator('#draftSubmit149s'));
  }
  await page.waitForFunction(()=>window.__DRAFT149S.state()?.phase==='confirm');
  report.draft=await page.evaluate(()=>__DRAFT149S.state().history.map(r=>r.hero));
  assert.equal(report.draft.length,16);
 }
 const sel=route==='bp'?'#draftSubmit149s':'#draftQuick149s';
 await page.evaluate(sel=>{
  const byId=id=>document.getElementById(id);
  const t=window.deploymentTiming={stages:[],frames:0,maxGap:0,clocks:[]};
  const now=()=>Math.round(performance.now()-t.at);
  document.querySelector(sel).addEventListener('click',()=>{
   t.at=performance.now();let prev=0,lastStage='',paint=false,lastCount='';
   const loop=()=>{
    const ms=now(),el=byId('matchDeployment'),status=window.__MOBILE_BOOT177?.status();
    if(!t.countdown){t.maxGap=Math.max(t.maxGap,ms-prev);prev=ms;t.frames++}
    const state=status?.stage+' / '+status?.loadedHeroes.length;
    if(lastStage!==state){t.stages.push([ms,state]);lastStage=state}
    if(el&&!el.hidden&&el.getBoundingClientRect().height){
     const rows=[...el.querySelectorAll('.deployCard')],card=rows[0],im=card?.querySelector('.deployArt164');
     if(t.visible==null&&rows.length===10&&document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('#matchDeployment')){
      t.visible=ms;t.roster=rows.map(el=>el.dataset.hero);
     }
     if(t.visible!=null&&!paint&&im?.complete&&im.naturalWidth>0&&card.getBoundingClientRect().height>10){
      paint=true;requestAnimationFrame(()=>{t.firstArt=now()});
     }
     const text=el.querySelector('.deployCountdown179 strong')?.textContent;
     if(text!==lastCount){lastCount=text;t.clocks.push({text,ms});}
     if(!t.countdown&&/^\d+$/.test(text)){
      t.countdown=ms;t.assetsAtCountdown=status.loadedHeroes;t.cardsLoaded=el.querySelectorAll('.deployCard.loaded').length;
     }
    }
    if(t.countdown&&(el.hidden||!el.isConnected)&&!window.__PERFORMANCE204_WARMUP?.status().active){
     t.end=now();t.errors=status.errors;
    }else requestAnimationFrame(loop);
   };
   requestAnimationFrame(loop);
  },{capture:true,once:true});
 },sel);
 await tap(page.locator(sel));
 await page.waitForFunction(()=>window.deploymentTiming.firstArt>0);
 await shot('art');
 await page.waitForFunction(()=>window.deploymentTiming.countdown>0);
 await shot('ready');
 await page.waitForFunction(()=>window.deploymentTiming.end>0);
 report.timing=await page.evaluate(()=>deploymentTiming);
 const t=report.timing;
 console.log('timing',JSON.stringify(t));
 assert.equal(t.cardsLoaded,10);assert(t.roster.every(h=>t.assetsAtCountdown.includes(h)));
 assert(t.end-t.countdown>=6800,'original seven-second countdown');
 assert(t.clocks.some(c=>c.text==='07'));assert(t.firstArt<t.countdown);
 assert.deepEqual(t.errors,[]);assert.deepEqual(report.errors,[]);
 await shot('game');
 report.passed=true;
}
run().catch(async e=>{
 report.error=String(e.stack||e);console.error(report.error);process.exitCode=1;
 if(page){await shot('failure').catch(()=>{});report.timing=await page.evaluate(()=>window.deploymentTiming).catch(()=>null);}
}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
 if(browser)await browser.close();child.kill();console.log(dest,report.passed);
});
