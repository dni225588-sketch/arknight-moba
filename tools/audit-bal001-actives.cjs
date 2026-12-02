'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const metaPath = 'docs/releases/MAP-ART-001-b4-source.json';
const meta = JSON.parse(fs.readFileSync(path.join(root, metaPath)));
const game = path.resolve(root, meta.game);
const read = name => fs.readFileSync(path.join(game, name));
const hash = buf => crypto.createHash('sha256').update(buf).digest('hex');
const runtime = read(path.join('assets', meta.runtime));
const core = read('lan-core.cjs');
const config = read('lan-config.json');
for (const [input, expected] of [[runtime, meta.runtimeSHA256], [core, meta.coreSHA256], [config, meta.configSHA256]]) assert.equal(hash(input), expected);
const js = runtime.toString();
const {bodyStart, bodyEnd} = browserCoreRange(js);
const embedded = new Module(path.join(game, 'bal001-embedded-check.cjs'));
embedded.filename = embedded.id;
embedded.paths = Module._nodeModulePaths(game);
embedded._compile(js.slice(bodyStart, bodyEnd), embedded.filename);
const cards = require('../art-source/hex007/live-cards.json').cards.filter(c => ['projectile', 'active'].includes(c.category));
const simpleMap = JSON.parse(config);
simpleMap.solids = [];
for (const key of ['camps', 'crabs', 'towersA', 'towersE']) simpleMap.map[key] = [];
const round = n => Math.round(n * 1e5) / 1e5;
function fixture(Match, secondBounceTarget = false) {
  const players = [
    {id:'a',team:'A',hero:'typhon'}, {id:'h',team:'A',hero:'saria'},
    {id:'b',team:'E',hero:'zuole'}, {id:'e',team:'E',hero:'exusiai'}
  ];
  if (secondBounceTarget) players.push({id:'e2',team:'E',hero:'saria'});
  const m = new Match(structuredClone(simpleMap), players, {fillAI:false, mode:'hex', seed:'bal001-projectiles'});
  m.t = 6;
  m.visible = () => true;
  m.clearLine23 = () => true;
  m.nav.walkClear24 = () => true;
  const [a,h,b,e] = m.players;
  for (const [i,p] of m.players.entries()) {
    p.x = [0,1,0,1,3][i]; p.z = [0,0,4,4,5][i]; p.mp = p.maxMp;
    p.hp = p.maxHp * (p.team === 'A' ? .55 : 1); p.bot = false;
    p.connected = true; p.input = {x:0,z:0};
  }
  const packets = [], heals = [], shots = [], rawDamage = m.damage.bind(m), rawHeal = m.heal.bind(m), emit = m.emit.bind(m);
  m.damage = function(source, target, amount, magic, ...args) {
    const before = target.hp, derived = m.hexDepth206 > 0, result = rawDamage(source,target,amount,magic,...args);
    if (derived && source === a) packets.push({target:target.id, at:round(m.t), raw:round(amount), magic:!!magic, dealt:round(before-target.hp)});
    return result;
  };
  m.heal = function(target,amount,source,...args) {
    const before = target.hp, derived = m.hexDepth206 > 0, result = rawHeal(target,amount,source,...args);
    if (derived && source === a) heals.push({target:target.id,at:round(m.t),raw:round(amount),restored:round(target.hp-before)});
    return result;
  };
  m.emit = function(event) {
    if(event.type === 'hex206' && event.from === a.id && ['projectileHit','lotusReturn','waterWarning','waterCannon'].includes(event.kind)) {
      shots.push({kind:event.kind,card:event.cardId,target:event.to,at:round(m.t)});
    }
    return emit(event);
  };
  return {m,a,h,b,e,packets,heals,shots};
}
function choose({m,a}, id) {
  assert(m.hexEligible206(a,cards.find(c=>c.id===id)), id+' eligible');
  for (let i=0;i<4000;i++) {
    const o = m.hexOffer206(a);
    assert(o);
    if (o.cards.includes(id)) {
      assert(m.intent(a.id,{type:'hexSelect206',cardId:id,round:o.round,token:o.token}), id+' selection');
      return;
    }
    a.hex206.offer = null;
  }
  throw Error('Could not draw '+id);
}
function advance(m, n) {
  for (let i=0;i<Math.round(n/.05);i++) m.tick(.05);
}
function shoot(f,u) {
  const {m,a,shots} = f;
  if (shots.some(s=>s.kind==='projectileHit')) advance(m,1.7);
  const before = shots.filter(s=>s.kind==='projectileHit').length;
  a.cd = 0;
  m.attack(a,u);
  for (let i=0;i<28 && shots.filter(s=>s.kind==='projectileHit').length===before;i++) m.tick(.05);
  assert(shots.filter(s=>s.kind==='projectileHit').length>before,'ordinary attack registered at '+u.id);
  advance(m,.1);
}
const thresholds = {P01:3,P02:1,P03:3,P04:4,P05:4,P06:3,P07:3,P08:3,EP01:3,EP02:1,EP03:4,EP04:1,EP05:3,EP06:3};
function projectile(M,c) {
  const f=fixture(M,c.id==='P03'), {m,a,b,e,packets,heals} = f;
  choose(f,c.id);
  const id=c.id, ad=a.ad, ap=a.ap||0;
  const base=m.base149k(a);
  const bonus=Math.max(0,ad-base.ad-(base.adPer||0)*(a.level-1));
  for (let i=0;i<thresholds[id];i++) shoot(f,b);
  const state = {acid:b.hexAcid206?.stacks,slow:b.hexSlow206?.rate};
  advance(m, id==='EP02' ? 3.1 : 1.6);
  const firstTarget=id==='P03'?e.id:b.id;
  const expected={
    P01:[60+.4*ad,1,true], P02:[8+.05*ad,1,true], P03:[.28*ad,1,false],
    P04:[10+.08*ad,3,true],P05:[25+.3*bonus,1,false],P06:[25+.25*ad,1,false],
    P07:[30+.15*ap,1,true],P08:[30+.15*ap,1,true],EP01:[40+.3*ap,1,true],
    EP02:[8+.03*ad,3,true],EP03:[80+.5*ap,1,false],EP04:[6+.04*ad,1,false],
    EP05:[20+.2*ad,1,false],EP06:[8+.05*ad,2,true]
  }[id];
  const actual=packets.filter(d=>d.target===firstTarget);
  const checks={mainPackets:actual.length===expected[1]&&actual.every(d=>Math.abs(d.raw-expected[0])<.001&&d.magic===expected[2]&&d.dealt>0)};
  if(id==='P01') checks.shield=(a.shield||0)>0;
  if(id==='P02') checks.acid=state.acid===1;
  if(id==='P03') checks.secondBounce=packets.some(p=>p.target==='e2'&&!p.magic&&Math.abs(p.raw-.18*ad)<.001&&p.dealt>0);
  if(id==='P06') checks.slow=state.slow===.2;
  if(id==='P07') checks.bounce=packets.some(p=>p.target===e.id&&p.magic&&Math.abs(p.raw-(15+.075*ap))<.001);
  if(id==='P08') checks.selfHeal=heals.some(h=>h.target===a.id&&h.restored>0&&Math.abs(h.raw-(20+.01*a.maxHp))<.001);
  if(['EP03','EP05','EP06','P04'].includes(id)) checks.area=packets.some(p=>p.target===e.id&&p.dealt>0);
  return {checks,expected,actual:packets,heals,state,shield:a.shield||0};
}
function active(M,c) {
  const f=fixture(M), {m,a,h,b,packets,heals} = f, id=c.id;
  choose(f,id);
  function damageSample(magic,trueDamage) {
    b.hp=b.maxHp;
    m.damage(h,b,100,magic,trueDamage,0);
    const dealt=b.maxHp-b.hp;
    b.hp=b.maxHp;
    return dealt;
  }
  const damageTypes=[[false,false],[true,false],[false,true]];
  const baseline=id==='S05'?damageTypes.map(args=>damageSample(...args)):null;
  const start=m.t, oldMp=a.mp, base=m.base149k(a);
  assert(m.intent(a.id,{type:'hexActive206',cardId:id,x:0,z:id==='S02'?1:4}));
  const cost=oldMp-a.mp, cd=round(a.hexCombat206.cooldowns[id]-start);
  const wanted={S01:[30,30.2],S02:[50,55],S03:[60,70],S04:[50,65],S05:[100,100]}[id];
  const checks={resource:cost===wanted[0]&&cd===wanted[1]};
  if(id==='S04'){
    const mir=m.units.find(u=>u.hexMirror206);checks.mirror=!!mir&&Math.abs(mir.maxHp-.15*a.maxHp)<.001;
    advance(m,.3);checks.swap=!!m.intent(a.id,{type:'hexActive206',cardId:id})&&Math.abs(a.z-4)<.01&&!mir.alive;
  }else if(id==='S01'||id==='S03'){
    const delay=id==='S01'?.2:.45;
    advance(m,delay-.05);checks.telegraph=packets.length===0;
    advance(m,.1);
    const raw=id==='S01'?45+.25*a.ad:70+.4*Math.max(0,a.ad-base.ad-(base.adPer||0)*(a.level-1));
    checks.hit=packets.some(d=>d.target===b.id&&d.dealt>0&&!d.magic&&Math.abs(d.raw-raw)<.001);
    if(id==='S03')checks.stun=b.stun>0&&b.stun<=.6;
    advance(m,.3);if(id==='S01') checks.push=b.z>6.4;
  }else if(id==='S05'){
    advance(m,.35);
    const amplified=damageTypes.map(args=>damageSample(...args));
    checks.damageAmplification=amplified.every((v,i)=>Math.abs(v-baseline[i]*(i<2?1.08:1))<=1);
    checks.slow=b.hexSlow206?.rate===.3;
    checks.movementLocked=m.intent(a.id,{type:'move',x:1,z:0})===false;
    advance(m,3.75);checks.fourPulses=heals.filter(h=>h.target===a.id&&h.restored>0).length===4;
  }else{
    advance(m,4.6);checks.fourPulses=heals.filter(h=>h.target===a.id&&h.restored>0).length===4;
  }
  return {checks,cost,cd,actual:packets,heals};
}
function judgments(boundary) {
  return {
    lotusResetsOnPrimaryChange:boundary.lotusTargetSwitch.observedEarlyReturn===false,
    cannonRespectsWarningRange:boundary.cannonForward.hit===false&&boundary.cannonBackward.hit===true,
    projectileRetainsCooldown:boundary.projectileUpgrade.actualTicks===0&&boundary.projectileUpgrade.ticksAfterCooldown===3,
    activeRetainsCooldown:boundary.droneToWolf.newCastAccepted===false&&boundary.mirrorToFox.newCastAccepted===false,
    oldGroundFieldsClear:boundary.projectileUpgrade.oldFieldActive===false&&boundary.projectileUpgrade.oldFieldTicksAfterSwitch===0&&boundary.droneToWolf.fieldAfter?.length===0&&boundary.droneToWolf.oldDroneHealCount===0,
    oldMirrorClears:boundary.mirrorToFox.afterMirror===false
  };
}
function switchedTarget(M){
  const f=fixture(M), {m,a,b,shots}=f;choose(f,'P01');
  const minion=m.add({id:'audit-minion',kind:'minion',team:'E',x:0,z:4,maxHp:3000,hp:3000,ad:0,armor:0,mr:0,range:0,items:[],buffs:{},cd:10});
  for(const target of [b,minion,b,b]) shoot(f,target);
  return {observedEarlyReturn:shots.some(s=>s.kind==='lotusReturn'), shots};
}
function movingCannon(M,direction,enemyDistance){
  const f=fixture(M),{m,a,b,packets}=f;choose(f,'S01');b.z=enemyDistance;
  assert(m.intent(a.id,{type:'hexActive206',cardId:'S01',x:0,z:6}));
  m.intent(a.id,{type:'move',x:0,z:direction});
  advance(m,.25);
  return {castOrigin:0,casterAfterWindup:round(a.z),enemyAtCast:enemyDistance,hit:packets.some(p=>p.target===b.id)};
}
function projectileUpgrade(M) {
  const f=fixture(M), {m,a,b,shots,packets}=f;
  choose(f,'P04');
  m.t=180;
  for(let i=0;i<4;i++) shoot(f,b);
  const oldCooldown=a.hexCombat206.procReadyAt;
  choose(f,'EP02');
  const oldFieldActive=m.hexCombatWorld206.fields.some(effect=>effect.cardId==='P04');
  const switchTime=m.t;
  shoot(f,b);
  const hit=shots.filter(s=>s.kind==='projectileHit'&&s.card==='EP02').at(-1);
  const scheduledDots=m.hexCombatWorld206.jobs.filter(j=>j.kind==='curseDot').length;
  advance(m,3.2);
  const actualTicks=packets.filter(p=>p.target===b.id&&Math.abs(p.raw-(8+.03*a.ad))<.001).length;
  const oldFieldTicksAfterSwitch=packets.filter(p=>p.at>switchTime&&p.target===b.id&&Math.abs(p.raw-(10+.08*a.ad))<.001).length;
  shoot(f,b);
  const hitAfterCooldown=shots.filter(s=>s.kind==='projectileHit'&&s.card==='EP02').at(-1).at;
  advance(m,3.2);
  const ticksAfterCooldown=packets.filter(p=>p.at>=hitAfterCooldown&&p.target===b.id&&Math.abs(p.raw-(8+.03*a.ad))<.001).length;
  return {oldCard:'P04',newCard:'EP02',newCardSelected:a.hex206.selected.includes('EP02'),oldCooldown:round(oldCooldown),hitAt:hit.at,scheduledDots,actualTicks,expectedDuringCooldown:0,hitAfterCooldown,ticksAfterCooldown,expectedAfterCooldown:3,oldFieldActive,oldFieldTicksAfterSwitch,expectedOldFieldTicks:0};
}
function activeUpgrade(M,oldCard,newCard) {
  const f=fixture(M),{a,b,m,heals}=f;
  choose(f,oldCard);
  m.t=180;
  assert(m.intent(a.id,{type:'hexActive206',cardId:oldCard,x:0,z:1}));
  advance(m,.4);
  const oldDeadline=a.hexCombat206.cooldowns[oldCard];
  const oldMirror=a.hexCombat206.mirrorId;
  const fieldBefore=(m.hexCombatWorld206?.fields||[]).map(f=>f.kind);
  choose(f,newCard);
  const switchAt=round(m.t);
  const fieldAfter=(m.hexCombatWorld206?.fields||[]).map(f=>f.kind);
  const accepted=m.intent(a.id,{type:'hexActive206',cardId:newCard,x:b.x,z:b.z});
  const afterMirror=!!oldMirror&&m.units.some(u=>u.id===oldMirror&&u.alive);
  advance(m,4.1);
  return {oldCard,newCard,oldDeadline:round(oldDeadline),switchAt,newCastAccepted:accepted,expectedAccepted:false,fieldBefore,fieldAfter,afterMirror,oldDroneHealCount:oldCard==='S02'?heals.filter(h=>h.target===a.id&&h.at>switchAt).length:undefined};
}
const report={task:'BAL-001-R2',metaPath,source:{runtime:hash(runtime),core:hash(core),config:hash(config)},scope:'Controlled same-map 20Hz real match ticks, primary basic attacks, genuine three-card offers (redrawn for coverage), select and cast intents. Visibility and clear paths are fixed. No browser renderer or WAN.',engines:{}};
for(const [engine,M] of [['server',require(path.join(game,'lan-core.cjs')).Match],['embedded',embedded.exports.Match]]){
  const res={cards:{},boundary:{}};report.engines[engine]=res;
  for(const c of cards){
    try {const result=(c.category==='projectile'?projectile:active)(M,c);res.cards[c.id]={name:c.name,...result,pass:Object.values(result.checks).every(Boolean)};}
    catch(e){res.cards[c.id]={name:c.name,error:e.message,pass:false};}
  }
  for(const [key,fn] of Object.entries({lotusTargetSwitch:()=>switchedTarget(M),cannonForward:()=>movingCannon(M,1,6.6),cannonBackward:()=>movingCannon(M,-1,5.8),projectileUpgrade:()=>projectileUpgrade(M),droneToWolf:()=>activeUpgrade(M,'S02','S03'),mirrorToFox:()=>activeUpgrade(M,'S04','S05')})){
    try{res.boundary[key]=fn();}catch(e){res.boundary[key]={error:e.message};}
  }
  res.boundaryPass=judgments(res.boundary);
}
const out=path.join(root,'reports/bal001/actives.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
for(const [name,res] of Object.entries(report.engines)) console.log(name,JSON.stringify({failures:Object.fromEntries(Object.entries(res.cards).filter(([,v])=>!v.pass).map(([k,v])=>[k,v.error||v.checks])),boundary:res.boundary}));
