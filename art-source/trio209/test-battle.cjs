'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),Module=require('node:module');
const {patchCore,patchConfig}=require('./battle.cjs');
const {browserCoreRange}=require('../../tools/add-theresis.cjs');
const root=path.resolve(__dirname,'../..'),game=path.resolve(process.argv[2]||path.join(root,'.local/name208/game'));
const names=fs.readdirSync(path.join(game,'assets'));
const runtimeName=process.argv[3]||names.find(n=>/^name208-[0-9a-f]+\.js$/.test(n));
const runtime=fs.readFileSync(path.join(game,'assets',runtimeName),'utf8'),scope=browserCoreRange(runtime);
const sources={server:fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline:runtime.slice(scope.bodyStart,scope.bodyEnd)};
const actual=process.argv[2]!=null;
const configFile=fs.readFileSync(path.join(game,'lan-config.json'),'utf8'),config=JSON.parse(configFile);
if(actual){assert(sources.server.includes('/* TRIO209_BATTLE_BEGIN */'));assert(sources.offline.includes('/* TRIO209_BATTLE_BEGIN */'));for(const id of ['ray','magallan','lee'])assert(config.heroes[id]?.skills.length===3);}
else patchConfig(config);
const report={scope:actual?'candidate-bytes':'in-memory-development',runtimeSHA256:sha(runtime),configSHA256:sha(actual?configFile:JSON.stringify(config)),cores:{}};
function sha(text){return crypto.createHash('sha256').update(text).digest('hex');}
for(const [mode,body] of Object.entries(sources)){
 const source=actual?body:patchCore(body),loader=new Module(mode);loader._compile(source,mode+'.cjs');
 const Match=loader.exports.Match,checks=[],seat=(hero,id,team)=>({team,hero,id,name:id});
 function check(name,run){try{run();checks.push(name);}catch(e){console.error(mode,name);throw e;}}
 function arena(hero,ally='ulpian'){
   const cfg={...config,openingFountain171:{enabled:false},solids:[],map:{...config.map,brushes:[],camps:[],crabs:[],towersE:[],towersA:[]}};
   const m=new Match(cfg,[seat(hero,'one','A'),seat(ally,'ally','A'),seat('typhon','enemy','E'),seat('exusiai','second','E')],{fillAI:false});
   m.wave=9999;const [p,f,e,b]=m.players;for(const [i,u] of m.players.entries()){Object.assign(u,{x:[0,-7,6,20][i],z:0});}
   // No automatic AI / target selection is used by these manual commands.
   function step(n){for(let j=0;j<Math.round(n/.05);j++)m.tick(.05);}
   function cast(i,pt){return m.intent(p.id,{type:'skill',i,p:{x:pt.x,z:pt.z,...(pt.id?{target:pt.id}:{})}});}
   return {m,p,f,e,b,step,cast,s:()=>p.trioState209};
 }
 function levels(p){p.level=16;p.skillLv=[5,5,3];}
 check('unknown skills remain locked and learn at normal entry',()=>{
   for(const hero of ['ray','magallan','lee']){const {m,p,e,cast}=arena(hero);assert.deepEqual(p.skillLv,[0,0,0]);assert.equal(cast(0,e),false);
    assert(m.intent(p.id,{type:'learn',i:0}));assert.deepEqual(p.skillLv,[1,0,0]);assert(!m.intent(p.id,{type:'learn',i:2}));}
 });
 check('Ray item conversion, launch/cancel/reload and normal vision',()=>{
   const {m,p,e,step,s}=arena('ray');levels(p);m.stats(p);const ad=p.ad;p.items.push('arena_1042');m.stats(p);
   assert.equal(p.ad,ad+6);assert.equal(p.as,1.5);assert.equal(p.mp,0);assert.equal(p.maxMp,0);m.attack(p,e);
   m.control23(p,'stun',.25);step(.4);assert.equal(s().ammo,8);
   p.input={x:0,z:0};p.cd=0;m.attack(p,e);step(.35);assert.equal(s().ammo,7);step(1.35);assert.equal(s().ammo,8);
 });
 check('Ray scout, revealed enemy only, recall/roll and rank cooldown',()=>{
   const {m,p,e,b,step,s,cast}=arena('ray');levels(p);e.x=11;b.x=-11;
   assert(!cast(0,{x:65,z:0}));assert(cast(0,{x:8,z:0}));assert(m.trioBasicReady209(p,e));assert(!m.trioBasicReady209(p,b));
   assert(m.visionSources('A').some(x=>x.kind==='trio209'&&x.detectR===6));assert(cast(1,e));assert(!e.root23);assert(e.slow>0);
   assert(cast(0,{x:-5,z:0}));step(.6);assert(!s().summons.length);assert(p.x<-.1);assert(p.skillCd[0]>0);
 });
 check('Ray mimic eligibility, targetable dummy, reveal and refund',()=>{
   const {m,p,e,b,step,s,cast}=arena('ray');levels(p);e.x=25;b.x=26;
   assert(!cast(1,p));const camp=m.add({id:'fixture-camp',team:'N',kind:'camp',camp:'wolf',x:3,z:0,home:{x:3,z:0},maxHp:100,ad:15,armor:0,mr:0,range:2,buffs:{},cd:2,speed:5,atkCd:1});
   camp.alive=true;camp.waiting163=false;camp.respawn=0;
   m.damage(p,camp,10000,false,true);assert(!camp.alive);assert(cast(1,camp));const v=s().summons[0],dummy=m.units.find(u=>u.id===v.id);assert.equal(v.kind,'mimic');assert(dummy);m.damage(e,dummy,50);assert.equal(s().summons[0].mode,'revealed');step(2);assert.equal(s().summons.length,0);
 });
 check('Ray sniper checks fog, channel, interception and rooted impact',()=>{
   const {m,p,e,b,step,s,cast}=arena('ray');levels(p);e.x=13;b.x=6;
   assert(cast(0,{x:9,z:0}));assert(cast(2,p));assert(cast(2,e));assert(!m.trioBasicReady209(p,e));step(1.5);
   assert(m.events.some(v=>v.action==='rayFire'));assert(m.events.some(v=>v.action==='rayHit'&&v.to===b.id));assert(b.root23>0);assert(s().boost>m.t);
 });
 check('Magallan phases, stocks and three independent cooldowns',()=>{
   const {m,p,e,b,step,s,cast}=arena('magallan');levels(p);p.mp=1000;p.maxMp=1000;
   assert(cast(1,{x:5,z:0}));assert.equal(s().charges,2);assert(!cast(1,{x:5,z:0}));assert(s().summons[0].stealthEnd>m.t+9);
   assert(cast(2,p));step(5.1);assert(e.root23>0);assert(cast(0,p));assert.equal(s().mode,'laser');step(.65);
   assert.equal(s().summons.length,0);assert(cast(1,{x:4,z:0}));assert(cast(2,e));step(.55);assert(m.events.some(v=>v.action==='magLaser'&&v.ultimate));
   step(.5);assert(cast(0,p));step(.4);assert.equal(s().mode,'armed');assert(cast(2,p));step(10.2);assert.equal(s().summons.length,0);
   assert(s().ready.frost>m.t);assert(s().ready.armed>m.t);assert.equal(s().charges,2);assert(b.alive);
 });
 check('Magallan native attacks get exactly one laser per deployed drone',()=>{
   const {m,p,e,step,cast}=arena('magallan');levels(p);assert(cast(0,p));assert(cast(1,{x:3,z:0}));e.x=5;p.cd=0;m.attack(p,e);step(.65);
   assert.equal(m.events.filter(v=>v.action==='magLaser'&&!v.ultimate).length,1);
 });
 check('Lee physical tags, amplification and early detonation',()=>{
   const {m,p,e,step,s,cast}=arena('lee');levels(p);assert(cast(0,e));step(.25);assert(s().marks.length>0&&s().marks.length<=3);
   const hp=e.hp;assert(cast(1,{x:5,z:0}));assert(!m.visible('E',p));step(.35);assert(e.hp<hp);assert.equal(s().marks.length,0);assert(e.x>6);assert(e.slow>0);
 });
 check('Lee ally-only channel, field resonance, combat stats and death cleanup',()=>{
   const {m,p,f,e,step,s,cast}=arena('lee');levels(p);f.x=3;assert(!cast(2,e));assert(!cast(2,f));f.hp=.55*f.maxHp;
   assert(cast(2,f));assert(!m.trioBasicReady209(p,e));step(3.05);assert(s().field);assert(Math.abs(p.x-f.x)<1);
   p.cd=0;m.attack(p,e);step(.65);assert(m.events.some(v=>v.action==='leeWave'));assert(s().inCombat);const out=m.snapshot('A');assert(out.units.find(v=>v.id===p.id).trio209.field);
   m.damage(e,p,1e6,false,true);assert(!p.alive);assert.equal(s().field,null);
 });
 check('enemy fog hides offscreen summons, unrestricted spectator sees them',()=>{
   const {m,p,e,b,cast}=arena('magallan');levels(p);e.x=60;e.z=60;b.x=61;b.z=61;assert(cast(1,{x:4,z:0}));
   assert.equal(m.snapshot('E').trioSummons209.length,0);assert.equal(m.snapshot('A').trioSummons209.length,1);assert.equal(m.snapshot().trioSummons209.length,1);
 });
 check('normal enemy shop-less AI can deploy, support and attack, no hidden target commands',()=>{
   for(const id of ['lee','magallan','ray']){
    const {m,p,e,step}=arena(id);levels(p);p.bot=true;p.connected=false;m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;p.points=0;e.x=5;e.hp=e.maxHp;
    step(3);assert(m.events.some(v=>v.from===p.id&&v.type==='trio209'),id);
    for(const v of m.events.filter(v=>v.type==='trio209'))assert([v.x,v.z,v.tx,v.tz].every(Number.isFinite));
   }
 });
 check('Lee interrupted channel and ranged grant immunity excludes skills not learned',()=>{
   const {m,p,f,e,step,cast,s}=arena('lee');levels(p);f.hp=f.maxHp*.45;assert(cast(2,f));m.control23(p,'stun',1);
   step(.2);assert(!s().channel);assert(!s().field);const here=p.x;step(3);assert.equal(p.x,here);assert(p.skillCd[2]>65);
   p.skillLv[0]=0;p.cd=0;e.x=2;m.attack(p,e);step(.65);assert(!s().marks.length);
 });
 check('invalid, remote, silenced and dead casts leave stocks and resources intact',()=>{
   for(const id of ['ray','magallan','lee']){const {m,p,e,s,cast}=arena(id);levels(p);const skill=id==='ray'?0:1,before=p.mp;
    assert(!cast(skill,{x:Infinity,z:0}));assert(!cast(skill,{x:200,z:200}));p.silence23=2;assert(!cast(skill,e));p.silence23=0;p.alive=false;assert(!cast(skill,e));
    assert.equal(p.mp,before);assert(!s().summons.length);assert.equal(p.skillCd[skill],0);}
 });
 report.cores[mode]={coreSHA256:sha(source),checks};
}
console.log(JSON.stringify(report,null,2));