'use strict';
// Real host / APK asset smoke. Fresh profile, no test save, no control shortcuts.
const {chromium}=require('./browser-dependencies.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),W=require('./workflow.cjs');
const [port,out,kind]=process.argv.slice(2),mobile=kind==='mobile',root=path.resolve(__dirname,'..');
const c=require('../docs/project-state.json').candidate,m=require('../'+c.source);
assert(/^\d+$/.test(port)&&c.version==='2.1.1'&&c.preview&&c.status==='frozen');
const report={passed:false,preview:true,device:mobile?'Edge touch simulation on APK assets':'Edge via extracted native PC host',runtimeSHA256:m.runtimeSHA256,sourceSHA256:c.sourceSHA256,shots:[],errors:[]};
async function run(){
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--no-first-run']});
try{
 const page=await browser.newPage({viewport:mobile?{width:915,height:412}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 page.setDefaultTimeout(115000);
 page.on('pageerror',e=>report.errors.push(String(e).slice(0,350)));
 const tap=async el=>{await el.scrollIntoViewIfNeeded();await el[mobile?'tap':'click']()};
 async function snap(name){const file=path.join(out,name+'.png');await page.screenshot({path:file});report.shots.push({path:path.relative(root,file).replaceAll('\\','/'),sha256:W.fileHash(file)})}
 await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
 const digest=page.waitForResponse(r=>r.url().endsWith('/'+m.runtime)&&r.ok()).then(r=>r.body()).then(W.sha);
 await page.goto('http://127.0.0.1:'+port+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
 report.servedSHA256=await digest;assert.equal(report.servedSHA256,m.runtimeSHA256);
 const lock=page.locator('#selectCards [data-duke-lock]').first();
 await lock.scrollIntoViewIfNeeded();assert.equal((await lock.textContent()).trim(),'通关试炼解锁');
 assert.equal(await lock.evaluate(el=>el.closest('.heroCard').getAttribute('aria-disabled')),'true');
 assert.equal(await page.evaluate(()=>window.__DUKE_TRIAL234.unlocked()),false);
 await snap('roster');
 await tap(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
 await tap(page.locator('#dukeTrialEntry234'));await page.waitForURL(/dukeTrial234=1/);
 await page.locator('#matchDeployment .deployCard[data-hero="duke234"]').waitFor({state:'visible'});
 await snap('deploy');
 await page.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&window.__DUKE_TRIAL234.state().time>1&&!window.__LOAD_UI?.blocking);
 report.battle=await page.evaluate(()=>({state:window.__DUKE_TRIAL234.state(),roster:window.__EXPANSION.inspect().lan.snapshot.roster.map(p=>[p.hero,p.team,p.bot])}));
 assert(report.battle.roster.some(([h,t,bot])=>h==='duke234'&&t==='E'&&bot));
 await snap('battle');assert.deepEqual(report.errors,[]);report.passed=true;
}finally{await browser.close()}
}
run().catch(e=>{report.failure=String(e.stack);console.error(e);process.exitCode=1}).finally(()=>{fs.writeFileSync(path.join(out,'entry.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('entry',out,report.passed)});
