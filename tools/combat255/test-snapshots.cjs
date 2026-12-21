'use strict';
// Replay view and reconnects can begin without a towerDestroyed event.
// Run the shipped client filter against snapshots produced by each real Match.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const candidate=JSON.parse(fs.readFileSync('.local/combat255/'+tag+'.json')),root=candidate.game;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const cfg=JSON.parse(read('lan-config.json')),rt=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]);
const {bodyStart,bodyEnd}=browserCoreRange(rt),runtimeSHA256=W.sha(rt);assert.equal(candidate.fingerprint.runtimeSHA256,runtimeSHA256);
const i=rt.indexOf('let viewHulls255=null;'),end=rt.indexOf('function lanStartView(snap)',i);
assert(i>0&&end>i);
const filter=new Function('CORE23','MAP','SOLIDS','let MAP_NAV_CACHE9,solidGrid;'+rt.slice(i,end)+';return s=>{syncTowerHulls255(s);return playSolids255()};');
function load(s){const mod={exports:{}};new Function('module','exports','require',s)(mod,mod.exports,require);return mod.exports;}
const server=load(read('lan-core.cjs')),browser=load(rt.slice(bodyStart,bodyEnd));
const scenarios=[];
for(const [type,engine] of [['server',server],['offline',browser]])for(const r of Object.values(cfg.maps17)){
 const m=new engine.Match({...cfg,...r},[{hero:'gladiia',id:'a',team:'A'},{hero:'chen',id:'b',team:'E'}],{fillAI:false});
 const snap=()=>JSON.parse(JSON.stringify({...m.snapshot('A'),events:[]}));
 const fresh=snap(),first=m.units.find(u=>u.id==='towerE5')||m.units.find(u=>u.kind==='tower'&&u.team==='E');
 const next=()=>filter(browser,r.map,r.solids);
 const view=next();
 assert.equal(view(fresh),r.solids);
 const test=()=>{
  const current=snap(),restart=next();
  const points=view(current);
  assert.deepEqual(points,m.nav.s);
  assert.deepEqual(restart(current),points);
  assert.equal(view(current),points);
  assert.deepEqual(restart(fresh),r.solids);
  assert.deepEqual(restart(current),points);
  return points.length;
 };
 m.damage(m.players[0],first,1e5,false,true);assert(!first.alive);
 const afterOne=test();
 const second=m.units.find(u=>u.id==='towerA5')||m.units.find(u=>u.kind==='tower'&&u.team==='A');
 m.damage(m.players[1],second,1e5,false,true);assert(!second.alive);
 const afterTwo=test();
 if(r.map.arena160)assert(r.solids.length>afterOne&&afterOne>afterTwo);
 else assert.equal(afterTwo,r.solids.length);
 assert.deepEqual(view(fresh),r.solids);
 scenarios.push({type,map:r.map.id,initial:r.solids.length,afterOne,afterTwo});
}
const report={task:'COMBAT255-03',passed:true,runtimeSHA256,scenarios,harnessSHA256:W.fileHash(__filename),scope:'Real Match snapshots, serialized without event history. Client filter on reconnect and rewind, without network transport.'};
fs.writeFileSync('reports/combat255/'+tag+'/snapshots.json',JSON.stringify(report,null,2)+'\n');
console.log(scenarios);
