'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const W=require('../../tools/workflow.cjs'),{browserCoreRange}=require('../../tools/add-theresis.cjs');
const root=path.resolve(__dirname,'..','..'),read=f=>fs.readFileSync(f,'utf8');
const duel='prts-duel149h';
function load(file){
  const entry=JSON.parse(read(path.resolve(file))),ctx=W.context(root,entry),{meta,fp}=ctx;
  const game=W.verifyGame(path.join(root,meta.game),ctx,{full:false});
  const runtime=read(path.join(game,'assets',meta.runtime)),cfg=JSON.parse(read(path.join(game,'lan-config.json')));
  assert.equal(W.sha(runtime),fp.runtimeSHA256);
  const out=path.resolve(root,'reports/duke234/trial-'+fp.runtimeSHA256.slice(0,12));
  fs.mkdirSync(out,{recursive:true});
  return {entry,ctx,game,meta,fp,runtime,cfg,out};
}
function exercise(Core,b){
  const {DukeTrial234:trial}=Core;
  const original=b.maps17[duel],newConfig=()=>trial.createConfig(b);
  const seats=[{id:'local23',hero:'ulpian',name:'博士',team:'A',bot:false},
    {id:'duke-trial-ai',name:'AI',team:'E',hero:'duke234',bot:true}];
  const create=(config=newConfig(),s=seats)=>new Core.Match(config,s,{fillAI:false});
  assert.deepEqual(newConfig().map,original.map);
  assert.deepEqual(newConfig().solids,original.solids);
  assert.throws(()=>create({...newConfig(),training176:true}),/试炼/);
  assert.throws(()=>create({...newConfig(),hex206:{enabled:true}}),/试炼/);
  assert.throws(()=>create(newConfig(),[seats[0],{...seats[1],bot:false}]),/试炼/);
  assert.throws(()=>create(newConfig(),[seats[0],{...seats[1],hero:'chen'}]),/试炼/);
  const m=create(),nav=m.nav,center={x:0,z:0},pathTests=[];
  assert.equal(m.teamSize149h,1);assert.equal(m.map.lanes.length,1);
  assert.equal(m.units.filter(u=>u.kind==='tower').length,2);
  assert.equal(m.devAllowed101(),false);
  assert.equal(m.intent('local23',{type:'training176',action:'controls',ai:false}),false);
  for(const end of [...m.map.brushes,...m.map.fountains28]){
    const way=nav.path(center,end);
    assert(nav.walkClear24(end.x,end.z)&&way.length&&nav.walkLine24(way.at(-1),end));
    assert.deepEqual(way.at(-1),nav.point(nav.cell(end)));
    for(const p of way)assert(nav.walkClear24(p.x,p.z));
    pathTests.push({target:end.id||end.team,count:way.length});
  }
  for(const wall of m.map.walls23.filter(o=>o.id.startsWith('duel-wing'))){
    const center=k=>wall.points.reduce((n,pt)=>n+pt[k],0)/wall.points.length;
    assert(!nav.walkClear24(center('x'),center('z')),wall.id);
  }
  for(const brush of m.map.brushes){
    const unit={x:brush.x,z:brush.z,team:'E',kind:'hero'};
    const visible=s=>Core.BRUSH9.visible(m.map,'A',unit,[{...s,r:30}],6);
    assert(!visible(center)&&visible(unit));
  }
  const ordinary={...b,...structuredClone(original)};
  if(trial.assertAccess)assert.throws(()=>create(ordinary),/普通对局AI不能选择血魔大君/);
  const normal=create(ordinary,[seats[0],{...seats[1],bot:false,dukeTrialUnlocked:true}]);
  const old=create(Core.TheresisTrial.createTheresisTrialConfig(b),[seats[0],{...seats[1],hero:'theresis'}]);
  const first=m.players[1],spawn={x:first.x,z:first.z};
  const step=match=>{for(let i=0;i<160;i++)match.tick(.05);};
  const lane=match=>match.units.filter(u=>u.kind==='minion'&&u.firstWave93&&u.route);
  const row=u=>({role:u.role,hp:u.maxHp,ad:u.ad,gold:u.gold,range:u.range,armor:u.armor,mr:u.mr,speed:u.speed,route:u.route,lane:u.lane});
  step(m);step(old);step(normal);
  const soldiers=lane(m);
  assert.equal(soldiers.length,8);
  assert(soldiers.every(u=>nav.walkClear24(u.x,u.z)));
  assert.equal(old.theresisTrialState.initialized,true);
  assert(!m.theresisTrialState && !m.c.theresisTrial && !m.snapshot().theresisTrial);
  assert(lane(old).every(u=>!u.dukeWave234));
  assert(lane(normal).every(u=>!u.dukeWave234));
  assert.deepEqual(lane(old).map(row),lane(normal).map(row));
  const view=m.snapshot().units;
  for(const [i,s] of soldiers.entries()){
    const base=row(lane(normal)[i]);
    if(s.team==='A'){assert.equal(s.dukeWave234,undefined);assert.deepEqual(row(s),base);continue;}
    const v=view.find(u=>u.id===s.id);
    assert.equal(s.dukeWave234,s.role==='melee'?'touch':'gift');
    assert.equal(v.dukeWave234,s.dukeWave234);
    assert.equal(v.name,s.role==='melee'?'大君之触':'大君之赐');
    assert.deepEqual(row(s),{...base,hp:Math.round(base.hp*1.1),ad:Math.round(base.ad*1.08)});
  }
  const historical=lane(old).length,crossed=[],botDist=Math.hypot(first.x-spawn.x,first.z-spawn.z);
  assert(botDist>10,'trial rival stayed at spawn');
  for(let i=0;i<520;i++){
    m.tick(.05);
    for(const e of m.events)if(e.type==='hit' && e.time>m.t-.05 && e.from===first.id)
      crossed.push({to:e.to,at:e.time});
  }
  assert(crossed.length,'trial rival did not deal damage');
  // A separate controlled fixture isolates the 1v1 boss behavior at execution range.
  const fight=create(),[opponent,rival]=fight.players;
  fight.t=22;
  Object.assign(rival,{x:5,z:5,level:16,skillLv:[5,5,3],cd:999,mp:100});
  fight.stats(rival);
  Object.assign(opponent,{x:0,z:0,hp:1,level:15,skillLv:[5,5,3],cd:999});
  const actions=[];
  for(let i=0;i<150;i++){
    fight.tick(.05);
    for(const ev of fight.events){
      if(ev.type==='duke234' && ev.from===rival.id && !actions.some(a=>a.id===ev.id))
        actions.push({id:ev.id,action:ev.action,t:ev.time});
    }
  }
  const taken=actions.find(a=>a.action==='take'),returned=actions.find(a=>a.action==='return');
  assert(taken&&returned&&Math.abs(returned.t-taken.t-5)<.051);
  assert.equal(opponent.deaths,1);assert.equal(rival.kills,1);assert.equal(rival.hero,'duke234');
  // Move each engine to the old chest trigger, preserving real tick ownership.
  normal.t=119.99;normal.tick(.05);
  assert(!normal.units.some(u=>u.kind==='trialChest'));
  const verdicts=[];
  for(const match of [old,m]){
    match.t=119.99;match.tick(.05);
    const chests=match.units.filter(u=>u.kind==='trialChest'&&u.alive).length;
    assert.equal(chests,2);
    for(const box of match.units.filter(u=>u.kind==='trialChest'&&u.alive))assert.equal(box.maxHp,match===old?3000:4500);
    const a=match.players[0];
    for(const kind of ['tower','base'])for(const u of match.units.filter(v=>v.team==='E'&&v.kind===kind)){
      a.x=u.x-1;a.z=u.z;match.damage(a,u,1e7,false,true,null,true);
    }
    const snap=match.snapshot('A');
    assert.equal(snap.winner,'A');
    assert.equal(!!snap.theresisTrial?.completion,match===old);
    verdicts.push({hero:match.players[1].hero,chests,winner:snap.winner,legacyGrant:!!snap.theresisTrial?.completion});
  }
  return {pathTests,collision:m.map.walls23.length,brushes:m.map.brushes.length,bossExecution:actions,verdicts,
    spawnToEightSeconds:botDist,firstHit:crossed[0],oldTrialMinions:historical,
    wave:soldiers.map(u=>({team:u.team,id:u.id,role:u.role,name:u.name,maxHp:u.maxHp,ad:u.ad,gold:u.gold})),
    ordinaryMirrorsUnaffected:true,legacyTrialUnchanged:true,invalidModesRejected:true};
}
function run(file){
  const {runtime,cfg,game,fp,out}=load(file),{bodyStart,bodyEnd}=browserCoreRange(runtime);
  const report={task:'BOSS-234-01',fingerprint:fp,runtimeSHA256:fp.runtimeSHA256,harnessSHA256:W.fileHash(__filename),
    method:'Node two-engine Match tests, unmodified defaults. One-lane navigation only. No real-device or visual claim.',engines:{}};
  const prev=require('../../docs/releases/THER-233-m2-source.json');
  const parent=JSON.parse(read(path.join(root,prev.game,'lan-config.json')));
  assert.deepEqual(cfg.maps17,parent.maps17);
  assert.deepEqual(cfg.map,parent.map);
  const parentRuntime=read(path.join(root,prev.game,'assets',prev.runtime));
  assert.equal(W.sha(parentRuntime),prev.runtimeSHA256);
  const resolve=source=>new Function('MAP','location','localStorage',
    source.slice(source.indexOf('const MAP_ART184 = (() => {'),source.indexOf('function mapArt184()'))+'\nreturn MAP_ART184.active;');
  const currentArt=resolve(runtime),parentArt=resolve(parentRuntime);
  report.profiles=[];
  for(const {map} of Object.values(cfg.maps17))for(const target of ['','legacy183','laterano216','sanguine231']){
    const args=[map,{search:'?mapArt184='+target,href:'http://localhost'},{getItem(){return null;}}];
    const active=currentArt(...args),before=parentArt(...args);
    assert.equal(active,map.id===duel&&target==='sanguine231'?target:before);
    report.profiles.push({map:map.id,requested:target,active,before});
  }
  for(const [name,source] of Object.entries({server:read(path.join(game,'lan-core.cjs')),offline:runtime.slice(bodyStart,bodyEnd)})){
    const filename=path.join(game,name+'.cjs'),mod=new Module(filename);
    mod.filename=filename;mod.paths=Module._nodeModulePaths(game);
    mod._compile(source,filename);report.engines[name]=exercise(mod.exports,structuredClone(cfg));
  }
  assert.deepEqual(report.engines.server.wave,report.engines.offline.wave);
  report.passed=true;
  fs.writeFileSync(path.join(out,'engines.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Trial engines passed:',out,report.engines.server.firstHit);
}
if(require.main===module)run(process.argv[2]);
module.exports={exercise,load};
