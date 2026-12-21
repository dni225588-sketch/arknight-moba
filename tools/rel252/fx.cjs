'use strict';
// REL252-01/02. node tools/rel252/fx.cjs pc|mobile|direction
// Always serve the original candidate directory, no route or runtime override.
// Reuse the established deployment, shot, attack, and WebAudio observers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const device=process.argv[2],tag='b1',root='reports/rel252/'+tag+'/fx';
assert(['pc','mobile','direction'].includes(device));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const entry=json('.local/rel252/'+tag+'.json'),meta=json(entry.source),fp=entry.fingerprint;
assert.equal(meta.version,'2.5.2');
assert.equal(entry.game,'.local/rel252/'+tag+'/game');
function check(){
 assert.equal(W.fileHash(entry.source),entry.sourceSHA256);
 assert.equal(W.fileHash(entry.inventory),entry.inventorySHA256);
 const runtime=fs.readFileSync(path.join(entry.game,'assets',meta.runtime),'utf8');
 assert.equal(W.sha(runtime),fp.runtimeSHA256);
 for(const [name,digest] of Object.entries(entry.critical))assert.equal(W.fileHash(path.join(entry.game,name)),digest,name);
 for(const expected of ['function melee251(','function drawCrescent251(','function bladeOrientation251(','vec4 sampleEdge(vec2 uv)','c.globalAlpha=.7*(shade?.66:1)'])assert(runtime.includes(expected),expected);
}
async function inspect(page,report,dest){
 check();
 assert.equal(report.servedSHA256,fp.runtimeSHA256);
 assert.equal(report.audio.clipped,0,'clipping');
 const assigned=new Set();
 const keys=['attackSwing','attackHit','qHit','shadeHit'];
 report.sounds=report.audioState.played.filter(ev=>keys.includes(ev.key)).map(ev=>{
  const idx=report.cues.findIndex((cue,i)=>!assigned.has(i)&&cue.nonzero&&cue.gain>0&&cue.state==='running'&&Math.abs(cue.gain-ev.volume)<1e-5);
  assert(idx>=0,'missing observed nonzero source '+ev.key);
  assigned.add(idx);
  return {key:ev.key,id:ev.id,volume:ev.volume,cueIndex:idx};
 });
 for(const key of keys)assert(report.sounds.some(s=>s.key===key),key);
 assert.equal(report.sounds.filter(s=>s.key==='qHit').length,3);
 const q=report.events.filter(e=>e.type==='theresisQ');
 const castIds=Array.from(new Set(q.map(e=>e.castId+"/"+e.from)));
 report.casts=castIds.map(id=>{
  const events=q.filter(e=>e.castId+"/"+e.from===id);
  assert.deepEqual(events.map(e=>e.phase),['cast','launch','hit','end']);
  assert(events.every(e=>e.range===22&&e.width===3.2));
  return {id,clone:events[0].clone,from:events[0].fromPoint,point:events[0].point};
 });
 assert.equal(report.casts.filter(c=>c.clone).length,3);
 assert.equal(report.casts.filter(c=>!c.clone).length,3);
 const parent=report.casts.filter(c=>!c.clone).at(-1);
 for(const cast of report.casts.filter(c=>c.clone)){
  assert(Math.hypot(cast.from.x-parent.from.x,cast.from.z-parent.from.z)>0);
  assert(Math.hypot(cast.point.x-parent.point.x,cast.point.z-parent.point.z)<.01);
 }
 assert.equal(report.native.effects,0);
 assert.equal(report.projectiles,0);
 const captions=[
  ['outside','草外'],['hidden','草内隐匿'],['revealed','进入侦测范围'],
  ['attack-windup','普攻起手'],['attack','绯月 · 命中'],['left-indicator','Q 瞄准'],
  ['left-cast','Q 起手'],['left','左向剑气'],['left-hit','Q 命中'],
  ['right','右向剑气'],['shades-left','分身协同'],['cleanup','结束清理']
 ];
 const frames=captions.map(([label,title])=>{
  const shot=report.shots.find(s=>s.label===label);
  assert.equal(W.fileHash(shot.path),shot.sha256);
  return {title,src:'data:image/png;base64,'+fs.readFileSync(shot.path,'base64')};
 });
 const buf=await page.evaluate(async({frames,device})=>{
  const c=document.createElement('canvas');c.width=1196;c.height=1104;
  const g=c.getContext('2d');g.imageSmoothingQuality='high';
  g.fillStyle='#17141c';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#fff4e7';g.font='600 21px "Microsoft YaHei", sans-serif';
  g.fillText('特雷西斯   /   绯月   ·   瞬杀     2.5.2     /     '+(device==='pc'?'键鼠':'模拟触屏'),18,36);
  for(const [i,f] of frames.entries()){
   const im=new Image();im.src=f.src;await im.decode();
   const w=device==='pc'?760:670,h=w*216/384;
   const x=12+i%3*394,y=56+Math.floor(i/3)*260;
   g.drawImage(im,(im.width-w)/2,Math.max(0,(im.height-h)/2-(device==='pc'?46:18)),w,h,x,y,384,216);
   g.fillStyle='#fff4e7';g.font='500 16px "Microsoft YaHei", sans-serif';g.fillText(f.title,x+3,y+240);
  }
  return c.toDataURL('image/png').split(',')[1];
 },{frames,device});
 const file=dest+'/board.png';
 fs.writeFileSync(file,Buffer.from(buf,'base64'));
 report.board={path:file,sha256:W.fileHash(file)};
}
// Observe the same-document outer shell rather than bypassing its normal navigation.
function throughShell(driver){
 const ready='await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);';
 assert.equal(driver.split(ready).length,2);
 return driver.replaceAll('page.context().newCDPSession(page)','page.context().newCDPSession(page.root)').replace(ready,()=>`
 const root=page,hostFrame=await root.waitForSelector('#game252',{state:'visible',timeout:15000}),gameFrame=await hostFrame.contentFrame();
 assert(gameFrame&&gameFrame!==root.mainFrame());
 const box=await hostFrame.boundingBox();
 assert(box&&Math.abs(box.x)<1&&Math.abs(box.y)<1,'game viewport offset');
 report.shell={box,entry:root.url(),child:gameFrame.url()};
 page={root,mouse:root.mouse,keyboard:root.keyboard,context:root.context.bind(root),screenshot:root.screenshot.bind(root),
   waitForTimeout:root.waitForTimeout.bind(root),evaluate:gameFrame.evaluate.bind(gameFrame),locator:gameFrame.locator.bind(gameFrame),waitForFunction:gameFrame.waitForFunction.bind(gameFrame)};
 `+ready);
}
function launchCombat(){
 const fixture=path.resolve('tools/op250/ther-test.cjs');
 let driver=fs.readFileSync(fixture,'utf8');
 function edit(from,to){assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);}
 edit('process.argv.slice(2)',"['b1',process.argv[2]]");
 edit("'.local/op250/'","'.local/rel252/'");
 edit("'reports/op250/'+tag+'/combat-'+device+'-'+key","'reports/rel252/'+tag+'/fx/'+device");
 edit("task:'OP250-09'","task:'REL252-01/02',version:meta.version,sourceSHA256:info.sourceSHA256,wrapperSHA256:W.fileHash(wrapper)");
 edit("const served=page.waitForResponse","page.on('console',m=>{if(/VALIDATE_STATUS|Shader Error|GL_INVALID|shader compilation failed|context lost/i.test(m.text()))report.errors.push(m.text())});const served=page.waitForResponse");
 edit("async function shotHeld(label){","async function shotHeld(label,next){");
 edit('const left=await page.evaluate(()=>{const left=window.hold250.deadline-performance.now();window.hold250=null;return left;});',
  'const left=await page.evaluate(next=>{const left=window.hold250.deadline-performance.now();if(next){const api=test250;api.arm=next;api.found=api.log.find(e=>e.from===api.p.id&&e.id>window.hold250.found.id&&e.type===next.type&&(!next.phase||next.phase===e.phase));}window.hold250=null;return left;},next);');
 edit("await arm({type:'attack'});","await arm({type:'attackWindup188',delay:.06});");
 edit("await shotHeld('attack');","await shotHeld('attack-windup',{type:'attack',delay:.055});await shotHeld('attack');");
 edit("await arm({type:'theresisQ',phase:'launch',delay:.18});","await arm({type:'theresisQ',phase:'cast',delay:.23});");
 edit("await shotHeld(label);","await shotHeld(label+'-cast',{type:'theresisQ',phase:'launch',delay:.09});await shotHeld(label,{type:'theresisQ',phase:'hit',delay:.05});");
 edit('await wait(at=>test250.log.some','await shotHeld(label+"-hit");await wait(at=>test250.log.some');
 edit('events:test250.log,audioState:','projectiles:test250.m.theresisProjectiles?.length||0,events:test250.log,audioState:');
 edit(' report.passed=true;',' await inspect(page,report,dest);assert.deepEqual(report.errors,[]);report.passed=true;');
 new Function('require','__dirname','__filename','wrapper','inspect',throughShell(driver))(createRequire(fixture),path.dirname(fixture),fixture,__filename,inspect);
}
function launchDirection(){
 const fixture=path.resolve('tools/fx251/q-review/test-direction.cjs');
 let driver=fs.readFileSync(fixture,'utf8');
 function edit(from,to){assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);}
 edit("tag='b2',entry=json('.local/fx251/'","tag='b1',entry=json('.local/rel252/'");
 edit("const source=require('./direction.cjs').patch(require('./q.cjs').patch(base)),sha=W.sha(source);","const source=base,sha=W.sha(source);");
 edit("assert.equal(meta.version,'2.5.1');assert.notEqual(W.sha(base),sha);","assert.equal(meta.version,'2.5.2');assert.equal(sha,entry.fingerprint.runtimeSHA256);");
 edit("const out='reports/fx251/q-direction/'+sha.slice(0,12);","const out='reports/rel252/b1/fx/direction';");
 edit("task:'FX251-10',passed:false,preview:true","task:'REL252-02',passed:false,preview:false,fingerprint:entry.fingerprint,wrapperSHA256:W.fileHash(wrapper)");
 edit('2.5.1 b2 local PC','2.5.2 b1 local PC');
 edit('In-memory Q clarity and direction patches.', 'Unmodified served candidate with clarity, orientation and melee patches.');
 edit("const change=(from,to)=>{assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);};",
  "const change=(from,to)=>{assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);};change(\"['b2','pc','theresis']\",\"['b1','pc','theresis']\");change(\"'.local/fx251/'\",\"'.local/rel252/'\");");
 edit(' const action=async function(){',' driver=throughShell(driver);const action=async function(){');
 edit('evidence.renderer=report.renderer;', 'evidence.shell=report.shell;evidence.renderer=report.renderer;');
 edit("out,true,source,sha,evidence","out,false,source,sha,evidence");
 edit('2.5.1    /    审核预览','2.5.2    /    候选实测');
 edit("return c.toDataURL('image/png').split(',')[1];},{rows,label});",`const qa=document.createElement('canvas');qa.width=1090;qa.height=1031;
 const q=qa.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,qa.width,qa.height);
 return [c,qa].map(image=>image.toDataURL('image/png').split(',')[1]);},{rows,label});`);
 edit("fs.writeFileSync(file,Buffer.from(bytes,'base64'));",`fs.writeFileSync(file,Buffer.from(bytes[0],'base64'));
 const preview=out+'/'+phase+'-small.png';fs.writeFileSync(preview,Buffer.from(bytes[1],'base64'));
 (evidence.contactSheets??=[]).push(record(preview));`);
 edit("evidence.passed=true;","check();evidence.passed=true;");
 const file=root+'/direction/directions.json';
 if(fs.existsSync(file))assert(!json(file).passed,'Do not overwrite an approved run');
 new Function('require','__dirname','__filename','wrapper','check','throughShell',driver)(createRequire(fixture),path.dirname(fixture),fixture,__filename,check,throughShell);
}
check();
if(device==='direction')launchDirection();else launchCombat();

