'use strict';
// COMBAT256-01. Run with Node 22, a build's metadata JSON, then pc or mobile.
// Reuse the menu, real server, CDP fixtures and input of the existing 2.5.x test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const [build,device]=process.argv.slice(2);
assert(['pc','mobile'].includes(device));
const meta=JSON.parse(fs.readFileSync(build,'utf8'));
const baseline=meta.fingerprint.runtimeSHA256==='66d8e826266b727b666e083ff9ef62764efffe3657efbf2b55b718fe7e25b8f6';
const dest='reports/clone256/'+meta.fingerprint.runtimeSHA256.slice(0,12)+'-'+device+'-'+Date.now();
const fixture=path.resolve('tools/op250/ther-test.cjs');
let driver=fs.readFileSync(fixture,'utf8').replaceAll('\r\n','\n');
function edit(a,b){assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b);}
edit('process.argv.slice(2)',JSON.stringify([meta.tag || 'b1',device]));
edit("'.local/op250/'+tag+'.json'",JSON.stringify(build));
edit("'reports/op250/'+tag+'/combat-'+device+'-'+key",JSON.stringify(dest));
edit("'OP250-09'","'COMBAT256-01',fixtureSHA256:'"+W.fileHash(fixture)+"',baseline:"+baseline);
edit('let host,browser,page;', 'let host,browser,page,battleFrame;');
edit("await page.waitForFunction(()=>window.__V23", "battleFrame=await(await page.waitForSelector('#game252')).contentFrame();await page.waitForFunction(()=>window.__V23");
driver=driver.slice(0,driver.indexOf('async function grass()'))+run.toString()+'\n'+driver.slice(driver.indexOf('run().catch(async err=>'));
driver=driver.replaceAll('page.evaluate(', 'battleFrame.evaluate(').replaceAll('page.waitForFunction(', 'battleFrame.waitForFunction(').replaceAll('page.locator(', 'battleFrame.locator(');
new Function('require','__filename','__dirname',driver)(require('node:module').createRequire(fixture),__filename,path.dirname(fixture));

async function run(){
 await enter();
 report.method='Normal game menu, transient trial unlock, learn Q, real R input at level 18, readback of original Spine shade atlas by framebuffer. No alteration to game source or pixel data.';
 if(mobile)await tap(page.locator('#mobileSkill2'));
 else await page.keyboard.press('r');
 await wait(()=>test250.lan.me.theresis?.r?.active&&__THERESIS_CLIENT.state().cloneViews.verifiedCount===3);
 await shot('start');
 await wait(()=>test250.m.t-test250.m.units.find(u=>u.kind==='theresisClone').theresisClone.spawnAt>1.2);
 await shot('idle-shades');
 report.texture=await page.evaluate(()=>{
   const shade=[...test250.lan.views.values()].find(v=>v.theresisCloneVisual);
   const texture=shade.skeleton.slots.map(s=>s.attachment?.region?.texture).find(Boolean);
   if(!texture)throw Error('Missing shade texture');
   const gl=texture.context.gl,prev=gl.getParameter(gl.FRAMEBUFFER_BINDING);
   const fb=gl.createFramebuffer();
   try{
     gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture.texture,0);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot read live texture');
     const {width,height}=texture.getImage(),pixels=new Uint8Array(width*height*4);
     gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     let outside=0,over=0,clear=0,solid=0;
     for(let i=0;i<pixels.length;i+=4){
       const a=pixels[i+3],rgb=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
       if(!a)clear++;
       if(a===255)solid++;
       if(rgb>a)over++;
       if(!a&&rgb)outside++;
     }
     const {cloneModel,cloneViews}=__THERESIS_CLIENT.state();
     return {width,height,outside,over,clear,solid,cloneModel,cloneViews};
   }finally{
     gl.bindFramebuffer(gl.FRAMEBUFFER,prev);
     gl.deleteFramebuffer(fb);
   }
 });
 const t=report.texture;
 console.log(JSON.stringify({clear:t.clear,solid:t.solid,outside:t.outside,over:t.over}));
 assert.equal(t.cloneModel.key,'trap_761_skzthx');
 assert.equal(t.cloneViews.verifiedCount,3);
 assert(t.cloneViews.independentFromBody);
 assert.equal(t.width,512);assert.equal(t.height,512);
 assert.equal(t.clear,128588);assert.equal(t.solid,111312);
 if(!report.baseline){assert.equal(t.outside,0);assert.equal(t.over,0);}
 await page.evaluate(()=>{const {m,p,q,sync}=test250;if(!m.theresisSkill(p,0,{x:q.x,z:q.z}))throw Error('Q not accepted');sync()});
 await page.waitForTimeout(570);await shot('shades-q');
 await wait(()=>!test250.lan.me.theresis?.r?.active,null,50000);
 await page.waitForTimeout(1500);await shot('expiry');
 report.remaining=await page.evaluate(()=>({alive:test250.m.units.filter(u=>u.kind==='theresisClone'&&u.alive).length,views:__THERESIS_CLIENT.state().cloneViews.count}));
 assert.equal(report.remaining.alive,0);assert.equal(report.remaining.views,0);
 assert.deepEqual(report.errors,[]);report.passed=true;
}
