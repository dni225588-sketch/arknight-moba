'use strict';
// BOSS-234-10. Match intents on both frozen engines. No attack or skill stubs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^b[1-9]\d*$/.test(tag),'Expected a local bN tag');
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),pos=browserCoreRange(runtime);
const server=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline=runtime.slice(pos.bodyStart,pos.bodyEnd);
assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
assert.equal(W.sha(server),ctx.fp.coreSHA256);
assert.equal(W.sha(offline),ctx.meta.embeddedCoreSHA256);
function compile(text){
  const mod={exports:{}};
  new Function('module','require',text)(mod,require);
  return mod.exports;
}
const point={x:0,z:0};
const hpClose=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,actual+' vs '+expected);
const breaks=(m,team)=>m.snapshot(team).events.filter(e=>e.type==='duke234'&&e.action==='amberBreak');
function suite(Core){
  const cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8'));
  cfg.theresisUnlocked=true;
  cfg.dukeTrialUnlocked=true;
  const cases=[];
  function test(name,run){
    try{cases.push({name,detail:run(),passed:true});}
    catch(e){cases.push({name,passed:false,error:e.stack.split('\n').slice(0,5)});}
  }
  function setup(hero='eyja',level=18,dist=2,owner='A'){
    const m=new Core.Match(cfg,[{id:'D',hero:'duke234',team:owner},{id:'U',hero,team:owner==='A'?'E':'A'}],{fillAI:false});
    const p=m.players.find(h=>h.id==='D'),u=m.players.find(h=>h.id==='U'),c=m.bloodCourt234;
    m.wave=1e6;m.t=60;m.nav=new Core.Navigator([],84);m.units=m.players.slice();
    for(const h of m.players){
      Object.assign(h,{x:h===p?-10:dist,z:0,level:h===p?level:18,skillLv:[5,5,3],skillCd:[0,0,0],
        cd:0,items:[],buffs:{},input:{x:0,z:0},target:null});
      m.stats(h);h.hp=h.maxHp;h.mp=h.maxMp;
    }
    const v=m.add({kind:'minion',role:'melee',team:p.team,x:0,z:0,id:'minion-fixture',maxHp:5,ad:0,armor:0,mr:0,items:[]});
    m.damage(u,v,100,false,true);
    assert(!v.alive);
    const a=c.pets.find(v=>v.ownerId===p.id&&v.kind==='amber234');
    assert(a&&a.alive&&a.maxHp===120+20*level);
    const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
    const command={type:'attack',target:a.id,p:point};
    return {m,p,u,a,c,tick,command};
  }
  test('explicit attack roster',()=>{
    const results=[];
    for(const h of Object.keys(cfg.heroes).filter(h=>!['weedy','amiya'].includes(h))){
      const {m,u,a,tick,command}=setup(h);
      if(h==='kaltsit'){
        tick(1);
        assert(m.intent(u.id,{type:'kaltsitCommand201',action:'deploy',p:{x:1,z:0}}));
      }
      assert(m.intent(u.id,command),h+' rejected lock');
      tick(50);
      const hits=m.events.filter(e=>e.type==='hit'&&e.to===a.id&&e.n>0);
      assert(hits.length&&a.hp<a.maxHp*.9,h+' only decayed');
      results.push({hero:h,firstDamage:hits[0].n});
    }
    return results;
  });
  for(const [h,owner,d]of [['eyja','A',20],['chen','E',20],['ulpian','A',3]]){
    test('chase and destroy '+h,()=>{
      const {m,p,u,a,c,tick,command}=setup(h,18,d,owner);
      assert(m.intent(u.id,command));
      let injured,elapsed=0;
      while(a.alive&&elapsed<180){
        tick(1);elapsed++;
        if(a.alive&&!injured&&a.hp<a.maxHp*(1-.002*elapsed)-.01){
          injured=m.snapshot(u.team).units.find(x=>x.id===a.id);
          assert(injured&&injured.ownerId===p.id&&injured.maxHp===a.maxHp);
          hpClose(injured.hp,a.hp);
        }
      }
      assert(injured&&!a.alive&&a.hp===0);
      assert(!c.pets.length&&!m.units.includes(a));
      for(const team of ['A','E',null]){
        assert(!m.snapshot(team).units.some(x=>x.id===a.id));
        const events=breaks(m,team);
        assert.equal(events.length,1);
        const [e]=events;
        assert.equal(e.from,a.id);assert.equal(e.team,owner);
        assert(!e.to&&!e.killer&&!e.ownerId);
        assert.equal(e.x,a.x);assert.equal(e.z,a.z);
        assert.equal(breaks(m,team)[0].id,e.id);
      }
      tick(26);
      assert(!u.target&&!u.autoAttackChase200);
      assert.equal(breaks(m,u.team).length,0);
      assert.equal(c.breaks.length,0);
      return {firstDamagedHp:injured.hp,defeatedAtSeconds:elapsed/20};
    });
  }
  test('skill area',()=>{
    const {m,u,a,tick}=setup('eyja');
    assert(m.intent(u.id,{type:'skill',i:1,p:point}));tick(30);
    const hits=m.events.filter(e=>e.type==='hit'&&e.to===a.id&&e.n>0);
    assert(hits.length&&a.hp<a.maxHp*.94);
    return {hits:hits.length,hp:a.hp};
  });
  test('opposing Q damages only enemy amber',()=>{
    const {m,p,u,a,c,tick}=setup('duke234');
    const own=c.pets.find(v=>v.ownerId===u.id);
    assert(own&&own.hp===a.hp);
    assert(m.intent(u.id,{type:'skill',i:0,p:point}));
    tick(50);
    hpClose(own.hp,own.maxHp*.9);
    assert(a.hp<own.hp&&!a.stun&&!a.fogPenalty234);
    const partial=a.hp;
    tick(50);
    assert(!a.alive&&own.alive);hpClose(own.hp,own.maxHp*.8);
    assert.equal(c.pets.length,1);
    assert.deepEqual(breaks(m,p.team).map(e=>e.from),[a.id]);
    return {partial,allyHp:own.hp};
  });
  test('own immunity, decay, expiry',()=>{
    const {m,p,a,c,tick,command}=setup('eyja',1);
    assert(!m.intent(p.id,command));
    m.damage(p,a,99999,true,true);assert.equal(a.hp,a.maxHp);
    assert(m.intent(p.id,{type:'skill',i:0,p:point}));tick(100);
    hpClose(a.hp,a.maxHp*.8);
    tick(399);assert(a.alive);tick(1);
    assert(!a.alive&&!c.pets.length&&!m.units.includes(a));
    assert.equal(breaks(m,null).length,0);
    return {lifetimeSeconds:25};
  });
  test('hidden amber rejects lock, no reveal after blind hit',()=>{
    const {m,p,u,a,tick,command}=setup('chen',18,60);
    assert(!m.visible(u.team,a)&&!m.intent(u.id,command));
    m.damage(u,a,9999,true,true);
    assert.equal(breaks(m,u.team).length,0);
    u.x=2;tick(1);
    assert.equal(breaks(m,u.team).length,0);
    assert.equal(breaks(m,p.team).length,1);
    assert.equal(breaks(m,null).length,1);
    assert(!m.intent(u.id,command));
  });
  test('no bounty or recursion, visible pre-cleanup and after cleanup',()=>{
    const {m,p,u,a,c,tick}=setup();
    const reward=()=>[u.xp,u.cs,u.gold,u.kills,p.mp,p.hp];
    const before=reward();
    m.damage(u,a,9999,true,true);m.damage(u,a,9999,true,true);
    assert.deepEqual(reward(),before);
    assert.equal(breaks(m,u.team).length,1);
    assert.equal(breaks(m,null).length,1);
    tick(1);
    assert.equal(breaks(m,u.team).length,1);
    assert.equal(breaks(m,null).length,1);
    assert(!c.pets.length&&!m.units.includes(a));
    assert(m.intent(p.id,{type:'skill',i:1,p:point}));
    assert.equal(p.mp,62); // 23 + 15, destroyed amber cannot fund E
    assert.equal(c.pets.filter(x=>x.kind==='spawn234').length,3);
  });
  test('E consumes during projectile flight',()=>{
    const {m,p,u,a,c,tick,command}=setup('eyja',18,8);
    assert(m.intent(u.id,command));
    for(let i=0;i<20&&!m.pending13.length;i++)tick(1);
    assert(m.pending13.length&&a.alive);
    assert(m.intent(p.id,{type:'skill',i:1,p:point}));
    assert.equal(p.mp,77);
    tick(6);
    assert(!a.alive&&!m.pending13.length);
    assert.equal(breaks(m,null).length,0);
    assert.equal(c.pets.length,1);
    const pet=c.pets[0];
    assert.equal(pet.kind,'spawn234');assert.equal(pet.hp,pet.maxHp);
    assert(!m.events.some(e=>e.type==='hit'&&e.to===a.id));
  });
  return cases;
}
const report={task:'BOSS-234-10',tag,runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,
  embeddedCoreSHA256:ctx.meta.embeddedCoreSHA256,harnessSHA256:W.fileHash(__filename),
  scope:'Isolated two-side Match, fixed positions, open navigation, level 18 attacks and unlock enabled for Theresis. Real minion death and intent/tick. No browser, real device, or WAN claims.',
  server:suite(compile(server)),offline:suite(compile(offline))};
const failures=[...report.server,...report.offline].filter(c=>!c.passed);
report.passed=!failures.length;
const file=path.join(root,'reports/duke234','amber-'+tag+'.json');
fs.mkdirSync(path.dirname(file),{recursive:true});
fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(file,report.server.length,report.offline.length,failures);
assert(report.passed,'Amber checks failed');
