'use strict';
// Test the actual isolated client-hook router without WebAudio or the game UI.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('art-source/talulah202/runtime-preview/client-hook.js','utf8');
const start=src.indexOf('function audioFrame(snap){'),end=src.indexOf('\n\n Promise.all(',start);
assert(start>=0&&end>start,'audioFrame source boundary not found');
const body=src.slice(start,end);
const log=[],state={soundSeen:new Set(),soundQueue:[],soundBuffers:new Proxy({}, {get:()=>true}),soundGeneration:0};
const router=new Function('state','log',`const {soundSeen,soundQueue,soundBuffers}=state;let soundGeneration=state.soundGeneration;const soundMap={wStart:['wShield'],wSlash:['wSlash'],qHit:['qImpact'],extraStart:['qSwing'],burn:['qImpact'],rChannel:['rCast'],rainWave:['rWave']};function playSound(key,e,pos){log.push({key,id:e.id,pos});return true};${body};return audioFrame`)(state,log);
const units=[{id:'a',hero:'talulah',x:0,z:0},{id:'b',x:4,z:0},{id:'c',x:4,z:1},{id:'d',x:4,z:2},{id:'e',x:4,z:3},{id:'hidden',x:2,z:0,visible:false}];
const mk=(id,type,extra={})=>({id,type,from:'a',time:10,...extra});
// A Q arm and a cancelled attack never produce a black-snake sound.
router({time:10,units,events:[mk(1,'talulah202',{phase:'qStart'}),mk(2,'attackCancel188',{attack188Id:20})]});assert.equal(log.length,0);
// Normal hits use native ordinary-attack audio; Q uses native skill-one sounds.
const e=[mk(3,'attack',{attackLaunched188:true,attack188Id:21,to:'b',time:9.9}),mk(4,'hit',{attackLaunched188:true,attack188Id:21,to:'b',slot:null,n:5,x:4,z:0,time:9.9}),mk(5,'attack',{attackLaunched188:true,attack188Id:22,to:'b'}),mk(6,'hit',{attackLaunched188:true,attack188Id:22,to:'b',slot:null,n:5,x:4,z:0}),mk(7,'talulah202',{phase:'qHit',attack188Id:22,to:'b',impactX:4,impactZ:0})];
router({time:10,units,events:e});assert.deepEqual(log.map(x=>x.key),['basicSwing','basicHit','qSwing','qImpact']);router({time:10,units,events:e});assert.equal(log.length,4);
// A real W recast uses black-snake audio, with at most three visible impacts.
const w=[...['b','c','d','e'].map((to,i)=>mk(10+i,'hit',{slot:1,to,n:5,x:4,z:i})),mk(20,'talulah202',{phase:'wStart'}),mk(21,'talulah202',{phase:'wSlash',targets:4})];router({time:10,units,events:w});assert.deepEqual(log.slice(4).map(x=>x.key),['wSlash','wImpact','wImpact','wImpact','wShield']);
// R uses operator S3 fire wave/hit sounds. Hidden, stale and malformed events
// must not leak sounds or replay when a snapshot is re-observed.
const r=[mk(30,'talulah202',{phase:'rChannel'}),mk(31,'talulah202',{phase:'rainWave'}),mk(32,'hit',{slot:2,to:'b',n:7,x:4,z:0}),mk(33,'hit',{slot:2,to:'hidden',n:7,x:2,z:0}),mk(34,'talulah202',{phase:'rChannel',time:1}),mk(35,'talulah202',{phase:'rChannel',time:NaN})];router({time:10,units,events:r});assert.deepEqual(log.slice(9).map(x=>x.key),['rCast','rWave','rImpact']);
// E impact sounds exactly once on the authoritative burn application, at the visible target, never on periodic damage ticks.
const burn=[mk(40,'talulah202',{phase:'burn',to:'b',x:0,z:0}),mk(41,'hit',{slot:3,to:'b',n:3,x:4,z:0}),mk(42,'hit',{slot:3,to:'b',n:3,x:4,z:0}),mk(43,'talulah202',{phase:'burn',to:'hidden'})];router({time:10,units,events:burn});assert.deepEqual(log.slice(12),[{key:'qImpact',id:40,pos:{x:4,z:0}}]);router({time:10,units,events:burn});assert.equal(log.length,13);
const beforeVisible=log.length;router({time:10,units,events:[mk(50,'hit',{slot:1,to:'hidden',n:5}),mk(51,'hit',{slot:1,to:'b',n:5}),mk(52,'talulah202',{phase:'wSlash',targets:2})]});assert.deepEqual(log.slice(beforeVisible).map(x=>x.key),['wSlash','wImpact'],'hidden hit must not consume visible impact budget');
const beforeDash=log.length;const dashEvents=[mk(60,'talulah202',{phase:'extraStart',to:'b',enemy:false}),mk(61,'talulah202',{phase:'extraStart',to:'c',enemy:true})];router({time:10,units,events:dashEvents});assert.deepEqual(log.slice(beforeDash).map(x=>x.key),['wShield','qSwing']);router({time:10,units,events:dashEvents});assert.equal(log.length,beforeDash+2,'dash sound must not replay');
console.log(JSON.stringify({passed:true,checks:['normal operator sound','Q source and cancel','W boss recast and capped hits','R operator sounds','visibility','stale events','dedup']}));
