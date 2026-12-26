'use strict';
// BOSS-235. Execute the exact server and in-page cores, with controlled positions and no pathing noise.
// node tools/test-duke235.cjs b20
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const rt=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),r=browserCoreRange(rt);
const cfg=require(path.join(game,'lan-config.json'));
cfg.dukeTrialUnlocked=true;
const embedded=rt.slice(r.bodyStart,r.bodyEnd);
assert.equal(W.sha(embedded),ctx.meta.embeddedCoreSHA256);
assert.equal(W.sha(rt),ctx.fp.runtimeSHA256);
const close=(actual,want)=>assert(Math.abs(actual-want)<1e-6,'expected '+want+', got '+actual);
function compile(src){const mod={exports:{}};new Function('module','require',src)(mod,require);return mod.exports;}

function setup(Core,rank=3,victim='eyja'){
 const m=new Core.Match(cfg,[{id:'D',hero:'duke234',team:'A'},{id:'U',hero:victim,team:'E'},{id:'V',hero:'chen',team:'E'},{id:'A',hero:'typhon',team:'A'}],{fillAI:false});
 const [p,u,v,ally]=['D','U','V','A'].map(id=>m.players.find(h=>h.id===id));
 m.t=60;m.wave=9999;m.nav=new Core.Navigator([],84);m.units=m.players.slice();m.attack=()=>false;m.ai=()=>{};
 const place=(o,x,z=0)=>Object.assign(o,{x,z});
 for(const [i,h] of [p,u,v,ally].entries()){
   Object.assign(h,{x:[0,6,10,0][i],z:[0,0,9,12][i],skillLv:[5,0,rank],skillCd:[0,0,0],level:18,items:[],buffs:{},input:{x:0,z:0},target:null});
   m.stats(h);h.hp=h.maxHp;h.mp=h.maxMp;
 }
 const cast=(i,q=u)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z}});
 const tick=n=>{for(let i=0;i<n;i++)m.tick(.05)};
 const add=(x,z=0,kind='minion',team='E',more={})=>m.add({kind,team,x,z,id:'target-'+m.units.length,hp:8000,maxHp:8000,ad:0,armor:0,mr:0,items:[],buffs:{},role:'melee',speed:0,range:0,cd:100,stun:5,home:{x,z},...more});
 const court=m.bloodCourt234;
 return {p,u,v,ally,m,cast,tick,court,place,add,spawns:()=>court.pets.filter(a=>a.kind==='spawn234'&&a.alive),row:()=>m.snapshot('A').units.find(r=>r.id===p.id)};
}

function suite(Core){
 const out={};
 out.q=[1,2,3,4,5].map(rank=>{
   const {m,p,u,ally,place,tick,cast,court}=setup(Core);
   p.skillLv[0]=rank;place(ally,6,3);
   const hp=u.hp;assert(cast(0));close(u.stun,.35);assert(!ally.stun);
   tick(8);assert(!u.stun);tick(2);
   const first=hp-u.hp;assert(first>0);close(u.fogPenalty234,.08+.02*rank);
   tick(29);assert(!u.stun);
   tick(1);const long=u.stun;close(long,.7+.1*rank);
   tick(50);const previous=u.hp;tick(10);
   const last=previous-u.hp;assert(last>first);
   tick(2);assert(!u.stun&&!u.fogPenalty234);assert.equal(court.zones.length,0);
   assert.equal(m.events.filter(e=>e.type==='duke234'&&e.action==='stun'&&e.to===u.id&&e.duration>.7).length,1);
   p.skillCd[0]=0;assert(cast(0));close(u.stun,.35);
   return {rank,first,last,long,firstContact:u.stun};
 });
 for(let i=1;i<5;i++)assert(out.q[i].last>out.q[i-1].last);
 {
   const {m,p,u,v,cast,tick,place,court}=setup(Core);
   p.stun=2;p.root23=1;p.silence23=1;
   place(u,3);place(v,10);assert(cast(0,v));assert(!p.stun&&!p.root23&&!p.silence23);
   close(court.zones[0].at.x,p.x);close(u.stun,.35);assert(!v.stun);
   tick(12);assert(!u.stun);place(v,0,4);tick(1);close(v.stun,.35);
   place(u,-10);tick(3);place(u,3);tick(1);
   assert(!u.stun,'Q re-entry must not repeat short control');
   tick(39);assert(!u.stun,'Q stay timer resets after leaving');tick(1);close(u.stun,1.2);
   out.qReentry={selfCleanse:true,lateContact:true,retrigger:false,delayed:u.stun};
 }
 {
   const {u,m,cast,tick,add}=setup(Core,3,'skadi');
   u.skadiState210={...u.skadiState210,guard:m.t+8};assert(m.skadiGuard210(u));
   const epic=add(8,0,'camp','N',{stun:0});tick(1);
   Object.assign(epic,{epic163:'dragon',waiting163:false,alive:true});
   const amber=add(7,2,'amber234','E',{stun:0});
   assert(cast(0));assert(!u.stun&&!epic.stun&&!amber.stun);tick(42);
   assert(!u.stun&&!epic.stun&&!amber.stun);assert(epic.alive&&epic.hp<epic.maxHp&&amber.hp<amber.maxHp);
   out.immune={skadi:true,epic:true,amber:true};
 }
 {
   const {u,p,ally,place,cast,row,tick,court}=setup(Core);u.hp=25;
   place(u,32);assert(!row().duke234.unlocked,'A hidden hero should not unlock R');
   place(ally,28,6);place(u,32.01);assert(!row().duke234.unlocked);assert(!cast(2));
   place(u,32);assert(row().duke234.unlocked);assert.equal(row().duke234.targetId,u.id);
   assert(!cast(2,{x:Infinity,z:0}));assert(!cast(2,{x:NaN,z:0}));close(p.mp,100);
   p.stun=2;assert(!cast(2));p.stun=0;assert(cast(2));close(court.bolts[0].end.x,32);
   tick(6);assert(u.alive);tick(1);assert(!u.alive);assert.equal(p.hero,'eyja');
   out.range={unlockedAt:32,sharedVision:true,blockedAt:32.01,invalidRejected:true};
 }
 {
   const {p,u,v,ally,m,cast,place,add,tick,spawns,court}=setup(Core);
   place(u,30);place(v,12,9);place(ally,25,5);u.hp=15;p.hp-=120;
   const saved=p.hp;assert(cast(2));tick(6);
   const wave=Array.from({length:10},(_,i)=>add(1.5+i*2.55));
   tick(1);assert.equal(p.hero,u.hero);assert.equal(p.kills,1);assert.equal(u.deaths,1);
   assert.equal(spawns().length,11);assert.equal(court.bolts.length,0);
   for(const target of [...wave,u]){
     const matches=spawns().filter(x=>Math.hypot(x.x-target.x,x.z-target.z)<1e-6);
     assert.equal(matches.length,1,'missing spawn on '+target.id);
     const a=matches[0];assert.equal(a.ownerId,p.id);assert.equal(a.team,p.team);assert.equal(a.spawnRank234,5);
   }
   assert(wave.every(x=>x.hp<x.maxHp&&x.hp===wave[0].hp));
   const visible=m.snapshot('A').units.filter(x=>x.kind==='spawn234'&&x.ownerId===p.id);
   assert.equal(visible.length,11);
   assert.equal(m.events.filter(e=>e.type==='duke234'&&e.action==='spawn').length,11);
   // No follow-up targets. Keep the owner still for expiry and resource checks.
   for(const a of wave)a.alive=false;place(v,-35,34);tick(99);assert(p.court234.body);
   tick(1);assert(!p.court234.body);assert.equal(p.hero,'duke234');close(p.hp,saved);
   assert.equal(p.kills,1);assert.equal(p.court234.charges,2);
   tick(101);assert.equal(spawns().length,0);assert(!m.units.some(x=>x.kind==='spawn234'));
   out.wave={targets:11,spawns:11,oneTakeover:true,restored:true,expired:true};
 }



 {
   const {p,u,v,place,cast,add,tick,spawns,m}=setup(Core);
   place(u,0,9);place(v,0,-9);u.hp=20;p.skillLv[1]=5;
   assert(cast(2,{x:10,z:0}));tick(6);
   for(let i=0;i<9;i++)add(2+2.25*i);
   tick(1);assert.equal(spawns().length,9);assert.equal(p.court234.charges,2);
   assert(spawns().every(a=>a.fromColumn235));
   tick(1);p.mp=100;assert(cast(1));assert.equal(p.court234.charges,1);
   assert.equal(spawns().filter(a=>!a.fromColumn235).length,3);assert.equal(spawns().length,12);
   assert(spawns().filter(a=>a.fromColumn235).every(a=>a.target));
   const pet=spawns().find(a=>a.fromColumn235);p.hp-=250;
   const oldHp=p.hp,oldBlood=p.mp;m.damage(v,pet,1e5,false,true);
   assert(!pet.alive&&p.hp>oldHp);close(p.mp,oldBlood+4);
   tick(1);assert.equal(spawns().filter(a=>a.fromColumn235).length,8);
   out.separateSummons={column:9,e:3,bloodOnKill:4,tracking:true};
 }
 out.r=[1,2,3].map(rank=>{
   const {p,u,v,place,cast,add,spawns,tick,m}=setup(Core,rank);
   place(u,18);place(v,25);v.hp=20;
   const max=u.hp;assert(cast(2,v));tick(6);
   const hit=add(5),block=add(21),side=add(9,1.201),back=add(-4),edge=add(12,1.2);
   const team=add(15,0,'minion','A'),structure=add(8,0,'tower','E'),base=add(3,0,'base','E');
   tick(1);
   assert.equal(v.hp,20);assert(!p.court234.body&&p.kills===0);assert(u.hp>0&&u.hp<max);
   for(const t of [hit,edge])assert(t.hp<t.maxHp);
   for(const t of [block,side,back,team,structure,base])assert.equal(t.hp,t.maxHp,t.id);
   const list=spawns();assert.equal(list.length,3);assert(list.every(a=>a.spawnRank234===rank*2-1));
   const impact=m.events.filter(e=>e.type==='duke234'&&e.action==='rHit');
   assert.equal(impact.length,1);assert.equal(impact[0].to,u.id);
   return {rank,spawnRank:list[0].spawnRank234,ad:list[0].ad,maxHp:list[0].maxHp,creep:hit.maxHp-hit.hp,hero:max-u.hp};
 });
 for(let i=1;i<3;i++)for(const k of ['ad','maxHp','creep','hero'])assert(out.r[i][k]>out.r[i-1][k],k);
 {
   const {p,u,v,ally,cast,tick,add,m,place,spawns}=setup(Core);
   place(u,0,9);place(v,-14,1);place(ally,30,8);u.hp=20;
   const monster=add(14,0,'camp','N',{stun:0});tick(1);
   Object.assign(monster,{alive:true,waiting163:false,stun:2});
   const hp=monster.hp,aim={x:1,z:0};
   assert(cast(2,aim));tick(6);const end=add(32),beyond=add(32.01);tick(1);
   assert(monster.alive&&monster.hp<hp);assert(end.hp<end.maxHp);assert.equal(beyond.hp,beyond.maxHp);
   assert.equal(spawns().length,2);assert(!p.court234.body);assert.equal(u.hp,20);
   assert.equal(m.events.filter(e=>e.action==='take').length,0);out.noHeroOnPath={monster:true,end:true,beyond:false};
 }
 {
   const {p,u,v,cast,tick,add,place,spawns,court}=setup(Core);
   place(u,0,10);place(v,-14,2);u.hp=20;
   assert(cast(2,{x:10,z:0}));tick(6);
   const creep=add(4,0,'minion','E',{hp:5,maxHp:5});
   const before=p.mp;tick(1);assert(!creep.alive);assert.equal(p.cs,1);assert.equal(p.kills,0);
   assert.equal(spawns().length,1);assert.equal(court.pets.filter(x=>x.kind==='amber234').length,1);
   close(p.mp,before+5+.075);assert(!p.court234.body);out.lastHit={cs:p.cs,spawns:1,amber:1,blood:5};
 }
 {
   const {p,u,v,cast,tick,place,add,m,spawns}=setup(Core);
   place(u,16);u.hp=60;assert(cast(2));p.mp=0;m.damage(v,p,1e5,false,true);assert(!p.alive);
   const t=add(6);tick(8);assert.equal(t.hp,t.maxHp);assert(u.alive);assert.equal(spawns().length,0);
   out.interrupted=true;
 }
 {
   const {p,u,v,cast,tick,place,spawns,court}=setup(Core);
   place(u,8,5);u.hp=60;place(v,0,-14);assert(cast(2,{x:-11,z:0}));tick(20);
   assert.equal(spawns().length,0);assert.equal(court.bolts.length,0);assert(!p.court234.body);
   out.emptyLine=true;
 }
 return out;
}
const report={task:'BOSS-235',requirements:['BOSS-235-01','BOSS-235-02','BOSS-235-03'],tag,
 runtimeSHA256:ctx.fp.runtimeSHA256,embeddedCoreSHA256:ctx.meta.embeddedCoreSHA256,sourceSHA256:entry.sourceSHA256,
 fingerprint:ctx.fp,testSHA256:W.fileHash(__filename),passed:false,
 method:'Actual server and embedded Match code with fixed positions, neutral pathing, AI and automatic basic attacks disabled. Explicit skill intents and simulation ticks. No browser or live device claims.'};
const folder=path.join(root,'reports/duke235');fs.mkdirSync(folder,{recursive:true});
try{
 assert.equal(cfg.heroes.duke234.skills[2].range,32);
 report.server=suite(require(path.join(game,'lan-core.cjs')));
 report.embedded=suite(compile(embedded));
 assert.deepEqual(report.server,report.embedded,'server and offline skill results differ');
 report.passed=true;console.log(tag,report.runtimeSHA256,report.server);
}catch(e){report.failure=e.stack;throw e}
finally{fs.writeFileSync(path.join(folder,'core-'+tag+(report.passed?'':'-failed-'+Date.now())+'.json'),JSON.stringify(report,null,2)+'\n');}

