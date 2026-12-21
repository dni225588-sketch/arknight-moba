'use strict';
// THER-233-01. b4 is the reproduction control. Every m* build must clear the regression.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const { browserCoreRange } = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..'), tag = process.argv[2];
assert(/^(b4|m[1-9]\d*)$/.test(tag), 'Expected b4 or m<number>');
const baseline = tag === 'b4';
const pointer = require(path.join(root, '.local', baseline ? 'aim229' : 'ther233', tag + '.json'));
const ctx = W.context(root, pointer);
const game = W.verifyGame(path.join(root, ctx.meta.game), ctx, {full:false});
const runtime = fs.readFileSync(path.join(game, 'assets', ctx.meta.runtime), 'utf8');
const config = fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8');
const r = browserCoreRange(runtime);
const report = {
  task:'THER-233-01', tag, runtimeSHA256:ctx.fp.runtimeSHA256, fingerprint:ctx.fp,
  harnessSHA256:W.fileHash(__filename), embeddedBodySHA256:W.sha(runtime.slice(r.bodyStart,r.bodyEnd)),
  sourceSHA256:pointer.sourceSHA256, mode:baseline ? 'reproduction' : 'regression',
  environment:'Node ' + process.version + ', independent server and embedded Match via intent, 50 ms steps',
  fixture:'Level 18, no items, empty navigation, AI, waves and basic attacks disabled. Stationary Chen at (8,0), Q aimed at (22,0). Transverse move reapplied every tick during windup.',
  limitations:['Logic only. No physical Android, render, audio or live network validation.',
    'All three clones are in range and intersect this specific stationary target. Normal misses remain legal.'],
  passed:false
};
const dt = .05, fullAim = {x:22,z:0};
const near = (a,b) => assert(Math.abs(a-b)<1e-6, a+' != '+b);
const point = u => ({x:u.x, z:u.z});
function setup(Core, rank=5) {
  const cfg = JSON.parse(config);
  cfg.theresisUnlocked = true;
  const m = new Core.Match(cfg, [
    {id:'p',team:'A',hero:'theresis'}, {id:'u',team:'E',hero:'chen'}, {id:'v',team:'E',hero:'ines'}
  ], {fillAI:false});
  m.t=20; m.wave=1e8; m.attack=()=>false; m.ai=()=>{};
  m.nav=new Core.Navigator([],84);
  m.units=m.players.slice();
  const [p,u,v]=m.players;
  for (const unit of [p,u,v]) {
    Object.assign(unit,{level:18, skillLv:[rank,rank,Math.min(rank,3)], skillCd:[0,0,0], items:[], buffs:{}});
    m.stats(unit);
    Object.assign(unit,{x:unit===u?8:0,z:unit===v?10:0,hp:unit.maxHp,mp:unit.maxMp,
      input:{x:0,z:0},target:null,attackUntil:0});
  }
  const cast=(i,target=p)=>m.intent(p.id,{type:'skill',i,p:point(target)});
  const move=z=>assert(m.intent(p.id,{type:'move',x:0,z}));
  function tick(count, moving=false) {
    const t=m.t;
    for(let i=0;i<count;i++) {
      if(moving) move(1);
      m.tick(dt);
    }
    if(moving) move(0);
    near(m.t-t,count*dt);
  }
  return {m,p,u,v,cast,tick};
}
const phase = (m, name, type='theresisQ') => m.events.filter(e=>e.type===type&&e.phase===name);
function damage(m,u) {
  const hits=m.events.filter(e=>e.type==='hit'&&e.to===u.id)
    .map(({from,n,damageType160})=>({from,n,type:damageType160}));
  const lost=u.maxHp-u.hp;
  assert.equal(lost,hits.reduce((sum,x)=>sum+x.n,0), 'HP and hit log disagree');
  assert.equal(m.snapshot('A').units.find(x=>x.id===u.id)?.hp,u.hp,'HP and team snapshot disagree');
  return {lost,hits};
}
function qCase(Core, rank, ultimate=false, moving=false) {
  const {m,p,u,cast,tick}=setup(Core,rank);
  const count=ultimate?4:1;
  if(ultimate) {
    assert(cast(2)); tick(3);
    assert.equal(p.theresis.qCharges,3);
    assert.equal(phase(m,'cloneSpawn','theresisR').length,3);
    assert.equal(u.hp,u.maxHp);
    assert.equal(phase(m,'launch').length,0);
  }
  const t=m.t;
  assert(cast(0,fullAim));
  const casts=phase(m,'cast');
  assert.equal(casts.length,count);
  assert(!cast(0,fullAim),'Rejected duplicate during Q gap');
  tick(9,moving);
  assert.equal(p.theresis.qCharges,ultimate?2:1);
  if(moving) assert(p.z>4,'Movement remains free during Q');
  const launches=phase(m,'launch');
  assert.equal(launches.length,count);
  const origins=launches.map(e=>{
    const cast=casts.find(c=>c.from===e.from&&c.castId===e.castId);
    assert(cast);
    near(e.time-t,.45);
    assert.equal(e.range,22); assert.equal(e.width,3.2); assert.equal(e.speed,36);
    if(!baseline||!moving) assert.deepEqual(e.fromPoint,cast.fromPoint,'Origin drifted during windup');
    return {from:e.from,cast:cast.fromPoint,launch:e.fromPoint};
  });
  tick(16);
  assert.equal(m.theresisProjectiles.length,0);
  assert.deepEqual(point(u),{x:8,z:0});
  const result=damage(m,u);
  const impacts=phase(m,'hit').filter(e=>e.to===u.id);
  assert.equal(new Set(impacts.map(e=>e.from)).size, impacts.length,'Repeated impact');
  if(baseline&&moving) {
    assert(origins.find(o=>o.from===p.id).launch.z>4);
    assert(!impacts.some(e=>e.from===p.id),'Control did not exhibit the known issue');
    assert.equal(result.lost,ultimate?56:0);
  } else {
    assert.equal(impacts.length,count);
    assert.equal(p.theresis.offense[u.id].stacks,1);
    const physical = ratio=>Math.round(p.ad*ratio*100/(100+u.armor));
    assert.deepEqual(result.hits.filter(h=>h.from===p.id),[
      {from:p.id,n:physical([2.4,2.6,2.8,3,3.2][rank-1]),type:'physical'},
      {from:p.id,n:Math.round(u.maxHp*[.03,.035,.04,.045,.05][rank-1]),type:'true'}
    ]);
    const clones=result.hits.filter(h=>h.from!==p.id);
    assert.equal(clones.length,count-1);
    for(const h of clones) {
      assert(p.theresis.r.cloneIds.includes(h.from));
      assert.equal(h.type,'physical');
      assert.equal(h.n,physical([.3,.4,.5][Math.min(rank,3)-1]));
    }
  }
  return {rank,ultimate,moving,origins,...result};
}

function eCase(Core,rank) {
  const {m,p,u,v,cast,tick}=setup(Core,rank);
  assert(cast(1)); tick(2);
  const shield=p.theresis.shield.value;
  near(shield,p.maxHp*[.30,.35,.40,.45,.50][rank-1]);
  assert.equal(u.hp,u.maxHp); assert.equal(v.hp,v.maxHp);
  assert(!cast(1,u),'E2 requires a kill while shielded');
  v.hp=1;
  assert(cast(0,v)); tick(24);
  assert(!v.alive&&p.theresis.eRecast.ready);
  assert(m.events.some(e=>e.type==='hit'&&e.from===p.id&&e.to===v.id&&e.damageType160==='true'));
  assert.equal(u.hp,u.maxHp);
  const mana=p.mp;
  assert(!cast(1,p),'Zero vector must not consume E2');
  assert(cast(1,u)); assert.equal(p.mp,mana);
  assert(!cast(1,u),'E2 cannot be cast twice');
  tick(20);
  assert.equal(phase(m,'orbHit','theresisE').length,1);
  assert.equal(m.theresisOrbs.length,0);
  const result=damage(m,u);
  assert.deepEqual(result.hits,[{from:p.id,n:Math.round(p.ad*[1,1.2,1.4,1.6,1.8][rank-1]),type:'true'}]);
  return {rank,shield,...result};
}

function negative(Core) {
  const cases=[];
  {
    const {m,p,u,cast}=setup(Core);
    const before=p.mp;
    for(const target of [p,{x:NaN,z:0},{x:1,z:Infinity}]) assert(!cast(0,target));
    p.stun=1;
    for(const i of [0,1,2]) assert(!cast(i,u));
    assert.equal(p.mp,before); assert.equal(p.theresis.qCharges,2);
    assert.equal(phase(m,'cast').length,0);
    cases.push('invalid-point-and-stun');
  }
  for(const owner of [true,false]) {
    const {m,p,u,cast,tick}=setup(Core);
    assert(cast(2)); assert(cast(0,fullAim)); tick(3);
    const victim=owner?p:m.units.find(x=>x.kind==='theresisClone');
    m.damage(u,victim,1e6,false,true,0); assert(!victim.alive);
    tick(22);
    const launches=phase(m,'launch');
    assert.equal(launches.length,owner?0:3);
    assert(!launches.some(e=>e.from===victim.id));
    if(owner) { assert(!cast(0,u)); assert.equal(u.hp,u.maxHp); }
    cases.push(owner?'owner-died-before-launch':'dead-clone-not-launched');
  }
  {
    const {m,u,cast,tick}=setup(Core);
    assert(cast(0,fullAim));
    u.z=5;
    tick(25);
    assert.equal(damage(m,u).lost,0);
    cases.push('target-left-line');
  }
  return cases;
}
function suite(Core) {
  const q=[1,2,3,4,5].map(lv=>qCase(Core,lv));
  const e=[1,2,3,4,5].map(lv=>eCase(Core,lv));
  const rq=[1,2,3,5].map(lv=>qCase(Core,lv,true));
  const moving=[qCase(Core,5,false,true),qCase(Core,5,true,true)];
  for(const rows of [q,e,rq]) {
    for(let i=1;i<rows.length;i++) assert(rows[i].lost>rows[i-1].lost);
  }
  if(!baseline) {
    for(const [i,stationary] of [q.at(-1),rq.at(-1)].entries()) {
      assert.equal(moving[i].lost,stationary.lost);
      assert.deepEqual(moving[i].origins,stationary.origins);
    }
  }
  return {q,e,rq,moving,negative:negative(Core)};
}
const dest=path.join(root,'reports','ther233','core-'+tag+'.json');
try {
  report.server=suite(require(path.join(game,'lan-core.cjs')));
  const embedded=new Function(runtime.slice(r.start,r.end)+';return CORE23;')();
  report.embedded=suite(embedded);
  assert.deepEqual(report.embedded,report.server,'Embedded/server results disagree');
  const {q,e,rq,moving}=report.server;
  report.summary={stationary:[q.at(-1).lost,rq.at(-1).lost],moving:moving.map(x=>x.lost),
    e2:e.map(x=>x.lost),serverEmbeddedEqual:true,regressionFixed:!baseline};
  report.passed=true;
  console.log(tag,report.mode,report.summary);
} catch(error) {
  report.error=error.stack;
  throw error;
} finally {
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
}

