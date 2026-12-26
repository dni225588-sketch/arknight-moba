'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const S=require('./snapshot.cjs'),root=path.resolve(__dirname,'../..');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),hash=s=>crypto.createHash('sha256').update(s).digest('hex'),sha=p=>hash(fs.readFileSync(p));
const options={};for(const a of process.argv.slice(2)){const m=/^--(game|out)=(.+)$/.exec(a);assert(m&&!options[m[1]],'Use unique --game= or --out=');options[m[1]]=m[2];}
const game=path.resolve(root,options.game||'game'),meta=read(path.join(root,'docs/releases/2.0.3-source.json')),manifest=read(path.join(game,'assets-manifest.json'));
const names=Object.keys(manifest).filter(k=>/^runtime-05-[a-f0-9]+\.js$/.test(k));assert.equal(names.length,1);
const runtimeFile=path.join(game,'assets',names[0]),coreFile=path.join(game,'lan-core.cjs'),configFile=path.join(game,'lan-config.json'),runtime=fs.readFileSync(runtimeFile,'utf8'),core=fs.readFileSync(coreFile,'utf8'),config=fs.readFileSync(configFile,'utf8');
assert.equal(hash(core),meta.coreSHA256);assert.equal(hash(config),meta.configSHA256);
if(options.game)assert(runtime.includes(S.BEGIN),'Installed candidate must include snapshot scope');else assert.equal(hash(runtime),meta.runtimeSHA256);
const fixed=S.patchRuntime(runtime);if(options.game)assert.equal(fixed,runtime,'Use installed bytes, not a hidden in-memory patch');
const embeddedStart=runtime.indexOf('const CORE23=(()=>{const module={exports:{}};'),embeddedEnd=runtime.indexOf(S.ANCHOR,embeddedStart)+S.ANCHOR.length;
assert(embeddedStart>=0&&embeddedEnd>embeddedStart);
const embedded=runtime.slice(embeddedStart,embeddedEnd),cases=[],benchmarks=[];
const copy=x=>structuredClone(x),json=x=>JSON.parse(JSON.stringify(x));
function test(id,fn){cases.push({id,passed:true,detail:fn()});}
function library(kind,opt=false,decorate){
 let seed=0x204001;const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
 const c={module:{exports:{}},Math:math,console};vm.createContext(c);
 vm.runInContext(kind==='server'?core+'\nglobalThis.C=module.exports;':embedded+'\nglobalThis.C=CORE23;',c,{filename:'actual-'+kind+'-core204.js'});
 const C=c.C;C.resetFixtureRandom204=()=>{seed=0x204001;};if(decorate)decorate(C);if(opt)S.installSnapshot204(C);return C;
}
function fixture(C,heroes=['wisdel','kaltsit','wang','ines','mon3tr','wisdel','kaltsit','cqbw','swire2','theresis']){
 C.resetFixtureRandom204();
 const cfg=JSON.parse(config);cfg.theresisUnlocked=true;
 const rows=heroes.map((hero,i)=>({id:'snapshot204-'+i,team:i<Math.min(5,Math.ceil(heroes.length/2))?'A':'E',hero,bot:false}));
 const m=new C.Match(cfg,rows,{fillAI:false});m.tick(.05);m.t=10;
 for(const [i,p]of m.players.entries()){const q=m.nav.resolve((p.team==='A'?-1:1)*(8+i%5),i%5*3);p.x=q.x;p.z=q.z;p.skillLv=[1,1,1];p.cd=0;}
 return m;
}
function digest(m){return hash(JSON.stringify({t:m.t,tick:m.tickNo,result:m.result,eventSeq:m.eventSeq,events:m.events,units:m.units.map(u=>({id:u.id,kind:u.kind,team:u.team,x:u.x,z:u.z,hp:u.hp,mp:u.mp,alive:u.alive,target:u.target,anim:u.anim,skillCd:u.skillCd,sumCd:u.sumCd,buffs:u.buffs,items:u.items,gold:u.gold,xp:u.xp,level:u.level,kills:u.kills,deaths:u.deaths,assists:u.assists,cs:u.cs,dest:u.dest,input:u.input})),pending:m.pending13.map(q=>({type:q.type,t:q.t,slot:q.slot,from:q.from,to:q.to}))}));}
function compare(a,b){assert.equal(digest(a),digest(b),'Authority state before query');for(const team of ['A','E',null,'N']){const da=digest(a),db=digest(b),x=copy(a.snapshot(team)),y=copy(b.snapshot(team));try{assert.deepEqual(x,y);}catch{throw Error('Exact '+team+' snapshot mismatch; baseline SHA '+hash(JSON.stringify(x))+' candidate SHA '+hash(JSON.stringify(y)));}assert.equal(digest(a),da,'Baseline query must not change gameplay');assert.equal(digest(b),db,'Scoped query must not change gameplay');}assert.equal(digest(a),digest(b));}
function summons(m){for(const p of m.players.filter(p=>p.hero==='wisdel')){assert(m.ewSkill195(p,0,m.nav.resolve(p.x,p.z+2)));assert(m.ewSkill195(p,0,m.nav.resolve(p.x,p.z-2)));}assert(m.units.some(u=>u.ewShadow195));assert(m.units.some(u=>u.kaltsitPet201));}
function projectiles(m){for(const p of m.players.filter(p=>p.hero==='wisdel')){const target=m.players.find(u=>u.team!==p.team&&m.ewLegalTarget195(p,u));assert(target,'Real EW target');p.cd=0;assert(m.ewAttack195(p,target));}assert(m.ewProjectiles195?.length>=2);}

test('reversible-unique-client-only-patch',()=>{assert.equal(S.stripRuntime(fixed),S.stripRuntime(runtime));assert.equal(S.patchRuntime(fixed),fixed);assert.throws(()=>S.patchRuntime(S.stripRuntime(runtime)+S.ANCHOR),/Expected one/);assert.throws(()=>S.stripRuntime(fixed.replace('no tick/intent reuse','unexpectedly changed reuse')),/unchanged snapshot query patch/);return {sourceOnlyClient:true};});
for(const kind of ['server','embedded']){
 const A=library(kind),B=library(kind,true);
 test(kind+' all-selectable-hero-snapshot-and-short-combat-digest-equivalence',()=>{
  const cfg=JSON.parse(config),heroes=Object.keys(cfg.heroes).filter(h=>!cfg.heroes[h].disabled&&cfg.heroes[h].implemented!==false&&cfg.heroes[h].previewOnly!==true),groups=[];
  for(let at=0;at<heroes.length;at+=10){const group=heroes.slice(at,at+10),a=fixture(A,group),b=fixture(B,group);compare(a,b);for(let i=0;i<4;i++){a.tick(.05);b.tick(.05);}compare(a,b);groups.push(group);}
  return {heroes:heroes.length,groups};
 });
 test(kind+' EW-shadows-Kai-pets-projectiles-and-death-stay-identical',()=>{
  const a=fixture(A),b=fixture(B);summons(a);summons(b);projectiles(a);projectiles(b);compare(a,b);
  const x=a.players.find(p=>p.hero==='kaltsit'),y=b.players.find(p=>p.hero==='kaltsit');a.damage(a.players.find(p=>p.team!==x.team),a.kaltsitPet201(x),1e7,false,true,3);b.damage(b.players.find(p=>p.team!==y.team),b.kaltsitPet201(y),1e7,false,true,3);compare(a,b);a.tick(.05);b.tick(.05);compare(a,b);return {digest:digest(b),petDeathRecorded:b.events.some(e=>e.action==='petDeath')};
 });
 test(kind+' real-BRUSH9-hidden-revealed-expired-and-moved-between-queries',()=>{
  const a=fixture(A,['wisdel','wisdel']),b=fixture(B,['wisdel','wisdel']);
  function setup(m){const[p,e]=m.players;Object.assign(p,{x:8,z:0});Object.assign(e,{x:0,z:0});m.map={...m.map,brushes:[{x:0,z:0,rx:1,rz:1}]};assert(!m.visible('A',e));}
  setup(a);setup(b);compare(a,b);for(const m of[a,b]){m.players[1].revealed={A:m.t+1.5};assert(m.visible('A',m.players[1]));}compare(a,b);
  for(const m of[a,b]){m.t+=1.6;assert(!m.visible('A',m.players[1]));}compare(a,b);
  for(const m of[a,b])Object.assign(m.players[1],{x:2,z:0});compare(a,b);assert(a.visible('A',a.players[1]));return {visibility:'hidden -> revealed -> expired -> leaves brush',noCrossQueryOrTeamReuse:true};
 });
 test(kind+' nested-snapshot-has-independent-team-scope-and-restores-descriptor',()=>{
  const decorate=C=>{const old=C.Match.prototype.snapshot;C.Match.prototype.snapshot=function(team){if(!this.nested204){this.nested204=true;try{this.inner204=this.snapshot(team==='A'?'E':'A');}finally{this.nested204=false;}}return old.apply(this,arguments);};};
  const C=library(kind,false,decorate),D=library(kind,true,decorate),a=fixture(C),b=fixture(D),before=b.visionSources,desc=Object.getOwnPropertyDescriptor(b,'visionSources');
  compare(a,b);assert.deepEqual(copy(a.inner204),copy(b.inner204));assert.equal(b.visionSources,before);assert.deepEqual(Object.getOwnPropertyDescriptor(b,'visionSources'),desc);return {nestedTeamIsolated:true};
 });
 test(kind+' exceptions-restore-original-source-method',()=>{
  const boom=Error('expected snapshot query failure'),decorate=C=>{const old=C.Match.prototype.snapshot;C.Match.prototype.snapshot=function(team){this.visionSources(team);if(this.throw204)throw boom;return old.apply(this,arguments);};};
  const C=library(kind,true,decorate),m=fixture(C),original=m.visionSources,desc=Object.getOwnPropertyDescriptor(m,'visionSources');C.SnapshotVision204.measure(m);m.throw204=true;assert.throws(()=>m.snapshot('A'),e=>e===boom);assert.equal(m.visionSources,original);assert.deepEqual(Object.getOwnPropertyDescriptor(m,'visionSources'),desc);assert.equal(C.SnapshotVision204.stats(m).scopeActive,false);m.throw204=false;assert(m.snapshot('E').units.length);return {scopeActiveAfterThrow:false};
 });
 test(kind+' array-and-row-mutation-cannot-poison-later-source-read',()=>{
  const decorate=C=>{const old=C.Match.prototype.snapshot;C.Match.prototype.snapshot=function(team){const first=this.visionSources(team),length=first.length,x=first[0]?.x;first.push({x:1e8,z:1e8,r:1e8});if(first[0])first[0].x=1e8;const next=this.visionSources(team);assert.equal(next.length,length);if(next[0])assert.equal(next[0].x,x);return old.apply(this,arguments);};};
  const C=library(kind,true,decorate),m=fixture(C),original=m.visionSources;assert(m.snapshot('A').units.length);assert.equal(m.visionSources,original);return {sourceArrayAndRowsAreIndependent:true};
 });
 test(kind+' locked-instance-method-and-unknown-complex-source-bypass',()=>{
  const C=library(kind,true),m=fixture(C);C.SnapshotVision204.measure(m);const original=m.visionSources;Object.defineProperty(m,'visionSources',{value:original,configurable:false,writable:false});assert(m.snapshot('A').units.length);assert.equal(m.visionSources,original);assert.equal(C.SnapshotVision204.stats(m).bypasses,1);
  const n=fixture(C),f=n.visionSources;projectiles(n);let builds=0;Object.defineProperty(n,'visionSources',{value:function(team){builds++;return f.call(this,team).concat({x:0,z:0,r:1,extension:{opaque:true}});},configurable:true,writable:true});C.SnapshotVision204.measure(n);n.snapshot('A');assert(C.SnapshotVision204.stats(n).uncacheableSources>0);assert(builds>1);return {unknownRowNotCached:true,lockedMethodNotReplaced:true};
 });
 test(kind+' no-cache-across-intent-tick-damage-skill-or-different-match',()=>{
  const a=fixture(A),b=fixture(B),other=fixture(B);summons(a);summons(b);compare(a,b);const source=b.visionSources;const p=a.players[0],q=b.players[0];assert(a.intent(p.id,{type:'moveTo',x:p.x+1,z:p.z+1}));assert(b.intent(q.id,{type:'moveTo',x:q.x+1,z:q.z+1}));a.tick(.05);b.tick(.05);compare(a,b);
  a.damage(a.players[5],p,13,false,true,3);b.damage(b.players[5],q,13,false,true,3);compare(a,b);assert(a.ewSkill195(p,1,p));assert(b.ewSkill195(q,1,q));compare(a,b);const pre=digest(b);other.snapshot('E');assert.equal(digest(b),pre);assert.equal(b.visionSources,source);return {digest:pre,independentMatch:true};
 });
 // Small alternating samples on the same authority states; no claim about FPS.
 const a=fixture(A),b=fixture(B);summons(a);summons(b);projectiles(a);projectiles(b);compare(a,b);B.SnapshotVision204.measure(b);
 const source=a.visionSources;let baselineBuilds=0;a.visionSources=function(){baselineBuilds++;return source.apply(this,arguments);};
 for(let i=0;i<12;i++){a.snapshot('A');b.snapshot('A');}
 baselineBuilds=0;B.SnapshotVision204.measure(b);const timesA=[],timesB=[];
 for(let round=0;round<5;round++){for(const which of(round%2?[1,0]:[0,1])){const m=which?b:a,t=performance.now();for(let i=0;i<30;i++)m.snapshot('A');(which?timesB:timesA).push(performance.now()-t);}}
 const sum=xs=>xs.reduce((x,y)=>x+y,0),stats=B.SnapshotVision204.stats(b);benchmarks.push({kind,queries:150,baselineMs:sum(timesA),optimizedMs:sum(timesB),baselineBuilds,optimized:stats,relative:sum(timesB)/sum(timesA),units:b.units.length,liveProjectiles:b.ewProjectiles195.length,alternatingBatches:true});
}
assert.equal(sha(runtimeFile),hash(runtime));assert.equal(sha(coreFile),meta.coreSHA256);assert.equal(sha(configFile),meta.configSHA256);
const report={schema:1,task:'PERF-002',requirement:'PERF-002-R3',passed:true,createdAt:new Date().toISOString(),mode:options.game?'exact-installed-candidate':'in-memory-client-scope-on-frozen-203',runtimeSHA256:hash(fixed),inputRuntimeSHA256:hash(runtime),coreSHA256:meta.coreSHA256,configSHA256:meta.configSHA256,patchSHA256:sha(path.join(__dirname,'snapshot.cjs')),testSHA256:sha(__filename),sourceUnchanged:true,cases,benchmarks,limitations:['CPU-only short alternating microbenchmark, no GPU/frame-rate or WAN claim.','Fixtures use actual selected core and embedded core independently. Test-only setup advances time past the opening position guard, places units at valid terrain and grants trial access; these do not modify shipped config.','Mutation/nested/exception/locked-source cases inject read-query decorators solely to verify scope safety.','Query totals and time are measured for active real EW projectiles; ordinary single-source snapshots may not benefit and must be considered before adoption.']};
const out=path.resolve(root,options.out||'reports/perf002/snapshot.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,cases:cases.length,benchmarks,report:out,sha256:sha(out)}));
