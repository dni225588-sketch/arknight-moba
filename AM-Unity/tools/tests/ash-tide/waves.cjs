'use strict';
// Directly use the Windows standalone preparation from the local project.
// This test only observes Match state. Both scenarios use the real launch and tick entry points.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const project=path.resolve(__dirname,'../../..');
const {game,battle,tick,normal,reseed,config}=require(path.join(project,'tools/tests/windows-match-fixture.cjs'));
const key='ash-tide-11',scenario=process.argv[2]||'solo',idle=scenario==='lanes';
assert(['solo','lanes'].includes(scenario));
const seed=17;
reseed(seed);
const settings={...normal,hero:'chen',map:key,grandSanctuary:true,team:'A',record:false};
if(idle)settings.seats=['chen','exusiai','ray','hellagur','zuole','logos','ceobe','jian','wang','silence2'].map((hero,i)=>({
 id:i===0?'local':'pilot'+i,team:i<5?'A':'E',hero,name:'seat '+i,bot:false,connected:true,summons:normal.summons
}));
const board=JSON.parse(game.ashBeginSolo87(settings)).map,m=battle(),nav=m.nav,grid=vm.runInContext('walkGrid',game);
assert.equal(board.id,key);assert.equal(m.map.id,key);assert.equal(m.players.length,10);assert.equal(m.players.filter(u=>u.bot).length,idle?0:9);
assert.equal(board.walls23.length,93);assert.equal(board.brushes.length,39);assert.equal(nav.laneMapSignature176,424336412);
assert.equal(grid.current(),true);
assert.equal(m.c.balanceP0,true);
const raw=JSON.parse(fs.readFileSync(path.join(project,'game/lan-config.json'),'utf8'));
assert.deepEqual(raw.maps17[key],config.maps17[key]);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),round=(n,p=3)=>Number.isFinite(n)?+n.toFixed(p):null,point=u=>({x:u.x,z:u.z});
const tracked=new Map(),crosses=[],groups={},seen=new Set(),teams=['A','E'],lanes=['top','mid','bot'],errors=[],notices=[],spawns=[];
for(const w of [1,2])for(const l of lanes)for(const t of teams)groups[w+'-'+l+'-'+t]=[];
const relevant=(u)=>u.kind==='minion' && !u.boss23 && !u.harvester171 && lanes.includes(u.lane) && teams.includes(u.team);
const trackAtContact=(r,kind,other)=>{
 const time=round(m.t);
 if(!r.contact)r.contact={time,kind,other:other?.id,otherKind:other?.kind,otherTeam:other?.team,x:round(r.u.x),z:round(r.u.z)};
 if(kind==='outgoing'&&!r.firstAttack)r.firstAttack=time;
 if(kind==='incoming'&&!r.firstAttacked)r.firstAttacked=time;
 if(kind==='hp'&&!r.firstDamage)r.firstDamage=time;
 if(kind==='target'&&!r.firstTarget)r.firstTarget=time;
 if((kind==='outgoing'||kind==='incoming')&&other?.kind==='minion'&&other.team!==r.u.team&&!r.firstTrade)r.firstTrade=time;
};
let eventId=0,prevWave=0,step=0;
const start=m.t;
for(;step<2200&&!m.result;step++){
 tick();
 const t=m.t,rows=m.units,byId=new Map(rows.map(u=>[u.id,u]));
 if((m.waveNo93||0)>prevWave){
   prevWave=m.waveNo93;
   if(prevWave<=2)spawns.push({wave:prevWave,tick:step+1,time:round(t),count:0});
 }
 for(const u of rows){
  if(!relevant(u)||seen.has(u.id))continue;seen.add(u.id);
  if(prevWave>2)continue;
  const wave=prevWave,gid=wave+'-'+u.lane+'-'+u.team;
  const base=u.team==='A'?board.allyBase:board.enemyBase;
  const route=board.lanes.find(l=>l.id===u.lane).points,expected=u.team==='A'?route.slice():route.slice().reverse();
  // P0 leaves each waypoint index intact and replaces only the launch point.
  expected[0]=base;
  const pathMatch=expected.length===u.route?.length&&expected.every((q,i)=>dist(q,u.route[i])<1e-6);
  const r={u,id:u.id,gid,wave,lane:u.lane,team:u.team,role:u.role,born:round(t),spawn:point(u),spawnRadius:dist(base,u),pathMatch,firstWave:!!u.firstWave93,
      prev:point(u),prevHP:u.hp,anchor:point(u),anchorAt:t,preIdle:0,noOrderIdle:0,freeAnchor:point(u),freeSince:t,
      moved:0,maxProgress:0,samples:0,wall:0,segment:0,gridMismatch:0,reached:0,contact:null,firstAttack:null,firstTrade:null,firstAttacked:null,firstDamage:null,firstTarget:null,death:null};
  if(!pathMatch)errors.push('wrong route '+u.id);if(wave===1!==r.firstWave)errors.push('wrong wave flag '+u.id);
  // Staggered departures use the same slot. Compare bodies on the same tick.
  const spawn=spawns.at(-1);
  for(const other of tracked.values())if(other.wave===wave&&other.u.alive){
   const gap=dist(other.u,u);
   spawn.minSpacing=Math.min(spawn.minSpacing??Infinity,gap);
   if(gap+1e-6<u.bodyRadius189+other.u.bodyRadius189)errors.push("initial formation overlap "+other.id+"/"+u.id);
  }
  tracked.set(u.id,r);groups[gid].push(r);spawn.count++;
 }
 for(const e of m.events){
  if(e.id<=eventId)continue;eventId=e.id;
  if(e.type!=='attack'||!e.from||!e.to||e.healing1512||e.whiff)continue;
  const a=tracked.get(e.from),d=tracked.get(e.to),from=byId.get(e.from)||a?.u,to=byId.get(e.to)||d?.u;
  if(!from||!to||from.team===to.team)continue;
  if(a)trackAtContact(a,'outgoing',to);
  if(d)trackAtContact(d,'incoming',from);
 }
 for(const r of tracked.values()){
   if(r.death!==null)continue;
   const u=byId.get(r.id)||r.u;
   if(![u.x,u.z,u.hp].every(Number.isFinite))throw Error('non-finite state '+u.id);
   if(u.hp<r.prevHP-.001)trackAtContact(r,'hp');
   if(!u.alive||!byId.has(r.id)){r.death=round(t);continue;}
   const q=byId.get(u.laneTarget170||u.target);
   if(q&&q.team!==u.team&&!r.firstTarget)r.firstTarget=round(t);
   r.samples++;
   if(!nav.walkClear24(u.x,u.z)){
    r.wall++;if(crosses.length<12)crosses.push({type:'center',id:u.id,t:round(t),x:u.x,z:u.z});
   }
   if(grid.point(u.x,u.z)!==nav.walkClear24(u.x,u.z))r.gridMismatch++;
   if(dist(u,r.prev)>.0001&&!nav.walkLine24(r.prev,u)){
    r.segment++;if(crosses.length<12)crosses.push({type:'segment',id:u.id,t:round(t),x:u.x,z:u.z,prev:r.prev,target:q?.id});
   }
   r.moved+=dist(u,r.prev);r.maxProgress=Math.max(r.maxProgress,dist(r.spawn,u));r.reached=Math.max(r.reached,u.routeIndex||0);
   if(!r.contact&&!r.firstTarget){
    if(dist(u,r.anchor)>=.5){r.anchor=point(u);r.anchorAt=t;}
    else r.preIdle=Math.max(r.preIdle,t-r.anchorAt);
   }
   if(q||u.stun>0||u.root23>0||u.cd>0||dist(u,r.freeAnchor)>=.5){r.freeAnchor=point(u);r.freeSince=t;}
   else r.noOrderIdle=Math.max(r.noOrderIdle,t-r.freeSince);
   r.prev=point(u);r.prevHP=u.hp;
 }
 if(prevWave>=2&&[...tracked.values()].every(r=>r.death!==null))break;
}
const fields=['group','count','born','firstTarget','firstAttack','firstTrade','firstDamage','contacted','minAdvance','maxIdle','walls','segments','dead'];
const summary=Object.entries(groups).map(([group,a])=>{
 const sum=k=>a.reduce((n,v)=>n+v[k],0),first=k=>round(Math.min(...a.map(r=>r[k]).filter(Number.isFinite)));
 const roles=a.map(r=>r.role).sort().join('/');
 const record={group,count:a.length,born:first('born'),firstTarget:first('firstTarget'),firstAttack:first('firstAttack'),firstTrade:first('firstTrade'),firstDamage:first('firstDamage'),
  contacted:a.filter(r=>r.contact).length,minAdvance:round(Math.min(...a.map(r=>r.maxProgress)),2),maxAdvance:round(Math.max(...a.map(r=>r.maxProgress)),2),
  maxIdle:round(Math.max(...a.map(r=>r.noOrderIdle))),preIdle:round(Math.max(...a.map(r=>r.preIdle))),walls:sum('wall'),segments:sum('segment'),samples:sum('samples'),gridMismatch:sum('gridMismatch'),dead:a.filter(r=>r.death!==null).length,roles,
  minSpawnR:round(Math.min(...a.map(r=>r.spawnRadius))),maxSpawnR:round(Math.max(...a.map(r=>r.spawnRadius)))};
 if(a.length!==4||roles!=='melee/melee/ranged/siege')errors.push(group+' unexpected composition: '+roles);
 if(record.minAdvance<40)errors.push(group+' insufficient movement');
 // A P0 soldier in combat may need the six-second wall recovery. Apply
 // the ordinary navigation suite's eight-second cap after acquisition.
 if(record.preIdle>=3 || record.maxIdle>=8)errors.push(group+' stalled');
 if(record.maxIdle>=3)notices.push(group+' post-contact wait '+record.maxIdle+'s');
 for(let j=1;j<a.length;j++)if(Math.abs(a[j].born-a[0].born-j*5/5.8)>.051)
  errors.push(group+' incorrect departure spacing');
 if(record.contacted!==4)errors.push(group+' incomplete combat');
 if(record.gridMismatch||record.walls||record.segments)errors.push(group+' invalid positions or movement segments');
 if(!record.firstTrade)notices.push(group+' did not exchange minion attacks');
 return record;
});
for(const s of spawns)s.minSpacing=round(s.minSpacing);
const result={scenario,seed,options:{mode:idle?'10 idle seats, no commands':'1 local idle + 9 AI, no commands',map:key,hero:'chen'},start,until:round(m.t),spawns,
 measured:'Each 50 ms tick. Birth positions taken at the end of the birth tick. First attack is a confirmed outgoing attack event. First trade is an attack event between enemy lane minions. Contact also counts incoming attack or HP reduction. Idle means displacement <0.5 while free of target, cooldown, stun and root. Pre-idle ends on the first enemy acquisition or attack. Movement compared with exact nav.walkClear24 and nav.walkLine24 and the match grid. Later waves proceed normally and are excluded.',
 elapsed:spawns.length===2?round(spawns[1].time-spawns[0].time):null,samples:summary.reduce((n,r)=>n+r.samples,0),tracked:tracked.size,
 contacts:[...tracked.values()].filter(r=>r.contact).length,summary,errors,notices,crosses,
 minions:[...tracked.values()].map(({u,anchor,anchorAt,freeAnchor,freeSince,prev,prevHP,...r})=>({...r,preIdle:round(r.preIdle),noOrderIdle:round(r.noOrderIdle),maxProgress:round(r.maxProgress),moved:round(r.moved)}))};
if(result.tracked!==48||spawns.length!==2||Math.abs(result.elapsed-30)>.051||Math.abs(spawns[0].time-7)>.051)errors.push('wrong spawn count or timing');
if(spawns.some(s=>s.count!==24||!(s.minSpacing>0)))errors.push('incomplete formation');
if(process.argv[3])fs.writeFileSync(path.resolve(process.argv[3]),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(scenario,spawns,'elapsed',result.elapsed,'until',result.until,'samples',result.samples,'contacted',result.contacts);
console.log(fields.join('\t'));summary.forEach(r=>console.log(fields.map(f=>r[f]??'-').join('\t')));
console.log('anomalies',crosses,'notes',notices,errors.length?'FAIL':'PASS',errors);
if(errors.length)process.exitCode=1;
