'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname,'..');
const gameArg = process.argv.find(arg=>arg.startsWith('--game='))?.slice(7);
if (!gameArg) throw Error('Specify the assembled candidate using --game=<directory>');
const game = path.resolve(root,gameArg);
const html = fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
const runtimeName = html.match(/data-runtime-05="([^"]+)"/)?.[1];
assert(runtimeName,'candidate runtime entry');
const runtime = fs.readFileSync(path.join(game,runtimeName),'utf8');
const configBytes = fs.readFileSync(path.join(game,'lan-config.json'));
const corePath = path.join(game,'lan-core.cjs');
const config = JSON.parse(configBytes);
config.solids=[];
for (const name of ['camps','crabs','towersA','towersE']) config.map[name]=[];
const range = browserCoreRange(runtime);
const browser = new Module(path.join(game,'hex008-embedded.cjs'));
browser.filename=browser.id;
browser.paths=Module._nodeModulePaths(game);
browser._compile(runtime.slice(range.bodyStart,range.bodyEnd),browser.filename);
const engines = {server:require(corePath).Match,embedded:browser.exports.Match};
const sha = content=>crypto.createHash('sha256').update(content).digest('hex');
const report = {task:'HEX-008-R2',source:{game:gameArg,runtime:sha(runtime),config:sha(configBytes),core:sha(fs.readFileSync(corePath))},scope:'Dual-engine controlled simulation, scoped to card targeting, summons, rejection and native attacks. No browser rendering.',engines:{}};
const projectileIds = ['P01','P02','P03','P04','P05','P06','P07','P08','EP01','EP02','EP03','EP04','EP05','EP06'];
function fixture(M) {
  const m=new M(config,[{id:'a',team:'A',hero:'typhon'},{id:'h',team:'A',hero:'saria'},{id:'b',team:'E',hero:'zuole'},{id:'e',team:'E',hero:'chen'}],{fillAI:false,mode:'hex'});
  const [a,h,b,e]=m.players;
  m.t=6;m.wave=1e8;m.visible=()=>true;m.clearLine23=()=>true;m.nav.walkClear24=()=>true;
  for(const [i,p] of m.players.entries()) Object.assign(p,{x:[0,1,0,1][i],z:i<2?0:4,bot:false,connected:true,input:{x:0,z:0}});
  const addTarget=(kind,team,extra={})=>m.add({id:'check-'+kind+'-'+team,kind,team,x:.1,z:4,maxHp:4000,ad:1,armor:0,mr:0,speed:0,range:1,cd:20,buffs:{},items:[],...extra});
  const minion=addTarget('minion','E');
  const fakeHero=addTarget('hero','E',{hero:'typhon'});
  const others=[minion,fakeHero,addTarget('camp','N',{boss23:true}),addTarget('crab','N'),addTarget('summon','E'),addTarget('tower','E'),addTarget('base','E'),addTarget('hexMirror206','E',{hexMirror206:true}),addTarget('hexKnight206','E',{hexKnight206:true}),addTarget('minion','A')];
  const packets=[],heals=[];
  const native=m.damage.bind(m),heal=m.heal.bind(m);
  m.damage=function(source,u,n,...args){
    if(m.hexDepth206>0) packets.push({to:u.id,n});
    return native(source,u,n,...args);
  };
  m.heal=function(u,n,...args){
    if(m.hexDepth206>0) heals.push({to:u.id,n});
    return heal(u,n,...args);
  };
  return {m,a,h,b,e,minion,fakeHero,others,packets,heals};
}
function advance(m,seconds){
  for(let i=0;i<Math.ceil(seconds/.05-1e-7);i++){
    m.t+=.05;
    for(const u of m.units)u.cd=Math.max(0,(u.cd||0)-.05);
    m.hexCombatStep206(.05);
  }
}
function grant(m,a,id){assert(m.hexGrant206(a,id),'grant '+id);}
function basic(m,a,u){
  const prior=a.oldBasic154;
  a.oldBasic154={primary:u,rewarded:false};
  try {m.damage(a,u,1,false,true,null);}
  finally {a.oldBasic154=prior;}
  advance(m,.15);
}
function assertNoTargets(f){
  const non=new Set(f.others.map(u=>u.id));
  assert(!f.packets.some(x=>non.has(x.to)),'card damage reached a non-operator');
  assert(!f.heals.some(x=>non.has(x.to)),'card healing reached a non-operator');
  assert(!f.others.some(u=>u.hexSlow206||u.hexAcid206||u.hexPush206||u.hexCombat206?.rejection||u.root23>0||u.stun>0),'card status reached a non-operator');
}
function projectile(M,id){
  const f=fixture(M),{m,a,b,minion,packets}=f;
  grant(m,a,id);
  const before=minion.hp;
  for(let i=0;i<4;i++) basic(m,a,minion);
  advance(m,3.3);
  assert.equal(minion.hp,before-4,'base damage');
  assert.equal(a.hexCombat206?.counter||0,0,'minion charged '+id);
  assert.equal(packets.length,0,'farm triggered derived packet');
  assert(!m.events.some(e=>e.kind==='projectileHit'&&e.to===minion.id),'farm triggered Hex impact');
  for(let i=0;i<4;i++) basic(m,a,b);
  advance(m,3.3);
  assert(packets.some(row=>m.players.some(p=>p.id===row.to)),'no operator proc for '+id);
  assertNoTargets(f);
}
function nativeLotus(M){
  const {m,a,b,minion}=fixture(M);
  // Remove artificial units to exercise the full native tick without giving
  // placeholder hero bodies a native player simulation of their own.
  m.units=m.units.filter(u=>u===minion||!u.id.startsWith('check-'));
  grant(m,a,'P01');
  const shots=[];
  const original=m.emit.bind(m);
  m.emit=event=>{if(event.from===a.id)shots.push(event);return original(event);};
  function fire(u){
    const old=u.hp;
    a.cd=0;m.attack(a,u);
    for(let i=0;i<30&&u.hp>=old;i++)m.tick(.05);
    assert(u.hp<old,'native AA did not hit '+u.id);
    for(let i=0;i<34;i++)m.tick(.05);
  }
  fire(b);fire(minion);fire(b);fire(b);
  assert(shots.some(e=>e.kind==='projectile'&&e.to===minion.id),'original AA projectile art');
  assert(!shots.some(e=>e.kind==='projectileHit'&&e.to===minion.id));
  assert(!shots.some(e=>e.kind==='lotusReturn'),'target switch failed to reset lotus');
  fire(b);
  assert(shots.some(e=>e.kind==='lotusReturn'),'consecutive operator hits failed');
}
function active(M,id) {
  const f=fixture(M),{a,h,b,e,m,minion,packets,heals,others}=f;
  a.hp=a.maxHp*.5;h.hp=h.maxHp*.4;
  for(const u of others) u.hp=u.maxHp*.8;
  function physical(u){const before=u.hp;m.damage(h,u,100,false,false,0);const n=before-u.hp;u.hp=before;return n;}
  const beforeMinion=physical(minion),beforeHero=physical(b);
  grant(m,a,id);
  assert(m.intent(a.id,{type:'hexActive206',cardId:id,x:0,z:id==='S02'?1:4}));
  if(id==='S04'){
    const mirror=m.units.find(u=>u.hexMirror206&&u.owner===a.id);
    assert(mirror&&mirror.alive);advance(m,.3);
    assert(m.intent(a.id,{type:'hexActive206',cardId:id}));assert(!mirror.alive);
    return;
  }
  if(id==='S05'){
    advance(m,.35);
    assert.equal(physical(minion),beforeMinion);
    assert(physical(b)>beforeHero&&b.hexSlow206?.rate===.3);
  }
  advance(m,4.65);
  if(['S01','S03'].includes(id)) assert(packets.some(x=>x.to===b.id)&&packets.some(x=>x.to===e.id));
  else assert(heals.some(x=>x.to===a.id)&&heals.some(x=>x.to===h.id));
  assertNoTargets(f);
}
function knight(M) {
  const f=fixture(M),{m,a,b,e,minion,fakeHero}=f;
  grant(m,a,'UC12');
  const knight=m.units.find(u=>u.hexKnight206&&u.owner===a.id);
  assert(knight&&knight.alive,'spawn');
  a.target=minion.id;b.x=e.x=100;
  const before=[minion.hp,fakeHero.hp];
  advance(m,2);
  assert.equal(knight.target,null);
  assert.deepEqual([minion.hp,fakeHero.hp],before);
  a.x=12;a.z=0;const oldX=knight.x;advance(m,1);
  assert(knight.x>oldX,'follow owner');
  b.x=knight.x;b.z=knight.z+1;
  advance(m,2);
  assert(f.packets.some(row=>row.to===b.id),'knight never struck operator');
  assertNoTargets(f);
}
function summonAttributes(M){
  const {m,a,b}=fixture(M);
  const initial={hp:a.maxHp,ad:a.ad};
  grant(m,a,'UC04');
  m.damage(a,b,100000,false,true,null);
  assert(a.maxHp>initial.hp&&a.ad>initial.ad,'missing owner-only kill growth');
  grant(m,a,'UC12');
  grant(m,a,'S04');
  assert(m.intent(a.id,{type:'hexActive206',cardId:'S04',x:0,z:3}));
  const knight=m.units.find(u=>u.hexKnight206&&u.owner===a.id);
  const mirror=m.units.find(u=>u.hexMirror206&&u.owner===a.id);
  const close=(a,b)=>assert(Math.abs(a-b)<1e-5,JSON.stringify([a,b]));
  const rawHp=m.hexNativeAttribute208(a,'maxHp'),rawAd=m.hexNativeAttribute208(a,'ad');
  assert(rawHp<a.maxHp&&rawAd<a.ad);
  close(mirror.maxHp,rawHp*.15);
  close(knight.maxHp,1000+80*a.level+.3*rawHp);
  close(knight.ad,100+6*(a.level-1)+.25*rawAd);
  advance(m,.25);
  close(knight.maxHp,1000+80*a.level+.3*rawHp);
  close(knight.ad,100+6*(a.level-1)+.25*rawAd);
}
function rejection(M){
  const f=fixture(M),{m,a,b,e}=f;
  grant(m,a,'UC10');
  const victims=[b,e].filter(u=>u.hexCombat206?.rejection);
  assert.equal(victims.length,1,'random enemy operator');
  for(const non of f.others) assert.equal(m.hexApplyRejection206(a,non,'flesh_mutation'),false);
  assertNoTargets(f);
}
for(const [name,M] of Object.entries(engines)){
  assert.equal(typeof M.prototype.hexOperator208,'function','use assembled HEX-008 game');
  const rows=[];report.engines[name]=rows;
  const check=(label,run)=>{try{run();rows.push({label,pass:true});}catch(error){rows.push({label,pass:false,error:error.stack});process.exitCode=1;}};
  for(const id of projectileIds) check(id,()=>projectile(M,id));
  for(const id of ['S01','S02','S03','S04','S05']) check(id,()=>active(M,id));
  check('native-lotus-operator-minion-operator',()=>nativeLotus(M));
  check('knight-follow-and-selection',()=>knight(M));
  check('knight-and-mirror-native-scaling',()=>summonAttributes(M));
  check('rejection-roster-only',()=>rejection(M));
  console.log(name,rows.filter(x=>x.pass).length+'/'+rows.length,JSON.stringify(rows.filter(x=>!x.pass).map(x=>[x.label,x.error.split('\n').slice(0,3)])));
}
const reportDir=process.argv.find(a=>a.startsWith('--report-dir='))?.slice(13)||'reports/hex008';
const out=path.join(root,reportDir,'combat.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
