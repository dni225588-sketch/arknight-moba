'use strict';
// Actual offline Q sandbox smoke test; requires the isolated runtime on port 18993.
// It never edits the game, server, core or user saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../../../tools/browser-dependencies.cjs');
const out=path.resolve(__dirname,'../../../reports/talulah202/fx-prototype');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-webgl','--mute-audio','--no-first-run','--disable-component-update','--disable-sync']});
 let context;const errors=[];
 try{
  context=await browser.newContext({viewport:{width:1440,height:900}});
  await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:18993/moba_single.html?hero=talulah&map=sanctuary-forest-185&expTest=1',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202&&window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
  await page.waitForFunction(()=>{const s=window.__TALULAH_BATTLE_PREVIEW202.get();return s.enabled&&s.offline&&s.fx},null,{timeout:90000});
  const evalCmd=cmd=>page.evaluate(x=>window.__TALULAH_BATTLE_PREVIEW202.cmd(x),cmd);
  assert.equal(await evalCmd({type:'dev',level:18}),true);assert.equal(await evalCmd({type:'learn',i:0}),true);
  const enemy=await page.evaluate(()=>window.__TALULAH_BATTLE_PREVIEW202.sandboxEnemy());
  assert.equal(await evalCmd({type:'skill',i:0,p:{x:enemy.x,z:enemy.z}}),true);
  await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202.get().me?.talulah202?.qCharges>0,null,{timeout:20000});
  assert.equal(await evalCmd({type:'attack',p:{x:enemy.x,z:enemy.z}}),true);
  await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202.get().fxCreated.some(x=>x.type==='qImpact'),null,{timeout:30000});
  for(let i=0;i<4;i++){await page.screenshot({path:path.join(out,`q-battle-${i}.png`)});await page.waitForTimeout(40);}
  const result=await page.evaluate(()=>window.__TALULAH_BATTLE_PREVIEW202.get());
  assert(result.fxCreated.some(x=>x.type==='qBlade'));assert(result.fxCreated.some(x=>x.type==='qImpact'),'visible real Q hit must produce a server-positioned impact');assert.equal(result.fxError,'');assert.deepEqual(errors,[]);
  await page.evaluate(()=>window.__TALULAH_BATTLE_PREVIEW202.leaveOffline());
  await page.waitForFunction(()=>{const s=window.__TALULAH_BATTLE_PREVIEW202.get();return !s.offline&&!s.fx},null,{timeout:20000});
  const clean=await page.evaluate(()=>window.__TALULAH_BATTLE_PREVIEW202.get());assert.equal(clean.fxCounters.created,clean.fxCounters.destroyed);
  const receipt=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../runtime-preview/build/receipt.json'),'utf8'));
  const report={passed:true,runtime:receipt.runtime,scope:'isolated local offline sandbox',actualHit:true,actualQ:true,created:result.fxCreated,cleanup:clean.fxCounters,screenshots:[0,1,2,3].map(i=>`q-battle-${i}.png`),limitations:['headless Edge software rendering is not a phone/performance test','frame timing at low render rate may miss the brief slash','visual is an authored approximation and not native timing','game, production server and release packages unchanged']};
  fs.writeFileSync(path.join(out,'q-battle-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await context?.close();await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
