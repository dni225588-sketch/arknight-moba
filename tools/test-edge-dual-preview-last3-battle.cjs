'use strict';
// Real loopback server + actual guarded browser client and EventSource; no
// server mocking. The preview-only handle substitutes for manual lobby clicks.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('./browser-dependencies.cjs');
const root='D:/CodexBuild/ark-moba-sync197',receipt=JSON.parse(fs.readFileSync(root+'/isolated-edge-dual-preview-last3/PREVIEW-RECEIPT.json'));
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-webgl','--mute-audio','--no-first-run','--disable-component-update','--disable-sync']});let context,page,created=false,result;
try{context=await browser.newContext({viewport:{width:1440,height:900}});await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:18987/?hero=ulpian&map=sanctuary-forest-185&lan=1',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.__EDGE_NETWORK_TEST202&&window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
const id=await page.evaluate(async()=>{const c=window.__EDGE_NETWORK_TEST202,v=await c.api('create',{mapId:'sanctuary-forest-185',name:'实战测试',hero:'ulpian',fillAI:true,bpEnabled:false,dev:true});c.attach(v);await c.api('ready',{ready:true});await c.api('start',{skipBP:true});return v.id});created=true;
await page.waitForFunction(id=>{const s=window.__EDGE_NETWORK_TEST202.state();return s.id===id&&s.active&&s.player&&s.phase==='loading'},id,{timeout:90000});
await page.evaluate(()=>window.__EDGE_NETWORK_TEST202.api('loaded',{progress:100}));
await page.waitForFunction(()=>window.__EDGE_NETWORK_TEST202.state().phase==='playing',null,{timeout:30000});
const before=await page.evaluate(()=>window.__EDGE_NETWORK_TEST202.state());const command=await page.evaluate(()=>window.__EDGE_NETWORK_TEST202.move(1,0));assert(command?.accepted,'actual game move was rejected');await page.waitForTimeout(800);const after=await page.evaluate(()=>window.__EDGE_NETWORK_TEST202.state());assert(after.active&&after.player&&after.phase==='playing');
await page.screenshot({path:root+'/reports/sanctuary/edge-last3-online-battle.png'});assert.equal(errors.length,0,JSON.stringify(errors));
result={passed:true,mapHash:receipt.mapHash,phase:after.phase,actualClientEventSource:true,commandAccepted:command.accepted,positionBefore:before.player,positionAfter:after.player,delta:Math.hypot(after.player.x-before.player.x,after.player.z-before.player.z),errors,limitations:'One headless Edge client and AI over a loopback server; no two-device latency or manual UI verification.'};
}finally{if(created&&page)try{await page.evaluate(async()=>{const c=window.__EDGE_NETWORK_TEST202;await c.api('leave');c.disconnect()})}catch{}await context?.close();await browser.close();}
fs.writeFileSync(root+'/reports/sanctuary/edge-last3-online-battle.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
