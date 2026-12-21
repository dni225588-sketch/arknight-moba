'use strict';
const fs=require('node:fs'),path=require('node:path'),W=require('../../workflow.cjs'),assert=require('node:assert/strict');
const {chromium}=require('../../browser-dependencies.cjs'),{pathToFileURL}=require('node:url');
process.chdir(path.resolve(__dirname,'../../..'));
const out='reports/fx251/ther-review/',take=out+'take2/',file=out+'01绯月_二稿同步对照.html',review=out+'01绯月_二稿命中对照.png';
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
const q=runtime.slice(runtime.indexOf('const THERESIS_CLIENT_ASSETS='));const fx=JSON.parse(q.slice(q.indexOf('{'),q.indexOf(';\n'))).fx['q-wave'].variants.pc;
assert.equal(W.fileHash(meta.game+'/'+fx.alpha),path.basename(fx.alpha,'.png'));
const html=local('crescent.html').replace('__SECOND__',()=>local('crescent.js')).replace('__Q__',()=> 'data:image/png;base64,'+fs.readFileSync(meta.game+'/'+fx.alpha).toString('base64')).replace('__AVATAR__','data:image/png;base64,'+fs.readFileSync(meta.game+'/'+avatar).toString('base64')).replace('__EFFECTS__',()=>local('effects.js')).replace('__DATA__',()=>JSON.stringify(scene)).replace('__FILES__',()=>JSON.stringify(imgs));
fs.writeFileSync(file,html);console.log(file,html.length);
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1596,height:890}}),errors=[],outside=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))outside.push(r.url())});
 await p.goto(pathToFileURL(path.resolve(file)).href);
 await p.waitForSelector('body[data-ready="1"]',{timeout:12000});
 await p.evaluate(()=>seek(29));await p.screenshot({path:review,fullPage:true});
 const snap=async()=>W.sha(await p.evaluate(()=>document.getElementById('refine').toDataURL()));
 const ref=await snap();
 await p.locator('#intensity').click();assert.notEqual(ref,await snap());
 await p.screenshot({path:out+'01绯月_二稿全强度.png',fullPage:true});await p.locator('#intensity').click();assert.equal(ref,await snap());
 for(const f of [0,22,24,26,27,28,29,31,35,39,46,61]){
  const same=await p.evaluate(f=>{seek(f);return $('old').toDataURL()===$('refine').toDataURL()},f);
  if([0,61].includes(f))assert(same);
  if([26,27,28,29,31,35].includes(f))assert(!same);
 }
 await p.locator('#hit').click();assert.equal(await p.evaluate(()=>frame),26);
 await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>frame),27);
 await p.keyboard.press('ArrowLeft');assert.equal(await p.evaluate(()=>frame),26);
 for(const [key,id] of [['1',1],['2',2],['Escape',0]]){
  await p.keyboard.press(key);assert.equal(await p.evaluate(()=>mode),id);
 }
 for(const [index,rate] of [.25,.5,1].entries()){
  await p.locator('[data-rate]').nth(index).click();const n=await p.evaluate(()=>frame);
  assert.equal(await p.evaluate(()=>speed),rate);await p.waitForTimeout(300);assert.notEqual(n,await p.evaluate(()=>frame));
 }
 await p.keyboard.press('Space');assert(!await p.evaluate(()=>playing));
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>seek(29));
 await p.screenshot({path:out+'01绯月_二稿手机.png',fullPage:true});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 const receipt={task:'FX251-05',preview:true,html:file,htmlSHA256:W.fileHash(file),review,reviewSHA256:W.fileHash(review),recordSHA256:W.fileHash(take+'record.json'),runtimeSHA256:data.runtimeSHA256,impact,reference:'THERESIS_CLIENT_ASSETS.fx.q-wave.variants.pc',atlas:fx.alpha,palette:['#370a19','#ff254e','#fff3cf'],rates:[.25,.5,1],intensity:[70,100],errors,passed:true};
 fs.writeFileSync(out+'crescent.json',JSON.stringify(receipt,null,2)+'\n');console.log('offline comparison verified');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
