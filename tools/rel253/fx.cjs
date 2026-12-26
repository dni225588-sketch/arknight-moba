'use strict';
// node tools/rel253/fx.cjs pc|mobile hero
// Playback fixture only. Uses the unchanged release build via its real shell and local game server.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const [device,key]=process.argv.slice(2),shield=key==='theresis';
const fixture=path.resolve(shield?'tools/op250/ther-test.cjs':'tools/fx251/combat-test.cjs');
let driver=fs.readFileSync(fixture,'utf8').replaceAll('\r\n','\n');
function edit(a,b){assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b)}
const folder=shield?'op250':'fx251';
edit("process.argv.slice(2)","['b1',...process.argv.slice(2)]");
edit("'.local/"+folder+"/'","'.local/rel253/'");
edit("'reports/"+folder+"/'","'reports/rel253/'");
edit("+'/combat-'+device","+'/fx/'+device");
edit(shield?"'OP250-09'":"'FX251-01'","'REL253-02',fixtureSHA256:'"+W.fileHash(fixture)+"'");
if(!shield)edit("assert.equal(meta.version,'2.5.1')","assert.equal(meta.version,'2.5.3')");
edit('let host,browser,page;', 'let host,browser,page,battleFrame;');
edit("await page.waitForFunction(()=>window.__V23", "battleFrame=await(await page.waitForSelector('#game252')).contentFrame();await page.waitForFunction(()=>window.__V23");
const audio=driver.slice(driver.indexOf('async function audioReview('));
if(shield){
 driver=driver.slice(0,driver.indexOf('async function grass()'))+fs.readFileSync('tools/rel253/fx-shield.cjs','utf8')+audio;
}else{
 edit("await arm('attack',{type:'attack'});","await arm('attack',{type:'attackWindup188',delay:0});");
 edit('m.t>=api.found.t+.095','m.t>=api.found.t+(api.arm.delay??.095)');
 edit("if(next){\n     const api=test250;", "if(next&&typeof next==='object'){\n     const api=test250;api.arm=next;api.found=api.log.find(e=>e.from===api.p.id&&e.type===next.type&&e.id>=window.hold250.found.id)||null;\n   }else if(next){\n     const api=test250;");
 edit("await shotHeld('attack');", "await shotHeld('windup',{type:'attack',delay:0});await shotHeld('attack',{type:'attack',delay:.09});await shotHeld('impact');");
 driver=driver.slice(0,driver.indexOf(" if(key==='hellagur')await page.evaluate(()=>{test250.p.hp"))+`
 const s=report.stages[0];
 assert(s.textures['native254/'+key]>0&&s.textures['contact254/'+key]>0, 'missing original attack or contact mesh');
 assert(s.sounds[key+':attack']&&s.sounds[key+':hit']);
 await wait(()=>{const f=__OP250_FX.status();return !f.active&&!f.playing&&!f.vfx251.active;});await shot('expiry');
 report.end=await page.evaluate(()=>__OP250_FX.status());
 report.cues=await page.evaluate(()=>fxAudio250.map(({buffer,...a})=>a));report.audio=await audioReview('attack');
 assert(report.audio.rms>.0001&&!report.audio.clipped);assert.deepEqual(report.errors,[]);report.passed=true;
 }
 `+audio;
}
driver=driver.replaceAll('page.evaluate(', 'battleFrame.evaluate(').replaceAll('page.waitForFunction(', 'battleFrame.waitForFunction(').replaceAll('page.locator(', 'battleFrame.locator(');
new Function('require','__filename','__dirname',driver)(require('node:module').createRequire(fixture),__filename,path.dirname(fixture));
