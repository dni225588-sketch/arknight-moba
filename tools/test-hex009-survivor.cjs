'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname,'..');
const arg = (name) => process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3);
assert(arg('game'),'Specify --game=<assembled candidate>');
const game = path.resolve(root,arg('game'));
const read = name=>fs.readFileSync(path.join(game,name));
const sha = bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const runtimeName = read('moba_single.html').toString().match(/data-runtime-05="([^"]+)"/)?.[1];
assert(runtimeName,'runtime referenced by actual entry');
const runtime = read(runtimeName);
const core = read('lan-core.cjs');
const configBytes = read('lan-config.json');
const config = JSON.parse(configBytes);
const text = runtime.toString();
const range = browserCoreRange(text);
const body = text.slice(range.bodyStart,range.bodyEnd);
const browser = new Module(path.join(game,'hex009-survivor-embedded.cjs'));
browser.filename=browser.id;
browser.paths=Module._nodeModulePaths(game);
browser._compile(body,browser.filename);
const engines={server:require(path.join(game,'lan-core.cjs')).Match,embedded:browser.exports.Match};
const id='UC04';
const seats=[
  {id:'holder',team:'A',hero:'exusiai'}, {id:'ally',team:'A',hero:'chen'},
  {id:'enemy',team:'E',hero:'dusk'}, {id:'other',team:'E',hero:'chen'}
];
const near=(value,expected)=>assert(Math.abs(value-expected)<1e-6,value+' != '+expected);
function fixture(M,withCard=true,mode='hex') {
  const m=new M(config,seats,{fillAI:false,mode,seed:'survivor-b2'});
  m.t=30;m.wave=1e9;
  for(const [i,p] of m.players.entries())Object.assign(p,{x:i,z:0,bot:false,connected:true});
  const [p,ally,enemy,other]=m.players;
  if(withCard)assert(m.hexGrant206(p,id));
  return {m,p,ally,enemy,other};
}
const stacks=p=>p.hex206?.stacks?.UC04||0;
function spawn(m,kind,team,extra={}) {
  const unit=m.add({id:'test-'+kind+'-'+m.units.length,team,kind,x:1,z:.5,maxHp:700,hp:700,ad:20,
    armor:0,mr:0,speed:0,range:2,items:[],buffs:{},home:{x:1,z:.5},...extra});
  // Camps normally wait for a map spawn timer. Begin each kill fixture alive.
  unit.alive=true;unit.hp=unit.maxHp;
  return unit;
}
function kill(m,source,target) {
  assert(target.alive,'target starts alive: '+target.id);
  m.damage(source,target,target.hp+99999,false,true,null);
  assert(!target.alive,'expected native lethal damage on '+target.id);
}
function dropLog(m){return m.events.filter(e=>e.kind==='growth'&&e.cardId===id);}
function ordinaryFarm(M) {
  const {m,p}=fixture(M);
  for(const card of ['A01','A05'])assert(m.hexGrant206(p,card));
  const gold=p.gold;
  for(const kind of ['minion','camp','crab','minion','camp','minion']) {
    kill(m,p,spawn(m,kind,kind==='minion'?'E':'N'));
    assert.equal(stacks(p),0,kind+' awarded survivor growth');
  }
  assert.equal(p.hex206.stacks.A01,1,'6 normal last hits still trigger A01');
  assert(m.units.some(u=>u.hexSection206&&u.owner===p.id),'4 normal last hits still trigger A05');
  assert(p.gold>gold,'normal bounty lost');
  for(const kind of ['summon','hexKnight206','hexMirror206','construct','tower']) {
    kill(m,p,spawn(m,kind,'E',{owner:m.players[2].id,lane:'test-lane'}));
    assert.equal(stacks(p),0,kind+' awarded survivor growth');
  }
  const decoy=spawn(m,'hero','E',{hero:'chen',owner:m.players[2].id,noBounty149f:true});
  kill(m,p,decoy);
  assert.equal(stacks(p),0,'unregistered hero-kind decoy');
  assert.equal(dropLog(m).length,0);
  return {survivor:0,vision:p.hex206.stacks.A01,sectionSummoned:true};
}
function baseDeath(M) {
  const {m,p}=fixture(M);
  for(const u of m.units)if(u.team==='E'&&u.kind==='tower'){u.alive=false;u.hp=0;}
  const base=m.units.find(u=>u.team==='E' && u.kind==='base');
  assert(base);
  kill(m,p,base);
  assert.equal(stacks(p),0,'destroying the enemy nexus awarded survivor growth');
}
function respawn(M) {
  const {m,p,enemy,other}=fixture(M);
  kill(m,p,enemy);
  kill(m,other,p);
  assert.equal(stacks(p),1,'death erased the permanent stack');
  for(let tick=0;tick<900 && !p.alive;tick++)m.tick(.05);
  assert(p.alive,'native respawn timer');
  assert.equal(stacks(p),1,'respawn erased the permanent stack');
  return stacks(p);
}
function direct(M,withCard) {
  const {m,p,enemy,other}=fixture(M,withCard);
  const basis={hp:p.maxHp,ad:p.ad};
  kill(m,p,enemy);
  assert.equal(enemy.deathCredit170.killer,p.id);
  m.damage(p,enemy,1,false,true);
  assert.equal(stacks(p),withCard?1:0,'duplicate settlement on dead target');
  kill(m,p,other);
  assert.equal(stacks(p),withCard?2:0);
  return {basis,hp:p.maxHp,ad:p.ad,kills:p.kills,level:p.level,receipts:dropLog(m).length};
}
function purchaseBasis(M,withCard) {
  const {m,p,enemy}=fixture(M,false);
  const shop=config.map.fountains28.find(point=>point.team===p.team);
  Object.assign(p,{gold:4000,x:shop.x,z:shop.z});
  const items=['arena_1028','arena_1036'];
  for(const item of items)assert(m.intent(p.id,{type:'buy',id:item}));
  const basis={hp:p.maxHp,ad:p.ad};
  if(withCard)assert(m.hexGrant206(p,id));
  for(const item of items)assert(m.intent(p.id,{type:'sell',id:item}));
  assert(p.maxHp<basis.hp && p.ad<basis.ad);
  p.x=0;p.z=0;
  kill(m,p,enemy);
  return {basis,hp:p.maxHp,ad:p.ad};
}
function attribution(M) {
  const out={};
  const run=(name,act,expected,credited)=>{
    const f=fixture(M);
    act(f);
    assert.equal(stacks(f.p),expected,name+' reward');
    assert.equal(dropLog(f.m).length,expected,name+' number of rewards');
    if(credited!==undefined)assert.equal(f.enemy.deathCredit170.killer,credited,name+' scoreboard');
    out[name]=expected;
  };
  run('holder assisted ally kill',({m,p,ally,enemy})=>{
    m.damage(p,enemy,11,true,true);kill(m,ally,enemy);
  },0,'ally');
  run('own summon kills enemy operator',({m,p,enemy})=>{
    kill(m,spawn(m,'summon','A',{owner:p.id}),enemy);
  },1,'holder');
  run('allied summon kills enemy operator',({m,ally,enemy})=>{
    kill(m,spawn(m,'summon','A',{owner:ally.id}),enemy);
  },0,'ally');
  run('environment finishes credited holder kill',({m,p,enemy})=>{
    m.damage(p,enemy,11,false,true);kill(m,spawn(m,'tower','A'),enemy);
  },1,'holder');
  run('execution after kill-credit window expires',({m,p,enemy})=>{
    m.damage(p,enemy,11,false,true);m.t+=16;kill(m,spawn(m,'tower','A'),enemy);
  },0,null);
  run('uncredited minion kill',({m,enemy})=>{
    kill(m,spawn(m,'minion','A'),enemy);
  },0,null);
  run('friendly fire',({m,p,ally})=>{
    const before=ally.hp;m.damage(p,ally,99999,false,true);assert.equal(ally.hp,before);
  },0);
  run('enemy defeats holder ally',({m,ally,enemy})=>{kill(m,enemy,ally);},0);
  return out;
}
const report={task:'HEX-009-UC04',source:{game:arg('game'),coreSHA256:sha(core),embeddedSHA256:sha(body),configSHA256:sha(configBytes)},runtimeSHA256:sha(runtime),engines:{}};
for(const [engine,M] of Object.entries(engines)) {
  const farm=ordinaryFarm(M),base=direct(M,false),armed=direct(M,true);
  assert.equal(armed.level,base.level);
  assert.equal(armed.kills,base.kills);
  assert.equal(armed.kills,2);
  assert.equal(armed.receipts,2);
  near(armed.hp-base.hp,armed.basis.hp*.4);
  near(armed.ad-base.ad,armed.basis.ad*.4);
  const mode=fixture(M,false,'standard');
  assert(!mode.m.hexGrant206(mode.p,id));kill(mode.m,mode.p,mode.enemy);assert.equal(stacks(mode.p),0);
  baseDeath(M);
  const unarmedAfterSale=purchaseBasis(M,false),armedAfterSale=purchaseBasis(M,true);
  near(armedAfterSale.hp-unarmedAfterSale.hp,.2*armedAfterSale.basis.hp);
  near(armedAfterSale.ad-unarmedAfterSale.ad,.2*armedAfterSale.basis.ad);
  report.engines[engine]={farm,enemyNexusGrowth:0,stacksAfterRespawn:respawn(M),twoKills:{base,armed},
    purchaseBasisAfterSale:{control:unarmedAfterSale,armed:armedAfterSale},attribution:attribution(M),standardGrowth:0};
}
report.passed=true;
const out=path.resolve(root,arg('out')||'reports/hex009/survivor.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log('HEX-009 UC04 dual-engine rules passed:',out);
