'use strict';

// Run against the two actual linked game builds. No navigator, map geometry,
// movement, cast or collision method is replaced by a test double.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const baselineOnly = args.includes('--baseline-only');
const positional = args.filter(arg => !arg.startsWith('--'));
const baselineDir = path.join(root, '.local/release212/game');
const candidateDir = path.resolve(root, positional[0] || '.local/wall213/game');
const output = path.resolve(root, positional[1] || (
  baselineOnly ? 'reports/wall213/before-rules.json' : 'reports/wall213/rules.json'
));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const pos = ({x,z}) => ({x,z});
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const near = (actual, expected, label) => assert(Math.abs(actual-expected)<1e-6, label+' ('+actual+' vs '+expected+')');
const sanctuary = 'sanctuary-forest-185';

function load(dir) {
  const read = name => fs.readFileSync(path.join(dir,name),'utf8');
  const runtimeFile = read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1];
  const runtime = read(runtimeFile), config = read('lan-config.json'), server = read('lan-core.cjs');
  const {bodyStart,bodyEnd} = browserCoreRange(runtime);
  const offline = runtime.slice(bodyStart,bodyEnd);
  function compile(source,name) {
    const module = new Module(name);
    module._compile(source,path.join(dir,name));
    return module.exports.Match;
  }
  return {
    config: JSON.parse(config),
    identity: {runtimeFile,runtimeSHA256:sha(runtime),coreSHA256:sha(server),
      embeddedCoreSHA256:sha(offline),configSHA256:sha(config)},
    engines: {server:compile(server,'lan-core.cjs'),offline:compile(offline,'offline.cjs')},
  };
}

function setup(bundle, engine, hero='ines', mapId=sanctuary) {
  const mapDef = bundle.config.maps17[mapId];
  const map = structuredClone(mapDef.map);
  const config = {...bundle.config,map,solids:mapDef.solids};
  const m = new bundle.engines[engine](config,[{id:'player',hero,team:'A',bot:false}],{fillAI:false});
  assert.equal(m.map.id,mapId);
  const p = m.players[0];
  m.t=20;
  p.level=18;
  p.points=18;
  m.stats(p);
  p.mp=p.maxMp;
  return {m,p,nav:m.nav};
}
function learn(s,i,rank=1) {
  for (let n=0;n<rank;n++) assert(s.m.intent(s.p.id,{type:'learn',i}), 'learn rejected');
  assert.equal(s.p.skillLv[i],rank);
}
const cast = (s,i,target) => Boolean(s.m.intent(s.p.id,{type:'skill',i,p:target}));
function at(s,start) {
  assert(s.nav.walkClear24(start.x,start.z),'fixture start must be walkable');
  Object.assign(s.p,start);
}
function state(p) {
  return {position:pos(p),mp:p.mp,cd:p.skillCd.slice(),q:p.ines149?.charges,r:p.ines149?.rCharges};
}
function walk(s,dx,dz) {
  const trail=[];
  for(let i=0;i<6;i++) {
    assert(s.m.intent(s.p.id,{type:'move',x:dx,z:dz}));
    s.m.tick(.05);
    trail.push({position:pos(s.p),clear:s.nav.walkClear24(s.p.x,s.p.z)});
  }
  return trail;
}

const straight = {start:{x:-11,z:-30},aim:{x:-4,z:-30},wall:'sr-wall-046'};
const corner = {start:{x:-13.81,z:-3.88},aim:{x:-18.71,z:1.02},wall:'sr-wall-040'};
const across = {start:{x:-23,z:-30},aim:{x:-16,z:-30}};
const open = {start:{x:-30,z:-30},aim:{x:-30,z:-23}};
const edge = {start:{x:28.5,z:-19.5},aim:{x:28.5,z:-19}};
const cases=[];
function add(id,test) {cases.push({id,test});}

for(const rank of [1,2,3,4,5]) {
  add('ines-e-wall-rank-'+rank,(bundle,engine,e)=>{
    const s=setup(bundle,engine);
    at(s,straight.start);
    learn(s,1,rank);
    const before=state(s.p);
    const ok=cast(s,1,straight.aim);
    const after=state(s.p);
    const clear=s.nav.walkClear24(s.p.x,s.p.z);
    const trail=walk(s,-1,0);
    Object.assign(e,{...straight,rank,ok,before,after,clear,trail});
    assert(!s.nav.walkClear24(straight.aim.x,straight.aim.z),'aim must be within wall');
    assert(ok,'walkable portion of intended dash should execute');
    near(before.mp-after.mp,45,'E mana');
    near(after.cd[1],14-rank,'E cooldown before ticking');
    assert.equal(before.q,after.q);
    assert.equal(before.r,after.r);
    assert(clear,'E ended in wall');
    assert(s.nav.walkLine24(straight.start,after.position),'thick wall must stop E on near side');
    assert(distance(straight.start,after.position)>1,'E lost available movement');
    assert(trail.every(t=>t.clear),'walking samples must stay outside wall');
    assert(s.p.x<after.position.x-.5,'movement away from wall must advance');
  });
}
for(const [id,hero,i,fixture,pierce] of [
  ['ines-e-diagonal-corner','ines',1,corner,true],
  ['mlynar-q-diagonal-corner','mlynar',0,corner,true],
  ['exusiai-q-nonpiercing','exusiai',0,across,false],
  ['mlynar-e-thin-wall','mlynar',1,{start:{x:-8.25,z:-29.25},aim:{x:-5.4216,z:-26.4216}},true],
  ['ines-e-thin-wall','ines',1,across,true],
  ['ines-e-open-ground','ines',1,open,true],
]) {
  add(id,(bundle,engine,e)=>{
    const s=setup(bundle,engine,hero);
    at(s,fixture.start);
    learn(s,i);
    const before=state(s.p);
    const ok=cast(s,i,fixture.aim);
    const after=state(s.p);
    const clear=s.nav.walkClear24(s.p.x,s.p.z),lineClear=s.nav.walkLine24(fixture.start,after.position);
    Object.assign(e,{...fixture,hero,slot:i,ok,before,after,clear,lineClear,aimClear:s.nav.walkClear24(fixture.aim.x,fixture.aim.z)});
    assert(ok,'skill should execute');
    assert(clear,'dash ended inside wall');
    if(fixture===corner) {
      assert(!e.aimClear,'corner fixture aims inside wall');
      assert(distance(fixture.start,after.position)>.5,'lost movement before diagonal corner');
    } else if(!pierce) {
      assert(!s.nav.walkLine24(fixture.start,fixture.aim),'fixture must cross wall');
      assert(lineClear,'non-piercing dash crossed wall');
    } else {
      assert.equal(s.nav.walkLine24(fixture.start,fixture.aim),fixture===open);
      assert(distance(after.position,fixture.aim)<.02,'legal destination should be reached');
    }
  });
}

for(const [id,lock,target] of [
  ['wall-hugged','',edge.aim],
  ['zero-distance','',edge.start],
  ['rooted','root23',open.aim],
  ['stunned','stun',open.aim],
  ['invalid-coordinates','',{x:NaN,z:0}],
]) {
  add('ines-e-reject-'+id,(bundle,engine,e)=>{
    const s=setup(bundle,engine);
    at(s,edge.start);
    learn(s,1);
    if(lock) s.p[lock]=1;
    const before=state(s.p);
    const ok=cast(s,1,target);
    const after=state(s.p);
    Object.assign(e,{start:edge.start,aim:Number.isFinite(target.x)?target:{x:'NaN',z:0},lock,before,after,ok});
    assert(!ok,'invalid or fully obstructed dash should reject');
    assert.deepEqual(after,before,'rejected E should not move or consume resources');
  });
}

for(const [id,aim] of [['wall-aim',{x:-21,z:-30}],['across-wall',across.aim]]) {
  add('ines-q-r-'+id,(bundle,engine,e)=>{
    const s=setup(bundle,engine);
    at(s,across.start);
    learn(s,0);
    learn(s,2);
    const before=state(s.p);
    assert(cast(s,0,aim),'Q rejected');
    const qState=state(s.p), sentry=s.m.sentries149(s.p)[0];
    assert(sentry,'Q produced no sentry');
    const mark=pos(sentry);
    const ok=cast(s,2,aim), after=state(s.p);
    Object.assign(e,{start:across.start,aim,mark,before,qState,after,ok});
    assert.equal(s.nav.walkClear24(aim.x,aim.z),id==='across-wall','fixture target');
    assert(s.nav.walkClear24(mark.x,mark.z),'sentry outside walkable polygon');
    assert.deepEqual(qState.position,before.position,'throwing Q moved caster');
    near(before.mp-qState.mp,30,'Q mana');
    assert.equal(before.q-qState.q,1);
    assert(ok,'R rejected valid sentry');
    assert(!sentry.alive,'R failed to pick sentry up');
    assert(distance(after.position,mark)<1e-6,'R returned to wrong place');
    assert(s.nav.walkClear24(s.p.x,s.p.z),'R ended in wall');
    near(qState.mp-after.mp,70,'R mana');
    assert.equal(qState.r-after.r,1);
    if(id==='across-wall') assert(!s.nav.walkLine24(across.start,mark),'return must still cross obstruction');
  });
}
for(const [id,start,aim] of [['blocked',across.start,across.aim],['open',open.start,open.aim]]) {
  add('active-rocket-'+id,(bundle,engine,e)=>{
    const s=setup(bundle,engine,'mudrock');
    at(s,start);
    const item=bundle.config.items.find(item=>item.effects160?.active==='rocket');
    s.p.items=[item.id];
    s.m.stats(s.p);
    const cmd={type:'item160',slot:0,p:aim};
    const ok=!!s.m.intent(s.p.id,cmd);
    const end=pos(s.p), lineClear=s.nav.walkLine24(start,end);
    Object.assign(e,{item:item.id,start,aim,ok,end,lineClear,cd:s.p.shop160.cd[item.id]});
    assert(ok && e.cd>s.m.t,'item acceptance or cooldown');
    assert(s.nav.walkClear24(end.x,end.z)&&lineClear,'non-piercing active equipment may not enter/cross wall');
    if(id==='blocked') assert(!s.nav.walkLine24(start,aim));
    else near(distance(end,start),4.5,'open-ground rocket travel');
    assert(!s.m.intent(s.p.id,cmd),'item repeat during cooldown');
  });
}

for(const second of [false,true]) {
  add(second?'ines-r-skips-stale-sentry':'ines-r-rejects-stale-sentry',(bundle,engine,e)=>{
    const s=setup(bundle,engine);
    at(s,across.start);
    learn(s,0);
    learn(s,2);
    assert(cast(s,0,across.aim));
    const stale=s.m.sentries149(s.p)[0];
    // Seed the persisted position of an old marker; Q itself and every subsequent
    // command run normally. There is no claim that normal Q creates this state.
    Object.assign(stale,straight.aim);
    assert(!s.nav.walkClear24(stale.x,stale.z));
    let fresh;
    if(second) {
      assert(cast(s,0,across.aim));
      fresh=s.m.sentries149(s.p).at(-1);
      assert.notEqual(stale.id,fresh.id);
    }
    const before=state(s.p),ok=cast(s,2,across.aim),after=state(s.p);
    Object.assign(e,{setup:'seeded historic marker; actual Q and R intents',start:across.start,
      invalidMarker:pos(stale),validMarker:fresh&&pos(fresh),ok,before,after,staleRemains:stale.alive});
    assert.equal(ok,second,'R accepted wrong marker');
    assert(stale.alive,'R should not consume invalid marker');
    assert(s.nav.walkClear24(s.p.x,s.p.z),'R ended in wall');
    if(second) {
      assert(!fresh.alive && distance(after.position,fresh)<1e-6,'R must choose first legal marker');
      near(before.mp-after.mp,70,'R mana');
      assert.equal(before.r-after.r,1);
    } else assert.deepEqual(after,before,'R with no legal marker must reject without consuming resources');
  });
}
for(const [id,fixture,shouldCross] of [
  ['thick',straight,false],
  ['thin',{start:{x:-8.25,z:-29.25},aim:{x:-3.3002525,z:-24.3002525}},true],
]) {
  add('mon3tr-meltdown-e-'+id,(bundle,engine,e)=>{
    const s=setup(bundle,engine,'mon3tr');
    at(s,fixture.start);
    learn(s,1);
    learn(s,2);
    assert(cast(s,2,fixture.aim),'switch to meltdown rejected');
    for(let i=0;i<25;i++) s.m.tick(.05);
    assert.equal(s.p.mon3tr170.mode,'meltdown');
    const start=pos(s.p),before={charges:s.p.mon3tr170.eCharges,energy:s.p.mon3tr170.energy};
    const ok=cast(s,1,fixture.aim),end=pos(s.p);
    const after={charges:s.p.mon3tr170.eCharges,energy:s.p.mon3tr170.energy};
    const lineClear=s.nav.walkLine24(start,end);
    Object.assign(e,{...fixture,start,end,ok,before,after,lineClear});
    assert(ok && s.nav.walkClear24(end.x,end.z),'meltdown E not cast or entered wall');
    assert.equal(lineClear,!shouldCross,'Mon3tr crossed thick wall or failed a legal thin wall');
    assert(distance(start,end)>1,'lost available dash movement');
    near(before.energy-after.energy,20,'meltdown E energy');
    assert.equal(before.charges-after.charges,1);
  });
}
for(const [mapId,start,aim] of [
  ['summoners-rift-14-1',{x:-42,z:-50},{x:-35,z:-50}],
  ['prts-duel149h',{x:-12,z:-40},{x:-5,z:-40}],
]) {
  add('ines-e-map-'+mapId,(bundle,engine,e)=>{
    const s=setup(bundle,engine,'ines',mapId);
    at(s,start);
    learn(s,1);
    assert(!s.nav.walkClear24(aim.x,aim.z),'fixture must target unsafe terrain');
    const ok=cast(s,1,aim),end=pos(s.p);
    const clear=s.nav.walkClear24(end.x,end.z);
    Object.assign(e,{mapId,start,aim,end,ok,clear});
    assert(ok && clear && s.nav.inside149h(end.x,end.z),'dash failed or escaped usable terrain');
    assert(distance(start,end)>1 && distance(start,end)<=7,'unexpected dash length');
  });
}

function exercise(bundle) {
  const rows=[];
  for(const c of cases) {
    const row={id:c.id};
    for(const engine of ['server','offline']) {
      const evidence={};
      try {
        c.test(bundle,engine,evidence);
        row[engine]={passed:true,evidence};
      } catch(error) {
        row[engine]={passed:false,message:error.message,evidence};
      }
    }
    assert.deepEqual(row.server,row.offline,'offline/server divergence in '+c.id);
    rows.push(row);
  }
  return rows;
}
const baseline=load(baselineDir),baselineCases=exercise(baseline);
const report={id:'WALL-213',scope:'Match.intent using real map navigators in Node; offline embedded and authoritative rule cores',baseline:baseline.identity,
  baselineFailures:baselineCases.filter(c=>!c.server.passed&&!c.id.includes('stale-sentry')).map(c=>c.id),
  baselineSeededStaleMarkerObservations:baselineCases.filter(c=>c.id.includes('stale-sentry')).map(c=>({
    id:c.id,rejectedOrSkipped:c.server.passed,accepted:c.server.evidence.ok,after:c.server.evidence.after
  }))};
assert(report.baselineFailures.includes('ines-e-wall-rank-1'),'published bug did not reproduce');
assert(report.baselineFailures.includes('mlynar-q-diagonal-corner'),'shared dash defect did not reproduce');
if(baselineOnly) {
  report.cases=baselineCases;
} else {
  const candidate=load(candidateDir);
  Object.assign(report,candidate.identity);
  report.cases=exercise(candidate);
  report.passed=report.cases.every(c=>c.server.passed&&c.offline.passed);
}
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(report.baselineFailures.length+' failing baseline scenarios, '+cases.length+' scenarios per core.');
if(!baselineOnly) {
  for(const c of report.cases.filter(c=>!c.server.passed)) console.error(c.id+': '+c.server.message);
  if(!report.passed) process.exitCode=1;
}

