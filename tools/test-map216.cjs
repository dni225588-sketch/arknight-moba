'use strict';
// MAP-216 | exercise production Match and Navigator without starting a LAN host.
// Run from the checkout with node tools/test-map216.cjs [--game=<candidate game>].
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const game = path.resolve(root, process.argv.find(a => a.startsWith('--game='))?.slice(7) || '.local/release213/game');
const src = path.join(root, '.local/map216/maps/自定义_sanctuary-forest-185.json');
const out = path.join(root, 'reports/map216/cores.json');
const sha = input => crypto.createHash('sha256').update(input).digest('hex');
const read = file => fs.readFileSync(file, 'utf8');
const rel = file => path.relative(root, file).split(path.sep).join('/');
const hashObject = x => sha(JSON.stringify(x));
const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const round = x => +x.toFixed(4);
const pos = p => ({x:p.x,z:p.z});
const lanes = ['top','mid','bot'], teams = ['A','E'], dt = .05;
function core(body, filename) {
  const file = path.join(game, filename), mod = new Module(file);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(game);
  mod._compile(body,file);
  assert.equal(typeof mod.exports.Match,'function');
  return mod.exports;
}
function arenaFromServer(source) {
  const begin = 'const Arena160=(()=>{', end = 'return {id,is,copy,inside,segment,normalize,solids,warnings};';
  const start = source.indexOf(begin), result = source.indexOf(end,start), stop = source.indexOf('})();',result);
  assert(start >= 0 && start === source.lastIndexOf(begin) && result > start && stop > result, 'Unrecognized server arena schema');
  // Only the actual pure schema block is evaluated. No server bootstrap executes.
  return new Function('"use strict";\n'+source.slice(start,stop+5)+'\nreturn Arena160;')();
}
function load(report) {
  const get = f => read(path.join(game,f));
  const html = get('moba_single.html');
  const runtimeFile = html.match(/data-runtime-05="(assets\/[^"]+)"/)?.[1];
  assert(runtimeFile,'No linked runtime');
  const runtime = get(runtimeFile), source = get('lan-core.cjs'), config = get('lan-config.json'), host = get('lan-server.cjs');
  const {bodyStart,bodyEnd} = browserCoreRange(runtime), offline = runtime.slice(bodyStart,bodyEnd);
  const cfg = JSON.parse(config), arena = arenaFromServer(host), raw = fs.readFileSync(src);
  Object.assign(report, {game:rel(game),runtimeFile,runtimeSHA256:sha(runtime),serverCoreSHA256:sha(source),
    embeddedCoreSHA256:sha(offline),configSHA256:sha(config),serverSHA256:sha(host),htmlSHA256:sha(html),
    file:rel(src),fileSHA256:sha(raw),fileBytes:raw.length,retainedCatalog:Object.keys(cfg.maps17)});
  const frozen = JSON.parse(read(path.join(root,'docs/releases/2.0.13-source.json')));
  assert.equal(report.serverCoreSHA256,frozen.coreSHA256,'server rules differ from 2.0.13');
  assert.equal(report.configSHA256,frozen.configSHA256,'base configuration changed');
  assert.equal(report.serverSHA256,frozen.roots['lan-server.cjs'].sha256,'map importer changed');
  const refRuntime = read(path.join(root,frozen.game,'assets',frozen.runtime));
  assert.equal(sha(refRuntime),frozen.runtimeSHA256,'frozen runtime mismatch');
  const ref = browserCoreRange(refRuntime);
  assert.equal(sha(offline),sha(refRuntime.slice(ref.bodyStart,ref.bodyEnd)),'embedded rules changed');
  assert.equal(cfg.map.id,'sanctuary-forest-185');
  assert.equal(hashObject(cfg.map),frozen.mapSHA256);
  assert.equal(hashObject(cfg.solids),frozen.solidsSHA256);
  assert(raw.length<=16000000,'Map exceeds editor save limit');
  const draft=JSON.parse(raw.toString('utf8'));
  assert.equal(draft.arena160,true);
  assert.equal(draft.sourceMapId157,cfg.map.id);
  const map=arena.normalize(draft,cfg.map);
  assert.equal(map.id,'custom-sanctuary-forest-185');
  assert.equal(map.teamSize,5);
  assert.deepEqual(map.lanes.map(l=>l.id).sort(),[...lanes].sort());
  assert.deepEqual(map.solids149j,map.solids23);
  assert(map.solids23.length>0);
  assert.notEqual(hashObject(map.walls23),hashObject(cfg.map.walls23),'new map must have its own geometry');
  assert.notEqual(hashObject(map.lanes),hashObject(cfg.map.lanes),'new map must have its own lanes');
  assert.equal(map.camps.length,12);
  assert.equal(map.crabs.length,2);
  assert.equal(map.objectives.length,2);
  assert.equal(new Set(map.objectives.map(u=>u.id)).size,2);
  Object.assign(report,{name:map.name,mapId:map.id,mapSHA256:hashObject(map),solidsSHA256:hashObject(map.solids23),
    originalMapSHA256:hashObject(cfg.map),originalSolidsSHA256:hashObject(cfg.solids),
    normalized:{walls:map.walls23.length,brushes:map.brushes.length,solids:map.solids23.length,
      campCount:map.camps.length,crabs:map.crabs.length,bosses:map.objectives.length,warnings:arena.warnings(map)}});
  assert.deepEqual(report.normalized.warnings,[]);
  return {cfg,map,engines:{server:core(source,'lan-core.cjs'),offline:core(offline,'map216-embedded.cjs')}};
}
function checkEngine(Core, cfg, map, report) {
  const ordinary = teams.map(team=>({id:'observer'+team,hero:'chen',team,bot:false}));
  const make = (seats=ordinary) => new Core.Match({...cfg,map:structuredClone(map),solids:structuredClone(map.solids23)},structuredClone(seats),{fillAI:false});
  const m=make(),nav=m.nav;
  assert.equal(m.map.id,map.id);
  assert.equal(m.teamSize149h,5);
  assert.equal(nav.arenaWalls160.length,map.walls23.filter(w=>w.collision!==false&&w.blocking28!==false).length);
  report.loadedMapSHA256=hashObject(m.map);
  report.paths={lanes:[],camps:[],wallsTested:0,wallSamples:0};
  function clear(p,label) {
    assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&nav.walkClear24(p.x,p.z),label+' blocked at '+JSON.stringify(pos(p)));
  }
  function travel(a,b,label) {
    clear(a,label+' start');clear(b,label+' end');
    if(dist(a,b)<1e-7)return 0;
    const path=nav.path(a,b);
    assert(path?.length&&dist(path.at(-1),b)<.001,label+' unreachable, '+JSON.stringify([pos(a),pos(b)]));
    let prev=a;
    for(const q of path) {
      assert(nav.walkLine24(prev,q),label+' cuts a wall '+JSON.stringify([pos(prev),pos(q)]));
      prev=q;
    }
    return path.length;
  }
  for(const w of nav.arenaWalls160) {
    for(let i=0;i<w.points.length;i++) {
      const a=w.points[i], b=w.points[(i+1)%w.points.length], n=Math.max(1,Math.ceil(dist(a,b)/.5));
      for(let j=0;j<n;j++) {
        assert(!nav.walkClear24(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n),'permeable wall edge '+w.id);
        report.paths.wallSamples++;
      }
    }
    report.paths.wallsTested++;
  }
  const towers=m.units.filter(u=>u.kind==='tower');
  report.towers={};report.bases={};
  for(const team of teams) {
    const f=m.map.fountains28.find(v=>v.team===team);
    const base=m.units.find(u=>u.team===team&&u.kind==='base'), own=towers.filter(u=>u.team===team);
    const def=team==='A'?map.towersA:map.towersE;
    assert(base?.alive&&base.hp>0&&dist(base,team==='A'?map.allyBase:map.enemyBase)<.001);
    report.bases[team]={...pos(base),hp:base.hp};
    assert.equal(def.length,11,team+' tower definitions');
    assert.equal(own.length,11,team+' live towers');
    report.towers[team]=Object.fromEntries([...lanes,'core'].map(l=>[l,own.filter(t=>t.lane===l).length]));
    assert.deepEqual(report.towers[team],{top:3,mid:3,bot:3,core:2});
    for(const [i,d] of def.entries()) {
      const t=own.find(u=>u.id==='tower'+team+i);
      assert(t?.alive&&dist(t,d)<.001&&t.ad===d.ad&&t.range===d.range&&t.hp===Math.round(d.hp*1.25),team+' tower '+i);
    }
    clear(f,'fountain '+team);
    for(const lane of map.lanes) {
      const key=team+'/'+lane.id,ps=team==='A'?lane.points:lane.points.slice().reverse();
      const result={lane:lane.id,team,waypoints:ps.length,approach:travel(f,ps[0],key+' fountain'),exit:travel(f,ps[Math.min(2,ps.length-1)],key+' exit'),segments:0,navSteps:0};
      for(let i=1;i<ps.length;i++) {
        assert(dist(ps[i-1],ps[i])>.001,key+' duplicate waypoint '+i);
        result.navSteps+=travel(ps[i-1],ps[i],key+' segment '+i);result.segments++;
      }
      const [a,b]=ps,l=dist(a,b);
      for(const d of [9,7,5,3])clear({x:a.x+(b.x-a.x)*d/l,z:a.z+(b.z-a.z)*d/l},key+' raw spawn '+d);
      report.paths.lanes.push(result);
    }
    for(const type of ['camps','crabs','objectives'])for(const [i,q] of map[type].entries()){
      const label=team+'/'+type+'/'+i;
      report.paths.camps.push({team,type,index:i,id:q.id,steps:travel(f,q,label)});
    }
  }
  const first=new Map(),maxTravel=new Map(),seen=new Set(),clashes=new Set();
  const natural=report.natural={seconds:70,tickSeconds:dt,waves:[],firstWave:[],firstSpawn:{},minionSamples:0};
  let lastEvent=0;
  for(let i=1;i<=Math.round(natural.seconds/dt);i++) {
    m.tick(dt);
    assert(!m.result,'premature match end');
    if(i===1) {
      const all=m.units.filter(u=>u.neutral163);
      assert.equal(all.length,16);assert.equal(new Set(all.map(u=>u.id)).size,16);
      assert.deepEqual(all.filter(u=>u.boss23).map(u=>u.epic163).sort(),['baron','dragon']);
      natural.neutrals=all.map(u=>{
        const def=u.boss23?map.objectives.find(o=>o.id===u.id):u.kind==='crab'?map.crabs[+u.id.slice(4)]:map.camps[+u.id.slice(4)];
        assert(def&&dist(u.home,def)<.001,'neutral home mismatch '+u.id);
        const when=u.epic163==='baron'?1200:u.epic163==='dragon'?300:u.kind==='crab'?175:['gromp','golem'].includes(u.camp)?67:55;
        assert.equal(u.first163,when);assert(!u.alive&&Math.abs(u.respawn-(when-dt))<1e-5);
        return {id:u.id,kind:u.epic163||u.camp||u.kind,first:when};
      });
    }
    const minions=m.units.filter(u=>u.kind==='minion');
    if(m.waveNo93>natural.waves.length) {
      const fresh=minions.filter(u=>!seen.has(u.id));
      assert.equal(fresh.length,24,'scheduled wave '+m.waveNo93);
      const wave={time:round(m.t),count:fresh.length};
      assert(Math.abs(m.t-(7+26*natural.waves.length))<=dt+.001,'scheduled wave time');
      natural.waves.push(wave);
      for(const u of fresh)seen.add(u.id);
      for(const team of teams)for(const lane of map.lanes) {
        const batch=fresh.filter(u=>u.lane===lane.id&&u.team===team);
        assert.deepEqual(batch.map(u=>u.role).sort(),['melee','melee','ranged','siege']);
        if(m.waveNo93!==1)continue;
        for(const u of batch) {
          assert(u.firstWave93);
          const ps=team==='A'?lane.points:lane.points.slice().reverse();
          assert.deepEqual(u.route.map(pos),ps.map(pos));
          first.set(u.id,{unit:u,start:pos(u)});maxTravel.set(u.id,0);
        }
      }
    }
    for(const u of minions)if(u.alive) {
      clear(u,'minion '+u.id+' t='+round(m.t));natural.minionSamples++;
      if(first.has(u.id))maxTravel.set(u.id,Math.max(maxTravel.get(u.id),dist(u,first.get(u.id).start)));
    }
    for(const u of m.units)if(u.neutral163&&u.alive&&!Object.hasOwn(natural.firstSpawn,u.id)) {
      assert(Math.abs(m.t-u.first163)<=dt+.001,'early/late neutral '+u.id);
      clear(u,'spawn '+u.id);natural.firstSpawn[u.id]=round(m.t);
    }
    for(const event of m.events)if(event.id>lastEvent) {
      lastEvent=Math.max(lastEvent,event.id);
      if(event.type!=='hit'||!first.has(event.from)||!first.has(event.to))continue;
      const a=first.get(event.from).unit,b=first.get(event.to).unit;
      if(a.team!==b.team&&a.lane===b.lane)clashes.add(a.lane);
    }
  }
  assert.equal(natural.waves.length,3);
  assert.equal(first.size,24);
  assert.equal(Object.keys(natural.firstSpawn).length,12);
  for(const [id,{unit:u}] of first) {
    const travel=round(maxTravel.get(id));
    assert(travel>15,id+' did not leave spawn');
    natural.firstWave.push({id,team:u.team,lane:u.lane,role:u.role,maxDisplacement:travel});
  }
  natural.clashes=[...clashes].sort();assert.deepEqual(natural.clashes,[...lanes].sort(),'first waves must exchange hits in all three lanes');
  // Isolated fixture. Wait for the normal five-second gate, then place the two
  // observers in opposing outer-tower ranges. All target and damage logic is native.
  const t=make();report.outerTowerHits=[];
  for(let i=0;i<102;i++)t.tick(dt);
  for(const lane of lanes) {
    const encounters=[];
    for(const team of teams) {
      const tower=t.units.find(u=>u.kind==='tower'&&u.team===team&&u.lane===lane&&!u.inner);
      assert(tower,'missing outer tower '+team+'/'+lane);
      const target=t.players.find(p=>p.team!==team);
      const angle=Math.atan2(-tower.z,-tower.x);
      let found=false;
      for(let i=0;i<32&&!found;i++) {
        const a=angle+i*Math.PI/16,r=Math.min(tower.range*.5,7);
        const x=tower.x+Math.cos(a)*r,z=tower.z+Math.sin(a)*r;
        if(!t.nav.walkClear24(x,z))continue;
        Object.assign(target,{x,z});
        found=t.structureTargetValid154(tower,target);
      }
      assert(found,'no visible point in outer tower range '+tower.id);
      encounters.push({tower,target,hp:target.hp});
    }
    for(let i=0;i<10;i++)t.tick(dt);
    for(const {tower,target,hp} of encounters) {
      const hit=t.events.find(e=>e.type==='structureHit154'&&e.from===tower.id&&e.to===target.id);
      assert(hit&&target.hp<hp,'no confirmed tower hit '+tower.id);
      report.outerTowerHits.push({team:tower.team,lane,tower:tower.id,target:target.id,rawDamage:hit.rawDamage,time:round(hit.time)});
    }
  }
  // Both sides field the same roster, using unmodified in-game AI.
  const roster=teams.flatMap(team=>['chen','gladiia','dionysus','exusiai','haruka'].map((hero,i)=>({hero,id:'bot'+team+i,team,bot:true})));
  const ai=make(roster),starts=ai.players.map(pos);
  assert.equal(ai.players.length,10);
  for(const [i,p] of ai.players.entries()){
    clear(p,'5v5 spawn '+i);
    assert(Core.OpeningFountain171.contains(ai.map,p.team,p),'outside own fountain '+p.id);
    assert(starts.slice(0,i).every(q=>dist(p,q)>3.49),'overlapping fountain slots');
  }
  for(let i=0;i<240;i++)ai.tick(dt);
  report.bots={seconds:round(ai.t),players:ai.players.map((p,i)=>({team:p.team,hero:p.hero,lane:p.lane,displacement:round(dist(p,starts[i]))}))};
  for(const row of report.bots.players)assert(row.displacement>5,'AI did not exit '+row.team+'/'+row.hero);
  for(const team of teams)assert(ai.snapshot(team).units.some(u=>u.kind==='hero'&&u.team===team),'invalid team snapshot');
  report.passed=true;
}
function main() {
  const report={schema:1,id:'MAP-216',passed:false,engines:{},testedAt:new Date().toISOString(),
    limitations:['Headless native match simulation, not a visual, WAN, device or performance test.',
      '70 s of normal waves with a stationary observer per side. Boss and crab timers are checked, not their full countdown.',
      'Outer tower hits use repositioned observers after the opening gate. A separate 5v5 AI match runs for 12 s.']};
  try {
    const {cfg,map,engines}=load(report);
    for(const [name,engine] of Object.entries(engines)) {
      const evidence=report.engines[name]={passed:false};
      checkEngine(engine,cfg,map,evidence);
      console.log(name,'PASS',evidence.paths.lanes.length,'lane directions,',evidence.paths.camps.length,'neutral paths,',evidence.natural.waves.length,'waves,',evidence.outerTowerHits.length,'outer tower hits');
    }
    for(const key of ['loadedMapSHA256','paths','bases','towers','outerTowerHits'])assert.deepEqual(report.engines.server[key],report.engines.offline[key],key+' differs between cores');
    assert.equal(sha(fs.readFileSync(src)),report.fileSHA256,'map changed during test');
    report.passed=true;
  } catch (error) {
    report.failure=error.stack;process.exitCode=1;console.error(error.stack);
  } finally {
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({passed:report.passed,report:rel(out),sha256:sha(fs.readFileSync(out))}));
  }
}
if(require.main===module)main();
module.exports={checkEngine,arenaFromServer};
