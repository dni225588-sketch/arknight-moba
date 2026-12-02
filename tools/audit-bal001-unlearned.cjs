'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const receipt = require('../docs/releases/MAP-ART-001-b4-source.json');
const game = path.join(root, receipt.game);
const read = name => fs.readFileSync(path.join(game, name));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const core = read('lan-core.cjs');
const runtime = read('assets/' + receipt.runtime);
const configuration = read('lan-config.json');
assert.equal(hash(core),receipt.coreSHA256);
assert.equal(hash(runtime),receipt.runtimeSHA256);
assert.equal(hash(configuration),receipt.configSHA256);
const config = JSON.parse(configuration);
const eligible = Object.entries(config.heroes).filter(([,h]) => h.implemented!==false && !h.previewOnly && !h.disabled);
const js = runtime.toString('utf8');
const range = browserCoreRange(js);
const embedded = {exports:{}};
new Function('module','exports','require',js.slice(range.bodyStart,range.bodyEnd))(embedded,embedded.exports,require);

function fixture(M,hero) {
  const m = new M(config,[
    {id:'a',team:'A',hero,theresisTrialUnlocked:true},
    {id:'ally',team:'A',hero:hero==='chen'?'typhon':'chen'}, {id:'enemy',team:'E',hero:'chen'}
  ],{fillAI:false});
  const [a,ally,enemy] = m.players;
  assert.equal(a.hero,hero);
  m.wave=1e9;
  m.t=6;
  m.tick(.05);
  Object.assign(a,{x:0,z:0});
  Object.assign(ally,{x:0,z:-3,hp:ally.maxHp*.65});
  Object.assign(enemy,{x:0,z:3});
  return {m,a,ally,enemy};
}
const round=n=>Math.round(n*1e5)/1e5;
const wait=(m,n)=>{for(let i=0;i<n;i++)m.tick(.05);};
function sample(f) {
  const {a,ally,enemy}=f;
  return {mana:round(a.mp),hp:round(a.hp),allyHP:round(ally.hp),enemyHP:round(enemy.hp),cd:a.skillCd.map(round),points:a.points,ranks:[...a.skillLv],buffs:Object.keys(a.buffs||{}).sort()};
}
function changed(a,b) {
  return Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
}
function intent(f,i,target) {
  const q = f[target];
  return f.m.intent(f.a.id,{type:'skill',i,p:{x:q.x,z:q.z,target:q.id}});
}
function prepareUltimate(f) {
  const {a,m,enemy}=f;
  if(a.hero==='chen'){m.chenStacks152(a,15,'audit'); return '15 sword intent';}
  if(a.hero==='wisdel'){m.ewReserveKill195(a,enemy,'audit'); return 'one reserve round';}
  if(a.hero==='ines'){m.placeSentry149(a,{x:0,z:12}); return 'owned sentry at range 12';}
  return null;
}
function testLocked(M,hero) {
  const f=fixture(M,hero),idle=fixture(M,hero);
  assert.equal(f.a.level,1);
  assert.equal(f.a.points,1);
  assert.deepEqual(f.a.skillLv,[0,0,0]);
  const rows=[];
  for(const slot of [0,1,2]) {
    const prerequisite=slot===2?prepareUltimate(f):null;
    if(slot===2)prepareUltimate(idle);
    const aims=[];
    for(const target of ['enemy','ally']){
      const before=sample(f),beforeIdle=sample(idle);
      const firstEvent=f.m.eventSeq;
      const accepted=intent(f,slot,target)===true;
      const immediately=sample(f);
      wait(f.m,20); wait(idle.m,20);
      const after=sample(f),afterIdle=sample(idle);
      const generatedHits=f.m.events.filter(e=>e.id>firstEvent&&e.type==='hit'&&e.from===f.a.id&&e.slot===slot);
      const fieldDelta=changed(after,afterIdle);
      // Keep any pre-existing comparison difference separate from this particular cast.
      const newDifferences=fieldDelta.filter(k=>!changed(before,beforeIdle).includes(k));
      const immediateChanges=changed(immediately,before);
      const observed=accepted||immediateChanges.length>0||newDifferences.length>0||generatedHits.length>0;
      const aim={target,accepted,manaSpent:round(before.mana-immediately.mana),cooldown:immediately.cd[slot],hits:generatedHits.map(h=>({amount:h.n,to:h.to})),observed};
      if(observed) Object.assign(aim,{immediateChanges,newDifferences,before,immediately,after,afterIdle});
      aims.push(aim);
    }
    rows.push({slot,prerequisite,aims});
  }
  return rows;
}
function learnedControl(M,hero,slot) {
  const f=fixture(M,hero),{m,a}=f;
  if(slot===2) while(a.level<6){a.xp+=280+100*(a.level-1);m.levelUp(a);}
  assert.equal(m.intent(a.id,{type:'learn',i:slot}),true,'legal point allocation');
  const prerequisite=slot===2?prepareUltimate(f):null;
  const before=sample(f);
  const tried=[];
  for(const target of ['enemy','ally','a']){
    const accepted=intent(f,slot,target)===true;
    tried.push({target,accepted});
    if(accepted)break;
  }
  const immediately=sample(f);
  return {slot,level:a.level,rank:a.skillLv[slot],prerequisite,tried,accepted:tried.some(x=>x.accepted),manaSpent:round(before.mana-immediately.mana),cooldown:immediately.cd[slot]};
}
function talulahGuard(M){
  const f=fixture(M,'talulah'),{a,m,ally}=f;
  const before=sample(f);
  const issued=m.intent(a.id,{type:'talulahExtra',target:ally.id});
  const manaSpent=round(before.mana-a.mp), cooldown=round(a.talulah202.extraCd);
  wait(m,12);
  const unit=m.snapshot('A').units.find(u=>u.id===a.id);
  return {accepted:issued===true,rank:unit.talulah202?.extraRank,ranks:a.skillLv,points:a.points,manaSpent,cooldown,allyShield:ally.talulahShields202?.['e:'+a.id]?.value||0};
}

const report={task:'BAL-001-R2',scope:'35 playable heroes, B4 local server and embedded simulation. Fresh level-one heroes with a full unspent point. Each unlearned slot gets enemy then wounded ally aim, one second of actual ticks vs an idle twin for each. Learned controls use the same normal cast intent. Ordinary-stance test; specialized stance/target prerequisites are reported.',source:{config:hash(configuration),runtime:hash(runtime),core:hash(core)},engines:{}};
for(const [engine,M] of Object.entries({server:require(path.join(game,'lan-core.cjs')).Match,embedded:embedded.exports.Match})){
  const rows=[];
  for(const [id,h] of eligible) rows.push({id,name:h.name,locked:testLocked(M,id),learned:[0,1,2].map(slot=>learnedControl(M,id,slot))});
  const detected=rows.flatMap(r=>r.locked.flatMap(s=>s.aims.filter(a=>a.observed).map(a=>[r.id,s.slot,a.target])));
  const controlUnavailable=rows.flatMap(r=>r.learned.filter(s=>!s.accepted).map(s=>[r.id,s.slot]));
  report.engines[engine]={testedSlots:rows.length*3,detected,controlUnavailable,talulahGuard:talulahGuard(M),heroes:rows};
  console.log(engine,JSON.stringify({detected,controlUnavailable,guard:report.engines[engine].talulahGuard}));
}
const out=path.join(root,'reports/bal001/unlearned.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');

