'use strict';
// Sign off the two client flows and native preparation against the same frozen build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');
process.chdir(root);
const read=f=>fs.readFileSync(f,'utf8'),load=f=>JSON.parse(read(f)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const stateFile='docs/project-state.json',prior=read(stateFile),s=JSON.parse(prior),{candidate:c,task}=s;
assert.equal(task.id,'REL252');assert.equal(c.version,'2.5.2');assert.equal(c.status,'frozen');
const ctx=W.context(root,c),{fp,meta:m}=ctx,rt=fp.runtimeSHA256,checks={},dir='reports/rel252/'+c.tag+'/';
const orig=read(c.acceptance),r=JSON.parse(orig),templates=load(s.rules.templates);
assert.equal(r.status,'draft');assert.deepEqual(r.fingerprint,fp);
const base=load(m.previousFormal);
assert.equal(m.previousFormal,s.latestNativeDelivery.source);
assert.equal(W.fileHash(m.previousFormal),s.latestNativeDelivery.sourceSHA256);
assert.equal(m.testedSHA256,W.fileHash(m.testedCandidate));
assert.equal(m.runtimeSHA256,load(m.testedCandidate).runtimeSHA256);
for(const [file,h] of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(file),h,file);
for(const key of ['coreSHA256','embeddedCoreSHA256','mapSHA256','solidsSHA256','assets'])assert.equal(m[key],base[key],key);
assert.deepEqual({...load(m.game+'/lan-config.json'),version:base.version,build:base.build},load(base.game+'/lan-config.json'));
const current=read(m.game+'/assets/'+m.runtime);
const raw=read(base.game+'/assets/'+base.runtime);
const selected=require('../fx251/ther-review/selected.cjs').patch(require('../fx251/q-review/direction.cjs').patch(require('../fx251/q-review/q.cjs').patch(raw)));
const playtest='f6efd309d4bcf208fb703921d6589484b74b6d9b22976a7296e1858fecbab344';
assert.equal(W.sha(selected),playtest);
const brand=x=>x.replaceAll(base.capability,m.capability).replaceAll(base.build,m.build).replaceAll("c.version='2.5.1'","c.version='2.5.2'");
const screen=require('./fullscreen.cjs');
assert.equal(W.sha(brand(screen.client(selected))),W.sha(current));
assert.equal(W.sha(screen.server(brand(read(base.game+'/lan-server.cjs')))),W.sha(read(m.game+'/lan-server.cjs')));
function ref(p,kind,known){
 const sha256=W.fileHash(p);if(known)assert.equal(sha256,known,p);
 return {path:p,kind,sha256,runtimeSHA256:rt};
}
function report(id,file,expected){
 const f=dir+file,o=load(f);assert.equal(o.passed,true,f);assert.equal(o.runtimeSHA256,rt,f);
 if(o.fingerprint)assert.deepEqual(o.fingerprint,fp);
 checks[id]=ref(f,'report',expected);return o;
}
function media(item,kind='image'){assert(item.path.startsWith(dir)&&item.sha256);return ref(item.path,kind,item.sha256);}
const pre=report('preflight','native/preflight.json');
assert.equal(pre.sourceSHA256,c.sourceSHA256);assert.equal(pre.previous.sha256,s.latestNativeDelivery.receiptSHA256);
for(const [f,h]of Object.entries(pre.inputs))assert.equal(W.fileHash(f),h,f);
for(const device of ['pc','android']){
 const native=report('native-'+device,'native/'+device+'/native-source.json',pre[device].source.sha256);
 assert.equal(native.sourceSHA256,c.sourceSHA256);
}
const controls=report('fullscreen','screen/'+c.tag+'.json');
assert.equal(controls.sourceSHA256,m.testedSHA256);assert.equal(controls.serverSHA256,W.fileHash(m.game+'/lan-server.cjs'));
assert.deepEqual(controls.errors,[]);assert.equal(controls.cases.length,14);
const screens=new Map();
for(const item of controls.cases){
 assert(item.passed&&item.served.length&&item.served.every(h=>h===rt),item.id);
 assert.deepEqual(item.transitions,[]);assert.deepEqual(item.errors,[]);
 const stay=!['manual','window'].includes(item.mode);
 for(const name of ['entry',...(item.mode==='same'?[]:['loading']),'deployment','battle',...(stay?['explicit-exit']:[])]){
  const sample=item.states.find(s=>s.name===name);assert(sample,item.id+' '+name);
  assert.equal(sample.top.full,stay&&name!=='explicit-exit',item.id+' '+name);
  assert.deepEqual(sample.top.box,[0,0,...sample.state.size]);
 }
 assert.equal(item.states.find(o=>o.name==='deployment').state.cards.length,item.mode==='same'?10:2);
 screens.set(item.id,item.shots.map(x=>media(x)));
}
for(const d of ['pc','mobile-simulated'])for(const which of ['prts-same','prts-manual','prts-window',d==='pc'?'prts-theresis':'prts-duke'])assert(screens.has(d+'-'+which));
const directions=report('directions','fx/direction/directions.json');
assert.equal(directions.servedSHA256,rt);assert.equal(directions.directions.length,8);
assert.equal(directions.summary.hits,8);assert.equal(directions.summary.cleaned,8);
assert(directions.summary.maxBladeErrorDegrees<.01);
const boards=directions.boards.map(x=>media(x));assert.equal(boards.length,2);
const fx={};
for(const d of ['pc','mobile']){
 const a=report(d,'fx/'+d+'/report.json');
 assert.equal(a.device,d);assert.equal(a.sourceSHA256,m.testedSHA256);assert.equal(a.servedSHA256,rt);assert.deepEqual(a.errors,[]);
 assert.equal(a.casts.filter(k=>k.clone).length,3);assert.equal(a.casts.filter(k=>!k.clone).length,3);
 assert.equal(a.native.effects,0);assert.equal(a.projectiles,0);
 assert(a.audio.rms>0&&a.audio.peak<1&&a.audio.clipped===0);
 for(const key of ['attackSwing','attackHit','qHit','shadeHit'])assert(a.sounds.some(e=>e.key===key));
 const shot=(...tags)=>tags.map(label=>media(a.shots.find(row=>row.label===label)));
 fx[d]={cast:shot('attack-windup','left-cast','right-cast'),travel:shot('left','right','shades-left'),impact:shot('attack','right-hit','left-hit','shades-left-hit'),
  'range-alignment':shot('left-indicator','right-indicator','left','right'),audio:[media(a.audio,'audio')],cleanup:shot('cleanup','outside','hidden','revealed')};
}
const qa=report('review','qa-review.json');
assert(qa.by&&qa.notes&&qa.limitations?.length);
const expected=W.requiredCases(r.scope,templates);
assert.deepEqual(r.cases.map(e=>e.id),expected.map(e=>e.id));
r.cases=expected.map(({review,...row})=>{
 const result={...row,environment:{device:row.device},status:'passed',evidence:[]},ev=result.evidence;
 if(row.phase==='deliver')return {...result,status:'not_run'};
 if(row.category==='platform')ev.push(checks.preflight,checks['native-'+row.target]);
 else if(row.category==='ui-layout'){
  const shots=screens.get(row.device+'-'+row.theme+'-switch');assert.equal(shots.length,4);
  ev.push(checks.fullscreen,...shots);
 }else{
  assert.equal(row.category,'vfx-audio');
  const d=row.device==='pc'?'pc':'mobile';
  ev.push(checks[d],...fx[d][row.surface]);
  if(d==='pc'&&['travel','range-alignment','impact'].includes(row.surface))ev.push(checks.directions,...boards);
 }
 if(review){
  const note=qa.notes[row.category==='ui-layout'?row.theme:review];
  assert(note&&note.trim());
  ev.push(checks.review);result.review={by:qa.by,method:review,note};
 }
 return result;
});
const count=r.cases.filter(t=>t.status==='passed').length;
assert.equal(count,32);assert.equal(r.cases.length,34);
r.status='approved';r.reviewedAt=s.updatedAt=new Date().toISOString();
r.checks=checks;r.limitations=qa.limitations;r.sourceChecks={playtest,base:base.version,configOnlyVersionChanged:true,unchangedServerAndEmbeddedCores:true};
for(const req of task.requirements)if(req.phase==='package')req.status='verified';
task.stage='package';task.results={tag:c.tag,packageCases:count,receipt:c.acceptance,checks};
task.remaining=['构建正式包，核对目录、签名及真实宿主入口，完成本地交付。'];task.nextAction=s.nextAction=task.remaining[0];
W.receiptShape(r,ctx,{templates});
assert.equal(read(stateFile),prior);assert.equal(read(c.acceptance),orig);
for(const e of Object.values(checks))assert.equal(W.fileHash(e.path),e.sha256);
if(process.argv[2]==='--check')console.log('Checked',count,rt);
else{
 assert.equal(process.argv.length,2);
 try{
  fs.writeFileSync(c.acceptance,fmt(r));fs.writeFileSync(stateFile,fmt(s));
  assert.deepEqual(W.gate({root,phase:'package'}).fingerprint,fp);
  console.log('Approved',count,rt);
 }catch(e){
  if(read(stateFile)===fmt(s))fs.writeFileSync(stateFile,prior);
  if(read(c.acceptance)===fmt(r))fs.writeFileSync(c.acceptance,orig);
  throw e;
 }
}
