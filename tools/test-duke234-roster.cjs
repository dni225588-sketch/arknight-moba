'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const {browserCoreRange}=require('./add-theresis.cjs'),tag=process.argv[2]||'dev',dev=tag==='dev';assert(dev||/^b[1-9]\d*$/.test(tag));
const entry=require(dev?'../.local/ther233/m2.json':'../.local/duke234/'+tag+'.json');
const root=path.resolve(__dirname,'..'),ctx=W.context(root,entry),game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),pos=browserCoreRange(runtime);
const cfg=require(path.join(game,'lan-config.json'));cfg.theresisUnlocked=true;
cfg.dukeTrialUnlocked=true;
if(dev)cfg.heroes.duke234=require('../art-source/duke234/hero.json');
function compile(text){const mod={exports:{}};new Function('module','require',dev?require('./build-duke234.cjs').engine(text):text)(mod,require);return mod.exports;}
const tests={};
function run(Core,name){
 const rows=tests[name]=[];
 for(const hero of Object.keys(cfg.heroes)){
  if(['weedy','amiya'].includes(hero))continue;
  const row={hero};rows.push(row);
  try{
   const m=new Core.Match(cfg,[{id:'p',team:'A',hero:'duke234'},{id:'u',team:'E',hero},{id:'v',team:'E',hero:hero==='chen'?'eyja':'chen'}],{fillAI:false});
   m.wave=1e6;m.t=60;m.nav=new Core.Navigator([],84);m.units=m.players.slice();m.ai=()=>{};
   const [p,u,v]=m.players;
   for(const [i,h]of m.players.entries()){
     Object.assign(h,{x:i*4,z:0,level:18,skillLv:[5,5,3],cd:10,mp:0,items:[],skillCd:[0,0,0]});
     m.stats(h);h.hp=h.maxHp;
   }
   p.mp=100;u.hp=1;
   const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
   const cast=(i,a=v)=>m.intent(p.id,{type:'skill',i,p:{x:a.x,z:a.z}});
   assert(cast(2,u));tick(8);
   if(!p.court234.body){row.prevented=u.alive;assert(row.prevented);continue;}
   assert.equal(p.hero,hero);assert(!u.alive);
   row.q=cast(0);tick(hero==='bagpipe'?34:18);row.e=cast(1);p.cd=0;
   m.attack(p,v);tick(12);m.snapshot('A');tick(69);m.snapshot('E');
   assert.equal(p.hero,'duke234');assert(!p.court234.body);assert(p.alive);assert.equal(u.deaths,1);assert.equal(p.deaths,0);
   tick(40);assert(p.alive&&Number.isFinite(p.hp));assert.deepEqual(p.skillLv,[5,5,3]);
   row.returned=true;
  }catch(e){row.error=e.stack.split('\n').slice(0,3).join('\n');console.log(name,hero,row.error);}
 }
 console.log(name,rows.length,'returned',rows.filter(h=>h.returned).length,'prevented',rows.filter(h=>h.prevented).map(h=>h.hero),'skill special cases',rows.filter(h=>h.returned&&(!h.q||!h.e)).map(h=>h.hero));
}
run(compile(fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8')),'server');
run(compile(runtime.slice(pos.bodyStart,pos.bodyEnd)),'offline');
const passed=Object.values(tests).flat().every(r=>!r.error&&(r.returned||r.prevented));
const report={task:'BOSS-234-04',passed,runtimeSHA256:ctx.fp.runtimeSHA256,tests,scope:'Each non-disabled hero, isolated arena. Conditional skills may decline where prerequisites are absent.',hash:W.fileHash(__filename)};
if(!dev)fs.writeFileSync(path.join(root,'reports/duke234/roster-'+tag+'.json'),JSON.stringify(report,null,2)+'\n');
assert(passed);
