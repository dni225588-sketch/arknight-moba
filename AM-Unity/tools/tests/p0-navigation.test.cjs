'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const resources=path.resolve(__dirname,'../../unity/Assets/Resources');
const read=f=>fs.readFileSync(path.join(resources,f),'utf8');
const gameSrc=fs.readFileSync(path.join(resources,'../../../game/lan-core.cjs'),'utf8');
const bridge=read('LocalMatch.js.txt');
const spring=read('../Scripts/Battle/Skills/SpringRules.cs').match(/Source=@"([\s\S]*?)"; } }/)[1].replaceAll('""','"');
const forest='sanctuary-forest-185',arena='summoners-rift-14-1',tide='ash-tide-11';
const heroes=['chen','gladiia','ceobe','exusiai','saria','ulpian','texas2','logos','schwarz','haruka'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const round=x=>Math.round(x*1000)/1000;
const coords=p=>[round(p.x),round(p.z)];
function begin(map,solo=false,training=false,record=false,lineup=heroes){
 const api=new Function('module',[gameSrc,read('Match/Draft.bytes'),read('Match/Studio.bytes'),bridge,spring].join('\n;\n')+
 '\n;return {BRUSH9,Arena160,ashBeginRoom,ashBeginSolo87,ashCatalog,ashLocalTick,ashRoomView,ashRemoteOrder,'+
 'ashReplayFrame,ashOpenReplay,ashReadChunk,ashDrainReplay,ashFinishReplay,'+
 'live:()=>({m:battle,dt:tickSeconds,grid:walkGrid}),core:module.exports};')({exports:{}});
 const config=JSON.parse(read('Match/Config.bytes'));
 // Historical 20/40 Hz traces depend on precise wall coordinates. Only the
 // replay fixture needs this board. No old map is shipped in the catalogue.
 if(map===arena)config.maps17[arena]={...structuredClone(require('./fixtures/navigation-archive.json')),solids:[]};
 api.ashCatalog(config);
 const seats=lineup.map((hero,i)=>({hero,id:i?'seat'+i:'local',team:i<5?'A':'E',bot:false,theresisTrialUnlocked:hero==='theresis'}));
 const deployed=JSON.parse((solo?api.ashBeginSolo87:api.ashBeginRoom)({map,grandSanctuary:true,hero:lineup[0],team:'A',seats,training,record})).map;
 const {m,dt,grid}=api.live();
 assert.equal(m.c.balanceP0,!training);
 assert.equal(m.nav.laneMapSignature176,map===arena?1644994475:map===tide?424336412:863213069);
 assert.ok(grid.current());
 return {m,dt,grid,api,deployed,step:()=>api.ashLocalTick()};
}
// Real 5v5 bridge and movement rules, without waiting for the Unity asset bake.
// P0_NAV_TEN=1 additionally runs the first ten waves of each map/mode serially.
const test=require('node:test');
const os=require('node:os');
if(process.env.P0_NAV_TEN==='1')os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL);

test('arena cover is playable, immutable at source and exported at the real interaction anchors',()=>{
 const {api,m,deployed}=begin(arena);
 const legacy=begin(arena,true,true);
 const changed=[];
 let covered=0,blocked=0;
 for(const b of m.map.brushes){
  const old=legacy.m.map.brushes.find(u=>u.id===b.id);
  const dst=deployed.brushes.find(u=>u.id===b.id);
  assert.equal(distance(dst,b),0);
  assert.deepEqual(old.points28,b.points28);
  assert.ok(api.BRUSH9.contains(b,b)&&m.nav.walkClear24(b.x,b.z));
  for(const team of ['A','E']){
   const start=m.players.find(p=>p.team===team),waypoints=m.nav.path(start,b);
   assert.ok(waypoints.length&&distance(waypoints.at(-1),b)<1e-6,team+' cannot reach '+b.id);
  }
  if(distance(b,old)>0){
   changed.push(b.id);
   assert.equal(m.nav.walkClear24(old.x,old.z),false);
   assert.equal(legacy.api.BRUSH9.contains(old,old),true);
   assert.equal(api.BRUSH9.contains(b,old),false);
  }
  const xs=b.points28.map(p=>p.x),zs=b.points28.map(p=>p.z);
  const xmax=Math.max(...xs),zmax=Math.max(...zs);
  for(let x=Math.floor(Math.min(...xs))+.125;x<xmax;x+=.25){
   for(let z=Math.floor(Math.min(...zs))+.125;z<zmax;z+=.25){
    const p={x,z},inside=api.Arena160.inside(p,b.points28);
    const legal=inside&&m.nav.walkClear24(x,z);
    assert.equal(api.BRUSH9.contains(b,p),legal);
    if(legal)covered++;else if(inside)blocked++;
   }
  }
 }
 assert.deepEqual(changed.sort(),['sr-grass-018','sr-grass-021','sr-grass-022','sr-grass-025']);
 assert.ok(covered>18000&&blocked>6000);
});

test('terrain sight clips both teams at permanent walls, including detectors, but not tower plinths',()=>{
 for(const [id,x,z] of [[forest,2,36],[arena,8,2],[tide,26,10]]){
  const {m,api,deployed}=begin(id);
  assert.deepEqual(deployed.sightWalls,m.map.sightWalls);
  assert.equal(deployed.sightWalls.length,id===forest?36:id===tide?69:70);
  for(const tower of m.units.filter(u=>u.kind==='tower')){
   const hull=api.core.Match.towerHull255(m.nav,tower);
   assert.ok(!deployed.sightWalls.includes(hull.id));
   assert.ok(m.visible('A',tower,[]));
  }
  const eye={x,z,r:26,detectR:26},target={x:x+8,z,team:'E',kind:'hero'};
  assert.ok([eye,target].every(t=>m.nav.walkClear24(t.x,t.z)&&!api.BRUSH9.at(m.map,t)));
  assert.ok(!m.visible('A',target,[eye]));
  assert.ok(!m.visible('E',{...eye,team:'A'},[{...target,r:26}]));
  assert.ok(m.visible('A',target,[eye,{x:x+9,z,r:2}]));
  assert.ok(m.visible('A',{...target,revealed:{A:12}},[eye]));
  const hiddenWard={...target,id:'ward160-1',kind:'supportWard',hp:3,end:100};
  m.visionSources=()=>[eye];
  assert.equal(m.itemWardVisible160('A',hiddenWard),false);
 }
});

test('terrain contour follows clear lanes in both directions and survives team packets and replay',()=>{
 for(const id of [forest,arena]){
  const {m,api}=begin(id,false,false,true);
  const me=m.players[0],other=m.players[5];
  m.t=10;
  Object.assign(me,{x:23,z:23});
  Object.assign(other,{x:23,z:23});
  const source=rows=>rows.find(v=>v.kind==='hero'&&v.x===23&&v.z===23);
  const eye=source(m.visionSources('A')),radii=eye.sightRadii.slice();
  assert.equal(radii.length,32);
  assert.ok(radii.every(r=>Number.isInteger(r)&&r>=130&&r<=323));
  assert.ok(radii[4]>=300 && radii[20]>=300 && Math.max(...radii)>2*Math.min(...radii));
  if(id===forest)assert.ok(radii[29]>radii[26]+60 && radii[29]>radii[31]+60,'side path opens independently');
  assert.deepEqual(source(m.visionSources('E')).sightRadii,radii);
  const clear=(bearing,expected)=>{
   const angle=bearing*Math.PI/16;
   const target={x:23+26*Math.cos(angle),z:23+26*Math.sin(angle),kind:'minion',team:'E',alive:true};
   assert.ok(m.nav.walkClear24(target.x,target.z));
   assert.ok(m.visible('A',target,[{...eye,r:30,sightRadii:null}]),'fixture is unobstructed');
   assert.equal(m.visible('A',target,[eye]),expected);
  };
  clear(4,true);
  clear(20,true);
  clear(id===forest?28:8,false);
  me.face*=-1;
  assert.deepEqual(source(m.visionSources('A')).sightRadii,radii);
  for(const compact of [false,true]){
   const view=JSON.parse(api.ashRoomView({team:'A',compact}));
   assert.deepEqual(source(view.vision).sightRadii,radii);
  }
  m.captureReplay165(true);
  m.t=11;
  me.x=me.z=0;
  assert.notDeepEqual(m.visionSources('A').find(v=>v.kind==='hero'&&v.x===0&&v.z===0).sightRadii,radii);
  assert.deepEqual(eye.sightRadii,radii);
  const meta=JSON.parse(api.ashFinishReplay());
  api.ashOpenReplay(meta);
  api.ashReadChunk(JSON.parse(api.ashDrainReplay()));
  const play=JSON.parse(api.ashReplayFrame({time:10,previous:-1,team:'A'}));
  assert.deepEqual(source(play.vision).sightRadii,radii);
 }
});

test('sanctuary brush blocks the ground behind it, permits looking out and respects detection reach',()=>{
 const {m,api}=begin(forest);
 for(const sign of [-1,1]){
  const point=k=>({x:-k*sign,z:k*sign,r:26,team:'E',kind:'hero'});
  const eye=point(9),inside=point(16),far=point(21);
  assert.ok(!api.BRUSH9.at(m.map,eye)&&api.BRUSH9.at(m.map,inside)&&!api.BRUSH9.at(m.map,far));
  assert.equal(m.visible('A',inside,[eye]),false);
  assert.equal(m.visible('A',far,[eye]),false);
  assert.ok(m.visible('A',point(17),[inside])&&m.visible('A',far,[inside])&&m.visible('A',eye,[inside]));
  eye.detectR=14;
  assert.ok(m.visible('A',inside,[eye])&&!m.visible('A',far,[eye]));
  assert.ok(m.visible('A',far,[eye,inside]));
  assert.ok(!m.visible('A',far,[{...inside,r:6}]));
 }
});

test('sanctuary wall hides a target from attacks, both guest views and replay until a ward sees it',()=>{
 const lineup=['typhon',...heroes.slice(1)];
 const {m,api}=begin(forest,false,false,true,lineup);
 const [me,,,,,enemy]=m.players;
 m.t=10;
 Object.assign(me,{x:2,z:36});Object.assign(enemy,{x:10,z:36});
 const attack=()=>api.ashRemoteOrder({player:me.id,order:{type:'attack',action:'cursorAttack',
  target:enemy.id,p:{x:enemy.x,z:enemy.z}}});
 const seen=view=>view.units.some(u=>u.id===enemy.id);
 const packet=(team,compact)=>JSON.parse(api.ashRoomView({team,compact}));
 assert.ok(distance(me,enemy)<me.range&&!m.enemies(me,me.range).includes(enemy));
 assert.equal(attack(),'rejected');
 for(const compact of [false,true]){
  assert.ok(!seen(packet('A',compact)));
  assert.ok(seen(packet('E',compact)));
 }
 m.captureReplay165(true);
 m.t=11;
 m.wards160=[{id:'ward160-1',team:'A',kind:'farWard',x:11,z:36,hp:1,r:12,end:100,owner:me.id}];
 assert.equal(attack(),'ok');
 for(const compact of [false,true])assert.ok(seen(packet('A',compact)));
 const meta=JSON.parse(api.ashFinishReplay());
 assert.deepEqual(JSON.parse(api.ashOpenReplay(meta)).map.sightWalls,m.map.sightWalls);
 api.ashReadChunk(JSON.parse(api.ashDrainReplay()));
 const play=(time,team)=>JSON.parse(api.ashReplayFrame({time,previous:-1,team}));
 assert.ok(!seen(play(10,'A'))&&seen(play(10,'all'))&&seen(play(11,'A')));
});

const links=[["towerE4","sr-wall-074"],["towerE5","sr-wall-050"],["towerA4","sr-wall-016"],["towerA5","sr-wall-039"]];
function closest(A,B){
 let best={d:Infinity};
 for(const [a,b,r] of [[A,B,true],[B,A,false]]) for (const p of a)for(let i=0;i<b.length;i++){
  const u=b[i],v=b[(i+1)%b.length],dx=v.x-u.x,dz=v.z-u.z;
  const t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.z-u.z)*dz)/(dx*dx+dz*dz)));
  const q={x:u.x+dx*t,z:u.z+dz*t},d=distance(p,q);
  if(d<best.d)best={a:r?p:q,b:r?q:p,d};
 }
 return best;
}
test('the current footprint file agrees with all tower hulls and each demolished hull leaves the other colliders intact',()=>{
 const outlines=JSON.parse(read('Match/TowerFootprints254.json'));
 // Tide includes all 22 hulls in its static map, already in world coordinates.
 const baked=JSON.parse(read('Match/Config.bytes')).maps17[tide].map.walls23;
 for(const map of [forest,tide])for(const solo of [true,false]){
  const {m,grid}=begin(map,solo),towers=m.units.filter(q=>q.kind==='tower'),hulls=new Set();
  assert.equal(towers.length,22);
  if(solo)towers.reverse();
  for(const t of towers){
   const b=m.constructor.towerHull255(m.nav,t);
   assert.ok(b && !grid.point(t.x,t.z) && !m.nav.walkClear24(t.x,t.z),t.id);
   if(map===tide){
    const hull=baked.find(w=>w.id==='hull254-'+t.id);
    assert.equal(hull.kind,'towerFootprint');
    assert.equal(b.id,hull.id);
    assert.deepEqual(b.points,hull.points);
    hulls.add(b);
    continue;
   }
   const [wall,...vertices]=outlines[map][t.id];
   assert.ok(b.id===wall||b.id==='hull254-'+t.id,t.id);
   assert.equal(b.points.length*2,vertices.length,t.id);
   for(const [n,v] of b.points.entries()){
    assert.ok(Math.abs(v.x-t.x-vertices[2*n]/1e5)<.000006,t.id+' x');
    assert.ok(Math.abs(v.z-t.z-vertices[2*n+1]/1e5)<.000006,t.id+' z');
   }
   hulls.add(b);
  }
  assert.equal(hulls.size,22);
  const keep=m.nav.arenaWalls160.filter(w=>!hulls.has(w));
  for(const [i,t]of towers.entries()){
   const count=m.nav.arenaWalls160.length;
   m.openTower255(t);
   assert.equal(m.nav.arenaWalls160.length,count);
   t.alive=false;t.hp=0;m.openTower255(t);
   assert.equal(m.nav.arenaWalls160.length,count-1);
   m.openTower255(t);
   assert.equal(m.nav.arenaWalls160.length,count-1);
   assert.ok(grid.current()&&grid.point(t.x,t.z)&&m.nav.walkClear24(t.x,t.z),t.id);
   for(let x=-5;x<=5;x+=.5)for(let z=-5;z<=5;z+=.5)
    assert.equal(grid.point(t.x+x,t.z+z),m.nav.walkClear24(t.x+x,t.z+z),t.id+' grid');
   assert.ok(!towers.slice(i+1).some(b=>grid.point(b.x,b.z)),t.id);
  }
  assert.equal(m.nav.arenaWalls160.length,keep.length);
  assert.ok(keep.every((w,i)=>m.nav.arenaWalls160[i]===w));
 }
});

test('all four arena gaps are closed until the tower falls, including the fast grid',()=>{
 const {m,grid}=begin(arena);
 for(const [id,wall] of links){
  const [u,v]=['hull254-'+id,wall].map(k=>m.nav.arenaWalls160.find(w=>w.id===k));
  const {a,b,d}=closest(u.points,v.points);
  assert.ok(d>.65&&d<1.3);
  const f=(d-.65)/(d*2),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
  assert.equal(m.nav.walkClear24(x,z),false);
  assert.equal(grid.point(x,z),false);
  const caster=m.nav.resolve(x,z);
  assert.ok(distance(caster,{x,z})>0);
  assert.equal(distance(caster,m.wardPoint160(caster,{x,z},'supportWard')),0);
  const tower=m.units.find(u=>u.id===id);
  tower.hp=0;tower.alive=false;m.openTower255(tower);
  assert.equal(m.nav.walkClear24(x,z),true);
  assert.equal(grid.current(),true);
  assert.equal(grid.point(x,z),true);
  assert.equal(distance(m.nav.resolve(x,z),{x,z}),0);
  assert.equal(distance(m.wardPoint160(caster,{x,z},'supportWard'),{x,z}),0);
 }
});

test('LAN guest motion receives only the allied attack timer, independent of enemy detection',()=>{
 const {m,api}=begin(forest);
 const p=m.players[5],u=m.players[0],b=m.map.brushes.find(v=>v.id==='sr-grass-000');
 m.t=10;Object.assign(p,{x:b.x,z:b.z});Object.assign(u,{x:b.x-5,z:b.z});
 const timer=compact=>{
  const packet=team=>JSON.parse(api.ashRoomView({team,compact})).guestMotion;
  assert.ok(!packet('A').some(s=>s.id===p.id));
  return packet('E').find(s=>s.id===p.id).brush34;
 };
 for(const compact of [false,true])assert.equal(timer(compact),-1);
 m.damage(p,u,25,false,true);
 for(const compact of [false,true])assert.equal(timer(compact),2);
 m.t=12;m.wards160=[{id:'ward',team:'A',owner:u.id,kind:'controlWard',x:b.x,z:b.z,hp:3,r:12,end:100}];
 for(const compact of [false,true])assert.equal(timer(compact),-1);
 p.x=b.x-5;
 for(const compact of [false,true])assert.equal(timer(compact),undefined);
});
test('a visible caster never discloses a hidden ward in LAN frames, replay events or the last same-time order',()=>{
 for(const [map,solo,finishNow,detected] of [[forest,false,false,false],[arena,true,true,false],[forest,true,true,true]]){
  const {m,api}=begin(map,solo,false,true);
  const viewer=m.players[0],caster=m.players[5],point={x:4,z:3};
  m.t=10;
  Object.assign(viewer,{x:0,z:0});
  Object.assign(caster,{x:2,z:2,items:['arena_3865']});
  if(detected){viewer.items=['arena_3179'];m.stats(viewer);}
  assert.ok(m.visible(viewer.team,caster));
  if(finishNow)m.captureReplay165(true);
  assert.equal(api.ashRemoteOrder({player:caster.id,order:{type:'item160',slot:0,p:point}}),'ok');
  const ward=m.wards160[0];
  const verify=(out,allowed,owner,compact=false)=>{
   const row=out.units.find(u=>u.id===caster.id);
   assert.ok(row);
   if(compact)assert.equal(row.gear30?.delay?.[0],owner?60:undefined);
   else{
    assert.ok(row.items.includes('arena_3865'));
    assert.equal(row.equipment160.cooldowns?.arena_3865,owner?60:undefined);
   }
   assert.equal(out.roster.find(u=>u.id===caster.id).equipment160?.cooldowns,undefined);
   assert.equal(out.wards160.some(w=>w.id===ward.id),allowed);
   assert.equal(out.events.some(e=>e.kind==='supportWard'&&e.x===ward.x&&e.z===ward.z),allowed);
  };
  for(const team of ['A','E'])for(const compact of [false,true]){
   verify(JSON.parse(api.ashRoomView({team,compact})),team==='E'||detected,team==='E',compact);
  }
  if(!finishNow)m.captureReplay165(true);
  const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
  const final=chunk.frames.at(-1);
  const visual=(final.full||final.set).teamVisuals165.A;
  const event=(final.full?.events||final.events).find(e=>e.kind==='supportWard');
  assert.equal(!!visual.omitEvents165?.includes(event.id),!detected);
  const play=team=>JSON.parse(api.ashReplayFrame({time:m.t,previous:-1,team}));
  api.ashOpenReplay(meta);api.ashReadChunk(chunk);
  verify(play('A'),detected,false);verify(play('E'),true,true);verify(play('all'),true,true);
  if(!detected){
   delete visual.omitEvents165;
   delete visual.wards160;
   api.ashOpenReplay(meta);api.ashReadChunk(chunk);
   verify(play('A'),false,false);verify(play('all'),true,true);
  }
 }
});

test('Mon3tr medical body follows team visibility across ordinary, compact and replay frames',()=>{
 const lineup=[...heroes];lineup[5]='mon3tr';
 for(const ending of ['recall','bodyEnd','arrive','emerge']){
  const action=ending==='emerge'?'arrive':ending;
  const {m,api,dt}=begin(forest,ending==='bodyEnd',false,true,lineup);
  const [a,,,,,caster]=m.players,b=m.map.brushes.find(q=>q.id==='sr-grass-000');
  m.t=10;Object.assign(a,{x:b.x+7,z:b.z});
  Object.assign(caster,{x:b.x+6,z:b.z,skillLv:[1,1,1]});
  const cast=i=>assert.equal(api.ashRemoteOrder({player:caster.id,order:{type:'skill',i,p:{x:b.x,z:b.z}}}),'ok');
  const packet=(team,compact=false)=>JSON.parse(api.ashRoomView({team,compact}));
  const events=v=>v.events.filter(e=>e.from===caster.id);
  const state=(v,id)=>v.units.find(u=>u.id===id);
  cast(1);
  const body=m.units.find(u=>u.mon3trBody170&&u.owner===caster.id);
  assert.ok(body&&m.visible('A',caster)&&!m.visible('A',body));
  const check=(v,revealed,compact=false)=>{
   assert.equal(!!state(v,body.id),revealed);
   if(!compact)for(const rows of [v.units,v.roster]){
    const subject=rows.find(u=>u.id===caster.id);
    assert.ok(subject);
    assert.equal(subject.mon3tr170?.body??null,revealed?body.id:null);
   }
  };
  const hidden=v=>{
   assert.ok(!JSON.stringify(v).includes(body.id),'hidden medical body id');
   for(const e of events(v)){
    assert.ok(!(e.x===body.x&&e.z===body.z),'hidden endpoint '+e.type);
    assert.ok(!(e.ox===body.x&&e.oz===body.z),'hidden start '+e.type);
    assert.ok(!e.m3Dest149i&&!e.m3Token149i);
    assert.ok(!['deploy','recall','bodyEnd'].includes(e.action));
   }
   const source=state(v,caster.id);
   assert.ok(events(v).some(e=>e.type==='skill'&&e.slot===1&&e.x===source.x&&e.z===source.z));
  };
  const intact=v=>{
   assert.ok(events(v).some(e=>e.action==='deploy'&&e.body===body.id));
   assert.ok(events(v).some(e=>e.type==='skill'&&e.m3Token149i===body.id&&e.x===body.x&&e.z===body.z));
  };
  for(const compact of [false,true]){
   const enemy=packet('A',compact),own=packet('E',compact);
   check(enemy,false,compact);hidden(enemy);
   check(own,true,compact);intact(own);
  }
  m.captureReplay165(true);
  m.t=10.1;a.x=b.x;
  check(packet('A'),true);intact(packet('A'));intact(packet('A',true));
  m.captureReplay165(true);
  m.t=10.2;a.x=b.x+7;
  const heal=v=>{
   hidden(v);
   assert.ok(events(v).some(e=>e.type==='skill'&&e.slot===0));
   assert.ok(events(v).some(e=>e.type==='hit'&&e.to===a.id&&e.n>0));
   assert.ok(events(v).some(e=>e.type==='combatHeal160'&&e.to===caster.id));
  };
  if(ending==='recall'){
   body.hp-=60;caster.hp-=20;cast(0);
   for(const compact of [false,true])heal(packet('A',compact));
   assert.ok(events(packet('E')).some(e=>e.action==='healLink'&&e.fromUnit===body.id));
   m.captureReplay165(true);
   m.t=10.4;cast(1);
  }else if(ending==='bodyEnd'){
   body.hp=1;m.tick(dt);
  }else if(ending==='arrive'){
   cast(2);a.x=b.x;m.tick(dt);
  }else{
   cast(2);assert.ok(!m.visible('A',caster));m.captureReplay165(true);
   for(let i=0;i<52&&!m.visible('A',caster);i++){
    if(i>=26)api.ashRemoteOrder({player:caster.id,order:{type:'move',x:1,z:0}});
    m.tick(dt);
   }
   assert.ok(m.visible('A',caster)&&caster.x>body.x);
  }
  assert.ok(!body.alive);
  const final=(v,replay=false)=>{
   if(ending==='emerge'){
    if(!replay){
     assert.ok(events(v).some(e=>e.type==='combatHeal160'&&e.n>0));
     assert.ok(events(v).some(e=>e.type==='skill'&&e.slot===2));
    }
    for(const e of events(v)){
     assert.ok(!e.m3Token149i&&!e.m3Dest149i&&!e.back);
     assert.ok(!(e.x===body.x&&e.z===body.z)&&!(e.ox===body.x&&e.oz===body.z),e.type);
    }
   }else if(ending==='arrive'){
    assert.ok(events(v).some(e=>e.type==='skill'&&e.slot===2));
    assert.ok(!events(v).some(e=>e.m3Token149i||e.m3Dest149i||e.back));
   }else hidden(v);
  };
  for(const compact of [false,true])final(packet('A',compact));
  assert.ok(events(packet('E')).some(e=>e.action===action));
  if(m.t>m.replay165.last+1e-8)m.captureReplay165(true);
  const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
  api.ashOpenReplay(meta);api.ashReadChunk(chunk);
  const play=(team,time)=>JSON.parse(api.ashReplayFrame({time,previous:-1,team}));
  check(play('A',10),false);hidden(play('A',10));
  check(play('A',10.1),true);
  if(ending==='recall')heal(play('A',10.2));
  final(play('A',m.t),true);
  for(const team of ['E','all']){
   check(play(team,10),true);intact(play(team,10));
   assert.ok(events(play(team,m.t)).some(e=>e.action===action));
  }
  hidden(play('A',10));
 }
});

test('a visible Ines cannot disclose a hidden sentry through Q, her return target, or a later replay seek',()=>{
 for(const detected of [false,true]){
  const lineup=heroes.slice();lineup[5]='ines';
  const {m,api}=begin(forest,detected,false,true,lineup);
  const viewer=m.players[0],caster=m.players[5],b=m.map.brushes.find(q=>q.id==='sr-grass-000');
  const packet=(team,compact)=>JSON.parse(api.ashRoomView({team,compact}));
  const detect=on=>{viewer.items=on?['arena_3179']:[];m.stats(viewer);};
  m.t=10;m.pool100={A:0,E:0};
  Object.assign(caster,{x:b.x+6,z:b.z});Object.assign(viewer,{x:b.x+5,z:b.z});
  caster.skillLv[0]=1;detect(detected);
  assert.ok(m.visible('A',caster));
  assert.equal(api.ashRemoteOrder({player:caster.id,order:{type:'skill',i:0,p:{x:b.x,z:b.z}}}),'ok');
  const [eye]=m.sentries149(caster);
  assert.ok(eye&&m.pool100.E>0&&distance(eye,b)<1e-6);
  assert.equal(m.visible('A',eye),detected);
  const verify=(v,seen,compact=false)=>{
   assert.equal(v.units.some(u=>u.id===eye.id),seen);
   const actor=v.units.find(u=>u.id===caster.id);
   assert.ok(actor);
   if(compact)return;
   assert.deepEqual(actor.ines149.sentries.map(q=>q.id),seen?[eye.id]:[]);
   assert.equal(actor.ines149.returnTarget,seen?eye.id:null);
  };
  const cast=(v,seen)=>{
   const q=v.events.find(e=>e.type==='inesCast149'&&e.slot===0);
   assert.ok(q&&v.events.some(e=>e.type==='hit'&&e.from===caster.id&&e.to===viewer.id));
   assert.ok(distance(q,seen?eye:caster)<1e-6);
   assert.equal(v.events.some(e=>e.type==='inesPlace149'&&e.to===eye.id),seen);
   if(!seen)assert.ok(!v.events.some(e=>e.type==='costGain'&&distance(e,eye)<1e-6));
  };
  for(const compact of [false,true])for(const team of ['A','E']){
   const v=packet(team,compact),seen=team==='E'||detected;
   verify(v,seen,compact);cast(v,seen);
  }
  m.captureReplay165(true);
  m.t=11.5;detect(!detected);m.captureReplay165(true);
  verify(packet('A',false),!detected);
  const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
  api.ashOpenReplay(meta);api.ashReadChunk(chunk);
  const play=(team,time)=>JSON.parse(api.ashReplayFrame({team,time,previous:-1}));
  const later=play('A',11.5);
  verify(later,!detected);cast(later,detected);
  for(const team of ['A','E','all']){
   const v=play(team,10),seen=team!=='A'||detected;
   verify(v,seen);cast(v,seen);
   assert.equal('charges' in v.units.find(u=>u.id===caster.id).ines149,team!=='A');
  }
  const raw=m.snapshot(),legacy={...raw,balanceP0:false};
  assert.equal(api.core.projectTeamP0(legacy,'A'),legacy);
  assert.ok(m.pickSentry149(caster,eye));
  assert.ok(packet('E',false).events.some(e=>e.type==='inesPickup149'));
  for(const compact of [false,true])assert.ok(!packet('A',compact).events.some(e=>e.type==='inesPickup149'));
 }
});

test('team replay events keep the target list from the event frame across seeks',()=>{
 const {m,api}=begin(forest,false,false,true);
 const viewer=m.players[0],caster=m.players[5],hidden=m.players[6];
 m.t=10;
 Object.assign(viewer,{x:0,z:0});
 Object.assign(caster,{x:1,z:1});
 assert.ok(m.visible('A',caster)&&!m.visible('A',hidden));
 const targets=[viewer,hidden].map(q=>({to:q.id,x:q.x,z:q.z,tx:q.x+1,tz:q.z+1}));
 // Isolate filtering at the same point as an actual multi-target cast.
 m.emit({type:'gladiia171',from:caster.id,stage:'rHit',targets});
 m.emit({type:'viviana196',from:caster.id,hitTargets:targets.map(q=>q.to)});
 m.costAward100('E',1,hidden,'camp');
 const verify=(frame,team)=>{
  const event=kind=>frame.events.find(e=>e.type===kind);
  const known=team==='A'?[viewer.id]:[viewer.id,hidden.id];
  assert.deepEqual(event('gladiia171').targets.map(q=>q.to),known);
  assert.deepEqual(event('viviana196').hitTargets,known);
  assert.equal(!!event('costGain'),team!=='A');
 };
 for(const team of ['E','A'])verify(m.snapshot(team),team);
 m.captureReplay165(true);
 m.t=11.5;hidden.x=2;hidden.z=2;
 assert.ok(m.visible('A',hidden));
 m.captureReplay165(true);
 const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
 api.ashOpenReplay(meta);api.ashReadChunk(chunk);
 for(const time of [11.5,10,11.5])for(const team of ['A','all','E','A']){
  const frame=JSON.parse(api.ashReplayFrame({team,time,previous:-1}));
  verify(frame,team);
 }
});

test('a homing projectile cannot map a hidden target or expose the source of an incoming hit',()=>{
 const {m,api}=begin(forest,false,false,true);
 const viewer=m.players[0],owner=m.players[5],hidden=m.players[6];
 m.t=10;
 Object.assign(viewer,{x:0,z:0});
 Object.assign(owner,{x:1,z:1});
 assert.ok(m.visible('A',owner)&&!m.visible('A',hidden));
 const flight=(from,to)=>{
  const q=m.projectileMeta195(from,to,1);
  assert.ok(q);
  Object.assign(q,{x:1,z:1,progress:.35});
  m.pending13.push({at:11,flying195:q,run(){}});
  return q;
 };
 const src=['ceobe','logos','exusiai','haruka'];
 const ranged=m.players.find(u=>u.team==='A'&&src.includes(u.hero));
 const concealed=m.players.find(u=>u.team==='E'&&src.includes(u.hero)&&u!==owner);
 Object.assign(ranged,{x:0,z:0});
 const out=flight(ranged,concealed),inc=flight(concealed,viewer);
 assert.ok(!m.visible('A',concealed));
 const verify=view=>{
  const list=view.flyingProjectiles195;
  assert.ok(!list.some(e=>e.id===out.id));
  const q=list.find(e=>e.id===inc.id);
  assert.ok(q&&q.to===viewer.id&&q.x===1&&q.z===1);
  for(const key of ['owner','from','hero'])assert.equal(q[key],undefined,key);
  assert.deepEqual([q.ox,q.oz,q.progress,q.launchAt],[1,1,0,m.t]);
 };
 verify(m.snapshot('A'));
 for(const compact of [true,false])verify(JSON.parse(api.ashRoomView({team:'A',compact})));
 const full=()=>m.snapshot().flyingProjectiles195.find(q=>q.id===inc.id);
 assert.equal(full().owner,concealed.id);
 assert.equal(full().progress,.35);
 m.captureReplay165(true);
 const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
 api.ashOpenReplay(meta);api.ashReadChunk(chunk);
 verify(JSON.parse(api.ashReplayFrame({team:'A',time:10,previous:-1})));
 assert.equal(JSON.parse(api.ashReplayFrame({team:'all',time:10,previous:-1}))
  .flyingProjectiles195.find(q=>q.id===inc.id).owner,concealed.id);
});

test('operator fields preserve public standings without exposing observers, shadows or queued movement',()=>{
 const lineup=['theresis','gladiia','eyja','exusiai','saria','wisdel','texas2','logos','schwarz','haruka'];
 const {m,api}=begin(forest,false,false,true,lineup);
 const [a,,eyja,,,caster,texas]=m.players,b=m.map.brushes.find(q=>q.id==='sr-grass-000');
 const unit=(view,p)=>view.units.find(u=>u.id===p.id);
 const seat=(view,p)=>view.roster.find(u=>u.id===p.id);
 const packet=(team,compact=false)=>JSON.parse(api.ashRoomView({team,compact}));
 m.t=10;
 Object.assign(a,{x:b.x,z:b.z});
 Object.assign(caster,{x:b.x+6,z:b.z});
 Object.assign(eyja,{x:b.x+7,z:b.z});
 const own={inside:true};
 assert.equal(m.visible('E',a),false);
 assert.deepEqual(unit(packet('A'),a).theresisBrush250,own);
 m.wards160=[{x:b.x,z:b.z,id:'eye',owner:caster.id,kind:'supportWard',team:'E',r:12,hp:3,end:100}];
 assert.equal(m.visible('E',a),true);
 assert.deepEqual(unit(packet('A'),a).theresisBrush250,own);
 assert.deepEqual(packet('A').wards160,[]);
 assert.equal(unit(packet('E'),a).theresisBrush250,undefined);
 m.captureReplay165(true);
 m.t=11;m.wards160=[];a.x+=5;caster.skillLv[0]=texas.skillLv[0]=1;
 const order=(player,order)=>assert.equal(api.ashRemoteOrder({player:player.id,order}),'ok');
 order(caster,{type:'skill',i:0,p:{x:b.x,z:b.z}});
 Object.assign(texas,{x:7,z:-8});
 order(texas,{type:'skill',i:0,p:{x:8,z:-5}});
 order(texas,{type:'moveTo',x:10,z:-2});
 m.captureReplay165(true);
 const shadow=m.units.find(u=>u.ewShadow195);
 assert.ok(m.visible('A',caster)&&!m.visible('A',shadow)&&!m.visible('A',texas));
 const publicKeys=['id','name','team','hero','level','items','summons','gold','alive','kills','deaths','assists','cs'];
 const full=m.snapshot();
 function verify(view,opponent){
  for(const read of [unit,seat])assert.equal(read(view,caster).ew195.shadows.length,opponent?0:1);
  const privateRow=seat(view,texas);
  assert.equal(!!privateRow.texas193?.qDashQueued,!opponent);
  if(opponent){
   for(const key of ['attack188','basicAttackCd199','texas193','fountainSpeed159g','autoEquip171'])
    assert.equal(privateRow[key],undefined,key);
   assert.deepEqual(privateRow.bounty1953,seat(full,texas).bounty1953);
   assert.equal(privateRow.respawn,seat(full,texas).respawn);
  }else assert.equal(typeof privateRow.basicAttackCd199,'number');
  assert.equal(view.events.filter(e=>e.hero==='wisdel').length,opponent?0:2);
  for(const key of publicKeys)assert.deepEqual(seat(view,texas)[key],seat(full,texas)[key],key);
 }
 verify(packet('A'),true);verify(packet('E'),false);verify(full,false);
 assert.ok(!packet('A',true).events.some(e=>e.hero==='wisdel'));
 m.t=11.1;a.x=b.x;m.captureReplay165(true);
 assert.equal(unit(packet('A'),caster).ew195.shadows.length,1);
 const meta=JSON.parse(api.ashFinishReplay()),chunk=JSON.parse(api.ashDrainReplay());
 api.ashOpenReplay(meta);api.ashReadChunk(chunk);
 const play=(team,time=11)=>JSON.parse(api.ashReplayFrame({time,previous:-1,team}));
 assert.equal(unit(play('E',10),a).theresisBrush250,undefined);
 assert.equal(seat(play('E',10),a).theresis,undefined);
 assert.deepEqual(unit(play('A',10),a).theresisBrush250,own);
 assert.equal(unit(play('E'),eyja).spring125,undefined);
 assert.equal(unit(play('A'),eyja).spring125.phase,0);
 verify(play('A'),true);verify(play('E'),false);verify(play('all'),false);
 assert.equal(unit(play('A',11.1),caster).ew195.shadows.length,1);
 assert.equal(unit(play('A'),caster).ew195.shadows.length,0);
 // A training match uses the unmodified pre-P0 view.
 const classic=begin(forest,false,true,false,lineup).m;
 assert.equal(typeof unit(classic.snapshot('A'),classic.players[0]).theresisBrush250.hidden,'boolean');
});

test('scheduled columns leave the crystal shield-first and open camps at first contact',()=>{
 for(const map of [arena,forest])for(const solo of [true,false]){
  const {m,dt,step}=begin(map,solo);
  const camps=m.units.filter(u=>u.kind==='camp'&&!u.epic163&&u.neutral163);
  const objectives=m.units.filter(u=>u.epic163||u.kind==='crab');
  assert.ok(camps.length&&objectives.length);
  const lanes=JSON.stringify(m.map.lanes),departures=[],engaged=new Set(),anchors=new Map();
  const add=m.add,attack=m.attack;
  let contact,opened;
  m.attack=function(p,u,...args){
   if(p.firstWave93&&u.firstWave93&&p.kind==='minion'&&u.kind==='minion')contact??=m.t;
   return attack.call(this,p,u,...args);
  };
  m.add=function(o,...args){
   const p=add.call(this,o,...args);
   if(p.kind==='minion'){
    checkSlot(m,p,8);
    departures.push({p,at:m.t});
   }
   return p;
  };
  for(let i=0;i<53/dt;i++){
   step();
   if(camps.some(u=>u.alive))opened??=m.t;
   if(opened&&m.t>opened+dt/2)assert.ok(camps.every(u=>u.alive));
   for(const {p} of departures){
    if(!p.firstWave93||engaged.has(p))continue;
    assert.ok(m.nav.walkClear24(p.x,p.z));
    if(p.target){
     if(![...engaged].some(v=>v.lane===p.lane&&v.team===p.team))assert.equal(p.role,'siege');
     engaged.add(p);continue;
    }
    for(const q of anchors.keys()){
     if(q!==p&&!engaged.has(q)&&!q.target&&q.team===p.team&&q.lane===p.lane)
      assert.ok(distance(p,q)>=p.bodyRadius189+q.bodyRadius189-1e-6,'body overlap '+p.id+' '+q.id);
    }
    const a=anchors.get(p);
    if(!a||distance(a,p)>1)anchors.set(p,{x:p.x,z:p.z,at:m.t});
    else assert.ok(m.t-a.at<2,'stalled '+map+' '+p.id+' '+coords(p));
   }
  }
  assert.equal(engaged.size,24);
  assert.ok(Math.abs(opened-contact)<=dt+1e-6);
  assert.ok(objectives.every(u=>!u.alive));
  assert.equal(JSON.stringify(m.map.lanes),lanes);
  for(const team of ['A','E'])for(const lane of m.map.lanes){
   const rows=departures.filter(({p})=>p.team===team&&p.lane===lane.id);
   assert.deepEqual(rows.map(r=>r.p.role),['siege','melee','melee','ranged','siege','melee','melee','ranged']);
   assert.ok(Math.abs(rows[0].at-7)<dt);
   assert.equal(round(rows[4].at-rows[0].at),30);
   for(let i=1;i<4;i++)assert.ok((rows[i].at-rows[i-1].at)*rows[i].p.speed>=4.55);
  }
 }
});

function checkSlot(m,p,offset){
 const core=m.units.find(u=>u.kind==='base'&&u.team===p.team);
 assert.equal(distance(p.route[0],core),0);
 assert.ok(m.nav.walkClear24(p.x,p.z));
 assert.ok(Math.abs(distance(core,p)-offset)<1e-6);
}

test('lateral motion at E8 cannot conceal a loop or release the body separation constraint',()=>{
 const {m,api,dt}=begin(forest);
 m.t=7;m.spawnWave();
 const p=m.units.find(v=>v.team==='E'&&v.lane==='top'&&v.role==='siege');
 const trace=()=>api.core.LaneNavigation176.lastCorrection(p);
 // Every sample is more than .8 apart. There is no net progress toward
 // the second waypoint, just motion across the same stretch of lane.
 Object.assign(p,{z:72.981,routeIndex:2});
 for(let i=0;i<=6;i++){
  m.t=7+i*.75;p.x=i%2?141.264:140.164;
  assert.ok(m.nav.walkClear24(p.x,p.z));
  m.observeLaneProgressP0(p);
  if(i<6)assert.equal(trace(),null);
 }
 assert.equal(trace().reason,'loop');
 assert.equal(trace().tower,'towerE8');
 assert.equal(m.laneForward194(p,true),null);
 assert.deepEqual(m.laneForward194(p),{x:0,z:-1});
 const start={x:p.x,z:p.z};
 m.tickNo++;m.laneAdvance176(p,dt);
 assert.ok(m.nav.walkLine24(start,p)&&distance(start,p)<=p.speed*dt+1e-6);
 assert.ok(p.z<start.z);
 m.t+=.5;
 assert.deepEqual(m.laneForward194(p,true),{x:0,z:-1});
 for(const key of ['stun','root23','target','laneTarget170']){
  p[key]=1;
  for(let i=0;i<8;i++){m.t+=.75;m.observeLaneProgressP0(p);}
  p[key]=0;
  assert.equal(trace().count,1);
 }
});

test('stalled walkers follow a clear A* step around a wall without reversing separation or skipping waypoints',()=>{
 // Isolate c1242 from ordinary 40 Hz arena game 18, lineup 2, t=512.075.
 // Other corners include reverse and diagonal approaches.
 const cases=[
  ['A','top',4,9.824780997214178,-96.92778226614438,'sr-wall-021'],
  ['E','bot',11,-92.95720644,27.78281778,'sr-wall-031'],
  ['E','mid',5,37.84802572,17.30620515,'sr-wall-050'],
  ['A','bot',8,-102.26629734800001,96.30029959,'sr-wall-061']
 ];
 for(const solo of [false,true]){
  const {m,api,dt,grid}=begin(arena,solo);
  m.t=501.475;
  for(const id of ['towerA10','towerE5']){
   const u=m.units.find(u=>u.id===id);
   u.alive=false;u.hp=0;m.openTower255(u);
   assert.ok(grid.current());
  }
  for(const team of ['A','E'])m.deployCost147(team,50);
  const bodies=m.units.filter(u=>u.role==='costUrchin');
  const structures=m.units.filter(u=>u.kind==='tower'||u.kind==='base');
  const trace=p=>api.core.LaneNavigation176.lastCorrection(p);
  for(const [team,lane,index,x,z,wall] of cases){
   const original=bodies.find(u=>u.team===team&&u.lane===lane);
   const p={...original,x,z,routeIndex:index};
   if(wall==='sr-wall-021'){
    Object.assign(p,{id:'c1242',attackMoveUntil153:512.5,anim:'attack',animUntil:512.5});
    assert.equal(p.speed,4.93);
   }
   const q=p.route[index],name=[team,lane,index,wall,1/dt].join(' ');
   const footprint=m.nav.arenaWalls160.find(w=>w.id===wall).points;
   assert.ok(footprint.some((a,i)=>api.Arena160.segment(p,a,footprint[(i+1)%footprint.length])<.8),name);
   assert.ok(structures.every(u=>!u.alive||distance(u,p)>=8),name);
   m.t=512.075;m.tickNo=Math.round(m.t/dt);
   m.units=[...structures,p];
   m.players=[];
   assert.ok(m.nav.walkClear24(x,z)&&!m.nav.walkLine24(p,q),name);
   let anchor={x,z,t:m.t},worst=0,reverse=0;
   for(let j=0;j<18/dt&&p.routeIndex===index;j++){
    const before={x:p.x,z:p.z};
    const forward=m.laneForward194(p);
    m.t+=dt;m.tickNo++;
    m.laneAdvance176(p,dt);m.separateMinions189(dt);
    if(m.t<p.attackMoveUntil153-1e-8)assert.equal(distance(p,before),0,name);
    assert.ok(m.nav.walkClear24(p.x,p.z)&&m.nav.walkLine24(before,p),name);
    assert.ok(distance(p,before)<=p.speed*dt+1e-6,name);
    const delta=(p.x-before.x)*forward.x+(p.z-before.z)*forward.z;
    if(delta< -1e-6){
     reverse-=delta;
     const elapsed=m.t-(trace(p)?.time??-Infinity);
     assert.ok(elapsed>0&&elapsed<=2.5+1e-6,name);
    }
    assert.ok(m.laneForward194(p),name);
    assert.ok(p.routeIndex===index||p.routeIndex===index+1,name);
    if(distance(anchor,p)>.25)anchor={x:p.x,z:p.z,t:m.t};
    worst=Math.max(worst,m.t-anchor.t);
   }
   assert.ok(worst<8,name+' stopped '+worst);
   assert.ok(reverse>0&&reverse<=2.5*p.speed+1e-6,name);
   assert.equal(p.routeIndex,index+1,name);
   assert.ok(distance(p,q)<2.5,name);
   const corrected=trace(p);
   assert.equal(corrected?.reason,'wall',name);
   assert.equal(corrected.count,1,name);
   assert.ok(corrected.time>=(wall==='sr-wall-021'?512.5:512.075)+6-1e-6,name);
  }
 }
});

test('a remote tower falling during a wall stop invalidates the route cache without restarting a physical wait',()=>{
 // Arena 19, c3574. At 1393.425 the approach is clear only by first stepping
 // back. E6 was destroyed 2.95 seconds later. Also cover an invalidation
 // on the very next tick after the wall correction was selected.
 for(const solo of [false,true])for(const mode of ['before','after']){
  const {m,api,dt,grid}=begin(arena,solo);
  const structures=m.units.filter(u=>u.kind==='tower'||u.kind==='base');
  const open=id=>{
   const b=structures.find(q=>q.id==='tower'+id);
   assert.ok(b?.alive);
   b.hp=0;b.alive=false;m.openTower255(b);
   assert.ok(grid.current());
  };
  for(const id of ['E10','A5','A2','E5','E4','A10','A9','E2','E3','E9','E8','E7'])open(id);
  m.t=1373.425;m.wave=1e6;m.spawnWave();m.deployCost147('A',50);
  const p=m.units.find(v=>v.team==='A'&&v.lane==='mid'&&v.role==='costSpsbr');
  Object.assign(p,{id:'c3574',routeIndex:14,x:70.16382316839443,z:68.64961280844587,cd:0});
  const goal=p.route[14],trace=()=>api.core.LaneNavigation176.lastCorrection(p);
  assert.ok(m.nav.walkClear24(p.x,p.z)&&!m.nav.walkLine24(p,goal));
  m.units=[...structures,p];m.players=[];m.t=1393.425;m.tickNo=Math.round(m.t/dt);
  let anchor={x:p.x,z:p.z},idle=0,worst=0,dropped=false;
  for(let i=1;i<=Math.round(14/dt)&&distance(p,goal)>=2;i++){
   const prev={x:p.x,z:p.z};
   m.t+=dt;m.tickNo++;
   if(!dropped&&(mode==='before'?i===Math.round(2.95/dt):trace()?.reason==='wall')){
    open('E6');dropped=true;
   }
   m.minionTick170(p,dt);m.separateMinions189(dt);
   assert.ok(m.nav.walkClear24(p.x,p.z)&&m.nav.walkLine24(prev,p));
   assert.ok(distance(p,prev)<=p.speed*dt+1e-6);
   assert.equal(p.routeIndex,14);
   if(distance(p,anchor)>.25){anchor={x:p.x,z:p.z};idle=0;}else idle+=dt;
   worst=Math.max(worst,idle);
  }
  assert.ok(dropped&&distance(p,goal)<2,mode+' '+1/dt);
  assert.ok(worst<=8+1e-7,mode+' '+1/dt+' '+worst);
 }
});

test('wall recovery needs an active path and a new six-second stop after combat or control',()=>{
 const {m,api,dt}=begin(arena);
 m.t=512.075;
 m.deployCost147('A',50);
 const original=m.units.find(u=>u.role==='costUrchin'&&u.lane==='top');
 const p={...original,x:9.824780997214178,z:-96.92778226614438,routeIndex:4};
 m.players=[];m.units=[p];
 const trace=()=>api.core.LaneNavigation176.lastCorrection(p);
 const sample=()=>{m.t+=.75;m.observeLaneProgressP0(p);};
 m.laneAdvance176(p,dt);m.observeLaneProgressP0(p);
 // Each interruption occurs at the old deadline. No portion before it counts.
 for(const key of ['stun','root23','target','laneTarget170','attackMoveUntil153']){
  for(let i=0;i<7;i++)sample();
  p[key]=key==='attackMoveUntil153'?m.t+1:1;
  sample();p[key]=0;sample();
  assert.equal(trace(),null,key);
  assert.ok(m.laneForward194(p,true),key);
 }
 for(let i=0;i<7;i++)sample();
 assert.equal(trace(),null);
 sample();
 assert.equal(trace()?.reason,'wall');
 assert.equal(m.laneForward194(p,true),null);
 p.target='enemy';
 assert.ok(m.laneForward194(p,true));
 sample();p.target=null;
 assert.ok(m.laneForward194(p,true));
 // Unreachable terrain must not trigger the same exception, even after 9 s.
 const u={...p},q=u.route[u.routeIndex];
 m.units=[u];m.nav.path=()=>[];
 assert.ok(!m.nav.walkLine24(u,q));
 for(let i=0;i<=12;i++){
  m.t+=.75;m.tickNo++;
  m.move(u,q.x,q.z,dt);m.observeLaneProgressP0(u);
  assert.equal(api.core.LaneNavigation176.lastCorrection(u),null);
  assert.ok(m.laneForward194(u,true));
  assert.equal(distance(u,p),0);
  assert.equal(u.routeIndex,4);
 }
});

// Recreate the open footprints and wave types, defaulting to arena game 19.
function lateArenaP0(solo,sites=['E10','E9','E5','A2','E4','A10','E3','A1','A5','E2','A9'],at=1620.275){
 const game=begin(arena,solo),{m,grid,api,dt}=game;
 const structures=m.units.filter(u=>u.kind==='tower'||u.kind==='base');
 for(const site of sites){
  const u=structures.find(q=>q.id==='tower'+site);
  u.alive=false;u.hp=0;m.openTower255(u);
 }
 assert.ok(grid.current());
 m.t=at-20;m.wave=1e6;m.spawnWave();
 for(const team of ['A','E'])for(const fee of [50,100])m.deployCost147(team,fee);
 const troops=m.units.filter(u=>u.kind==='minion');
 const unit=(team,lane,role)=>({...troops.find(u=>u.team===team&&u.lane===lane&&u.role===role)});
 const place=(...actors)=>{m.units=[...structures,...actors];};
 const trace=p=>api.core.LaneNavigation176.lastCorrection(p);
 const operators=m.players;
 m.players=[];m.t=at;m.tickNo=Math.round(m.t/dt);
 function tick(p){
  const before={x:p.x,z:p.z},i=p.routeIndex;
  m.tick(dt);
  assert.ok(m.nav.walkClear24(p.x,p.z)&&m.nav.walkLine24(before,p));
  assert.ok(distance(before,p)<=p.speed*dt+1e-6);
  assert.ok(p.routeIndex===i||p.routeIndex===i+1);
 }
 function next(p){
  const i=p.routeIndex,begin=m.t;
  let anchor={x:p.x,z:p.z},since=m.t,peak=0;
  assert.ok(m.nav.path(p,p.route[i]).length);
  for(let j=0;j<15/dt&&p.alive&&p.routeIndex===i;j++){
   tick(p);
   if(distance(p,anchor)>.25||m.attackMovementLocked153(p)){
    anchor={x:p.x,z:p.z};since=m.t;
   }
   peak=Math.max(peak,m.t-since);
  }
  assert.ok(p.alive&&p.routeIndex===i+1,p.lane+' failed to pass '+i);
  assert.ok(peak<8,'stationary for '+peak);
  return trace(p);
 }
 return {m,unit,place,tick,next,dt,trace,operators};
}

test('paid walkers stop reversing at a grazing arena corner even if a distant tower falls',()=>{
 // Game 17, wall 058. First measured pose and nearby approaches. At the
 // third start the next grid node can be visible but the short step blocked.
 const sites=['A1','A2','A5','A9','A10','E1','E2','E3','E4','E5','E6','E7','E10'];
 for(const solo of [false,true]){
  const {m,unit,place,dt,tick,trace}=lateArenaP0(solo,sites,1334.75);
  const cases=[
   [94.19850444790822,-31.897341320813858,'costLamb'],
   [94.2,-32.1,'costLamb'],
   [93.9,-32.5,'costLamb'],
   [94.05,-32.2,'costSpsbr'],
   [94.2,-32.1,'costLamb',true]
  ];
  for(const [x,z,role,remote] of cases){
   const p=Object.assign(unit('A','top',role),{x,z,routeIndex:12});
   place(p);
   const start=m.t,goal=p.route[12],history=[{x,z,travel:0}],name=[x,z,role,1/dt,remote].join(' ');
   assert.ok(m.nav.walkClear24(x,z)&&m.nav.path(p,goal).length&&!m.nav.walkLine24(p,goal),name);
   let travel=0;
   for(let j=1;j<=14/dt&&p.routeIndex===12;j++){
    const last=history.at(-1),forward=m.laneForward194(p);
    if(remote&&j===Math.round(5.8/dt)){
     const tower=m.units.find(u=>u.id==='towerA0');
     assert.ok(tower.alive&&distance(p,tower)>100);
     tower.alive=false;tower.hp=0;m.openTower255(tower);
    }
    tick(p);
    assert.ok(!p.target&&!p.laneTarget170,name);
    travel+=distance(last,p);
    const past=history[j-Math.round(8/dt)];
    if(past&&travel-past.travel>=2)assert.ok(distance(past,p)>=1,name+' oscillating');
    history.push({x:p.x,z:p.z,travel});
    if((p.x-last.x)*forward.x+(p.z-last.z)*forward.z< -1e-6){
     const elapsed=m.t-(trace(p)?.time??-Infinity);
     assert.ok(elapsed>0&&elapsed<=2.5+1e-6,name);
    }
   }
   assert.equal(p.routeIndex,13,name);
   assert.equal(trace(p)?.reason,'wall',name);
   assert.equal(trace(p).count,1,name);
   assert.ok(trace(p).time-start>=6-1e-6,name);
  }
 }
});

test('a blocked final waypoint beyond its approach plane still requires a visible approach',()=>{
 // Game 8 immediately after E3 fell. Both doors are outside sensing range.
 for(const solo of [false,true]){
  const {m,unit,place,tick,dt}=lateArenaP0(solo,['E5','E2','E4','E1','E0','A10','E3'],854.45);
  const p=Object.assign(unit('A','mid','costSpsbr'),{x:77.25,z:69.385,routeIndex:14});
  place(p);
  const end=p.route.at(-1),f=m.laneForward194(p);
  assert.equal(end,p.route[14]);
  assert.ok((p.x-end.x)*f.x+(p.z-end.z)*f.z>0);
  assert.ok(!m.nav.walkLine24(p,end)&&m.nav.path(p,end).length);
  assert.ok(distance(p,m.laneObjectiveP0(p))>18);
  let seen=false;
  for(let j=0;j<4/dt&&!p.target;j++){
   tick(p);
   seen||=m.nav.walkLine24(p,end);
  }
  assert.ok(seen);
  assert.ok(['towerE6','towerE7'].includes(p.target));
  assert.ok(distance(p,m.units.find(u=>u.id===p.target))<=18+p.speed*dt);
 }
});

test('a few frames of ally spacing can obscure a previously clear lane shortcut',()=>{
 for(const solo of [false,true]){
  const {m,unit,place,next,dt}=lateArenaP0(solo);
  const p=Object.assign(unit('E','bot','costVagrant'),{x:-60.5,z:95.25,routeIndex:6});
  const ally={...p,id:'ally',x:p.x+3.78,stun:10};
  place(p,ally);
  assert.ok(distance(p,ally)>p.bodyRadius189+ally.bodyRadius189);
  assert.ok(m.nav.walkLine24(p,p.route[6]));
  for(let j=0;j<4;j++){
   const start={x:p.x,z:p.z};
   m.t+=dt;m.tickNo++;m.minionTick170(p,dt);
   const walked={x:p.x,z:p.z};
   m.separateMinions189(dt);
   assert.ok(distance(start,walked)<=p.speed*dt+1e-6);
   assert.ok(distance(walked,p)<=4*dt+1e-6&&m.nav.walkLine24(start,p));
   assert.ok(distance(p,ally)>=p.bodyRadius189+ally.bodyRadius189-1e-6);
  }
  assert.equal(m.nav.walkLine24(p,p.route[6]),false);
  place(p);
  const trace=next(p);
  assert.equal(trace?.reason,'wall');
  assert.equal(trace.count,1);
 }
});

test('the allied A4 corner has a walking exit even when the grid start is hidden',()=>{
 const {m,unit,place,next,trace}=lateArenaP0(false);
 const p=Object.assign(unit('A','mid','costVagrant'),{x:-37.19398645344758,z:-51.0491921613105,routeIndex:2});
 place(p);
 assert.ok(m.nav.walkClear24(p.x,p.z));
 assert.equal(next(p)?.tower,'towerA4');
 const past={...p,routeIndex:p.route.length};
 for(let j=0;j<9;j++){m.t+=.75;m.observeLaneProgressP0(past);}
 assert.equal(trace(past),null);
});

test('after chasing and killing a minion, the attacker returns to its original waypoint',()=>{
 // Replay the original starting coordinates so the encounter occurs at the recorded frame.
 for(const [solo,team,frames,x,z,index] of [
  [true,'E',164,41.05620082209935,23.38387411075847,4],
  [false,'A',1187,46.508280806328365,65.0984071678529,13]
 ]){
  const {m,unit,place,tick,next,dt}=lateArenaP0(solo);
  const p=unit(team,'mid','melee'),enemy=unit(team==='E'?'A':'E','mid','melee');
  Object.assign(p,team==='E'?{x:64.07897320797441,z:68.68381724967307}:{x:-59.05543434301696,z:-72.72425692702828});
  place(p);
  for(let j=0;j<frames;j++)tick(p);
  Object.assign(enemy,{x,z,hp:1});
  assert.ok(m.nav.walkClear24(x,z)&&m.nav.path(p,enemy).length);
  place(p,enemy);m.control23(enemy,'stun',3);
  for(let j=0;j<3/dt&&enemy.alive;j++)tick(p);
  assert.equal(enemy.alive,false);
  assert.equal(p.routeIndex,index);
  const trace=next(p);
  assert.equal(trace?.reason,'wall');
  assert.equal(trace.count,1);
 }
});

test('a blocked siege approach finds a legal firing position and frees the waiting lane',()=>{
 // Four positions from game 2 at 1115.325. Hold two allied blockers still.
 for(const solo of [false,true]){
  const {m,api,dt}=begin(forest,solo);
  m.t=1115.325;m.tickNo=Math.round(m.t/dt);m.wave=1e6;
  m.deployCost147('E',100);
  const place=(id,role,x,z)=>({
   ...m.units.find(u=>u.kind==='minion'&&u.team==='E'&&u.lane==='top'&&u.role===role),
   id,x,z,routeIndex:18,cd:0
  });
  const left=place('c2643','costStar',72.28638488587454,-138.150029643738);
  const right=place('c2906','costLamb',74.76620796376207,-135.3898527535069);
  const rear=place('c2907','costVagrant',78.41595914209378,-136.18934337542478);
  const front=place('c2908','costStar',75.91727294066963,-138.92008666527042);
  const bodies=[left,right,rear,front],tower=m.units.find(u=>u.id==='towerA10');
  m.units=[...m.units.filter(u=>u.kind==='tower'||u.kind==='base'),...bodies];
  m.players=[];
  for(const b of [left,right])m.control23(b,'stun',10);
  assert.ok(distance(rear,tower)>18&&distance(front,tower)<18);
  assert.ok(distance(left,rear.route[18])+2<left.bodyRadius189+rear.bodyRadius189);
  const start=m.t,hp=tower.hp,attack=m.attack;
  let detour=null,acquired=null,shot=null;
  m.attack=function(p,u,...rest){
   const result=attack.call(this,p,u,...rest);
   if(p===front&&u===tower&&tower.hp<hp)shot=distance(p,u);
   return result;
  };
  for(let j=0;j<7/dt&&shot==null;j++){
   const before=bodies.map(u=>({x:u.x,z:u.z}));
   m.tick(dt);
   for(const [i,p] of bodies.entries()){
    assert.ok(m.nav.walkLine24(before[i],p)&&m.nav.walkClear24(p.x,p.z));
    assert.ok(distance(before[i],p)<=p.speed*dt+4*dt+1e-6);
    if(p.walkTick24===m.tickNo)assert.ok(p.walkUsed24<=p.speed*dt+1e-6);
    for(const u of bodies.slice(i+1))assert.ok(distance(p,u)>=p.bodyRadius189+u.bodyRadius189-1e-5);
   }
   assert.ok(distance(front,tower)<=18);
   const plan=api.core.MinionBodies189.inspectDetour(front);
   if(plan?.path){
    detour??=m.t-start;
    const a=plan.anchor;
    assert.ok((front.x-a.x)*a.fx+(front.z-a.z)*a.fz>=-1-1e-6);
   }
   if(rear.target===tower.id)acquired??=m.t-start;
  }
  assert.ok(detour>=2.5&&detour<5);
  assert.ok(acquired>=detour&&acquired<6);
  assert.ok(shot>0&&shot<=front.range+1e-6);
  assert.equal(api.core.LaneNavigation176.lastCorrection(rear),null);
 }
});

test('a stationary allied wedge allows one bounded walk to the same waypoint only when the arrival circle is reachable',()=>{
 // Arena game 16. The raw waypoint is visible but the front ally fills
 // the gap beside the wall. A second ally occupies the waypoint centre.
 for(const solo of [false,true]){
  const {m,unit,place,dt,trace}=lateArenaP0(solo,['E10','E2','A5','A2','E5','A1','A10','A0'],1103.225);
  for(const mode of ['open','sealed','enemy','disabled','queue','control','budget']){
   const p=Object.assign(unit('E','top','costBig'),{x:98.12170941158553,z:-67.98079132101878,routeIndex:7});
   const a=Object.assign(unit('E','top','costVagrant'),{x:98.59841044573375,z:-71.71824626318724,stun:20});
   const b=Object.assign(unit('E','top','costStar'),{x:94.71979862196527,z:-81.38120982778933,stun:20});
   const goal=p.route[7],f=m.laneForward194(p),origin={x:p.x,z:p.z},start=m.t;
   assert.ok(m.nav.walkLine24(p,goal));
   if(mode==='sealed')Object.assign(b,{x:goal.x,z:goal.z});
   if(mode==='enemy')Object.assign(a,{team:'A',hp:1e5,maxHp:1e5});
   const blockers=mode==='open'?[]:[a,b];
   m.c.balanceP0=mode!=='disabled';
   place(p,...blockers);
   if(mode==='budget'){
    // The queue shares the existing per-tick planning limit with attacks.
    m.tickNo++;
    const request=()=>m.planLaneQueueP0(p,goal,f,{});
    assert.ok(request()?.path.length);assert.ok(request()?.path.length);
    assert.equal(request(),null);
    m.tickNo++;assert.ok(request()?.path.length);
    continue;
   }
   let back=0,cancelled=null;
   for(let i=0;i<(mode==='control'?14:9)/dt&&p.routeIndex===7;i++){
    const before={x:p.x,z:p.z};
    m.tick(dt);
    assert.ok(m.nav.walkLine24(before,p)&&m.nav.walkClear24(p.x,p.z));
    assert.ok(distance(before,p)<=(p.speed+4)*dt+1e-6);
    if(p.walkTick24===m.tickNo)assert.ok(p.walkUsed24<=p.speed*dt+1e-6);
    const dx=p.x-before.x,dz=p.z-before.z;
    back=Math.max(back,(origin.x-p.x)*f.x+(origin.z-p.z)*f.z);
    for(const u of blockers){
     const t=Math.max(0,Math.min(1,((u.x-before.x)*dx+(u.z-before.z)*dz)/(dx*dx+dz*dz||1)));
     assert.ok(Math.hypot(before.x+t*dx-u.x,before.z+t*dz-u.z)>=p.bodyRadius189+u.bodyRadius189-1e-6);
    }
    if(p.routeIndex===8)assert.ok(distance(before,goal)<2);
    if(mode==='control'&&cancelled==null&&trace(p)?.reason==='queue'){
     m.control23(p,'stun',.5);cancelled=m.t;
    }
    if(cancelled!=null&&m.t-cancelled<4.9)assert.ok(distance(origin,p)<1e-6);
   }
   const event=trace(p);
   if(mode==='queue'||mode==='control'){
    assert.equal(event?.reason,'queue');assert.equal(event.count,mode==='queue'?1:2);
    const delay=event.time-(cancelled??start);
    assert.ok(delay>=4.5-1e-6&&delay<6);
    if(mode==='control')assert.ok(cancelled!=null&&delay>=4.9);
    assert.ok(back>.5&&back<=1+1e-6);
    assert.equal(p.routeIndex,8);
   }else{
    assert.equal(event,null);assert.equal(p.routeIndex,mode==='open'?8:7);
    if(mode==='enemy')assert.equal(p.target,a.id);
   }
  }
 }
});
test('a long sanctuary queue detour fits the same five-second limit after checking shortcuts',()=>{
 // Game 0, top lane. Four allies are engaging the operator. Preserve
 // the no-target state for the rear soldier and hold the formation still.
 for(const solo of [false,true]){
  const {m,api,dt}=begin(forest,solo),hero=m.units.find(u=>u.id==='seat5');
  m.t=1136.05;m.tickNo=Math.round(m.t/dt);m.wave=1e6;
  for(const site of ['E5','E4','E2','E1','E3','E0','E6','E7','E10']){
   const tower=m.units.find(u=>u.id==='tower'+site);
   tower.alive=false;tower.hp=0;m.openTower255(tower);
  }
  m.spawnWave();m.deployCost147('A',100);
  const place=(role,x,z,routeIndex=5)=>Object.assign(
   m.units.find(u=>u.kind==='minion'&&u.team==='A'&&u.lane==='top'&&u.role===role),
   {x,z,routeIndex});
  const p=place('melee',74.35532286547793,-138.62154709029483);
  const allies=[place('costVagrant',77.5346583382077,-140.2014452862236),
   place('costStar',75.95211953440807,-135.44807122426533),
   place('ranged',79.04252499921736,-143.52492936337342),
   place('siege',82.7748744954824,-132.98318320339695,6)];
  Object.assign(hero,{x:86.08905499483117,z:-135.13787396329985,target:allies[3].id});
  for(const u of allies)Object.assign(u,{root23:15,target:hero.id,laneTarget170:hero.id});
  p.ignoreHeroes170={[hero.id]:true};
  m.units=[...m.units.filter(u=>u.kind==='tower'||u.kind==='base'),p,...allies,hero];
  m.players=[hero];
  const f=m.laneForward194(p),origin={x:p.x,z:p.z},goal=p.route[5],start=m.t;
  assert.ok(m.nav.walkLine24(p,goal)&&m.visible(p.team,hero));
  let began=null;
  for(let j=0;j<11/dt&&p.routeIndex===5;j++){
   const before={x:p.x,z:p.z};
   m.t+=dt;m.tickNo++;
   m.minionTick170(p,dt);
   const walked={x:p.x,z:p.z};
   m.separateMinions189(dt);
   assert.ok(distance(before,walked)<=dt*p.speed+1e-6&&distance(walked,p)<=4*dt+1e-6);
   assert.ok(m.nav.walkLine24(before,p)&&m.nav.walkClear24(p.x,p.z));
   assert.ok((p.x-origin.x)*f.x+(p.z-origin.z)*f.z>=-1-1e-6);
   assert.ok(!p.target&&distance(p,hero)>p.range);
   for(const u of allies)assert.ok(distance(p,u)>=p.bodyRadius189+u.bodyRadius189-1e-6);
   if(p.routeIndex!==5)assert.ok(distance(before,goal)<2);
   const plan=api.core.MinionBodies189.inspectDetour(p);
   if(began==null&&plan?.path){
    began=m.t;
    assert.ok(plan.path.length<22&&plan.expires-began<=5+1e-6);
    assert.ok(distance(plan.path[plan.path.length-1],goal)<2);
   }
  }
  assert.ok(began-start>=4.5-1e-6&&began-start<6);
  assert.ok(m.t-began<=5+1e-6);
  assert.equal(p.routeIndex,6);
  assert.equal(api.core.LaneNavigation176.lastCorrection(p)?.count,1);
 }
});

test('a remote tower loss preserves a real stop but never a detour, combat delay or old map',()=>{
 // Game 19. An allied pair pins the back row at checkpoint 12. E7
 // fell 4.125 seconds into the stop, far from this section of bot lane.
 const demolished=['E10','A5','A2','E5','E4','A10','A9','E2','E3','E9','E8'];
 for(const solo of [false,true]){
  const {m,unit,place,dt,trace}=lateArenaP0(solo,demolished,1248.65);
  const sites=['E7','A1','A3','A4','A8','A0','A6','A7','E0','E6','E1'];
  const plan=m.planLaneQueueP0;
  for(const mode of ['ordinary','burst','interrupted','released','route','index','combat','control','attack','map']){
   const p=Object.assign(unit('A','bot','ranged'),{x:-4.74652883556316,z:113.1455715621329,routeIndex:12});
   p.route=p.route.slice();
   const hold=(role,x,z)=>Object.assign(unit('A','bot',role),{x,z,routeIndex:12,root23:30});
   const blockers=[hold('costLamb',-2.0824013864378816,110.79848890160869),
    hold('costVagrant',-1.8352168512513631,115.25768962952114),
    hold('siege',-2.2973774016999657,107.10310428946786)];
   place(p,...blockers);
   const start={x:p.x,z:p.z},origin=m.t,goal=p.route[p.routeIndex],f=m.laneForward194(p);
   const jobs=[];
   m.planLaneQueueP0=function(u,...args){
    const job=plan.call(this,u,...args);
    if(u===p&&job)jobs.push(job);
    return job;
   };
   let first=null,last=null,checkpoint=p.routeIndex;
   const changes=(mode==='burst'?[3.2,3.6,4.125]:[mode==='interrupted'?4.6:4.125]).map(t=>Math.round(t/dt));
   for(let i=1;i<=13/dt&&p.routeIndex===checkpoint;i++){
    m.tickNo++;m.t=origin+i*dt;
    if(changes.includes(i)){
     last=m.t-origin;
     if(mode==='released')for(const q of blockers)q.alive=false;
     if(mode==='route')p.route=p.route.slice();
     if(mode==='index'){p.route.unshift(p.route[0]);checkpoint=++p.routeIndex;}
     if(mode==='combat')p.target=p.laneTarget170='towerE1';
     if(mode==='control')p.stun=dt*3;
     if(mode==='attack')p.attackMoveUntil153=m.t+.1;
     const rev=m.nav.laneRevision176;
     if(mode==='map')m.nav.setArena160(m.map);
     else{
      const site=sites.shift(),tower=m.units.find(u=>u.id==='tower'+site);
      tower.alive=false;tower.hp=0;m.openTower255(tower);
     }
     assert.equal(m.nav.laneRevision176,rev+1);
     if(mode==='interrupted'){
      assert.equal(jobs.length,1);
      assert.equal(jobs[0].path,null);
     }
    }
    const old={x:p.x,z:p.z};
    m.minionTick170(p,dt);m.separateMinions189(dt);
    p.stun=Math.max(0,(p.stun||0)-dt);
    assert.ok(distance(old,p)<=(p.speed+4)*dt+1e-6&&m.nav.walkLine24(old,p));
    if(p.walkTick24===m.tickNo)assert.ok(p.walkUsed24<=p.speed*dt+1e-6);
    assert.ok((p.x-start.x)*f.x+(p.z-start.z)*f.z>=-1-1e-6);
    for(const q of blockers)if(q.alive)assert.ok(distance(p,q)>=p.bodyRadius189+q.bodyRadius189-1e-6);
    if(first==null&&distance(start,p)>.25)first=m.t-origin;
    if(p.routeIndex!==checkpoint)assert.ok(distance(old,goal)<2);
   }
   assert.equal(p.routeIndex,checkpoint+1,mode);
   assert.ok(first!=null);
   if(mode==='released'){assert.equal(trace(p),null);assert.ok(first-last<.2);}
   else if(mode==='ordinary'||mode==='burst')assert.ok(first>=4.5&&first<5.4);
   else if(mode==='interrupted')assert.ok(jobs.length===2&&jobs[1]!==jobs[0]);
   else assert.ok(first-last>=4.5-1e-6,mode);
  }
 }
});

test('a tower change late in a progress sample does not divert an advancing soldier',()=>{
 for(const solo of [false,true]){
  const {m,unit,place,dt,tick,trace}=lateArenaP0(solo,[],1248.65);
  const p=Object.assign(unit('A','bot','melee'),{x:-96,z:-60,routeIndex:1});
  place(p);
  const remote=m.units.find(u=>u.id==='towerE7'),local=m.units.find(u=>u.id==='towerA0');
  for(let i=1;i<=Math.round(1.5/dt);i++){
   if(i===Math.round(.7/dt)){
    assert.ok(distance(p,local)<8);
    remote.alive=false;remote.hp=0;m.openTower255(remote);
   }
   tick(p);
   assert.equal(trace(p),null);
  }
  assert.ok(p.z>-53);
 }
});

test('a brush-edge collision stops reversing without revealing an enemy or crossing its body',()=>{
 // Sanctuary game 4. The star stands just inside the brush. Its target
 // outside can be shot, but it cannot use the hidden attacker as a goal.
 const signTeam=t=>t==='A'?'E':'A';
 const site=['A10','E5','E4','A9','A5'];
 for(const solo of [false,true]){
  const {m,dt,api}=begin(forest,solo);
  const structures=m.units.filter(u=>u.kind==='tower'||u.kind==='base');
  for(const id of site){
   const tower=structures.find(s=>s.id==='tower'+id);
   tower.alive=false;tower.hp=0;m.openTower255(tower);
  }
  m.t=951.925;m.wave=1e6;m.spawnWave();
  m.deployCost147('A',50);m.deployCost147('E',100);
  const troops=m.units.filter(u=>u.kind==='minion'&&u.lane==='bot');
  m.players=[];
  const cases=['regular','other','mirror','visible','reveal','stun','root','removed','disabled','clear','advancing','tower'];
  for(const scenario of cases){
   const p={...troops.find(u=>u.team==='A'&&u.role==='costSpsbrR'),routeIndex:13,
    x:-103.2118874388011,z:116.14244593842014,hp:593,cd:0};
   const e={...troops.find(u=>u.team==='E'&&u.role==='costStar'),...m.costStats147('costStar',899),
    routeIndex:8,x:-100.95387430930145,z:119.09476148967711,hp:1007,cd:0};
   p.ignoreHeroes170={};e.ignoreHeroes170={};
   if(scenario==='other'){p.x=-103.1218203610299;p.z=116.01080942562162;}
   if(scenario==='advancing'){
    // Slow forward projection is not a reversal. Keep the current motion.
    p.x=-102.34837591014471;p.z=113.99016447696972;e.x=-101.3;e.z=117.55;
   }
   if(scenario==='mirror')for(const v of [p,e]){
    v.team=signTeam(v.team);v.lane='top';v.x=-v.x;v.z=-v.z;
    const points=m.map.lanes.find(l=>l.id==='top').points.slice();
    v.route=v.team==='E'?points.reverse():points;
   }
   m.c.balanceP0=scenario!=='disabled';
   m.t=971.925;m.tickNo=Math.round(m.t/dt);
   m.units=[...structures,p,e];
   assert.equal(p.speed,6.38);assert.equal(p.range,10);assert.equal(e.range,13);
   const goal=p.route[13],f=m.laneForward194(p),origin={x:p.x,z:p.z};
   assert.ok(m.nav.walkLine24(p,goal)&&!m.visible(p.team,e)&&m.visible(e.team,p));
   assert.ok(!api.BRUSH9.at(m.map,p)&&api.BRUSH9.at(m.map,e));
   let back=0,seen=false,passed=null;
   for(let i=1;i<=Math.round(7/dt)&&p.routeIndex===13;i++){
    const t=i*dt,before={x:p.x,z:p.z};m.t+=dt;m.tickNo++;
    const held=t>=1.65-1e-6&&t<1.95-1e-6;
    if(scenario==='stun')p.stun=held?.1:0;
    if(scenario==='root')p.root23=held?.1:0;
    if(scenario==='visible'||scenario==='reveal'&&t>=1.675-1e-6)e.revealed={[p.team]:m.t+.25};
    if(scenario==='clear'||scenario==='removed'&&t>1.65)e.alive=false;
    if(scenario==='tower'&&i===Math.ceil(1.65/dt)){
     const other=structures.find(u=>u.id==='towerE1');
     other.alive=false;other.hp=0;m.openTower255(other);
    }
    if(e.alive){
     e.cd=Math.max(0,e.cd-dt);m.minionTick170(e,dt);
     assert.equal(e.target,p.id);if(i===1)assert.equal(p.hp,534);
    }
    const visible=e.alive&&m.visible(p.team,e);
    m.minionTick170(p,dt);m.separateMinions189(dt);
    assert.ok(m.nav.walkLine24(before,p)&&m.nav.walkClear24(p.x,p.z));
    assert.ok(distance(before,p)<=p.speed*dt+1e-6);
    if(e.alive){
     const dx=p.x-before.x,dz=p.z-before.z;
     const n=Math.max(0,Math.min(1,((e.x-before.x)*dx+(e.z-before.z)*dz)/(dx*dx+dz*dz||1)));
     assert.ok(Math.hypot(before.x+dx*n-e.x,before.z+dz*n-e.z)>=p.bodyRadius189+e.bodyRadius189-1e-6);
    }
    if(held&&['stun','root'].includes(scenario))assert.equal(distance(before,p),0);
    if(visible){
     assert.equal(p.target,e.id);assert.ok(e.hp<1007);seen=true;break;
    }
    assert.ok(!p.target&&!p.laneTarget170);
    back+=Math.max(0,(before.x-p.x)*f.x+(before.z-p.z)*f.z);
    assert.ok(back<=1+1e-6);
    if(scenario==='advancing'&&p.routeIndex!==13){
     assert.equal(p.routeIndex,14);assert.ok(distance(before,goal)>13);passed=t;
    }else if(p.routeIndex!==13){
     assert.equal(p.routeIndex,14);assert.ok(distance(before,goal)<2);passed=t;
    }
   }
   if(scenario==='disabled'){
    assert.equal(passed,null);assert.ok(distance(p,origin)<.35);assert.ok(back<1e-6);
   }else if(scenario==='visible'||scenario==='reveal')assert.ok(seen);
   else{
    assert.ok(passed>0&&passed<=6,scenario+' at '+1/dt+' Hz');
    if(['regular','mirror','other'].includes(scenario))assert.ok(back>0&&passed<4);
    if(scenario==='clear')assert.ok(back<1e-6&&passed<2);
    if(scenario==='advancing')assert.ok(back<1e-6&&passed<2);
   }
  }
 }
});

test('a harvester under attack does not bypass or retarget the enemy blocking the lane',()=>{
 for(const solo of [false,true]){
  const {m,unit,place,dt,trace}=lateArenaP0(solo,['E10','E2','A5','A2','E5','A1','A10','A0','E9','E8'],1345.6);
  m.departHarvester171('E',{lane:'bot',count:1});
  const p=m.units.find(u=>u.harvester171),a=unit('A','bot','costUrchin');
  Object.assign(p,{x:-98.81330342294387,z:3.2806604997105597,routeIndex:13});
  Object.assign(a,{x:-100.68472990143519,z:-.29487543908631336,routeIndex:2,cd:0});
  const hp=p.hp;
  place(p,a);
  for(let i=0;i<6/dt;i++){
   m.tick(dt);
   assert.ok(distance(a,p)>=p.bodyRadius189+a.bodyRadius189-1e-6);
   assert.equal(a.target,p.id);assert.equal(p.target,null);
  }
  assert.ok(p.alive&&p.hp<hp);assert.equal(trace(p),null);assert.equal(p.routeIndex,13);
 }
});

test('all paid tiers retain cost, composition, attack and legal locations on both maps and teams',()=>{
 for(const map of [tide,forest]){
  const {m,grid}=begin(map);
  const add=m.add;
  m.add=function(o,...args){
   if(o.kind==='minion')assert.ok(m.nav.walkClear24(o.x,o.z));
   return add.call(this,o,...args);
  };
  assert.deepEqual(m.costTiers100().map(t=>t.cost),[50,100,200,500]);
  for(const t of m.costTiers100()){
   m.t+=1800;m.pool100={A:500,E:500};
   for(const team of ['A','E']){
    assert.ok(m.costWave100(team,t.cost,false,m.players.find(u=>u.team===team).id));
    assert.equal(m.pool100[team],500-t.cost);
   }
   m.spawnScheduled149p();
   const roles=t.mix.flatMap(([name,count])=>Array(count).fill(name));
   for(const team of ['A','E'])for(const lane of m.map.lanes){
    const rows=m.units.filter(q=>q.kind==='minion'&&q.team===team&&q.lane===lane.id);
    assert.deepEqual(rows.map(p=>p.role),roles);
    assert.equal(m.pool100[team],500-t.cost);
    rows.forEach((p,i)=>{
     const stats=m.costStats147(p.role);
     for(const key of ['ad','maxHp','armor','mr','atkCd','range','gold'])assert.equal(p[key],stats[key]);
     // At 30 min or later the Tide march pace is 450/50, with each role's speed ratio preserved.
     const expected=map===tide?9*stats.speed/5.8:stats.speed;
     assert.ok(Math.abs(p.speed-expected)<1e-8);
     checkSlot(m,p,8+i*5);
    });
   }
   m.units=m.units.filter(p=>p.kind!=='minion');
   assert.ok(grid.current());
  }
 }
});

test('melee behind two attacking allies does not oscillate between their spacing zones',()=>{
 // Actual 5v5 positions at 80.90s on Sanctuary and 70.70s on the arena.
 for(const [map,index,coords] of [
  [forest,10,[[112.0968,-118.4988],[115.9131,-120.0047],[114.8472,-116.4964],[118.8247,-117.2039]]],
  [arena,7,[[84.6433,-88.8966],[88.7488,-90.3656],[87.4906,-86.913],[91.5003,-87.4073]]]
 ])for(const solo of [true,false]){
  const {m,dt}=begin(map,solo);
  m.spawnWave();
  const wave=m.units.filter(u=>u.kind==='minion'&&u.lane==='top');
  const [front,other,p,,enemy]=wave;
  const units=[p,front,other,enemy];
  m.units=units;
  units.forEach((u,i)=>{
   const [x,z]=coords[i];
   Object.assign(u,{x,z,routeIndex:index,target:i===3?front.id:enemy.id});
  });
  // Keep the two front units in attack range. The rear soldier has
  // physical clearance but cannot satisfy both extra friendly gaps.
  const start={x:p.x,z:p.z};
  for(let i=0;i<1/dt;i++){
   m.tickNo++;m.t+=dt;m.separateMinions189(dt);
   assert.ok(distance(p,start)<1e-6,'idle lateral push '+map+' '+1/dt);
  }
  // A real overlap must still be resolved, even with a combat target.
  p.x+=(other.x-p.x)*.04;p.z+=(other.z-p.z)*.04;
  const before=distance(p,other);
  m.separateMinions189(dt);
  assert.ok(distance(p,other)>before);
  m.units=[p,enemy];
  m.tickNo++;m.t+=dt;
  const gap=distance(p,enemy);
  m.minionTick170(p,dt);
  assert.ok(distance(p,enemy)<gap);
 }
});

test('blocked melee approaches wait for a clear path instead of alternating tangents',()=>{
 for(const solo of [true,false]){
  const {m,dt}=begin(forest,solo);
  m.spawnWave();
  const lane=m.units.filter(u=>u.kind==='minion'&&u.lane==='bot');
  const [front,blocker,p,,enemy]=lane;
  m.units=[front,blocker,p,enemy];
  Object.assign(front,{x:-127.2809,z:106.3846,routeIndex:9});
  Object.assign(blocker,{x:-123.4777,z:106.2471,routeIndex:9});
  Object.assign(p,{x:-124.5945,z:103.02,routeIndex:9,target:enemy.id});
  Object.assign(enemy,{x:-117.7681,z:116.5064,routeIndex:11});
  let previous=null;
  for(let i=0;i<4/dt&&distance(p,enemy)>4.08;i++){
   const before={x:p.x,z:p.z};
   m.tickNo++;m.t+=dt;
   m.move(p,enemy.x,enemy.z,dt);
   const dx=p.x-before.x,dz=p.z-before.z;
   assert.ok(m.nav.walkLine24(before,p)&&distance(before,p)<=p.speed*dt+1e-6);
   assert.ok(distance(p,front)>=3.55-1e-6&&distance(p,blocker)>=3.4-1e-6);
   if(previous)assert.ok(dx*previous.dx+dz*previous.dz>=-.003,'reversed approach');
   previous={dx,dz};
  }
  assert.ok(distance(p,enemy)<=4.08,'attacker never reached the target');
 }
});

test('melee following a shield at the enemy mid tower keeps its approach and reaches attack range',()=>{
 for(const solo of [true,false]){
  const {m,dt}=begin(arena,solo);
  m.spawnWave();
  const [shield,p,other,rear]=m.units.filter(u=>u.kind==='minion'&&u.lane==='mid'&&u.team==='A');
  const tower=m.units.find(u=>u.id==='towerE5');
  const coords=[[23.5401,16.8584],[20.7092,14.5521],[17.4662,16.8578],[15.2,12.9529]];
  const column=[shield,p,other,rear];
  column.forEach((u,i)=>Object.assign(u,{x:coords[i][0],z:coords[i][1],routeIndex:9,target:tower.id,laneTarget170:tower.id}));
  m.units=[tower,...column];
  let last=null,turns=0;
  for(let i=0;i<8/dt&&distance(p,tower)>4.08;i++){
   const before={x:p.x,z:p.z};
   m.tickNo++;m.t+=dt;
   // The other soldiers are also walking to their own firing positions.
   for(const u of column)if(distance(u,tower)>u.range+.08)m.move(u,tower.x,tower.z,dt);
   m.separateMinions189(dt);
   const dx=p.x-before.x,dz=p.z-before.z;
   if(last&&dx*last.dx+dz*last.dz<-.003)turns++;
   last={dx,dz};
   assert.ok(m.nav.walkLine24(before,p)&&distance(p,shield)>=3.55-1e-6);
  }
  assert.ok(turns<3,'tower approach reversed '+turns+' times');
  assert.ok(distance(p,tower)<=4.08,'never reached tower');
 }
});

// Recreate the late-game Windows stress scene without changing combat stats.
// Mid has four waves on each side. Both side lanes push four waves into a tower.
function stackLateWaves(m){
 m.t=1500;m.wave=1e6;m.waveNo93=50;
 for(const hero of m.players)hero.bot=false;
 const troops=[];
 for(let i=0;i<4;i++){
  const n=m.units.length;
  m.spawnWave();
  for(const p of m.units.splice(n))if(p.kind==='minion'&&(p.team==='A'||p.lane==='mid'))troops.push(p);
 }

 const placed=[];
 for(const lane of ['mid','top','bot'])for(const team of ['A','E']){
  const tower=m.units.find(v=>v.id===(lane==='top'?'towerE10':'towerE2'));
  const dir=team==='A'?1:-1;
  const dx=lane==='mid'?dir*Math.SQRT1_2:lane==='top'?0:1,dz=lane==='mid'?dir*Math.SQRT1_2:lane==='top'?1:0;
  const origin=lane==='mid'?{x:0,z:0}:tower;
  const rank={siege:0,melee:1,ranged:2};
  let j=0;
  for(const p of troops.filter(u=>u.team===team&&u.lane===lane).sort((a,b)=>rank[a.role]-rank[b.role])){
   let pos;
   for(;j<200&&!pos;j++){
    const across=[0,-4.6,4.6][j%3], back=(lane==='mid'?5:9)+Math.floor(j/3)*4.7;
    const q={x:origin.x-dx*back-dz*across,z:origin.z-dz*back+dx*across};
    if(m.nav.walkClear24(q.x,q.z)&&placed.every(u=>distance(u,q)>4.55))pos=q;
   }
   if(!pos)throw Error('no slot');
   const route=p.route;
   let k=route.reduce((n,q,i)=>distance(pos,q)<distance(pos,route[n])?i:n,0);
   if((route[k].x-pos.x)*dx+(route[k].z-pos.z)*dz<1)k++;
   Object.assign(p,pos,{routeIndex:Math.max(1,Math.min(route.length-1,k)),target:null});
   placed.push(p);
  }
 }
 m.units.push(...placed);
 assert.equal(placed.length,64);
 return placed;
}

// P0_NAV_STACK=1 runs through the second tower at both simulation rates.
for(const map of [forest,arena])for(const solo of [true,false]){
 test('four late waves hold formation in combat and around towers '+map+' '+(solo?20:40)+' Hz',()=>{
  const {m,dt}=begin(map,solo),troops=stackLateWaves(m);
  const full=process.env.P0_NAV_STACK==='1',hz=Math.round(1/dt);
  const history=new Map(troops.map(p=>[p,{x:p.x,z:p.z,turns:[]}]));
  const tower=i=>m.units.find(u=>u.id==='towerE'+i);
  const inner=[tower(1),tower(9)],initial=inner.map(u=>u.hp);
  for(let tick=0;tick<(full?40:6)*hz;tick++){
   m.tick(dt);
   for(const p of troops){
    if(!p.alive)continue;
    const a=history.get(p),dx=p.x-a.x,dz=p.z-a.z;
    if(dx*a.dx+dz*a.dz<-.003*(20*dt)**2)a.turns.push(tick);
    while(a.turns.length&&tick-a.turns[0]>=hz-1)a.turns.shift();
    assert.ok(a.turns.length<3,'repeated reversal '+p.id+' at '+m.t);
    assert.ok(m.nav.walkClear24(p.x,p.z));
    Object.assign(a,{x:p.x,z:p.z,dx,dz});
    for(const q of troops)if(q.alive&&p.id<q.id)
     assert.ok(distance(p,q)>=p.bodyRadius189+q.bodyRadius189-1e-5,'overlap '+p.id+' '+q.id);
   }
  }
  if(full){
   assert.ok(!tower(2).alive&&!tower(10).alive);
   inner.forEach((u,i)=>assert.ok(u.hp<initial[i],'no follow-up pressure '+u.id));
   for(const p of troops)if(p.alive&&p.lane!=='mid')
    assert.ok(distance(p,tower(p.lane==='top'?10:2))>20,'stranded at demolished tower '+p.id);
  }
 });
}

// Local congestion fixtures. Use the actual P0 lane rules and hard body radii.
// A held position is still a stop. These cases expect an actual way out or shot.
test('walking and soft spacing cannot reverse each other between two friendly bodies',()=>{
 const sites=['A2','A5','A8','A9','A10','E2','E3','E4','E5','E6','E7','E10'];
 for(const solo of [true,false]){
  const {m,dt,place,unit}=lateArenaP0(solo,sites,1586.75);
  for(const [sealed,x,z,lx,lz] of [
   [true,-18.40819003,114.21122123,-16.11977044,111.25173821],
   [false,-18.30314046,113.70315820,-15.40552711,111.56174155]
  ]){
   const A=(role,x,z)=>Object.assign(unit('A','bot',role),{routeIndex:12,x,z});
   const p=A('siege',x,z),a=A('ranged',lx,lz),b=A('costVagrant',-14.78623455,115.25964984);
   a.root23=b.root23=20;place(p,a,b);
   let motion=0;
   for(let i=1;i<=9/dt;i++){
    const q={x:p.x,z:p.z};m.tick(dt);
    if(i*dt>=2.5)motion+=distance(p,q);
    assert.ok(distance(p,a)>=3.55-1e-6&&distance(p,b)>=3.70-1e-6);
    assert.ok(m.nav.walkLine24(q,p)&&!p.target);
    assert.ok(distance(q,p)<=(p.speed+4)*dt+1e-6);
    if(p.routeIndex!==12)break;
   }
   if(sealed){
    assert.ok(motion<.25&&distance(p,{x,z})<.25);
    assert.equal(p.routeIndex,12);
   }else{
    assert.equal(p.routeIndex,13);
    assert.ok(distance(p,p.route[12])<2);
   }
   const held={x:p.x,z:p.z};place(p);m.tick(dt);m.tick(dt);
   assert.ok(distance(p,held)>.25);
  }
 }
});

function congestionFixture(solo,siege){
 const sites=siege?['A2','A3','A4','A5','A8','A9','A10','E1','E2','E5','E10']:
  ['A0','A1','A2','A3','A4','A5','A6','A8','A9','A10','E2','E3','E4','E5','E10'];
 const {m,dt,unit,place}=lateArenaP0(solo,sites,siege?1481.7:1243.75);
 const team=siege?'E':'A',lane=siege?'bot':'top',A=(role,x,z,routeIndex=siege?13:12)=>Object.assign(unit(team,lane,role),{x,z,routeIndex});
 const E=(role,x,z)=>Object.assign(unit('E',lane,role),{x,z,routeIndex:3});
 const front=siege?A('costStar',-100.97448209,3.54544206):A('costStar',103.88875608,-16.69348769);
 const waiter=siege?A('melee',-98.78067658,6.33955687,12):A('ranged',103.37713240,-20.20644265);
 const rear=siege?A('costBig',-98.93791620,9.89298820):A('costSpsbrR',99.91488880,-27.18510942);
 const walls=siege?[A('costStar',-105.52594748,4.25499818),A('costStar',-102.80574146,6.76400049),
  A('costBig',-103.98,-4.89),A('ranged',-104.92487784,9.61585021,12)]:
  [A('costVagrant',99.90928138,-20.96596391),A('costBig',108.78669384,-14.74039812),
   A('costLamb',105.10021284,-23.31030755),A('melee',101.62582755,-24.07426975),A('ranged',103.87267314,-26.64152038)];
 const tower=m.units.find(u=>u.id==='towerA1');
 const t=siege?tower:E('costUrchin',109.12320823,-10.22129300),b=siege?tower:E('costVagrant',103.65231333,-6.71078077);
 if(!siege)walls.push(t,b);
 for(const [i,v]of walls.entries()){v.id='held'+i;v.root23=20;}
 front.cd=siege?1.7:1.1;
 front.target=front.laneTarget170=b.id;waiter.target=waiter.laneTarget170=t.id;
 place(front,waiter,rear,...walls);
 return {m,dt,place,front,waiter,rear,walls,t,b};
}

for(const siege of [false,true])test('a shot opens on cooldown '+(siege?'at the next unlocked tower':'behind a ranged front line'),()=>{
 for(const solo of [true,false]){
  let times;
  for(const mode of ['queue','empty','root','disabled']){
   const {m,dt,place,front,waiter,rear,walls,t,b}=congestionFixture(solo,siege);
   const actors=[front,waiter];
   if(mode!=='empty')actors.push(rear);
   if(mode==='disabled')m.c.balanceP0=false;
   if(mode==='root')front.root23=12;
   // This test needs the full queue to stay present for eight seconds. A
   // tower now kills a costBig blocker in seven hits, before the last sample.
   // Shield the fixtures only. Leave targeting, contacts and cooldowns active.
   if(siege)for(const u of [...actors,...walls])u.shield=10*u.maxHp;
   place(...actors,...walls);
   const start=m.t,shots=[],open=[];
   let locked,shift=0,first;
   for(let i=1;i<=8/dt;i++){
    const before=actors.map(a=>({x:a.x,z:a.z,cd:a.cd,lock:a.attackMoveUntil153}));
    m.tick(dt);
    for(let j=0;j<actors.length;j++){
     const a=actors[j],q=before[j];
     if(a===front&&a.cd>q.cd+.01){shots.push(i);assert.equal(a.target,b.id);}
     if(a===waiter&&a.cd>q.cd+.01){open.push(i);assert.equal(a.target,t.id);}
     if(a===rear&&a.target)locked??=m.t-start;
     if(a===front&&distance(a,q)>1e-6){
      first??=m.t-start;shift+=distance(a,q);
      assert.equal(a.target,b.id);
      assert.ok(q.cd>0&&!(q.lock>m.t+1e-8)&&distance(a,b)<=a.range+1e-8);
     }
     assert.ok(m.nav.walkLine24(q,a)&&m.nav.walkClear24(a.x,a.z));
     assert.ok(distance(a,q)<=(a.speed+4)*dt+1e-6);
     if(a.walkTick24===m.tickNo)assert.ok(a.walkUsed24<=a.speed*dt+1e-6);
     if(siege)assert.ok(a.alive && walls.every(u=>u.alive));
     for(const v of actors.slice(j+1).concat(walls))assert.ok(distance(a,v)>=a.bodyRadius189+v.bodyRadius189-1e-5);
    }
   }
   if(mode==='queue'){
    assert.ok(first>1.5&&shift>0&&shift<=(siege?2.25:.7)+1e-6);
    assert.ok(open.length>=2&&shots.length>=2);
    if(siege)assert.ok(locked>first&&locked<5);
    times=shots;
   }else{
    assert.ok(shift<1e-6);
    assert.equal(open.length,0);
    if(mode==='empty')assert.deepEqual(shots,times);
   }
  }
 }
});

test('a visible ranged threat or an ally already able to fire cancels a firing-position assist',()=>{
 for(const solo of [true,false])for(const mode of ['edge','ally','control','slow','summon']){
  const {m,dt,front,waiter,b,t}=congestionFixture(solo,false);
  const start={x:front.x,z:front.z};
  // Use a ranged opponent just outside its actual firing range, within
  // the 0.08 melee tolerance. It must not get a free shot from this move.
  if(mode==='edge'){
   b.ranged=true;b.range=distance(front,b)-.05;
   assert.ok(m.visible(front.team,b)&&b.range>4);
  }
  if(mode==='summon'){
   // A visible shadow has the firing range of the summon. Its owner
   // need not be visible to the lane.
   const distanceToFront=distance(front,b);
   const x=front.x+(b.x-front.x)*12/distanceToFront;
   const z=front.z+(b.z-front.z)*12/distanceToFront;
   const shadow=m.add({kind:'summon',id:'visibleShadow',team:'E',owner:'hidden',x,z,
    range:11.95,maxHp:500,hp:500,ad:0,speed:0,atkCd:1,cd:99,buffs:{},revealed:{A:m.t+8}});
   assert.ok(m.visible(front.team,shadow));
  }
  let held,locked=false;
  for(let i=1;i<=4/dt;i++){
   m.tick(dt);
   if(mode==='edge'||mode==='summon')continue;
   if(held)assert.ok(distance(front,held)<1e-6,'expired assist '+mode);
   else if(distance(front,start)>1e-6){
    held={x:front.x,z:front.z};
    if(mode==='ally')waiter.range=distance(waiter,t)+.05;
    else if(mode==='slow'){
     front.talulahSlows202={caster:{initial:.5,duration:4,until:m.t+4}};
     assert.ok(m.talulahSlowRate202(front)>0);
    }else front.root23=4;
   }
   if(held&&waiter.cd>dt)locked=true;
  }
  if(mode==='edge')assert.ok(distance(front,start)<1e-6&&distance(front,b)>b.range);
  else if(mode==='summon')assert.ok(distance(front,start)<1e-6);
  else assert.ok(held&&(mode!=='ally'||locked));
 }
});

test('an assist cannot borrow time from another attack or resume after that attack',()=>{
 for(const solo of [true,false])for(const siege of [false,true]){
  const {m,dt,front,b}=congestionFixture(solo,siege);
  const start={x:front.x,z:front.z},name=[1/dt,siege].join(' ');
  // Leave enough time for one step, never the whole maneuver plus 0.15 s.
  for(let i=0;i<3/dt;i++){
   front.cd=dt+.17;
   m.tick(dt);
   assert.ok(distance(start,front)<1e-6,name+' started with insufficient cooldown');
  }
  front.cd=3;
  for(let i=0;i<2/dt&&distance(start,front)<1e-6;i++)m.tick(dt);
  const reached={x:front.x,z:front.z};
  assert.ok(distance(start,reached)>1e-6,name+' did not move during a full cooldown');
  front.cd=dt*.5;
  m.tick(dt);
  assert.ok(front.cd>1&&front.target===b.id,name+' missed its own attack');
  for(let i=0;i<1.5/dt;i++){
   assert.ok(distance(reached,front)<1e-6,name+' resumed on the next cooldown');
   m.tick(dt);
  }
 }
});

test('a paid walker cannot alternate lane and waypoint tangents between two stationary fighters',()=>{
 for(const solo of [true,false]){
  const sites=['A0','A1','A2','A3','A4','A5','A6','A8','A9','A10','E2','E3','E4','E5','E10'];
  const {m,dt,unit,place}=lateArenaP0(solo,sites,1244.5);
  for(const [x,z] of [[106.5157438704865,-29.152833113175177],[106.59167396375601,-29.167482595747668],[106.60658458909028,-29.18718034726808]]){
   const A=(role,x,z)=>Object.assign(unit('A','top',role),{routeIndex:12,x,z});
   const p=A('costSpsbr',x,z);
   const d=A('melee',107.76771591187772,-25.760477720533345),r=A('ranged',104.09786101604321,-26.502205970165438);
   d.root23=r.root23=25;
   place(p,d,r);let total=0;
   const clearance=()=>Math.min(...[d,r].map(u=>distance(p,u)-u.bodyRadius189-p.bodyRadius189));
   assert.ok(clearance()>=-1e-6);
   for(let i=1;i<=3/dt;i++){
    const q={x:p.x,z:p.z};m.tick(dt);
    total+=distance(q,p);
    assert.ok(p.alive&&d.alive&&r.alive);
    assert.ok(clearance()>=-1e-5);
    assert.ok(m.nav.walkClear24(p.x,p.z)&&m.nav.walkLine24(q,p)&&distance(q,p)<=(p.speed+4)*dt+1e-6);
    assert.ok(!p.target);
   }
   assert.ok(total<.25&&p.routeIndex===12);
   const held={x:p.x,z:p.z};
   place(p);
   m.tick(dt);m.tick(dt);
   assert.ok(distance(held,p)>.25&&m.nav.walkLine24(held,p));
  }
 }
});

test('an oblique checkpoint between two allied ranks cannot trigger opposing lane tangents',()=>{
 for(const solo of [true,false]){
  const sites=['A2','A3','A4','A5','A8','A9','A10','E1','E2','E5','E10'];
  const {m,dt,unit,place}=lateArenaP0(solo,sites,1451);
  // Game 22. One ally blocks the line to the checkpoint. Both allies
  // block the underlying lane direction. Keep them still before release.
  for(const [x,z] of [[-103.331,13.26],[-103.04,13.26],[-103.22,13.112]]){
   const A=(role,x,z)=>Object.assign(unit('E','bot',role),{routeIndex:12,x,z});
   const p=A('costLamb',x,z);
   const d=A('costBig',-104.85325992587269,9.791371466584879),r=A('ranged',-100.5105189927178,10.760811539012067),a=A('costStar',-107.414405073374,13.654212773913263);
   d.root23=r.root23=a.root23=25;
   // Remove d at the scripted release below, never by incidental tower fire.
   for(const u of [p,d,r,a])u.shield=10*u.maxHp;
   place(p,d,r,a);let total=0,peak=0;
   const start={x:p.x,z:p.z};
   const clearance=()=>Math.min(...[d,r,a].map(u=>distance(p,u)-u.bodyRadius189-p.bodyRadius189));
   assert.ok(clearance()>=-1e-6);
   for(let i=1;i<=8/dt;i++){
    const q={x:p.x,z:p.z};m.tick(dt);
    total+=distance(q,p);peak=Math.max(peak,distance(start,p));
    assert.ok(p.alive&&d.alive&&r.alive&&a.alive);
    assert.ok(clearance()>=-1e-5);
    assert.ok(m.nav.walkLine24(q,p)&&distance(q,p)<=(p.speed+4)*dt+1e-6);
    assert.ok(!p.target);
   }
   assert.ok(total<2&&peak<.5&&p.routeIndex===12);
   const held={x:p.x,z:p.z};
   place(p,r,a);
   for(let i=0;i<2/dt&&p.routeIndex===12;i++){
    const q={x:p.x,z:p.z};m.tick(dt);
    assert.ok(m.nav.walkLine24(q,p)&&distance(q,p)<=(p.speed+4)*dt+1e-6);
    assert.ok(distance(p,r)>=p.bodyRadius189+r.bodyRadius189-1e-5);
    assert.ok(distance(p,a)>=p.bodyRadius189+a.bodyRadius189-1e-5);
   }
   assert.ok(distance(held,p)>2&&p.routeIndex===13);
  }
 }
});

test('a far off-lane melee walker can replan after two failed windows and must reset on root',()=>{
 const sites=['A2','A4','A5','A8','A9','A10','E1','E2','E4','E5','E10'];
 // Cold starts at game 22 poses. The two identical positions were sampled
 // 1.5 seconds apart while the unit was spending its full movement budget.
 const starts=[
  [1634.25,-44.88039890315132,-100.25299526070634],
  [1635.25,-42.25309822068611,-100.31312632440573],
  [1635.75,-42.3080887228579,-99.59350263159064],
  [1636.25,-42.229556266612846,-99.49995565125155],
  [1637.25,-42.120488115798125,-99.36760616836293],
  [1637.50,-41.89070277474262,-99.54452054606017],
  [1638.75,-42.120488115798125,-99.36760616836293],
  [1641.75,-45.58726151861002,-100.26355125161834],
  [1637.25,-42.120488115798125,-99.36760616836293,true]
 ];
 for(const solo of [true,false]){
  const {m,unit,place,tick,dt,trace}=lateArenaP0(solo,sites,1641.75);
  for(const [at,x,z,root] of starts){
   const p=Object.assign(unit('A','mid','melee'),{routeIndex:1,x,z});
   place(p);m.t=at;m.tickNo=Math.round(at/dt);
   const target=p.route[1],name=[at,1/dt,root].join(' ');
   let start=m.t,travel=0;
   const history=[{x,z,travel}];
   assert.ok(!m.nav.walkLine24(p,target)&&m.nav.path(p,target).length,name);
   for(let j=1;j<=(root?12:10)/dt&&p.routeIndex===1;j++){
    const last=history.at(-1);
    if(root&&j===Math.round(.9/dt))p.root23=.4;
    if(p.root23>0)start=m.t;
    tick(p);
    assert.ok(!p.target&&!p.laneTarget170,name);
    travel+=distance(last,p);
    const past=history[j-Math.round(8/dt)];
    if(past&&travel-past.travel>=2)assert.ok(distance(past,p)>=1,name+' oscillating');
    history.push({x:p.x,z:p.z,travel});
    if(p.routeIndex===2)assert.ok(distance(last,target)<=2+1e-6,name);
   }
   assert.equal(p.routeIndex,2,name);
   const result=trace(p);
   assert.equal(result?.reason,'wall',name);
   assert.equal(result.count,1,name);
   assert.ok(result.time-start>=1.5-1e-6&&result.time-start<4,name+' delay '+(result.time-start));
  }
 }
});

test('a single firing ally wedged against an arena wall leaves a legal way around its back',()=>{
 // Game 23. Hold the allied shooter and the visible operator at their recorded
 // positions. The siege soldier has already dropped this hero after pursuit.
 const sites=['A2','A9','A10','E3','E4','E5','E6','E7','E8','E9','E10'];
 for(const solo of [true,false]){
  const {m,unit,place,dt,trace,operators}=lateArenaP0(solo,sites,1188.05);
  const h=operators[1];
  Object.assign(h,{x:36.23404941155867,z:-91.41568850013473,target:'c2818'});
  for(const mode of ['missing','moving','different','attack','blocked','pass']){
   const p=Object.assign(unit('E','top','siege'),{id:'m3039',x:43.96906856355518,z:-97.66379195099286,routeIndex:11,ignoreHeroes170:{seat1:true}});
   const front=Object.assign(unit('E','top','ranged'),{id:'m3038',x:42.08555249209199,z:-100.67379213637533,target:h.id,laneTarget170:h.id,routeIndex:11,cd:.4});
   const f=m.laneForward194(p),route=p.route,goal=route[11],start=m.t,origin={...p},anchor={...front};
   h.target=mode==='attack'?p.id:'c2818';
   if(mode==='moving')front.walkTick24=m.tickNo;
   if(mode==='different')front.lane='mid';
   if(mode==='missing')place(p,front);else place(p,front,h);
   m.tickNo++;m.t+=dt;
   assert.ok(distance(p,goal)>18&&m.nav.walkLine24(p,goal));
   if(mode!=='pass'&&mode!=='blocked'){
    assert.equal(m.planLaneQueueP0(p,goal,f,{},true),null,mode);
    continue;
   }
   if(mode==='blocked')p.root23=10;
   let back=0;
   for(let j=0;j<8/dt&&p.routeIndex===11;j++){
    const a={x:p.x,z:p.z};m.t+=dt;m.tickNo++;
    m.minionTick170(p,dt);m.separateMinions189(dt);
    const dx=p.x-a.x,dz=p.z-a.z;
    const t=Math.max(0,Math.min(1,((front.x-a.x)*dx+(front.z-a.z)*dz)/(dx*dx+dz*dz||1)));
    assert.ok(Math.hypot(a.x+t*dx-front.x,a.z+t*dz-front.z)>=p.bodyRadius189+front.bodyRadius189-1e-6);
    assert.ok(m.nav.walkLine24(a,p)&&m.nav.walkClear24(p.x,p.z));
    assert.ok(distance(a,p)<=p.speed*dt+1e-6&&distance(p,h)>4.08);
    assert.ok(distance(front,anchor)<1e-6&&!p.target&&p.route===route);
    assert.ok(p.ignoreHeroes170?.seat1);
    back=Math.max(back,(origin.x-p.x)*f.x+(origin.z-p.z)*f.z);
    if(p.routeIndex===12)assert.ok(distance(a,goal)<2);
   }
   const event=trace(p);
   if(mode==='blocked'){
    assert.equal(event,null);assert.ok(distance(p,origin)<1e-6);continue;
   }
   assert.equal(event?.reason,'queue');assert.equal(event.count,1);
   assert.ok(event.time-start>=3-1e-6&&event.time-start<3.7);
   assert.ok(back>1.5&&back<=p.bodyRadius189+1e-6);
   assert.equal(p.routeIndex,12);assert.ok(m.t-start<8);
  }
 }
});

function simulate(map,solo,seconds=310){
 const {m,dt,api,step}=begin(map,solo);
 const tracked=new Map(),issued=new Set(),front=new Map(),collisions=[];
 const window=seconds>=310?10:1,threshold=window*24;
 const add=m.add;
 m.add=function(o,...rest){
  if(o.kind==='minion'&&issued.size<threshold){
   issued.add(o.id);
   assert.ok(m.nav.walkClear24(o.x,o.z),'illegal spawn '+o.id+' '+coords(o));
  }
  return add.call(this,o,...rest);
 };
 const emit=m.emit;
 m.emit=function(e){
  if(e.type==='laneRecovery176'&&issued.has(e.from))collisions.push([e.from,m.t]);
  return emit.call(this,e);
 };
 const towers=m.units.filter(p=>p.kind==='tower');
 const counts={invalid:0,back:0,budget:0,skipped:0,overtaken:0};
 const skips=[],overtakes=[];
 let waves=0;
 for(let i=0;i<seconds/dt;i++){
  step();
  if(m.waveNo93>waves){
   waves++;
   if(waves<=window)assert.equal(issued.size,24*(waves-1)+6);
  }
  for(const p of m.units){
   if(!p.alive||p.kind!=='minion'||!issued.has(p.id))continue;
   let s=tracked.get(p.id);
   if(!s){
    const [a,b]=p.route;
    const tower=towers.find(q=>q.team===p.team&&distance(q,b)<.001);
    s={id:p.id,wave:waves,team:p.team,lane:p.lane,role:p.role,p,peak:0,tower:tower?.id,
       dx:(b.x-a.x)/distance(a,b),dz:(b.z-a.z)/distance(a,b),
       x:p.x,z:p.z,index:p.routeIndex,reverse:0,back:0};
    tracked.set(p.id,s);
   }
   if(!m.nav.walkClear24(p.x,p.z)||!m.nav.walkLine24(s,p))counts.invalid++;
   if(p.routeIndex<s.index)counts.back++;
   if(p.routeIndex>s.index+1){
    counts.skipped++;
    skips.push([p.id,p.lane,s.index,p.routeIndex,round(distance(p,p.route[s.index])),!!s.engaged,coords(p)]);
   }
   if(distance(s,p)>(p.speed+api.core.MinionBodies189.separationSpeed)*dt+1e-6)counts.budget++;
   if(p.walkTick24===m.tickNo&&p.walkUsed24>p.speed*dt+1e-6)counts.budget++;
   const f=p.routeIndex===s.index&&!p.laneTarget170&&!p.target?m.laneForward194(p):null;
   const net=f?(p.x-s.x)*f.x+(p.z-s.z)*f.z:0;
   s.reverse=net< -1e-6?s.reverse-net:0;
   s.back=Math.max(s.back,s.reverse);
   s.x=p.x;s.z=p.z;s.index=p.routeIndex;
   if(!s.anchor||p.laneTarget170||p.target||distance(s.anchor,p)>.25)s.anchor={x:p.x,z:p.z,at:m.t};
   if(m.t-s.anchor.at>s.peak){s.peak=m.t-s.anchor.at;s.where=coords(p);}
   if(s.tower&&!s.end){
    const b=p.route[1],progress=(p.x-b.x)*s.dx+(p.z-b.z)*s.dz;
    if(progress>=-4)s.start??=m.t;
    if(progress>=4)s.end=m.t;
   }
   const key=p.team+p.lane;
   if((p.team==='A'?1:-1)*(p.x+p.z)>=-40){
    s.passed=true;front.set(key,Math.max(front.get(key)||0,s.wave));
   }else if(!s.passed&&front.get(key)>s.wave&&!s.overtaken){
    s.overtaken=true;counts.overtaken++;
    overtakes.push([s.id,s.wave,front.get(key),!!s.engaged,coords(p),p.target]);
   }
   if(p.laneTarget170||p.target)s.engaged=true;
  }
 }
 const all=[...tracked.values()];
 const traces=all.map(s=>[s.id,api.core.LaneNavigation176.lastCorrection(s.p)]).filter(x=>x[1]);
 const gates=all.filter(s=>s.tower);
 const worstGate=gates.sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0];
 const delayed=gates.filter(s=>!s.end||s.end-s.start>5);
 const stalled=all.filter(s=>s.peak>8);
 const lost=all.filter(s=>!s.passed&&!s.engaged&&seconds>=310);
 const summary={map,hz:1/dt,waves,tracked:all.length,...counts,collisions,
  overtakes,jumpsBeforeEngagement:skips.filter(row=>!row[5]).length,
  jumps:skips.sort((a,b)=>Number(a[5])-Number(b[5])||b[4]-a[4]).slice(0,3),
  worst:round(Math.max(...all.map(s=>s.peak))),stalled:stalled.map(s=>[s.id,round(s.peak),s.where]),
  maxBack:round(Math.max(...all.map(s=>s.back))),lost:lost.map(s=>s.id),
  gates:gates.length,worstGate:worstGate&&[worstGate.id,round(worstGate.end-worstGate.start)],
  delayed:delayed.map(s=>[s.id,round(s.end-s.start)]),
  resets:traces.reduce((sum,[,t])=>sum+t.count,0),maxResets:Math.max(0,...traces.map(([,t])=>t.count)),
  repeats:traces.filter(([,t])=>t.repeats>0||t.count>2).slice(0,5)};
 console.log('NAV_P0 '+JSON.stringify(summary));
 assert.equal(tracked.size,threshold);
 assert.equal(counts.invalid+counts.back+counts.budget+collisions.length,0);
 assert.deepEqual(stalled.map(s=>s.id),[]);
 assert.deepEqual(delayed.map(s=>s.id),[]);
 assert.deepEqual(lost.map(s=>s.id),[]);
 assert.equal(summary.maxResets<=1,true);
 assert.equal(summary.jumpsBeforeEngagement,0);
 assert.deepEqual(overtakes.filter(s=>!s[3]),[]);
 return summary;
}

if(process.env.P0_NAV_TEN==='1'){
 for(const map of [arena,forest])for(const solo of [false,true]){
  test('ten waves '+map+' '+(solo?20:40)+' Hz',()=>simulate(map,solo));
 }
}
