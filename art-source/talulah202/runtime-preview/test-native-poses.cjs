'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('../../../tools/browser-dependencies.cjs');
const out=path.resolve(__dirname,'../../../reports/talulah202/native-poses');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--mute-audio','--no-first-run','--disable-sync']});const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];let loadedRuntime;
try{
 await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/assets/runtime-05-*.js',async route=>{loadedRuntime=new URL(route.request().url()).pathname.split('/').pop();const response=await route.fetch(),source=await response.text(),anchor='window.__TALULAH_BATTLE_PREVIEW202={';assert.equal(source.split(anchor).length,2);await route.fulfill({response,body:source.replace(anchor,"window.__TAL_ADVANCE_TEST202=seconds=>{const end=local23.t+seconds;while(local23.t<end)local23.tick(.05);syncLocal23();};window.__TAL_POSE_TEST202=()=>({attack:hero.atkAnim,idle:heroIdleAnim(),current:battle?.state?.getCurrent(0)?.animation?.name,mode});"+anchor)});});
 await page.goto('http://127.0.0.1:18996/?hero=talulah&map=sanctuary-forest-185&expTest=1',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202?.get().enabled&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
 await page.evaluate(async()=>{const c=window.__TALULAH_BATTLE_PREVIEW202;await c.cmd({type:'dev',level:18});for(let i=0;i<3;i++)await c.cmd({type:'learn',i});c.sandboxEnemy();});
 const poses=[];const record=async name=>{poses.push({name,...await page.evaluate(()=>window.__TAL_POSE_TEST202())});await page.screenshot({path:path.join(out,name+'.png')});};
 await page.keyboard.press('q');await page.waitForFunction(()=>window.__TAL_POSE_TEST202().attack==='Skill_1');await record('q-ready');
 await page.evaluate(()=>{const c=window.__TALULAH_BATTLE_PREVIEW202,s=c.get(),u=s.units.find(v=>v.kind==='hero'&&v.team!==s.me.team);return c.cmd({type:'attack',p:{x:u.x,z:u.z}});});
 await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202.get().me.talulah202.qCharges<2,null,{timeout:30000});await record('q-attack');
 await page.evaluate(()=>{const c=window.__TALULAH_BATTLE_PREVIEW202,p=c.get().me;return c.cmd({type:'moveTo',x:p.x,z:p.z});});
 // Wait for both Q charge lifetime and prior attack pose to end before W.
 await page.evaluate(()=>window.__TAL_ADVANCE_TEST202(8));await page.keyboard.press('Space');
 await page.waitForFunction(()=>window.__TAL_POSE_TEST202().idle==='Skill_2_Cambat',null,{timeout:10000});await record('w-stance');
 await page.keyboard.press('r');const s=await page.evaluate(()=>window.__TALULAH_BATTLE_PREVIEW202.get());const point=await page.evaluate(p=>window.__TALULAH_BATTLE_PREVIEW202.project(p.x+8,p.z),s.me);await page.mouse.click(point.x,point.y);
 await page.waitForFunction(()=>window.__TALULAH_BATTLE_PREVIEW202.get().me.talulah202.channelRemaining>0,null,{timeout:10000});await page.waitForFunction(()=>window.__TAL_POSE_TEST202().current==='Skill_3_Loop',null,{timeout:20000});await record('r-channel-loop');
 await page.evaluate(()=>window.__TAL_ADVANCE_TEST202(30));await page.waitForFunction(()=>!window.__TALULAH_BATTLE_PREVIEW202.get().me.talulah202.rainActive&&!window.__TALULAH_BATTLE_PREVIEW202.get().me.talulah202.channelRemaining,null,{timeout:60000});await page.waitForFunction(()=>window.__TAL_POSE_TEST202().current==='Idle',null,{timeout:15000});await record('r-finished');
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({passed:true,loadedRuntime,poses,errors,limitations:['actual local authoritative match in software-rendered PC browser; deterministic engine fast-forward used between sampled phases','does not prove animation alignment for every frame, remote clients or physical devices']},null,2));console.log(JSON.stringify({passed:true,loadedRuntime,poses}));
}finally{await context.close();await browser.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
