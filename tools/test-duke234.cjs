'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const {browserCoreRange}=require('./add-theresis.cjs'),root=path.resolve(__dirname,'..');
const tag=process.argv[2]||'dev',dev=tag==='dev';
assert(/^b[1-9]\d*$/.test(tag)||dev);
const entry=require(dev?'../.local/ther233/m2.json':'../.local/duke234/'+tag+'.json');
const ctx=W.context(root,entry),game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),pos=browserCoreRange(runtime);
const cfg=require(path.join(game,'lan-config.json')),core=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8');
if(dev)cfg.heroes.duke234=require('../art-source/duke234/hero.json');
cfg.dukeTrialUnlocked=true;
function compile(text){const mod={exports:{}};new Function('module','require',dev?require('./build-duke234.cjs').engine(text):text)(mod,require);return mod.exports;}
const equal=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' != '+b);
function suite(Core){
 function setup(lv=5,victim='eyja'){
   const m=new Core.Match(cfg,[{id:'D',hero:'duke234',team:'A'},{id:'U',hero:victim,team:'E'},{id:'V',hero:'chen',team:'E'}],{fillAI:false});
   const [p,u,v]=m.players;
   m.t=60;m.wave=9999;m.nav=new Core.Navigator([],84);m.units=m.players.slice();m.attack=()=>false;m.ai=()=>{};
   for(const a of m.players){
     Object.assign(a,{x:a===p?0:a===u?6:10,z:a===v?9:0,skillLv:[lv,lv,Math.min(3,lv)],skillCd:[0,0,0],
        level:18,items:[],buffs:{},input:{x:0,z:0},target:null});
     m.stats(a);a.hp=a.maxHp;a.mp=a.maxMp;
   }
   const cast=(i,q=u)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z}});
   const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
   return {p,u,v,m,cast,tick,c:m.bloodCourt234,row:()=>m.snapshot('A').units.find(r=>r.id===p.id)};
 }
 const results={};
 {
   const {p,u,v,m}=setup();
   results.panel=[1,18].map(level=>{
     const values=[p,u,v].map(h=>{h.level=level;m.stats(h);return [h.maxHp,h.ad,h.ap,h.armor,h.mr,h.maxMp];});
     for(let j of [0,1,2,3,4])assert(values[0][j]>values[1][j],JSON.stringify(values));
     equal(p.maxMp,100);return values;
   });
 }
 {
   const {p,u,m,cast,tick}=setup();
   p.mp=0;const h=p.hp;
   assert(cast(0));equal(p.hp,h-Math.ceil(.14*p.maxHp-1e-8));
   tick(20);equal(p.mp,1.5);p.mp=0;p.hp=20;
   assert.equal(cast(1),false);assert.equal(p.hp,20);
   p.mp=55;m.damage(u,p,5000,false,true);equal(p.hp,20);equal(p.mp,0);m.damage(u,p,5000,false,true);assert(p.alive);
   tick(21);p.mp=55;m.damage(u,p,5000,false,true);assert(!p.alive);results.blood=true;
 }
 {
   const {p,u,m,c,tick}=setup();
   p.hp-=300;
   for(let i=1;i<=6;i++){p.cd=0;Core.Match.prototype.attack.call(m,p,u);tick(19);}
   assert(p.hp>p.maxHp-300);assert.equal(c.marks.length,1);assert.equal(c.marks[0].stacks,5);
   const h=u.hp;tick(81);assert(u.hp<h);assert(!c.marks.length);results.basic=true;
 }
 results.q=[1,2,3,4,5].map(rank=>{
   const {cast,tick,p,u,m}=setup(rank);
   const max=u.hp;assert(cast(0));const cost=100-p.mp,cd=p.skillCd[0];
   tick(10);const first=max-u.hp;assert(first>0&&u.fogPenalty234>0);
   tick(30);assert(u.stun>0);tick(50);const before=u.hp;tick(10);const last=before-u.hp;
   assert(last>first,JSON.stringify({rank,first,last,hp:u.hp}));assert.equal(m.events.filter(e=>e.action==='stun').length,1);tick(2);assert(!u.fogPenalty234);
   return {rank,cost,cd,first,last};
 });
 for(let i=1;i<5;i++)assert(results.q[i].last>results.q[i-1].last);
 {
   const {p,m,u,c,cast,tick}=setup();
   p.stun=1;p.root23=1;p.silence23=1;assert(!cast(1));assert(cast(0));assert(!p.stun&&!p.root23&&!p.silence23);
   equal(c.zones[0].at.x,p.x);u.x=0;tick(20);u.x=10;tick(5);u.x=0;tick(24);assert(!u.stun);tick(20);assert(u.stun>0);results.cleanse=true;
 }
 {
   const {p,u,m,c,tick,cast,row}=setup();
   const creep=(kind,team,x,more={})=>m.add({kind,team,x,z:0,id:'test'+m.units.length,hp:5,maxHp:5,ad:0,armor:0,mr:0,items:[],...more});
   p.mp=0;
   for(const [kind,epic,n] of [['camp','dragon',60],['camp','baron',60],['camp',null,3],['minion',null,5]]){
     p.mp=0;const a=creep(kind,kind==='camp'?'N':'E',2,{epic163:epic,home:{x:2,z:0}});a.alive=true;a.waiting163=false;a.hp=5;m.damage(p,a,100,false,true);
     equal(p.mp,n);
   }
   m.damage(u,creep('minion','A',2),100,false,true);m.damage(u,creep('minion','A',30),100,false,true);
   m.units=m.units.filter(a=>a.alive);assert.equal(c.pets.length,5);
   p.mp=100;assert(cast(1));assert.equal(p.mp,77);tick(5);
   assert.equal(c.pets.length,5);assert(c.pets.every(a=>a.kind==='spawn234'&&a.target==='U'));
   p.hp-=200;const before=p.hp,mp=p.mp;m.damage(u,c.pets[0],9000,false,true);assert(p.hp>before);equal(p.mp,mp+4);
   tick(1);assert.equal(c.pets.length,4);assert(cast(1));assert(!cast(1));equal(row().duke234.charges,0);
   tick(12);assert(u.slow>0);assert(u.hp<u.maxHp);tick(84);equal(row().duke234.charges,1);
   tick(110);assert(!u.alive);assert.deepEqual(c.pets.map(a=>a.kind),['amber234']);equal(row().duke234.charges,2);
   results.summons=true;
 }
 {
   const {p,u,v,m,c,tick}=setup();
   v.team='A';p.mp=0;m.damage(p,u,100,true);m.damage(v,u,9000,false,true);equal(p.mp,20);
   assert.equal(c.pets.length,1);tick(501);assert.equal(c.pets.length,0);results.assistDecay=true;
 }
 results.e=[1,2,3,4,5].map(lv=>{
   const {p,u,cast,c,m,row,tick}=setup(lv);
   assert(cast(1));equal(c.pets.length,Math.ceil(lv/2));equal(100-p.mp,28+2*lv);
   const {ad,maxHp}=c.pets[0],{nextIn}=row().duke234;
   const z=setup(lv);
   for(let i=0;i<7;i++){
     const a=z.m.add({kind:'minion',team:'E',role:'melee',x:2,z:0,id:'minion'+i,hp:2,maxHp:2,armor:0,mr:0,items:[]});
     z.m.damage(z.p,a,100,false,true);
   }
   assert(z.cast(1));equal(z.c.pets.filter(h=>h.kind==='spawn234').length,lv+1);
   equal(z.c.pets.filter(h=>h.kind==='amber234'&&h.alive).length,6-lv);
   return {lv,ad,maxHp,nextIn};
 });
 for(let i=1;i<5;i++){
   const a=results.e[i-1],b=results.e[i];assert(b.ad>a.ad&&b.maxHp>a.maxHp&&b.nextIn<a.nextIn);
 }
 results.thresholds=[1,2,3].map(lv=>{
   const {p,u,m,cast,row}=setup(lv);const percent=25+5*lv;
   u.maxHp=10000;u.hp=percent*100;assert(!row().duke234.unlocked);u.hp--;
   assert(row().duke234.unlocked);assert(cast(2));equal(p.mp,50-lv*10);
   return percent;
 });
 {
   const {p,m,u,cast}=setup();
   for(const bad of [null,-1,1.5,3,8])assert(!m.intent(p.id,{type:'skill',i:bad,p:{x:2,z:1}}));
   assert(!cast(0,{x:NaN,z:1}));p.stun=2;assert(!cast(1));u.hp=20;assert(!cast(2));equal(p.mp,100);
   p.stun=0;assert(cast(2));p.mp=0;m.damage(u,p,100000,false,true);for(let i=0;i<10;i++)m.tick(.05);
   assert(!p.alive&&u.alive&&!p.court234.body);results.interrupt=true;
 }
 results.r=[1,2,3].map(lv=>{
   const {p,u,v,m,cast,row,tick}=setup(lv);
   assert(!cast(2));u.hp=u.maxHp*.23;v.hp=90;assert.equal(row().duke234.targetId,'V');
   assert(cast(2,{x:-15,z:0}));tick(9);assert.equal(p.kills,0);assert(!p.court234.body);
   const c=setup(lv);c.u.hp=30;c.p.hp-=333;const saved=c.p.hp;
   assert(c.cast(2));c.tick(8);assert(!c.u.alive);assert.equal(c.p.hero,c.u.hero);
   assert.equal(c.row().duke234.possessed,c.u.hero);assert.equal(c.p.kills,1);assert.equal(c.u.deaths,1);
   assert(!c.cast(2));assert.equal(c.m.intent('D',{type:'buy',id:'arena_3020'}),false);
   c.v.x=c.p.x+2;c.v.z=c.p.z;assert(c.cast(0,c.v));c.p.cd=0;
   Core.Match.prototype.attack.call(c.m,c.p,c.v);c.tick(8);assert(c.v.hp<c.v.maxHp);
   c.p.x=9;c.p.z=1;
   if(lv===2)c.m.damage(c.v,c.p,90000,false,true);else c.tick(94);
   assert.equal(c.p.hero,'duke234');assert(c.p.alive);equal(c.p.hp,saved);assert.equal(c.p.kills,1);assert.equal(c.u.deaths,1);
   assert(c.p.skillCd[2]>0&&c.p.skillCd[2]<125);assert(!c.p.court234.body);assert.equal(c.p.deaths,0);
   return [lv,c.p.hp,c.p.x,c.p.z,c.p.skillCd[2]];
 });
 {
   const {p,u,v,m,tick,cast}=setup();
   v.hp=20;u.hp=u.maxHp=5000;assert(cast(2));tick(8);assert(u.hp>0&&u.hp<5000);assert(!p.court234.body);
   results.nonlethal=true;
 }
 return results;
}
const a=suite(compile(core)),b=suite(compile(runtime.slice(pos.bodyStart,pos.bodyEnd)));
assert.deepEqual(a,b,'different combat engines');
const report={task:'BOSS-234-04',runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,passed:true,server:a,embedded:b,
  scope:'Targeted Match checks, isolated paths without a network or device',testSHA256:W.fileHash(__filename)};
if(!dev){
 fs.mkdirSync(path.join(root,'reports/duke234'),{recursive:true});
 fs.writeFileSync(path.join(root,'reports/duke234/core-'+tag+'.json'),JSON.stringify(report,null,2)+'\n');
}
console.log(tag,a);
