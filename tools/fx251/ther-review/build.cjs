'use strict';
const fs=require('node:fs'),path=require('node:path'),W=require('../../workflow.cjs'),assert=require('node:assert/strict');
const {chromium}=require('../../browser-dependencies.cjs'),{pathToFileURL}=require('node:url');
process.chdir(path.resolve(__dirname,'../../..'));
const out='reports/fx251/ther-review/',take=out+'take2/',file=out+'特雷西斯普攻_五款审核预览.html',review=out+'五款同框.png';
const data=JSON.parse(fs.readFileSync(take+'record.json'));
const local=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const meta=require('../../../docs/releases/2.5.0-source.json'),runtime=fs.readFileSync(meta.game+'/assets/'+meta.runtime,'utf8');
assert.equal(data.runtimeSHA256,W.sha(runtime));assert.equal(data.runtimeSHA256,meta.runtimeSHA256);
const avatar=runtime.slice(runtime.indexOf('const THERESIS_CLIENT_ASSETS=')).match(/"avatar":"(assets\/[a-f0-9]+\.png)"/)[1];
assert.equal(W.fileHash(meta.game+'/'+avatar),path.basename(avatar,'.png'));
const imgs=[],poses=[];
for(const f of data.frames){
 const pix=fs.readFileSync(take+f.name);
 assert.equal(W.sha(pix),f.hash);imgs.push('data:image/jpeg;base64,'+pix.toString('base64'));
 const pts=f.slots.find(s=>s.slot==='F_Sword').pts;
 const hilt=f.blade,tip=hilt.map((v,i)=>v+.92*((pts[2][i]+pts[3][i])/2-v));
 poses.push({hilt,tip});
}
const impact=data.frames.findIndex(f=>f.hp<data.frames[0].hp);
assert.equal(impact,26);assert.equal(data.frames.length,99);assert.equal(data.start.target,'gladiia');
assert.equal(data.frames[impact].t,data.events.find(e=>e.type==='hit').time);
const xy=p=>[p.x-data.clip.x,p.y-data.clip.y];
const scene={frames:poses,impact,origin:xy(data.start.origin),goal:xy(data.start.dest)};
const html=local('preview.html').replace('__AVATAR__','data:image/png;base64,'+fs.readFileSync(meta.game+'/'+avatar).toString('base64')).replace('__EFFECTS__',()=>local('effects.js')).replace('__DATA__',()=>JSON.stringify(scene)).replace('__FILES__',()=>JSON.stringify(imgs));
fs.writeFileSync(file,html);console.log(file,html.length);
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1596,height:968}}),errors=[],outside=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))outside.push(r.url())});
 await p.goto(pathToFileURL(path.resolve(file)).href);
 await p.waitForSelector('body[data-ready="1"]',{timeout:12000});
 await p.evaluate(()=>seek(29));
 assert(await p.evaluate(()=>combatIntensity));await p.screenshot({path:review,fullPage:true});
 const stamp=()=>p.evaluate(()=>buttons[0].firstChild.toDataURL());
 const first=await stamp();await p.locator('#intensity').click();
 assert(!await p.evaluate(()=>combatIntensity));assert.notEqual(first,await stamp());
 await p.screenshot({path:out+'五款同框_原始强度.png',fullPage:true});
 await p.locator('#intensity').click();assert.equal(first,await stamp());
 for(let i=0;i<5;i++){
  await p.locator('.card').nth(i).click();
  assert.equal(await p.evaluate(()=>selected),i);assert(await p.locator('article').isVisible());
  await p.locator('#choose').click();assert.equal(await p.evaluate(()=>chosen),i);
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>focus),false);
 }
 await p.locator('#hit').click();assert.equal(await p.evaluate(()=>frame),26);
 await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>frame),27);
 await p.keyboard.press('ArrowLeft');assert.equal(await p.evaluate(()=>frame),26);
 const phases=[];
 for(const rate of [.25,.5,1]){
  await p.locator('[data-rate]').nth([.25,.5,1].indexOf(rate)).click();
  const a=await p.evaluate(()=>({speed,frame,playing}));
  await p.waitForTimeout(265);const q=await p.evaluate(()=>frame);assert(a.playing&&a.speed===rate&&a.frame!==q);phases.push({rate,a:a.frame,q});
 }
 await p.keyboard.press('Space');const q=await p.evaluate(()=>frame);await p.waitForTimeout(135);assert.equal(await p.evaluate(()=>frame),q);
 await p.setViewportSize({width:390,height:844});
 await p.keyboard.press('4');await p.locator('#hit').click();assert.equal(await p.evaluate(()=>selected),3);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:out+'mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 const report={task:'FX251-05',preview:true,sourceSHA256:W.fileHash('docs/releases/2.5.0-source.json'),runtimeSHA256:data.runtimeSHA256,recordSHA256:W.fileHash(take+'record.json'),html:file,bytes:fs.statSync(file).size,htmlSHA256:W.fileHash(file),review,reviewSHA256:W.fileHash(review),controls:{selection:5,rates:phases,keyboard:true,offline:true,intensity:[70,100],defaultIntensity:70,touchViewport:[390,844]},impact,errors,passed:true};
 fs.writeFileSync(out+'preview.json',JSON.stringify(report,null,2)+'\n');console.log('offline UI verified',phases);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
