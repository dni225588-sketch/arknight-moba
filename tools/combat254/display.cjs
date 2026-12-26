'use strict';
// Reuse the real entry, volatile Match fixture, event and WebAudio samplers.
// The test driver is composed in memory. No game code is injected or replaced.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'../..'));
const [tag,device,key]=process.argv.slice(2),shield=key==='theresis';
const fixture=path.resolve(shield?'tools/op250/ther-test.cjs':'tools/fx251/combat-test.cjs');
let driver=fs.readFileSync(fixture,'utf8');
function sub(a,b){assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b)}
const folder=shield?'op250':'fx251';
sub("'.local/"+folder+"/'","'.local/"+(tag==='base'?'perf253':'combat254')+"/'");
sub("'reports/"+folder+"/'","'reports/combat254/'+(process.env.FX_PASS||'review')+'/'");
sub("assert(/^b[1-9]","assert(tag==='base'||/^b[1-9]");
sub("'+tag+'.json'","'+(tag==='base'?'b4':tag)+'.json'");
sub(shield?"'OP250-09'":"'FX251-01'",shield?"'COMBAT254-02'":"'COMBAT254-01'");
if(!shield)sub("assert.equal(meta.version,'2.5.1')","assert.equal(meta.version,'2.5.2')");
driver=driver.replaceAll('page.evaluate(', 'battleFrame.evaluate(').replaceAll('page.waitForFunction(', 'battleFrame.waitForFunction(').replaceAll('page.locator(', 'battleFrame.locator(');
sub('let host,browser,page;', 'let host,browser,page,battleFrame;');
sub("await battleFrame.waitForFunction(()=>window.__V23", "battleFrame=await(await page.waitForSelector('#game252')).contentFrame();await battleFrame.waitForFunction(()=>window.__V23");
sub('await page.screenshot({path:file,timeout:25000});',`await page.screenshot({path:file,timeout:25000});
 if(['shield','attack','impact','expiry'].includes(label)){
   const {width:w,height:h}=page.viewportSize();
   await page.screenshot({path:path.join(dir,label+'-detail.png'),clip:{x:w/2-170,y:Math.max(0,h/2-194),width:410,height:230}});
 }`);
const footer=driver.slice(driver.indexOf('run().catch('));
assert(footer.length>180);
if(shield){
 driver=driver.slice(0,driver.indexOf('async function grass()'))+`
 async function run(){
   await enter();
   if(mobile)await tap(page.locator('#mobileSkill1'));
   else await page.keyboard.press('e');
   await wait(()=>test250.lan.me.theresis?.shield?.value>0);
   await page.waitForTimeout(640);
   report.active=await page.evaluate(()=>({shield:test250.lan.me.theresis.shield,hp:test250.p.maxHp,fx:__THERESIS_CLIENT.state()}));
   assert(report.active.fx.effects>=1);assert(Math.abs(report.active.shield.value-report.active.hp*.5)<1);
   await shot('shield');
   await page.waitForTimeout(850);await shot('shield2');
   await wait(()=>!test250.lan.me.theresis.shield?.value&&!__THERESIS_CLIENT.state().effects);
   report.end=await page.evaluate(()=>__THERESIS_CLIENT.state());await shot('expiry');assert.deepEqual(report.errors,[]);report.passed=true;
 }
 `+footer;
}else{
 driver=driver.slice(0,driver.indexOf(" if(key==='hellagur')await battleFrame.evaluate(()=>{test250.p.hp"))+`
 if(tag!=='base')assert(report.stages[0].textures['native254/'+key]>0, 'missing original attack mesh');
 await wait(()=>!__OP250_FX.status().vfx251.active);await shot('expiry');
 report.end=await page.evaluate(()=>__OP250_FX.status());assert.deepEqual(report.errors,[]);report.passed=true;
 }
 `+footer;
}
driver=driver.replaceAll('page.evaluate(', 'battleFrame.evaluate(').replaceAll('page.locator(', 'battleFrame.locator(');
new Function('require','__filename','__dirname',driver)(require('node:module').createRequire(fixture),__filename,path.dirname(fixture));
