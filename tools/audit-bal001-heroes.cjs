'use strict';

// Exercise the actual two candidate engines, without injecting rules into either.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const receipt = require('../docs/releases/MAP-ART-001-b4-source.json');
const game = path.resolve(root, receipt.game);
const read = name => fs.readFileSync(path.join(game, name));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const rawConfig = read('lan-config.json');
const rawServer = read('lan-core.cjs');
const runtime = read('assets/' + receipt.runtime);
assert.equal(sha(rawConfig), receipt.configSHA256);
assert.equal(sha(rawServer), receipt.coreSHA256);
assert.equal(sha(runtime), receipt.runtimeSHA256);
const config = JSON.parse(rawConfig);
const eligible = Object.keys(config.heroes).filter(id => {
  const hero = config.heroes[id];
  return hero.implemented !== false && !hero.previewOnly && !hero.disabled;
});
const body = runtime.toString('utf8');
const {bodyStart, bodyEnd} = browserCoreRange(body);
const embedded = {exports: {}};
new Function('module', 'exports', 'require', body.slice(bodyStart, bodyEnd))(embedded, embedded.exports, require);
const engines = {server: require(path.join(game, 'lan-core.cjs')), embedded: embedded.exports};
const fields = ['maxHp', 'maxMp', 'ad', 'ap', 'armor', 'mr', 'as', 'atkCd', 'speed', 'range', 'haste', 'critChance', 'critDamage'];
const sample = p => Object.fromEntries(fields.map(field => [field, p[field]]));
const purchase = [['arena_1036','ad'], ['arena_1028','maxHp'], ['arena_1042','as'], ['arena_1018','critChance'], ['arena_1026','ap'], ['arena_1029','armor']];
const step = (m, ticks) => { for (let n = 0; n < ticks; n++) m.tick(.05); };
function fixture(Core, id) {
  const m = new Core.Match(config, [
    {id:'p', hero:id, team:'A', bot:false, theresisTrialUnlocked:id==='theresis'}, {id:'e', hero:'chen', team:'E', bot:false}
  ], {fillAI:false});
  return {m, p:m.players.find(u=>u.id==='p'), e:m.players.find(u=>u.id==='e')};
}
function meetAtMid(m,p,e) {
  m.wave = 1e9;
  step(m, 121);
  p.x = 0; p.z = 0; e.x = 0; e.z = 1;
}
function progression(Core, id) {
  const {m,p} = fixture(Core, id);
  assert.equal(p.hero, id);
  m.tick(.05); // The first simulation tick registers nearby allied auras.
  const anomalies = [];
  const check = (condition,what,details) => { if (!condition) anomalies.push({level:p.level,what,details}); };
  const levelSummary = [];
  const loadouts = [];
  const startRanks = [...p.skillLv, p.passiveLv];
  check(startRanks.every(n=>n===0) && p.points===1,'initial allocation',{startRanks,points:p.points});
  for (let level=1; level<=18; level++) {
    if (level>1) {
      p.xp += 280 + 100 * (level-2);
      m.levelUp(p);
    }
    for (const i of [2,0,1,3]) if (p.points) m.intent(p.id,{type:'learn',i});
    const ranks = [...p.skillLv,p.passiveLv];
    check(p.level===level && ranks.reduce((a,b)=>a+b,0)+p.points===level,'progression accounting', {ranks,points:p.points});
    check(ranks[2] <= [6,11,16].filter(n=>n<=level).length && [0,1,3].every(i=> ranks[i]<=5),'rank bounds',ranks);
    const initial = sample(p);
    check(fields.every(k=>Number.isFinite(initial[k])) && ['maxHp','maxMp','ad','as','atkCd','speed','range'].every(k=>initial[k]>0),'invalid combat stat',initial);
    const health = p.hp;
    for (let n=0; n<4; n++) m.stats(p);
    check(fields.every(k=>initial[k]===p[k]) && health===p.hp,'stat drift on repeat',{before:initial,after:sample(p),health,afterHP:p.hp});
    check(0<=p.hp && p.hp<=p.maxHp && 0<=p.mp && p.mp<=p.maxMp,'resource bounds',{hp:p.hp,maxHp:p.maxHp,mp:p.mp,maxMp:p.maxMp});
    p.hp = p.maxHp / 2;
    const beforeHeal = p.hp;
    const restored = m.heal(p,p.maxHp*3,p,'ability');
    check(Number.isFinite(restored) && Math.abs(p.hp-beforeHeal-restored)<1e-6 && p.hp<=p.maxHp,'overheal accounting',{restored,hp:p.hp,beforeHeal,maxHp:p.maxHp});
    m.stats(p); // Account for legitimate buffs granted by healing before testing shop deltas.
    if ([1,9,18].includes(level)) {
      p.gold += 10000;
      const before = sample(p);
      const items = [];
      for (const [item,stat] of purchase) {
        const previous = p[stat];
        const ok = m.intent(p.id,{type:'buy',id:item});
        items.push({item,stat,ok,before:previous,after:p[stat]});
        check(ok===true && p.items.includes(item),'buy item',{item,items:p.items.slice()});
        check(p[stat]>previous,'item has no direct listed stat gain',{item,stat,previous,after:p[stat]});
      }
      const bought = sample(p);
      for (let n=0;n<4;n++) m.stats(p);
      check(fields.every(k=>bought[k]===p[k]),'equipped repeated stat drift',{bought,after:sample(p)});
      for (const [item] of purchase.slice().reverse()) {
        check(m.intent(p.id,{type:'sell',id:item})===true,'sell item',item);
      }
      check(fields.every(k=>before[k]===p[k]) && p.items.length===0,'unequip does not restore previous stats',{before,after:sample(p),items:p.items.slice()});
      loadouts.push({level,items});
    }
    levelSummary.push([p.level,...ranks,...fields.map(k=>p[k])]);
  }
  p.xp += 100000;
  m.levelUp(p);
  check(p.level===18 && p.xp===0 && [...p.skillLv,p.passiveLv].join(',')==='5,5,3,5','level cap',{level:p.level,xp:p.xp,skills:p.skillLv,passive:p.passiveLv});
  return {startRanks,levelSummary,loadouts,anomalies};
}
function basic(Core,id) {
  const {m,p,e} = fixture(Core,id);
  meetAtMid(m,p,e);
  const hp = e.hp;
  const issued = m.intent(p.id,{type:'attack',target199:e.id,p:{x:e.x,z:e.z}});
  step(m,40);
  const hits = m.events.filter(event=>event.type==='hit' && event.from===p.id && event.to===e.id).map(event=>event.n);
  return {issued,enemyHPBefore:hp,enemyHPAfter:e.hp,hits,finite:hits.every(Number.isFinite)};
}
function deadRank(Core) {
  const {m,p,e} = fixture(Core,'chen');
  meetAtMid(m,p,e);
  for(let n=0;p.alive&&n<900;n++) {
    if(n%12===0) m.intent(e.id,{type:'attack',target199:p.id,p:{x:p.x,z:p.z}});
    m.tick(.05);
  }
  assert.equal(p.alive,false,'enemy basic attacks should defeat the idle fixture');
  const afterDeath = {alive:p.alive,hp:p.hp,respawn:p.respawn};
  const accepted = m.intent(p.id,{type:'learn',i:3});
  step(m,20);
  const unit = m.snapshot('A').units.find(u=>u.id===p.id);
  const attackWhileDead = m.intent(p.id,{type:'attack',target199:e.id,p:{x:e.x,z:e.z}});
  return {afterDeath,accepted,passiveRank:p.passiveLv,secondsLater:1,authoritative:{alive:unit.alive,hp:unit.hp,maxHp:unit.maxHp},respawn:p.respawn,attackWhileDead};
}
function skillTrial(Core,id,slot) {
  const {m,p,e}=fixture(Core,id);
  meetAtMid(m,p,e);
  for(let level=1;level<=18;level++) {
    if(level>1) {p.xp+=280+100*(level-2);m.levelUp(p);}
    for(const i of [2,0,1,3]) if(p.points) m.intent(p.id,{type:'learn',i});
  }
  const mpBefore=p.mp;
  const issued=m.intent(p.id,{type:'skill',i:slot,p:{x:e.x,z:e.z},target:e.id});
  const atCast={mp:p.mp,cooldown:p.skillCd[slot]};
  let finite=true;
  for(let i=0;i<65;i++) {
    m.tick(.05);
    for (const u of [p,e]) finite &&= [u.hp,u.mp,...fields.map(k=>u[k]),...u.skillCd].every(Number.isFinite);
  }
  return {slot,issued,mpBefore,atCast,finite};
}
function learnAtSix(m,p) {
  for(let j=2;j<=6;j++) { p.xp+=280+100*(j-2); m.levelUp(p); }
  for(const i of [2,0,1]) assert.equal(m.intent(p.id,{type:'learn',i}),true);
}
function jianMultiHit(Core) {
  const {m,p,e}=fixture(Core,'jian');
  meetAtMid(m,p,e);
  learnAtSix(m,p);
  const slots = [];
  for(const i of [1,2]) {
    p.x=0; p.z=0; e.x=0; e.z=1;
    const prior=m.eventSeq;
    const issued=m.intent(p.id,{type:'skill',i,p:{x:0,z:2}});
    step(m,14);
    const hits=m.events.filter(x=>x.id>prior&&x.type==='hit'&&x.to===e.id&&x.from===p.id&&x.slot===i).map(x=>x.n);
    slots.push({i,issued,hits,repeated20Percent:hits.length===3 && hits.slice(1).every(n=>Math.abs(n-hits[0]*.2)<=1.1)});
  }
  return slots;
}
function adjacentTargets(Core,id,spacing) {
  const m=new Core.Match(config,[{id:'p',hero:id,team:'A'},{id:'e',hero:'chen',team:'E'},{id:'next',hero:'typhon',team:'E'}],{fillAI:false});
  const [p,e,next]=m.players;
  meetAtMid(m,p,e);
  next.x=spacing; next.z=e.z;
  const before=[e.hp,next.hp];
  const issued=m.intent(p.id,{type:'attack',target199:e.id,p:{x:e.x,z:e.z}});
  step(m,20);
  const first=m.events.find(v=>v.type==='hit'&&v.from===p.id&&v.to===e.id);
  const attack=m.events.find(v=>v.type==='attack'&&v.from===p.id&&v.to===e.id);
  const windup=m.events.find(v=>v.type==='attackWindup188'&&v.from===p.id&&v.to===e.id);
  return {issued,spacing,damage:[before[0]-e.hp,before[1]-next.hp],hits:m.events.filter(v=>v.type==='hit'&&v.from===p.id&&v.attack188Id===first?.attack188Id).map(v=>[v.to,v.n]),windup:windup?.windup188,recovery:attack?.attackDuration153,hitTime:first?.time};
}
function talulahLife(Core,stack) {
  const m=new Core.Match(config,[{id:'p',hero:'talulah',team:'A'},{id:'ally',hero:'chen',team:'A',summons:['flash','heal']},{id:'e',hero:'chen',team:'E'}],{fillAI:false});
  const [p,ally,e]=m.players;
  meetAtMid(m,p,e);
  ally.x=0; ally.z=2; e.z=3;
  learnAtSix(m,p);
  const health=()=>({hp:p.hp,maxHp:p.maxHp,stacks:p.talulah202.permanent});
  const before=health();
  const cast=i=>m.intent(p.id,{type:'skill',i,p:{x:e.x,z:e.z}});
  assert.equal(m.intent(p.id,{type:'talulahExtra',target:ally.id}),true);
  step(m,8);
  assert.equal(cast(0),true);
  assert.equal(cast(1),true);
  const qAttackIds=new Set();
  const fightEvents=new Map();
  function collectQ(){
    for(const v of m.events) {
      if(v.from===p.id&&v.phase==='qHit') qAttackIds.add(v.attack188Id);
      if((v.from===p.id||v.from===e.id)&&(v.type==='hit'||v.phase==='detonate'||v.phase==='mark'||v.phase==='qHit')) {
        fightEvents.set(v.id,[Number(v.time.toFixed(2)),v.from,v.to??null,v.type,v.phase??null,v.n??null,v.attack188Id??null]);
      }
    }
  }
  if(stack) {
    for(const [u,v] of [[e,p],[p,e]]) assert.equal(m.intent(u.id,{type:'attack',target199:v.id,p:{x:v.x,z:v.z}}),true);
    for(let n=0;n<78&&!p.talulah202.permanent;n++){m.tick(.05);collectQ();}
  }
  const afterMarks=health();
  const allyHeal = m.intent(ally.id,{type:'summon',i:1,p:{x:p.x,z:p.z}});
  const afterAllyHeal=health();
  const events=m.eventSeq;
  const wRelease=cast(1);
  const afterRelease=health();
  const incomingAtRelease=m.events.filter(ev=>ev.id>events&&ev.type==='hit'&&ev.to===p.id);
  const ordinaryHeal=m.heal(p,p.maxHp,p,'ability');
  const afterOrdinaryHeal=health();
  // Move the two teams out of reach after combat to isolate subsequent ticks from enemy damage.
  e.x=50; e.z=50;
  const tickEvents=m.eventSeq;
  const samples=[];
  for(let n=1;n<=20;n++) {
    m.tick(.05);
    samples.push(health().hp);
  }
  return {before,afterMarks,allyHeal,afterAllyHeal,wRelease,afterRelease,incomingAtRelease,ordinaryHeal,afterOrdinaryHeal,idleOneSecond:samples,incomingDuringIdle:m.events.filter(ev=>ev.id>tickEvents&&ev.type==='hit'&&ev.to===p.id),qLandingCount:qAttackIds.size,fightEvents:[...fightEvents.values()]};
}
const seeded = fn => {
  const old = Math.random;
  let n = 1345;
  Math.random = () => ((n = (Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  try { return fn(); } finally { Math.random=old; }
};
const report = {source:{game:receipt.game,runtime:receipt.runtimeSHA256,server:receipt.coreSHA256,config:receipt.configSHA256},levelColumns:['level','skill1','skill2','ultimate','passive',...fields],eligible,excluded:Object.keys(config.heroes).filter(k=>!eligible.includes(k)),engines:{}};
for (const [name,Core] of Object.entries(engines)) {
  const heroes = {};
  for (const id of eligible) {
    heroes[id] = {progression:seeded(()=>progression(Core,id)),basic:seeded(()=>basic(Core,id)),skills:[0,1,2].map(i=>seeded(()=>skillTrial(Core,id,i)))};
  }
  const adjacent={};
  for(const id of ['gladiia','nearl2','ulpian','saria','ascln','hsguma','surtr','zuole','mlynar','ines','bagpipe','chen','swire2','mudrock','talulah','typhon']) {
    adjacent[id]={near:seeded(()=>adjacentTargets(Core,id,1)),far:seeded(()=>adjacentTargets(Core,id,4))};
  }
  report.engines[name]={heroes,adjacent,deadRank:seeded(()=>deadRank(Core)),jian:seeded(()=>jianMultiHit(Core)),talulah:{control:seeded(()=>talulahLife(Core,false)),oneStack:seeded(()=>talulahLife(Core,true))}};
}
report.differences = eligible.filter(id=> !require('node:util').isDeepStrictEqual(report.engines.server.heroes[id],report.engines.embedded.heroes[id]));
report.specialDifferences = ['deadRank','jian','adjacent','talulah'].filter(k=>!require('node:util').isDeepStrictEqual(report.engines.server[k],report.engines.embedded[k]));
const output = path.join(root,'reports/bal001');
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'hero-numeric-audit.json'),JSON.stringify(report)+'\n');
console.log(JSON.stringify({tested:eligible.length,differences:report.differences,anomalies:Object.fromEntries(eligible.filter(k=>report.engines.server.heroes[k].progression.anomalies.length).map(k=>[k,report.engines.server.heroes[k].progression.anomalies.slice(0,2)])),noDirectHits:eligible.filter(k=>!report.engines.server.heroes[k].basic.hits.length),deadRank:report.engines.server.deadRank}));
