'use strict';
// BOSS-234-19. Exercise native attack, flight, damage, snapshots and settlement.
// Fixtures keep heroes still, disable waves where unnecessary, and accelerate tower destruction.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');
function suite(Core,cfg){
  const cases=[];
  function test(name,fn){
    try{cases.push({name,detail:fn(),passed:true});}
    catch(e){cases.push({name,passed:false,error:e.stack.split('\n').slice(0,5)});}
  }
  function setup(mode='trial'){
    const seats=[{id:'local23',hero:'chen',team:'A',bot:false},{id:'rival',hero:'duke234',team:'E',bot:true}];
    let config;
    if(mode==='trial')config=Core.DukeTrial234.createConfig(cfg);
    if(mode==='duel'){
      config={...cfg,...structuredClone(cfg.maps17['prts-duel149h'])};
      Object.assign(seats[1],{bot:false,dukeTrialUnlocked:true});
    }
    if(mode==='theresis'){
      config=Core.TheresisTrial.createTheresisTrialConfig(cfg);
      seats[1].hero='theresis';
    }
    const m=new Core.Match(config,seats,{fillAI:false}),[player,boss]=m.players;
    const tower=m.units.find(u=>u.kind==='tower'&&u.team==='E'),base=m.units.find(u=>u.id==='baseE');
    m.t=60;m.wave=1e6;
    Object.assign(player,{x:tower.x-6,z:tower.z-6,cd:999});
    Object.assign(boss,{hp:600,x:5,z:5,gold:0,cd:999,stun:100,aiThink:999,skillLv:[0,0,0]});
    const mark=()=>m.bloodCourt234?.marks.find(b=>b.p===tower);
    const tick=n=>{for(let i=0;i<n;i++)m.tick(.05)};
    const shoot=()=>{assert.equal(m.attack(tower,player),true);tick(4);tower.cd=999;};
    return {m,player,boss,tower,base,mark,tick,shoot};
  }
  test('same geometry, combat stats and original towers outside the trial',()=>{
    const ref=setup('duel'),trial=setup();
    const stats=m=>m.units.filter(u=>['tower','base'].includes(u.kind)).map(({id,x,z,ad,range,atkCd,armor,mr,maxHp})=>({id,x,z,ad,range,atkCd,armor,mr,maxHp}));
    assert.deepEqual(stats(trial.m),stats(ref.m));
    assert.deepEqual(trial.m.c.solids,ref.m.c.solids);
    for(const team of ['A','E',null]){
      const rows=trial.m.snapshot(team).units.filter(u=>u.dukePool234);
      assert.deepEqual(rows.map(u=>[u.id,u.name]),[['towerE0','血池防御塔']]);
    }
    for(const other of [ref,setup('theresis')]){
      assert(!other.m.units.some(u=>u.dukePool234));
      other.shoot();other.tick(20);
      assert(!other.mark());
      assert(!other.m.snapshot().units.some(u=>u.dukePool234||u.badBlood234));
      assert(!other.m.events.some(e=>e.dukePool234));
    }
    const friendly=trial.m.units.find(u=>u.kind==='tower'&&u.team==='A');
    Object.assign(trial.boss,{x:friendly.x+5,z:friendly.z+5});
    assert(trial.m.attack(friendly,trial.boss));
    Object.assign(trial.player,{x:trial.base.x-9,z:trial.base.z-9});
    assert(trial.m.attack(trial.base,trial.player));trial.tick(8);
    assert(!trial.m.bloodCourt234.marks.length);
    return stats(trial.m);
  });
  for(const level of [1,18])test('confirmed impact only and four arts ticks, level '+level,()=>{
    const {m,player,boss,tower,mark,tick}=setup();
    boss.level=level;m.stats(boss);boss.hp=600;tower.hp=4500;
    assert(m.attack(tower,player));
    const shot=m.snapshot('A').events.find(e=>e.type==='attack'&&e.from===tower.id);
    assert(shot?.dukePool234&&shot.flight40>.15&&shot.flight40<.2);
    tick(3);assert(!mark());assert.equal(player.hp,player.maxHp);
    tick(1);tower.cd=999;
    const start=m.t,impact=m.snapshot('A').events.find(e=>e.type==='structureHit154'&&e.from===tower.id);
    assert(impact?.dukePool234&&impact.rawDamage===tower.ad);
    const normal=setup('duel');normal.shoot();
    assert.equal(player.hp,normal.player.hp,'trial changed the base shot');
    const row=()=>m.snapshot('A').units.find(u=>u.id===player.id);
    assert.equal(row().badBlood234,1);
    const n=Math.round((10+(level===18?35:0)+boss.ap*.1)*100/(100+player.mr)),ticks=[];
    for(let i=1;i<=5;i++){
      const seq=m.eventSeq;tick(20);
      const events=m.events.filter(e=>e.id>seq&&e.from===tower.id);
      if(i===5){assert.equal(events.length,0);break;}
      assert.equal(events.length,1);
      const [e]=events;
      assert(e.type==='hit'&&e.to===player.id&&e.slot===3&&e.n===n&&e.damageType160==='arts');
      assert(Math.abs(e.time-start-i)<1e-6);ticks.push(e.n);
      if(i<4){assert.equal(mark().stacks,1);assert.equal(mark().end,start+4);}
      else {assert(!mark());assert.equal(row().badBlood234,undefined);}
    }
    assert.equal(boss.hp,600,'tower must not heal the caster');
    assert.equal(tower.hp,4500,'tower must not heal itself');
    return {tower:tower.id,initialPhysical:normal.player.maxHp-normal.player.hp,ticks};
  });
  test('absorbed shots, native focus heat and bad blood have separate caps',()=>{
    const {m,player,tower,mark,tick}=setup();
    player.shield=50000;const heat=[],marks=[],arts=[];
    for(let i=0;i<160;i++){
      const seq=m.eventSeq;tick(1);
      for(const e of m.events.filter(e=>e.id>seq&&e.from===tower.id)){
        if(e.type==='structureHit154'){heat.push(e.stack);marks.push(mark().stacks);}
        if(e.type==='hit'&&e.slot===3)arts.push(e.absorbed171);
      }
    }
    assert.deepEqual(heat,[0,1,2,3,4,5,6]);assert.deepEqual(marks,[1,2,3,4,5,5,5]);
    assert.deepEqual(arts,[11,14,16,18,20,20,20]);
    assert.equal(player.hp,player.maxHp);
    tower.cd=999;tick(80);assert(!mark());assert.equal(tower.focusHits,0);
    return {heat,marks,arts};
  });
  test('lane target uses the same countdown without hero heat',()=>{
    const {m,player,tower,tick,mark}=setup();
    Object.assign(player,{x:-40,z:-40});m.wave=0;tick(1);
    const minion=m.units.find(u=>u.team==='A'&&u.kind==='minion'&&u.role==='melee');
    Object.assign(minion,{x:tower.x-5,z:tower.z-5,stun:10});
    assert(m.attack(tower,minion));tick(4);tower.cd=999;
    assert(mark()?.u===minion);assert.equal(tower.focusHits,0);
    tick(20);
    const e=m.events.find(e=>e.type==='hit'&&e.from===tower.id&&e.slot===3&&e.to===minion.id);
    assert(e?.n>0&&e.damageType160==='arts');
    return {damage:e.n};
  });
  test('stasis during flight never applies a mark',()=>{
    const {m,player,tower,tick,mark}=setup();
    assert(m.attack(tower,player));player.shop160.stasis=m.t+2;
    tick(6);tower.cd=999;
    assert(!mark());assert(!m.events.some(e=>e.type==='structureHit154'&&e.from===tower.id));
    tick(60);assert.equal(player.hp,player.maxHp);
    return {hp:player.hp};
  });
  test('boss and tower have independent sources for the same target',()=>{
    const {m,player,boss,tower,tick,shoot}=setup();
    shoot();assert.equal(boss.hp,600);
    m.dukeBasic234(boss,player,10);assert(boss.hp>600);
    const marks=m.bloodCourt234.marks;
    assert.deepEqual(marks.map(b=>[b.p.id,b.stacks]),[[tower.id,1],[boss.id,1]]);
    tick(20);
    const hits=m.events.filter(e=>e.type==='hit'&&e.to===player.id&&e.slot===3);
    assert.deepEqual(hits.map(e=>[e.from,e.n]),[[tower.id,11],[boss.id,11]]);
    return {sources:hits.map(e=>e.from)};
  });
  test('lethal tick uses tower attribution and settles once',()=>{
    const {m,player,boss,tower,tick,shoot,mark}=setup();
    shoot();player.hp=4;tick(20);
    assert(!player.alive&&!mark());
    const kills=m.events.filter(e=>e.type==='heroKill36'&&e.to===player.id);
    assert.equal(kills.length,1);assert.equal(kills[0].killerKind,'tower');assert.equal(kills[0].from,tower.id);
    assert.equal(boss.kills,0);tick(80);assert.equal(player.deaths,1);
    return {source:kills[0].from,deaths:player.deaths};
  });
  for(const landed of [false,true])test('tower destroyed '+(landed?'after':'before')+' impact',()=>{
    const {m,player,tower,base,mark,tick}=setup();
    assert(m.attack(tower,player));if(landed){tick(4);assert(mark());}
    const seq=m.eventSeq;
    m.damage(player,tower,1e8,true,true);assert(!tower.alive&&!m.result);
    tick(22);
    assert(!mark());assert(!m.events.some(e=>e.id>seq&&e.type==='hit'&&e.from===tower.id));
    assert.equal(m.snapshot().units.find(u=>u.id===tower.id)?.alive,false);
    m.damage(player,base,1e8,true,true);
    assert.equal(m.result,'A');assert.equal(m.dukeCompletion234?.source,'baseDeath');
    return {winner:m.result};
  });
  return cases;
}
function main(tag){
  assert(/^b[1-9]\d*$/.test(tag),'Expected bN');
  const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
  const game=W.verifyGame(path.join(root,entry.game),ctx,{full:false});
  const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),pos=browserCoreRange(runtime);
  const server=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline=runtime.slice(pos.bodyStart,pos.bodyEnd);
  assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
  assert.equal(W.sha(server),ctx.fp.coreSHA256);
  assert.equal(W.sha(offline),ctx.meta.embeddedCoreSHA256);
  function run(text){
    const mod={exports:{}};
    new Function('module','require',text)(mod,require);
    return suite(mod.exports,JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8')));
  }
  const report={task:'BOSS-234-19',tag,runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,embeddedCoreSHA256:ctx.meta.embeddedCoreSHA256,
    harnessSHA256:W.fileHash(__filename),server:run(server),offline:run(offline)};
  report.passed=[...report.server,...report.offline].every(t=>t.passed);
  const out=path.join(root,'reports/duke234/pool-'+tag+'.json');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  if(!report.passed){console.error([...report.server,...report.offline].filter(t=>!t.passed));process.exitCode=1;return;}
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(out,report.server.length+' server + '+report.offline.length+' offline');
}
module.exports={suite};
if(require.main===module)main(process.argv[2]);
