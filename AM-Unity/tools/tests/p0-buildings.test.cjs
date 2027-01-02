'use strict';
// Run with node --test tools/tests/p0-buildings.test.cjs. Use the authoritative
// source prior to the Unity resource bake, and the normal Spring room bridge.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'../..',name),'utf8');
const asset=name=>read('unity/Assets/Resources/'+name);
const spring=read('unity/Assets/Scripts/Battle/Skills/SpringRules.cs')
  .match(/Source=@"([\s\S]*?)"; } }/)[1].replaceAll('""','"');
const source=[read('game/lan-core.cjs'),asset('Match/Draft.bytes'),asset('Match/Studio.bytes'),
  asset('LocalMatch.js.txt'),spring].join('\n;\n');
const api=new Function('module',source+
  '\n;return {ashCatalog,ashBeginRoom,ashBeginSolo87,ashLocalTick,ashLocalSnapshot,ashNetworkSnapshot,'+
  'ashUnitySeatView,ashDeltaSnapshot,ashOpenReplay,ashReadChunk,ashReplayFrame,'+
  'live:()=>battle,core:module.exports};')({exports:{}});
const catalog=JSON.parse(asset('Match/Config.bytes'));
api.ashCatalog(catalog);
const forest='sanctuary-forest-185',arena='ash-tide-11';
const extended=process.env.P0_BUILDINGS_EXTENDED==='1';
function begin(map=forest,hero='typhon',solo=false,extra={}){
  const seats=[hero,'gladiia','ceobe','exusiai','saria','ulpian','texas2','logos','schwarz','haruka']
    .map((name,i)=>({id:i?'seat'+i:'local',team:i<5?'A':'E',hero:name,bot:false}));
  (solo?api.ashBeginSolo87:api.ashBeginRoom)({map,hero,team:'A',grandSanctuary:true,seats,...extra});
  return api.live();
}
const unit=(m,id)=>m.units.find(u=>u.id===id);
const tower=(m,n,side='E')=>unit(m,'tower'+side+n);
const hit=(m,p,u,n=300,slot=null,truth=false)=>{
  const hp=u.hp;
  m.damage(p,u,n,false,truth,slot);
  return hp-u.hp;
};
function setup(m,p,u,range=8){
  // The opening guard clips any coordinate assignment to the fountain.
  // Move the clock first, then check the actual resulting range.
  m.t=Math.max(m.t,10);
  Object.assign(p,{x:u.x-range/Math.SQRT2,z:u.z-range/Math.SQRT2});
  assert.ok(Math.abs(Math.hypot(p.x-u.x,p.z-u.z)-range)<1e-6);
  assert.ok(m.visible(p.team,u));
}
function shots(m){
  const out=[],emit=m.emit;
  m.emit=function(e){const r=emit.call(this,e);out.push(e);return r;};
  return out;
}

test('both maps and sides, 8192 live masks, each living structure and core',()=>{
  let states=0,checks=0,locked=0;
  for(const map of [forest,arena]){
    const m=begin(map);
    assert.equal(m.c.balanceP0,true);
    for(const side of ['A','E']){
      const structures=Array.from({length:11},(_,i)=>tower(m,i,side)),base=unit(m,'base'+side);
      const source=m.players.find(p=>p.team!==side);
      const verify=(target,reason)=>{
        assert.equal(m.structureLockP0(target),reason);
        assert.equal(m.structureProtected41(target),!!reason);
        checks++;
        if(reason){
          assert.equal(m.attack(source,target),false);
          assert.equal(hit(m,source,target,1e6,3,true),0);
          assert.equal(m.control23(target,'stun',2,source),false);
          assert.equal(target.stun,0);
          locked++;
        }
      };
      // Independently use runtime IDs and bit masks. The implementation uses
      // authored tiers, and must not assume these IDs encode lane order.
      for(let mask=0;mask<2048;mask++){
        for(let i=0;i<11;i++)structures[i].alive=!!(mask&(1<<i));
        const through=!(mask&7)||!(mask&56)||!(mask&1792);
        const blocked=[6,4,0,48,32,0,0,0,1536,1024,0];
        for(let i=0;i<11;i++)if(structures[i].alive){
          const reason=i===6||i===7?(through?0:2):mask&blocked[i]?1:0;
          verify(structures[i],reason);
        }
        const reason=!through?2:mask&192?3:0;
        verify(base,reason);
        states++;
      }
    }
  }
  assert.equal(states,8192);
  assert.equal(checks,53248);
  assert.equal(locked,28364);
});

test('station order is independent of distance, tower array order and team iteration',()=>{
  const template=begin(),cfg={...template.c,map:structuredClone(template.map)};
  const side=cfg.map.towersE;
  [side[3],side[5]]=[side[5],side[3]];
  Object.assign(side[5],{x:0,z:0});
  const m=new api.core.Match(cfg,[],{fillAI:false});
  assert.equal(m.structureProtected41(tower(m,3)),false);
  assert.equal(m.structureProtected41(tower(m,5)),true);
  tower(m,3).alive=false;
  assert.equal(m.structureProtected41(tower(m,4)),false);
  side[4].tier28='outer';
  assert.throws(()=>new api.core.Match(cfg,[],{fillAI:false}),/防御塔站点/);
});

test('protected structures are excluded before chase, casts, damage or on-hit effects',()=>{
  const m=begin(forest,'crownslayer'),p=m.players[0],t=tower(m,4);
  setup(m,p,t,3);
  const events=shots(m),pos={x:t.x,z:t.z},hp=t.hp,mp=p.mp,gold=p.gold,xp=p.xp;
  assert.ok(!m.enemies(p,20).includes(t));
  assert.ok(!m.enemies(p,20,p,true).includes(t));
  const prior=p.dest={x:5,z:6};
  for(const c of [
    {type:'attack',target:t.id,p:pos},
    {type:'attack',target:t.id,p:pos,action:'cursorAttack'},
    {type:'attack',target199:t.id,p:pos,autoAttack199:true,hardLock200:true},
    {type:'skill',i:3,target:t.id,p:pos},
    {type:'skill',i:3,p:{...pos,target:t.id}}
  ])assert.equal(m.intent(p.id,c),false);
  assert.equal(p.dest,prior);
  assert.equal(m.attack(p,t),false);
  assert.equal(m.skill(p,3,pos),false);
  for(const slot of [null,0,1,2,3])for(const truth of [false,true])assert.equal(hit(m,p,t,1e6,slot,truth),0);
  m.area(p,t,5,1e6,true,1);
  assert.deepEqual([t.hp,p.mp,p.gold,p.xp],[hp,mp,gold,xp]);
  assert.ok(!events.some(e=>e.to===t.id||e.type==='towerDestroyed'||e.type==='gold'||e.type==='xp'));
  tower(m,5).alive=false;
  assert.equal(m.structureProtected41(t),false);
  assert.equal(m.skill(p,3,{...pos,target:t.id}),true);
  assert.ok(t.hp<hp);
});

test('real kills immediately open the next objective, room/solo and local/network projections agree',()=>{
  for(const map of [forest,arena])for(const solo of [false,true]){
    const m=begin(map,'typhon',solo),p=m.players[0],base=unit(m,'baseE'),events=shots(m);
    const verify=(obj,reason)=>{
      setup(m,p,obj);
      const v=m.snapshot('A');
      for(const view of [v,JSON.parse(api.ashLocalSnapshot(v,'A')),JSON.parse(api.ashNetworkSnapshot(v,'A'))]){
        assert.equal(view.balanceP0,true);
        assert.equal(unit(view,obj.id)?.structureLockP0,reason);
      }
    };
    verify(tower(m,4),1);
    verify(tower(m,6),2);
    verify(base,2);
    assert.equal(hit(m,p,base,1e6),0);
    const destroy=i=>{
      const t=tower(m,i);
      verify(t,0);
      const before=p.gold;
      assert.ok(hit(m,p,t,1e6)>0);
      assert.equal(t.alive,false);
      assert.equal(p.gold-before,200);
      const after=[p.gold,p.xp];
      hit(m,p,t,1e6);
      assert.deepEqual([p.gold,p.xp],after);
      assert.equal(events.filter(e=>e.type==='towerDestroyed'&&e.tower===t.id).length,1);
    };
    destroy(5);destroy(4);destroy(3);
    verify(tower(m,6),0);verify(tower(m,7),0);verify(base,3);
    destroy(solo?6:7);verify(base,3);
    assert.equal(hit(m,p,base,1e6),0);
    destroy(solo?7:6);verify(base,0);
    assert.equal(hit(m,p,base),28); // Backdoor protection after the final tower falls.
    m.spawnWave();
    const wave=m.units.find(u=>u.kind==='minion' && u.team===p.team && u.lane);
    Object.assign(wave,{x:base.x,z:base.z});
    assert.equal(hit(m,p,base),188);
    assert.ok(tower(m,2).alive&&tower(m,10).alive);
    hit(m,p,base,1e6);
    assert.equal(m.result,'A');
  }
});

test('a covered bot responds to actual building fire and ignores expired aggro and stale focus',()=>{
  for(const solo of [true,false])for(const team of ['A','E']){
    const m=begin(solo?arena:forest,'typhon',solo),p=m.players[team==='A'?0:5];
    const t=tower(m,5,team==='A'?'E':'A'),dt=solo?.05:.025;
    m.spawnWave();
    const cover=m.units.find(u=>u.team===team&&u.kind==='minion');
    setup(m,p,t,t.range-.1);setup(m,cover,t,4);
    const norm=Math.hypot(t.x,t.z);
    for(const [u,r] of [[p,t.range-.1],[cover,4]]){
      u.x=t.x-t.x*r/norm;u.z=t.z-t.z*r/norm;
    }
    const others=m.units.filter(u=>u.kind==='tower'&&u.alive&&u.team!==team&&Math.hypot(p.x-u.x,p.z-u.z)<u.range+3);
    assert.deepEqual(others.map(u=>u.id),[t.id]);
    Object.assign(p,{bot:true,hp:p.maxHp*.5,aiThink:0,lane:'mid'});
    t.focusTarget=p.id;t.focusAt41=m.t;t.focusHits=2;
    t.aggro=p.id;t.aggroUntil=m.t;
    assert.ok(!m.underStructureFireP0(p));
    m.ai(p,dt);
    assert.equal(m.aiState198(p).pendingSince,null,team+' '+solo);
    t.aggroUntil=m.t+3;
    assert.ok(m.underStructureFireP0(p));
    m.t+=dt;m.ai(p,dt);
    assert.equal(m.aiState198(p).pendingSince,m.t);
    const frame=unit(m.snapshot(team),t.id);
    for(const key of ['aggro','aggroUntil','structureTarget154'])assert.equal(frame[key],undefined);
    t.aggroUntil=m.t;
    t.cd=0;m.attack(t,p);
    assert.ok(m.incomingStructureP0(p));
    m.clearLogosProjectiles195(p,{owner:p.id,x:t.x,z:t.z,rad:8,dir:0,arc:360});
    assert.ok(!m.incomingStructureP0(p)&&m.underStructureFireP0(p));
    m.t+=.75;m.ai(p,dt);
    assert.equal(m.aiState198(p).mode,'withdraw');
    assert.equal(m.aiState198(p).reason,'tower-danger');
    t.cd=0;
    assert.ok(!m.underStructureFireP0(p));
    m.c.balanceP0=false;t.aggroUntil=m.t+3;
    assert.ok(!m.underStructureFireP0(p));
  }
});

test('a live building shot follows its target out of range across views until impact',()=>{
  for(const solo of [false,true])for(const id of ['towerE5','baseE']){
    const m=begin(forest,'typhon',solo),t=unit(m,id),p=m.players[0],ally=m.players[1];
    setup(m,p,t,t.range);setup(m,ally,t,9);
    const chunks=[];
    m.wave=1e6;
    m.startReplay165((meta,chunk)=>chunks.push(structuredClone(chunk)),{mode:'unity'});
    const fired=m.t;
    m.attack(t,p);
    const q=m.pending13.find(row=>row.flying195?.owner===t.id)?.flying195;
    assert.ok(q&&q.to===p.id);
    const warn=view=>view.flyingProjectiles195?.find(s=>s.owner===id&&s.to===p.id);
    const verify=view=>{
      const shot=warn(view);
      assert.ok(shot,id+' missing personal warning');
      assert.equal(shot.kind,'homing');
      assert.equal(shot.launchAt,fired);
      assert.equal(shot.team,t.team);
    };
    const delta=full=>JSON.parse(api.ashDeltaSnapshot(m.snapshot('A'),full,'A','A')).frame;
    verify(delta(true));
    t.cd=0;m.attack(t,ally);
    assert.equal(t.structureTarget154,ally.id);
    setup(m,p,t,29);
    assert.ok(!m.structureTargetValid154(t,p)&&m.incomingStructureP0(p)&&m.underStructureFireP0(p));
    m.t+=.05;m.updateFlying195();
    verify(m.snapshot('A'));
    verify(JSON.parse(api.ashNetworkSnapshot(m.snapshot('A'),'A')));
    verify(JSON.parse(api.ashUnitySeatView({team:'A',player:p.id})));
    verify(delta(false));verify(delta(true));
    m.captureReplay165(true);
    const moved=m.t,hp=p.hp;
    for(let k=0;k<(solo?12:24);k++)api.ashLocalTick();
    assert.ok(p.hp<hp,id+' did not land');
    assert.equal(warn(m.snapshot('A')),undefined);
    assert.equal(warn(delta(false)),undefined);
    assert.ok(!m.incomingStructureP0(p)&&!m.underStructureFireP0(p));
    m.captureReplay165(true);
    const meta=m.finishReplay165();
    api.ashOpenReplay(meta);api.ashReadChunk(chunks[0]);
    const play=time=>JSON.parse(api.ashReplayFrame({team:'A',time,previous:-1}));
    verify(play(moved));assert.equal(warn(play(m.t)),undefined);verify(play(moved));
  }
});

test('a shot at a hidden target cannot disclose its location or survive a life change',()=>{
  for(const solo of [false,true]){
    const m=begin(forest,'typhon',solo),p=m.players[0],t=tower(m,5);
    setup(m,p,t,19.99);
    m.attack(t,p);
    const has=view=>view.flyingProjectiles195.some(q=>q.to===p.id);
    assert.ok(has(m.snapshot('E')));
    const hide=m.map.brushes.find(q=>!m.visible('E',{...p,x:q.x,z:q.z}));
    assert.ok(hide);p.x=hide.x;p.z=hide.z;
    m.t+=.025;m.updateFlying195();
    t.focusTarget=p.id;t.focusAt41=m.t;
    assert.ok(!m.visible('E',p)&&!has(m.snapshot('E')));
    assert.equal(unit(m.snapshot('E'),t.id).focusTarget,null);
    assert.ok(has(m.snapshot('A'))&&has(m.snapshot())&&m.incomingStructureP0(p));
    p.deaths=(p.deaths||0)+1;
    assert.ok(!has(m.snapshot('A'))&&!m.incomingStructureP0(p));
    p.deaths--;
    t.structureLife154=(t.structureLife154||0)+1;
    assert.ok(!has(m.snapshot('A'))&&!m.incomingStructureP0(p));
  }
});

test('protected towers and cores still defend and ignore direct control timers',()=>{
  for(const id of ['towerE4','towerE6','baseE']){
    const m=begin(),p=m.players[0],t=unit(m,id),events=shots(m);
    m.t=10;m.wave=1e6;
    setup(m,p,t);
    assert.equal(m.structureProtected41(t),true);
    for(const status of ['stun','root23','silence23','disarm23','suppress23','slow']){
      m.control23(t,status,3);
      t[status]=4;
      assert.equal(t[status],0);
    }
    m.structureTick154(t);
    for(let i=0;i<12;i++)api.ashLocalTick();
    for(const type of ['attack','structureHit154'])
      assert.ok(events.some(e=>e.type===type&&e.from===id&&e.to===p.id),type+' '+id);
  }
});

test('lane minions, bought minions and harvester skip a locked tower and can hit it after unlock',()=>{
  const m=begin(),t=tower(m,4),events=shots(m);
  m.t=10;m.wave=1e6;m.spawnWave();
  m.deployCost147('A',50);
  m.departHarvester171('A',{lane:'mid',count:1,grantId:1,buyer:'local',queuedAt:0});
  const wave=m.units.filter(u=>u.kind==='minion'&&u.team==='A'&&u.lane==='mid');
  const ordinary=wave.find(u=>!u.costWave),paid=wave.find(u=>u.costWave&&!u.harvester171);
  const harvester=wave.find(u=>u.harvester171);
  assert.ok(ordinary&&paid&&harvester);
  for(const p of [ordinary,paid,harvester]){
    setup(m,p,t,3.75);
    assert.equal(m.minionLegal170(p,t,12),false);
    assert.equal(m.attack(p,t),false);
    m.minionTick170(p,.025);
    assert.notEqual(p.laneTarget170,t.id);
  }
  assert.ok(!harvester.firstTowerHits171[t.id]);
  tower(m,5).alive=false;
  for(const p of [ordinary,paid])assert.equal(m.minionLegal170(p,t,12),true);
  setup(m,harvester,t,4.04);
  assert.equal(m.attack(harvester,t),false);
  assert.equal(harvester.range,4);
  setup(m,harvester,t,3.75);
  m.minionTick170(harvester,.025);
  assert.equal(harvester.laneTarget170,t.id);
  assert.ok(events.some(e=>e.type==='attack'&&e.from===harvester.id&&e.to===t.id));
});

test('harvesters and lane troops walk around tower obstacles and damage all 44 towers',context=>{
  const roles=['costHarvester','melee','ranged','costSpsbrR'];
  if(extended)roles.push('siege','costSpsbr','costUrchin');
  for(const role of roles)for(const hz of [20,40]){
    const dt=1/hz;
    let count=0,sites=0;
    for(const map of [forest,arena])for(const team of ['A','E']){
      const m=begin(map),events=shots(m),towers=m.units.filter(t=>t.kind==='tower'&&t.team!==team);
      m.t=10;m.wave=1e6;
      m.spawnWave();m.deployCost147(team,50);
      const template=m.units.find(u=>u.kind==='minion'&&u.team===team&&u.role===role);
      for(const u of m.units)u.alive=false;
      for(const t of towers){
        const previous=count;
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/4,r=(template?.ranged||role==='ranged')?13.5:6.5;
          const start={x:t.x+Math.cos(angle)*r,z:t.z+Math.sin(angle)*r};
          if(!m.nav.walkClear24(start.x,start.z))continue;
          const label=[map,team,t.id,role,hz,i].join(' ');
          t.alive=true;t.hp=t.maxHp;
          assert.equal(m.structureLockP0(t),0,label);
          let p;
          if(role==='costHarvester'){
            m.departHarvester171(team,{lane:t.lane==='core'?'mid':t.lane,count:1,grantId:1,buyer:'local',queuedAt:0});
            p=m.units.find(u=>u.harvester171&&u.alive);
            Object.assign(p,start);
          }else p=m.add({...template,...start,id:'approach'+(++m.seq)});
          events.length=0;
          for(let step=0;step<3*hz;step++){
            m.tickNo++;m.t+=dt;
            const before={x:p.x,z:p.z};
            m.minionTick170(p,dt);
            assert.ok(m.nav.walkLine24(before,p),label+' collision');
            assert.ok(Math.hypot(p.x-before.x,p.z-before.z)<=p.speed*dt+1e-6,label+' speed');
            if(events.some(e=>e.type==='attack'&&e.from===p.id&&e.to===t.id))break;
          }
          assert.ok(events.some(e=>e.type==='attack'&&e.from===p.id&&e.to===t.id),label);
          if(p.harvester171)assert.ok(Math.hypot(p.x-t.x,p.z-t.z)<=4+1e-8,label+' out of range');
          if(p.ranged||role==='ranged')assert.ok(Math.hypot(p.x-t.x,p.z-t.z)<=p.range+1e-8,label+' out of range');
          // Resolve queued impacts with the target stationary and no tower fire.
          m.t+=1;
          for(let j=m.pending13.length-1;j>=0;j--)
            if(m.pending13[j].at<=m.t)m.pending13.splice(j,1)[0].run();
          assert.ok(t.hp<t.maxHp,label+' no damage');
          if(p.harvester171)assert.equal(p.firstTowerHits171[t.id],true,label);
          p.alive=false;t.alive=false;count++;
        }
        assert.ok(count>previous,t.id+' no reachable start');
        sites++;
      }
    }
    assert.equal(sites,44);
    context.diagnostic(role+' '+hz+' Hz: '+count+' approaches at '+sites+' towers');
  }
});

test('a bot with minion cover only selects a nearby inner tower when the outer is gone',()=>{
  for(const map of [forest,arena]){
    const m=begin(map),p=m.players[0],inner=tower(m,4);
    m.spawnWave();
    const cover=m.units.find(u=>u.kind==='minion'&&u.team===p.team);
    setup(m,p,inner);setup(m,cover,inner,4);
    Object.assign(p,{bot:true,lane:'mid',aiThink:0});
    m.ai(p,.025);
    assert.notEqual(p.target,inner.id);
    tower(m,5).alive=false;
    p.aiThink=0;m.ai(p,.025);
    assert.equal(p.target,inner.id);
  }
});

test('Mon3tr can hit a legal tower for Kaltsit without shooting through other walls',()=>{
  for(const map of [forest,arena]){
    const m=begin(map,'kaltsit'),p=m.players[0],inner=tower(m,4),events=shots(m);
    m.t=15;m.wave=1e6;
    for(const u of m.units)if(u.kind==='tower'||u.kind==='base')u.cd=1e6;
    setup(m,p,inner,8.5);m.tick(.025);
    const pet=m.units.find(u=>u.kaltsitPet201);
    setup(m,pet,inner,4);
    p.kaltsit201.mode=pet.petMode='deployed';
    pet.anchor201={x:pet.x,z:pet.z};
    const command=target=>m.intent(p.id,{type:'attack',target:target.id,kaltsitPetOrder201:true});
    assert.equal(command(inner),false);
    for(let i=0;i<85;i++)m.tick(.025);
    assert.equal(inner.hp,inner.maxHp);
    assert.ok(!events.some(e=>e.to===inner.id));
    tower(m,5).alive=false;
    assert.equal(m.clearLine23(p,inner),false); // the tower itself is solid
    assert.equal(command(inner),true);
    for(let i=0;i<85;i++)m.tick(.025);
    assert.ok(inner.hp<inner.maxHp);
    assert.ok(events.some(e=>e.action==='petHit'&&e.to===inner.id));
  }
  // The northern rampart clips a legal order at E9. Only the target's own hull may be ignored.
  const m=begin(arena,'kaltsit'),p=m.players[0],high=tower(m,9);
  tower(m,10).alive=false;
  m.t=15;
  Object.assign(p,{x:high.x+10.25,z:high.z});
  const command=()=>m.intent(p.id,{type:'attack',target:high.id,kaltsitPetOrder201:true});
  assert.equal(command(),true);
  const angle=191*Math.PI/180;
  Object.assign(p,{x:high.x+10.25*Math.cos(angle),z:high.z+10.25*Math.sin(angle)});
  assert.ok(m.nav.walkClear24(p.x,p.z));
  assert.equal(command(),false);
});

test('all 12 lane ends lead to the far surviving door, then the core without remote targeting',()=>{
  for(const map of [forest,arena])for(const side of ['A','E'])for(const lane of ['top','mid','bot']){
    const m=begin(map),p=m.players.find(u=>u.team!==side),base=unit(m,'base'+side);
    m.t=10;m.spawnWave();
    const soldier=m.units.find(u=>u.kind==='minion'&&u.team===p.team&&u.lane===lane);
    const last=soldier.route.at(-1),routeIndex=soldier.route.length-1;
    const distance=t=>Math.hypot(last.x-t.x,last.z-t.z);
    const far=[tower(m,6,side),tower(m,7,side)].sort((a,b)=>distance(b)-distance(a))[0];
    // Isolate movement and targeting. Disable other units and tower fire,
    // retain actual navmesh, collision, march and attack rules for this unit.
    for(const u of m.units)if(u!==p&&u!==soldier&&u!==base&&u!==far)u.alive=false;
    Object.assign(p,last,{routeIndex,bot:true,lane,aiThink:0});
    m.ai(p,.025);
    assert.equal(p.target,null);
    if(map===arena&&lane==='mid'){
      // Tide mid ends within tower range. Without a minion pushed up, the bot has to pull back.
      assert.ok(distance(far)<far.range);
      assert.equal(p.aiState,'避开塔火');
      assert.ok(Math.hypot(p.goal.x-far.x,p.goal.z-far.z)>distance(far));
    }else assert.deepEqual(p.goal,{x:far.x,z:far.z});
    Object.assign(soldier,last,{routeIndex});
    const events=shots(m);
    const reach=t=>{
      for(let tick=0;tick<480;tick++){
        m.tickNo++;m.t+=.025;
        m.minionTick170(soldier,.025);
        if(soldier.target)assert.equal(soldier.target,t.id);
        if(events.some(e=>e.type==='attack'&&e.from===soldier.id&&e.to===t.id))return;
      }
      assert.fail(map+' '+side+' '+lane+': no attack on '+t.id+' in 12 seconds');
    };
    reach(far);
    setup(m,p,far,6);p.aiThink=0;m.ai(p,.025);
    assert.equal(p.target,far.id);
    far.alive=false;soldier.cd=0;
    reach(base);
  }
});

test('Typhon R cannot stun towers, preserves damage, ordinary ratios and early pressure',()=>{
  const m=begin(),p=m.players[0],t=tower(m,5);
  setup(m,p,t,23);
  for(const at of [15,120,240,300]){
    m.t=at;
    assert.equal(hit(m,p,t),30);
    assert.equal(hit(m,p,t,300,1),17);
    const support={kind:'minion',alive:true,hp:100,lane:'mid',team:p.team,x:t.x,z:t.z};
    m.units.push(support);
    assert.equal(hit(m,p,t),200);
    assert.equal(hit(m,p,t,300,1),110);
    assert.equal(m.units.pop(),support);
    t.hp=t.maxHp;
  }
  assert.deepEqual([t.range,t.ad,t.atkCd,t.maxHp],[21,220,1.2,5625]);
  m.wave=1e6;
  Object.assign(p,{level:6,skillLv:[2,2,1]});
  m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
  // Hunting is a hero lock. A tower cannot start it, and a legal shot
  // cannot transfer the three arrow hits to a tower inside the landing disk.
  const mp=p.mp;
  assert.equal(m.intent(p.id,{type:'skill',i:2,target:t.id,p:{x:t.x,z:t.z}}),false);
  assert.equal(p.mp,mp);assert(!p.buffs.typhon2);
  const prey=m.players.find(v=>v.team!==p.team);
  Object.assign(prey,{x:t.x-1,z:t.z-1});
  assert(m.visible(p.team,prey));
  const events=shots(m);
  assert.ok(m.intent(p.id,{type:'skill',i:2,target:prey.id,p:{x:prey.x,z:prey.z}}));
  for(let i=0;i<30;i++){
    api.ashLocalTick();
    assert.equal(t.stun,0);
  }
  assert.equal(events.filter(e=>e.type==='hit'&&e.from===p.id&&e.to===prey.id).length,3);
  assert.equal(events.filter(e=>e.type==='hit'&&e.to===t.id).length,0);
  assert.equal(t.hp,t.maxHp);
  assert.equal(events.filter(e=>e.type==='attack'&&e.from===t.id).length,0);
});

test('legacy map, training, hex mode and rematch do not inherit objective rules',()=>{
  for(const extra of [{grandSanctuary:false},{training:true},{hexMode:true}]){
    const m=begin(forest,'typhon',false,extra),t=tower(m,6);
    assert.equal(m.c.balanceP0,false);
    assert.equal(m.structureProtected41(t),false);
    assert.equal(m.structureImmuneP0(t),false);
    t.stun=.25;
    assert.equal(t.stun,.25);
    assert.equal(unit(m.snapshot(),t.id).structureLockP0,undefined);
  }
  const m=begin();
  assert.equal(m.structureProtected41(tower(m,6)),true);
});

test('a structure-only lock change survives a complete frame, a local delta and a reconnect',()=>{
  for(const solo of [false,true]){
    const m=begin(forest,'typhon',solo),p=m.players[0],inner=tower(m,4);
    setup(m,p,inner);
    const read=full=>JSON.parse(api.ashDeltaSnapshot(m.snapshot('A'),full,'A','A'));
    const initial=read(true);
    assert.equal(initial.basis,0);
    assert.equal(initial.frame.balanceP0,true);
    assert.equal(unit(initial.frame,inner.id).structureLockP0,1);
    // Only the predecessor's state changes. The inner tower is stationary,
    // at full HP and otherwise unchanged, but cannot reuse its old row.
    tower(m,5).alive=false;
    const update=read(false);
    assert.equal(update.basis,initial.sequence);
    assert.equal(update.frame.balanceP0,true);
    assert.equal(unit(update.frame,inner.id).structureLockP0,0);
    const same=read(false);
    assert.equal(same.basis,update.sequence);
    assert.equal(unit(same.frame,inner.id),undefined);
    const full=read(true).frame;
    assert.equal(unit(full,inner.id).structureLockP0,0);
    const seat=JSON.parse(api.ashUnitySeatView({team:'A',player:p.id}));
    assert.equal(unit(seat,inner.id).structureLockP0,0);
  }
});

test('recorded locks follow the recorded team view, including old frames with no P0 fields',()=>{
  for(const active of [true,false]){
    const m=begin(forest,'typhon',false,{grandSanctuary:active}),p=m.players[0],inner=tower(m,4);
    setup(m,p,inner);
    const chunks=[];
    m.startReplay165((meta,chunk)=>chunks.push(structuredClone(chunk)),{mode:'unity'});
    m.t=10.15;
    hit(m,p,tower(m,5),1e6);
    m.captureReplay165(true);
    const meta=m.finishReplay165();
    assert.equal(chunks.length,1);
    api.ashOpenReplay(meta);
    api.ashReadChunk(chunks[0]);
    for(const team of ['all','A','E'])for(const [time,reason] of [[10,1],[10.15,0]]){
      const frame=JSON.parse(api.ashReplayFrame({time,previous:-1,team}));
      assert.equal(!!frame.balanceP0,active);
      assert.equal(unit(frame,inner.id)?.structureLockP0,active?reason:undefined);
    }
  }
});

// In PowerShell set $env:P0_BUILDINGS_EXTENDED='1' to include every
// directly available operator. No trial unlocks or disabled operators.
const ordinaryRoster=()=>Object.keys(begin().c.heroes).filter(hero=>!['theresis','duke234','amiya'].includes(hero));
function asOperator(hero){
  const seats=[hero,...['gladiia','ceobe','exusiai','saria'].map(id=>id===hero?'typhon':id),
    'ulpian','texas2','logos','schwarz','haruka']
    .map((name,i)=>({id:i?'seat'+i:'local',team:i<5?'A':'E',hero:name,bot:false}));
  const m=begin(forest,hero,false,{seats});
  assert.equal(m.players[0].hero,hero);
  return m;
}
if(extended)test('ordinary attackers pursue an unlocked outer tower until their first hit',context=>{
  const heroes=ordinaryRoster().filter(hero=>hero!=='kaltsit');
  for(const hero of heroes){
    const m=asOperator(hero),p=m.players[0],t=tower(m,5);
    m.t=15;m.wave=1e6;t.cd=1e6;
    setup(m,p,t,Math.min(23,p.range+5));
    assert.ok(m.nav.walkClear24(p.x,p.z),hero+' spawn');
    assert.ok(m.intent(p.id,{type:'attack',target:t.id,p:{x:t.x,z:t.z}}),hero+' order');
    for(let i=0;i<240&&t.hp===t.maxHp;i++)m.tick(.025);
    assert.ok(t.hp<t.maxHp,hero+' did not hit the outer tower within six seconds');
  }
  context.diagnostic(heroes.length+' operators, plus the separate Kaltsit pet checks');
});
if(extended)test('ordinary roster skill slots cannot hit a locked inner tower',context=>{
  const heroes=ordinaryRoster();
  let attempts=0,accepted=0;
  for(const hero of heroes)for(let slot=0;slot<=3;slot++){
    const m=asOperator(hero),p=m.players[0],t=tower(m,4);
    m.t=15;m.wave=1e6;setup(m,p,t,6);
    Object.assign(p,{level:16,skillLv:[5,5,3],passiveLv:3});
    m.stats(p);p.hp=p.maxHp*.65;p.mp=p.maxMp;
    // Keep other units available for skills that need them. Structure aggro
    // may legitimately update if a global spell hits a defending operator.
    for(const u of m.units)if(u.kind==='tower'||u.kind==='base')u.cd=1e6;
    const events=shots(m),label=hero+' '+slot;
    attempts++;
    if(!m.skill(p,slot,{x:t.x,z:t.z}))continue;
    accepted++;
    for(let i=0;i<100;i++){
      m.tick(.025);
      assert.equal(t.hp,t.maxHp,label);
      assert.equal(t.stun,0,label);
    }
    assert.ok(!events.some(e=>e.to===t.id||e.target===t.id||e.enemy===t.id||e.targets?.includes?.(t.id)),label);
  }
  assert.ok(accepted>0);
  context.diagnostic(heroes.length+' ordinary operators, '+attempts+' slot attempts, '+accepted+' casts');
});
