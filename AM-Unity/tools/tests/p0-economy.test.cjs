'use strict';
// The actual 5v5 host/solo bridges, deterministic bot slots and a real item
// catalogue. These tests do not grant a player any starting gold or free gear.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../../',file),'utf8');
const resource=f=>read('unity/Assets/Resources/'+f);
const spring=read('unity/Assets/Scripts/Battle/Skills/SpringRules.cs').match(/Source=@"([\s\S]*?)"; } }/)[1].replaceAll('""','"');
const code=[read('game/lan-core.cjs'),resource('Match/Draft.bytes'),resource('Match/Studio.bytes'),
  resource('LocalMatch.js.txt'),spring].join('\n;\n');
const api=new Function('module',code+'\n;return {ashCatalog,ashBeginRoom,ashBeginSolo87,ashLocalTick,ashRemoteOrder,ashUnitySeatView,ashReconnect,ashDisconnect,ashInvalidateTeamView,current:()=>battle};')({exports:{}});
api.ashCatalog(JSON.parse(resource('Match/Config.bytes')));
const sanctuary='sanctuary-forest-185',arena='ash-tide-11';
const heroes=['mudrock','gladiia','eyja','exusiai','saria','ulpian','texas2','logos','schwarz','haruka'];
const pool=['crownslayer','texas2','gladiia','ines','mlynar','ascln','bagpipe','zuole','chen','viviana','ray','skadi'];
function setup({map=sanctuary,solo=false,extra={},index=1,jungler,spells,bot=false,explicit=true}={}){
  const list=heroes.slice();
  if(jungler){
    const j=list.indexOf(jungler);
    if(j>=0)list[j]=list[index];
    list[index]=jungler;
  }
  const seats=list.map((hero,i)=>({hero,id:i===index?'local':'seat'+i,team:i<5?'A':'E',
    bot, summons:i===index&&spells?spells:['flash',i%5===1?'smite':'heal']}));
  (solo?api.ashBeginSolo87:api.ashBeginRoom)({map,grandSanctuary:true,hero:list[index],
    team:seats[index].team,seats,scrim:explicit?list:undefined,...extra});
  const m=api.current(),me=m.players.find(p=>p.id==='local');
  const command=(order,p=me)=>api.ashRemoteOrder({player:p.id,order});
  const view=p=>{
    api.ashInvalidateTeamView();
    return JSON.parse(api.ashUnitySeatView({team:p.team,player:p.id}));
  };
  const tick=(n=1)=>{for(let i=0;i<n;i++)api.ashLocalTick();};
  return {m,me,command,tick,view,dt:solo?.05:.025};
}
const auto={type:'autoEquip171',enabled:true};
const gear='arena_1103',eye='arena_3865';
test('12 operators on both sides at both simulation rates buy one starter using their initial 650',()=>{
  for(const map of [sanctuary,arena])for(const solo of [false,true])for(const index of [1,6]){
    for(const jungler of pool){
      const {m,me,command,tick}=setup({map,solo,index,jungler});
      assert.ok(m.c.balanceP0);
      assert.equal(command(auto),'ok');
      assert.equal(m.autoEquipNext171(me).id,gear);
      tick();
      assert.equal(me.items[0],gear,[map,solo,index,jungler].join(' / '));
      assert.equal(me.items.filter(x=>x.startsWith('arena_110')).length,1);
      assert.equal(me.gold+me.items.reduce((sum,k)=>sum+m.c.items.find(i=>i.id===k).cost,0),650);
    }
  }
});
test('fixed support seats use the eye, smite wins, a hero name or missing smite is insufficient',()=>{
  for(const index of [4,9]){
    const {me,command,tick}=setup({index});
    assert.equal(command(auto),'ok');tick();
    assert.equal(me.items[0],eye);
    const smite=setup({index,spells:['flash','smite']});
    smite.command(auto);smite.tick();assert.equal(smite.me.items[0],gear);
  }
  for(const options of [{index:4,explicit:false},{index:1,spells:['flash','heal']}]){
    const {me,command,tick}=setup(options);
    command(auto);tick();assert.ok(!me.items.includes(gear)&&!me.items.includes(eye));
  }
  const bots=setup({bot:true});
  bots.tick();
  for(const i of [1,6])assert.equal(bots.m.players[i].items[0],gear);
  for(const i of [4,9])assert.equal(bots.m.players[i].items[0],eye);
});
test('user builds, manual purchase, disabled shopping, sale, reconnection and limited wallet',()=>{
  const first=setup();
  first.tick();assert.deepEqual(first.me.items,[]);
  assert.equal(first.command({type:'customBuild171',items:['arena_1001']}),'ok');
  first.command(auto);first.tick();assert.deepEqual(first.me.items,['arena_1001']);
  const second=setup();
  assert.ok(second.m.purchase(second.me,'arena_1001'));
  assert.ok(second.m.sell(second.me,'arena_1001'));
  second.command(auto);second.tick();assert.ok(!second.me.items.includes(gear));
  const third=setup();
  third.command(auto);third.me.gold=449;third.tick();
  assert.deepEqual(third.me.items,[]);assert.equal(third.me.gold,449);
  third.me.gold=450;third.tick(32);assert.deepEqual(third.me.items,[gear]);
  third.me.shop160.jungle=19;
  assert.ok(third.m.sell(third.me,gear));
  api.ashDisconnect(third.me.id);api.ashReconnect(third.me.id);
  third.me.gold=650;third.tick(40);
  assert.equal(third.me.shop160.jungle,19);
  assert.ok(!third.me.items.includes(gear));
  const none=setup();
  none.command(auto);none.command({type:'autoEquip171',enabled:false});none.tick();
  assert.deepEqual(none.me.items,[]);
});
test('a contested wolf pays the last hitter or Mon3tr owner and nearby ally exactly once',()=>{
  for(const map of [sanctuary,arena])for(const solo of [false,true])for(const index of [1,6]){
    for(const jungler of ['gladiia','kaltsit']){
      const {m,me,command,tick}=setup({map,solo,index,jungler});
      const foe=m.players[index===1?6:1],ally=m.players[index+1];
      for(const p of [me,foe])assert.equal(command(auto,p),'ok');
      tick();
      m.t=70;
      const wolf=m.units.find(v=>v.team==='N'&&v.camp==='wolf');
      Object.assign(wolf,{alive:true,respawn:0,waiting163:false});
      m.neutralStats163(wolf);
      const source=jungler==='kaltsit'?m.units.find(v=>v.kaltsitPet201):me;
      assert.ok(source?.alive);
      const nearby=[me,ally,foe];
      for(const [i,p] of [...new Set([...nearby,source])].entries())
        Object.assign(p,{x:wolf.x+i+1,z:wolf.z});
      me.shop160.jungle=foe.shop160.jungle=19;
      const ledger=()=>[...nearby.flatMap(p=>[p.gold,p.xp,p.shop160?.jungle||0]),m.pool100[me.team],m.pool100[foe.team]];
      const before=ledger();
      m.damage(foe,wolf,100,false,true,null,true);
      assert.ok(wolf.alive);
      m.damage(source,wolf,1e6,false,true,null,true);
      assert.ok(!wolf.alive);
      const paid=ledger();
      const reward=map===arena?[85,30,1,8,0,0,0,0,0,5,0]:[85,59.375,1,8,59.375,0,0,0,0,5,0];
      // Tide pays 80 camp + 80 smite + 150 first kill to the hero alone.
      if(map===arena)assert.equal(me.level,2);
      assert.deepEqual(paid.map((n,i)=>n-before[i]),reward);
      m.damage(foe,wolf,1e6,false,true,null,true);
      assert.deepEqual(ledger(),paid);
    }
  }
});
test('jungle equipment is mutually exclusive, and smite display survives the 20th stack and sale',()=>{
  const {m,me,view}=setup();
  assert.ok(m.purchase(me,gear));me.gold=5000;
  assert.ok(!m.purchase(me,'arena_1101'));assert.ok(!m.purchase(me,'arena_1102'));
  me.shop160.jungle=19;
  const verify=(n,damage)=>{
    const row=view(me).units.find(p=>p.id===me.id);
    assert.equal(row.gear30.smiteP0,damage);
    assert.equal(row.gear30.jungleP0,n);
    assert.equal(m.itemSmiteDamage160(me),damage);
    assert.equal(m.itemSmiteHeal160(me),Math.round(me.maxHp*(n>=20?.12:.08)));
  };
  verify(19,600);
  const unit=m.units.find(u=>u.team==='N' && u.kind==='camp');
  m.itemKill160(me,unit);verify(20,800);
  assert.ok(m.sell(me,gear));verify(20,800);
});
test('support income is credited once per tick with fractional carry at 40 and 20 Hz',()=>{
  for(const solo of [false,true]){
    const {m,dt,tick}=setup({solo});
    const [q,p,late]=[m.players[0],m.players[4],m.players[9]];
    for(const player of [p,late])assert.ok(m.purchase(player,eye));
    late.shop160.quest=500;
    const before=[q.gold,p.gold,late.gold];
    m.t=30.1;m.wave=10000;
    tick(120/dt);
    assert.equal(p.shop160.quest,0);
    assert.deepEqual([q,p,late].map((v,i)=>v.gold-before[i]),[192,228,252]);
    const wallet=p.gold;
    p.alive=false;p.respawn=15;tick(5/dt);
    assert.equal(p.gold,wallet);
    p.alive=true;p.stun=6;tick(5/dt);
    assert.equal(p.gold-wallet,1);
    assert.ok(Math.abs(p.goldCarry-.5)<1e-6);
  }
});
test('tribute keeps its 18s phase at both rates and never piles up during death',()=>{
  for(const solo of [false,true]){
    const {m,me,dt}=setup({index:4,solo});
    assert.ok(m.purchase(me,eye));
    const ally=m.players[3];
    Object.assign(ally,{x:me.x+1,z:me.z});
    const start=me.gold, marks=[];
    for(let frame=1;frame<=864/dt;frame++){
      m.t=frame*dt;
      m.itemUpdate160(dt);
      if(m.t<32 || !me.shop160.tributes)continue;
      m.supportQuest160(me);
      if([500,1000].includes(me.shop160.quest))marks.push(m.t);
    }
    assert.deepEqual(marks,[414,864]);
    assert.equal(me.gold-start,1000);
    assert.equal(me.items[0],'arena_3867');
    const s=me.shop160;
    me.alive=false;m.t=923;m.itemUpdate160(dt);assert.equal(s.tributes,0);
    me.alive=true;m.itemUpdate160(dt);assert.equal(s.tributes,1);
    for(const time of [924,936,940.9]){m.t=time;m.itemUpdate160(dt);assert.equal(s.tributes,1);}
    m.t=941;m.itemUpdate160(dt);assert.equal(s.tributes,2);
    m.t=959;m.itemUpdate160(dt);assert.equal(s.tributes,3);
    m.t=977;m.itemUpdate160(dt);assert.equal(s.tributes,3);
  }
});
test('old layouts, training and hex never grant a role override or accept a ward order',()=>{
  for(const extra of [{grandSanctuary:false},{training:true},{hexMode:true}]){
    const {m,me,command}=setup({extra});
    assert.equal(m.c.balanceP0,false);
    assert.equal(m.starterP0(me),null);
    assert.notEqual(command({type:'wardAttackP0',target:'ward160-1'}),'ok');
    assert.equal(m.snapshot('A').balanceP0,undefined);
  }
});
test('the final ray-projected point cannot exceed range on either map or spend a failed cast',()=>{
  for(const [map,x,z,end] of [[sanctuary,-104,42,-120],[arena,78,8,62]]){
    const {m,me,command}=setup({map,index:4});
    assert.ok(m.purchase(me,eye));m.t=10;
    Object.assign(me,{x,z});
    const cast=p=>command({type:'item160',slot:0,p});
    assert.ok(Math.hypot(m.nav.resolve(end,z).x-x,m.nav.resolve(end,z).z-z)>16);
    assert.notEqual(cast({x:end,z}),'ok');
    assert.notEqual(cast({x:NaN,z}),'ok');
    assert.notEqual(cast(null),'ok');
    assert.notEqual(command({type:'item160',slot:0}),'ok');
    assert.equal(m.wards160?.length||0,0);
    assert.ok(!me.shop160.cd[eye]);
    assert.equal(cast({x,z}),'ok');
    assert.equal(me.shop160.cd[eye],70);
    assert.equal(m.wards160[0].end,100);
    assert.notEqual(cast({x,z}),'ok');
  }
});
test('missing ward coordinates do not spend any support upgrade even after a valid order for another item',()=>{
  for(const solo of [false,true]){
    const {m,me,command}=setup({solo,index:4});
    m.t=10;Object.assign(me,{x:0,z:0});
    const upgrades=m.c.items.filter(v=>v.effects160?.active==='supportWard');
    assert.equal(upgrades.length,8);
    // An ordinary self-cast still accepts an order without a ground point.
    const cleanse=m.c.items.find(v=>v.effects160?.active==='cleanse');
    assert.ok(cleanse);
    me.items=[cleanse.id];me.stun=1;
    assert.equal(command({type:'item160',slot:0}),'ok');
    assert.equal(me.stun,0);
    for(const v of upgrades){
      me.items=[v.id];
      assert.notEqual(command({type:'item160',slot:0}),'ok');
      assert.ok(!me.shop160.cd[v.id]);
      assert.equal(m.wards160?.length||0,0);
    }
    assert.equal(command({type:'item160',slot:0,p:{x:0,z:0}}),'ok');
    assert.equal(m.wards160.length,1);
    const old=setup({solo,index:4,extra:{grandSanctuary:false}});
    old.me.items=[eye];old.m.t=10;
    assert.equal(old.m.c.balanceP0,false);
    assert.equal(old.command({type:'item160',slot:0}),'ok');
    assert.equal(old.m.wards160.length,1);
  }
});
function wardScene(solo=false){
  const world=setup({solo,index:0});
  const {m,me,command}=world;
  m.t=10;
  assert.ok(m.purchase(me,eye));
  const p=m.players[5],q=m.players[6];
  Object.assign(me,{x:0,z:0});Object.assign(p,{x:1,z:12});Object.assign(q,{x:0,z:14});
  assert.equal(command({type:'item160',slot:0,p:{x:0,z:12}}),'ok');
  return {...world,p,q,w:m.wards160[0]};
}
test('hidden wards require positive detection even at the exact origin, and detection loss clears targeting',()=>{
  const {m,me,p,q,w,command,view,tick}=wardScene();
  const attack={type:'wardAttackP0',target:w.id};
  p.x=w.x;p.z=w.z;
  assert.equal(view(p).wards160.length,0);
  assert.equal(view(p).events.filter(e=>e.kind==='supportWard').length,0);
  assert.equal(view(me).wards160[0].hp,3);
  assert.notEqual(command(attack,p),'ok');assert.notEqual(command(attack,me),'ok');
  for(const type of ['controlWard','farWard']){
    assert.ok(m.itemWardVisible160(p.team,{...w,kind:type}));
  }
  q.items=['arena_3179'];m.stats(q);
  assert.equal(view(p).wards160[0].id,w.id);
  assert.equal(command(attack,p),'ok');
  q.items=[];m.stats(q);tick();
  assert.equal(view(p).wards160.length,0);assert.equal(p.shop160.wardTarget,null);
  assert.equal(w.hp,3);
  m.t=w.end;
  assert.equal(view(me).wards160.length,0);
  assert.notEqual(command(attack,p),'ok');
});
test('normal wards in brush require shared brush vision or detection to target',()=>{
  for(const [map,dir] of [[sanctuary,-1],[arena,1]])for(const kind of ['controlWard','farWard']){
    const {m,me,command,view}=setup({map,index:0});
    const b=m.map.brushes.find(v=>v.id===(map===arena?'at-brush-00':'sr-grass-000'));
    const w={id:'ward160-1',team:'E',owner:m.players[5].id,x:b.x,z:b.z,kind,hp:3,r:12,end:100};
    m.wards160=[w]; m.t=10;
    Object.assign(me,{x:b.x+dir*5,z:b.z});
    const order={type:'wardAttackP0',target:w.id};
    assert.ok(m.nav.walkClear24(me.x,me.z)&&m.nav.walkClear24(w.x,w.z));
    assert.equal(m.visible(me.team,w),false);
    assert.equal(view(me).wards160.length,0);
    assert.notEqual(command(order),'ok');
    Object.assign(m.players[1],{x:w.x,z:w.z});
    assert.equal(view(me).wards160[0].id,w.id);
    assert.equal(command(order),'ok');
  }
});
test('ward targeting and deferred hits both observe blind, disarm and control',()=>{
  for(const effect of [{blindUntil250:20},{stun:1},{disarm23:1},{suppress23:1},{charm23:{t:1}}]){
    const {m,p,w,command}=wardScene();
    w.kind='controlWard'; Object.assign(p,{x:w.x,z:w.z});
    const attack={type:'wardAttackP0',target:w.id};
    assert.equal(command(attack,p),'ok');
    Object.assign(p,effect);
    assert.notEqual(command(attack,p),'ok');
    m.itemUpdate160(.25);
    assert.equal(w.hp,3); assert.equal(p.cd,0);
  }
});
test('only the lethal attacker earns 10, later same-frame attacks spend no cooldown',()=>{
  for(const solo of [false,true])for(const both of [false,true])for(const which of [0,1]){
    const {m,p,q,w,tick,command,dt,view,me}=wardScene(solo);
    const shooter=[p,q][which],other=[q,p][which];
    shooter.items=['arena_3179'];m.stats(shooter);
    const before=[shooter.gold,other.gold];
    assert.equal(command({type:'wardAttackP0',target:w.id},shooter),'ok');
    if(both)assert.equal(command({type:'attack',p:{x:w.x,z:w.z}},other),'ok');
    tick(.5/dt);
    assert.deepEqual([shooter.gold-before[0],other.gold-before[1]],[10,0]);
    const hits=m.events.filter(e=>e.kind==='wardHit');
    assert.equal(hits.at(-1).from,shooter.id);
    if(!both||which===0){assert.equal(hits.length,1);assert.equal(other.cd,0);}
    assert.ok(!m.wards160.length && !view(me).wards160.length);
    assert.notEqual(command({type:'wardAttackP0',target:w.id},shooter),'ok');
    assert.equal(shooter.shop160.wardTarget,null);
  }
});
test('targeted actives respect the caster radius, visibility, explicit ID and team',()=>{
  for(const solo of [false,true]){
    const {m,me,command}=setup({solo,index:0});
    const far=m.players[5],close=m.players[6],friend=m.players[1];
    m.t=10;
    Object.assign(me,{x:-70,z:-70,items:['arena_3146']});m.stats(me);
    Object.assign(far,{x:2,z:2});
    Object.assign(friend,{x:2,z:1});
    assert.ok(m.visible(me.team,far));
    const cast=(u,target=u.id)=>command({type:'item160',slot:0,target,p:{x:u.x,z:u.z}});
    const hp=far.hp;
    assert.notEqual(cast(far),'ok');assert.notEqual(cast(far,''),'ok');
    assert.equal(far.hp,hp);
    Object.assign(me,{x:0,z:0});Object.assign(close,{x:1,z:1});
    assert.notEqual(cast(close,'invalid'),'ok');assert.notEqual(cast(close,friend.id),'ok');
    const b=m.map.brushes.find(v=>v.id==='sr-grass-000');
    Object.assign(me,{x:b.x-5,z:b.z});Object.assign(far,{x:b.x,z:b.z});
    assert.equal(m.visible(me.team,far),false);
    assert.notEqual(cast(far),'ok');
    Object.assign(me,{x:0,z:0});Object.assign(far,{x:20.01,z:0});
    assert.notEqual(cast(far),'ok');
    assert.ok(!me.shop160.cd.arena_3146);
    far.x=20;
    assert.equal(cast(far),'ok');assert.ok(far.hp<hp);
    assert.ok(me.shop160.cd.arena_3146>m.t);
    for(const kind of ['mikael','vow']){
      const it=m.c.items.find(i=>i.effects160?.active===kind);
      me.items=[it.id];m.stats(me);
      assert.notEqual(cast(friend,close.id),'ok');
      assert.notEqual(cast(friend,'missing'),'ok');
      if(kind==='vow')assert.notEqual(cast(me),'ok');
      assert.equal(cast(friend),'ok');
    }
  }
});
test('bot placement uses a legal brush, and the support upgrade cannot erase the cooldown',()=>{
  for(const map of [sanctuary,arena]){
    const {m,me}=setup({map,index:4});m.t=20;
    const b=m.map.brushes.find(v=>Math.hypot(v.x,v.z)<50&&m.nav.walkClear24(v.x-4,v.z));
    assert.ok(b);assert.ok(m.purchase(me,eye));
    Object.assign(me,{x:b.x-4,z:b.z,bot:true});
    m.itemUpdate160(.5);
    const w=m.wards160[0];assert.ok(w && w.owner===me.id);
    assert.ok(Math.hypot(w.x-me.x,w.z-me.z)<=16+1e-6&&m.nav.walkClear24(w.x,w.z));
    Object.assign(m.players[3],{x:me.x+1,z:me.z});
    me.shop160.quest=480;
    m.supportQuest160(me);
    assert.equal(me.items[0],'arena_3866');
    assert.equal(me.shop160.cd.arena_3866,80);
    assert.ok(!m.itemActive160(me,0,w));
  }
});

for(const solo of [false,true])for(const map of [sanctuary,arena]){
 test('independent vision inventory '+map+' solo='+solo,()=>{
  const {m,me,command,view}=setup({map,solo,index:0});
  m.t=10;
  const kit=(p=me)=>view(p).units.find(u=>u.id===p.id).gear30.vision;
  const buy=id=>command({type:'buy',id:'arena_'+id});
  const cast=(slot,p)=>command({type:'item160',slot,p});
  const gold=me.gold,items=me.items.slice();
  for(const actor of m.players)assert.equal(kit(actor).trinket,'arena_3340');
  assert.notEqual(buy(3363),'ok');
  assert.equal(buy(2055),'ok');assert.equal(buy(2055),'ok');assert.notEqual(buy(2055),'ok');
  assert.equal(me.gold,gold-150);assert.equal(kit().controls,2);
  assert.notEqual(cast(7),'ok');assert.equal(kit().controls,2);
  const pt={x:me.x,z:me.z};
  assert.equal(cast(6,pt),'ok');assert.equal(kit().trinketCd,90);
  assert.equal(buy(3364),'ok');assert.equal(kit().trinketCd,90);assert.notEqual(cast(6),'ok');
  assert.equal(cast(7,pt),'ok');assert.equal(kit().controls,1);
  assert.notEqual(cast(7,pt),'ok');m.t+=1;
  assert.equal(cast(7,pt),'ok');assert.equal(kit().controls,0);
  assert.equal(view(me).wards160.filter(w=>w.kind==='controlWard').length,1);
  m.t+=90;me.level=9;assert.equal(buy(3363),'ok');
  assert.equal(cast(6,{x:0,z:0}),'ok');
  const far=m.wards160.at(-1);
  assert.equal(far.kind,'farWard');assert.equal(far.end-m.t,60);assert.equal(far.r,9);
  assert.equal(kit().trinketCd,120);assert.equal(me.gold,gold-150);
  assert.deepEqual(me.items,items);
  Object.assign(me,{x:0,z:0});assert.notEqual(buy(3340),'ok');assert.notEqual(buy(2055),'ok');
  assert.equal(kit().shop,false);
 });
}
test('scanner and control wards reveal and suppress hidden wards without exposing inventory',()=>{
 for(const id of ['arena_3364','arena_2055']){
  const {m,me,command,view}=setup({index:0});
  const enemy=m.players[5];
  m.t=10;
  assert.equal(command({type:'buy',id},enemy),'ok');
  Object.assign(me,{x:0,z:0});Object.assign(enemy,{x:0,z:2});
  assert.equal(command({type:'item160',slot:6,p:{x:0,z:1}}),'ok');
  const w=m.wards160[0],hasVision=()=>m.visionSources(me.team).some(v=>v.x===w.x&&v.z===w.z&&v.r===12);
  assert.ok(hasVision());assert.equal(view(enemy).wards160.length,0);
  assert.ok(!view(enemy).units.find(u=>u.id===me.id)?.gear30?.vision);
  assert.equal(command({type:'item160',slot:id==='arena_3364'?6:7,p:{x:0,z:2}},enemy),'ok');
  assert.ok(view(enemy).wards160.some(u=>u.id===w.id));assert.ok(!hasVision());
  if(id==='arena_3364')m.t+=10;else m.wards160[1].dead=true;
  assert.ok(hasVision());assert.ok(!view(enemy).wards160.some(u=>u.id===w.id));
 }
});
test('vision slots do not activate on training or hex maps',()=>{
 for(const extra of [{training:true},{hexMode:true}]){
  const {command}=setup({extra});
  assert.notEqual(command({type:'buy',id:'arena_2055'}),'ok');
  assert.notEqual(command({type:'item160',slot:6,p:{x:0,z:0}}),'ok');
 }
});
