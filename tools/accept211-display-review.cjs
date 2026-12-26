'use strict';
// Use only after identifying and inspecting the specified runs. The report embeds the reviewer's per-surface notes.
const fs=require('node:fs'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const [tag,reviews]=process.argv.slice(2);
assert(/^b\d+$/.test(tag)&&reviews,'Usage: node tools/accept211-display-review.cjs bXX reports/.../display-review-notes.json');
const state=require('../docs/project-state.json'),templates=require('../'+state.rules.templates);
const c=require('../.local/duke234/'+tag+'.json'),{fp}=W.context(process.cwd(),c),{runtimeSHA256}=fp;
const folder='reports/duke234/'+tag+'/',verified=JSON.parse(fs.readFileSync(reviews));
const runs={},read=file=>JSON.parse(fs.readFileSync(file));
assert.equal(verified.runtimeSHA256,runtimeSHA256);
assert(verified.by&&verified.notes&&verified.runs);
const source='art-source/duke234/source/e_atk_bldmnrchbr.wav';
const clip=folder+'display-reviewed-selection.wav';
const digest=W.fileHash(source);
assert.equal(verified.audioSHA256,digest);
if(!fs.existsSync(clip))fs.copyFileSync(source,clip);
assert.equal(W.fileHash(clip),digest);
for(const [dir,ids] of Object.entries(verified.runs)){
 runs[dir]=ids.map(id=>{
  assert(/^\d+$/.test(String(id)));const file=folder+dir+'/'+id+'/report.json',r=read(file);
  assert(r.passed&&r.servedSHA256===runtimeSHA256&&r.runtimeSHA256===runtimeSHA256,file);
  if(dir.startsWith('display-')){
   assert.equal(dir,'display-'+r.hero+'-'+r.device);assert.deepEqual(r.fingerprint,fp);assert.deepEqual(r.errors,[]);
   if(r.hero==='duke234'&&r.segments.includes('bp')){
    assert.equal(r.voice,'assets/'+digest+'.wav');assert(r.voiceExit.closed&&r.voiceExit.started&&!r.voiceExit.voice);
   }
  }else{assert.equal(dir,'entries-'+r.dev);assert(!r.probe)}
  return{...r,file};
 });
}
const hashes=new Map(),hash=path=>{if(!hashes.has(path))hashes.set(path,W.fileHash(path));return hashes.get(path)};
const cases=W.requiredCases(state.task.affected,templates).filter(t=>['operator','avatar','ui-layout'].includes(t.category)).map(t=>{
 const {review,...caseData}=t,device=t.device==='pc'?'pc':'mobile',hero=t.target==='theresis'?'theresis':'duke234',theme=t.theme;
 const key=t.category==='ui-layout'?t.target:t.surface,show={
  'select-avatar':['roster'],'detail-avatar':['roster'],'lobby-avatar':device==='mobile'?['lobby','compact']:['lobby'],
  'bp-seat':['seat'],minimap:['battle'],'bp-background':['bp','seat'],deployment:['deployment'],
  'original-chibi':['bp','battle'],'selection-voice':['bp'],'skill-icons':['battle','aim'],bindings:['battle','aim'],
  duke234:['battle','aim'],roster:['roster'],'trial-entries':['roster','entry']
 }[key];
 const evidence=[],add=(kind,path,sha256=hash(path))=>{
  assert.equal(hash(path),sha256,path);if(!evidence.some(e=>e.path===path))evidence.push({kind,path,sha256,runtimeSHA256});
 };
 for(const segment of show){
  const found=[];
  for(const r of runs[segment==='entry'?'entries-'+device:'display-'+hero+'-'+device]){
   const shot=r.shots.find(x=>segment==='entry'?x.path.endsWith('/'+theme+'-'+(device==='pc'?1440:940)+'.png'):x.theme===theme&&x.name===segment);
   if(shot)found.push({r,shot});
  }
  assert.equal(found.length,1,t.id+' / '+segment);
  const [{r,shot}]=found;add('report',r.file);add('image',shot.path,shot.sha256);
  const detail=r.checks.find(y=>y.t===theme&&y.name===segment);
  if(segment==='battle')assert(detail.draws.some(d=>d.src===r.avatar));
  if(segment==='aim')assert(detail.indicator?.hero===hero&&detail.indicator?.slot===0&&detail.indicator?.vertices>0);
  if(segment==='seat')assert.equal(detail.icon.src,r.avatar);
  if(key==='selection-voice'){
   const v=r.checks.find(y=>y.t===theme&&y.name==='voice');
   assert(v?.active===1&&v.last.href===r.voice&&v.graph.peak>0&&v.graph.state==='running');add('audio',clip);
  }
 }
 const row={...caseData,status:'passed',environment:{device:t.device,mode:'Local Edge headless, normal client, completed trial save; desktop mouse/keyboard or simulated touch; no hardware claims.'},evidence};
 if(review){assert(verified.notes[key],key);row.review={by:verified.by,method:review,note:verified.notes[key]}}
 return row;
});
const out=folder+'display-reviewed.json';
fs.writeFileSync(out,JSON.stringify({tag,runtimeSHA256,fingerprint:fp,notes:verified,passed:true,cases},null,2)+'\n');
console.log({out,cases:cases.length,evidence:hashes.size,sha256:W.fileHash(out)});
