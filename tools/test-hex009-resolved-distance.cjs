'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const {browserCoreRange} = require('./add-theresis.cjs');

const root = path.resolve(__dirname, '..');
const argument = name => process.argv.find(value => value.startsWith('--' + name + '='))?.slice(name.length + 3);
const gameArg = argument('game');
assert(gameArg, 'specify --game=<assembled game>');
const game = path.resolve(root, gameArg);
const read = name => fs.readFileSync(path.join(game, name));
const html = read('moba_single.html').toString();
const runtimeName = html.match(/data-runtime-05="([^"]+)"/)?.[1];
assert(runtimeName, 'runtime referenced by the game entry');
const runtime = read(runtimeName);
const core = read('lan-core.cjs');
const configBytes = read('lan-config.json');
const config = JSON.parse(configBytes);
const runtimeText = runtime.toString();
const range = browserCoreRange(runtimeText);
const embeddedBody = runtimeText.slice(range.bodyStart, range.bodyEnd);
const browser = new Module(path.join(game, 'hex009-embedded.cjs'));
browser.filename = browser.id;
browser.paths = Module._nodeModulePaths(game);
browser._compile(embeddedBody, browser.filename);
const engines = {server: require(path.join(game, 'lan-core.cjs')).Match, embedded: browser.exports.Match};
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const scope = 'NC04', saw = 'NC05';
const roster = [
  {id:'shooter', team:'A', hero:'exusiai'}, {id:'ally', team:'A', hero:'chen'},
  {id:'victim', team:'E', hero:'chen'}, {id:'guard', team:'E', hero:'typhon'}
];
function fixture(M, options={}) {
  const m = new M(config, roster, {fillAI:false, mode:'hex', seed:'HEX-009', ...options});
  m.wave = 1e9;
  m.t = 30;
  for (const [i,p] of m.players.entries()) {
    Object.assign(p, {x:[0,-35,7,35][i], z:0, bot:false, connected:true, input:{x:0,z:0}});
  }
  return {m, shooter:m.players[0], ally:m.players[1], victim:m.players[2], guard:m.players[3]};
}
function give(m, p, cards) {
  for (const id of cards) assert(m.hexGrant206(p,id), 'granting ' + id);
}
function neutralize(u) {
  u.armor = 0;
  u.mr = 0;
  u.shield = 0;
}
function hit(m, p, target, magic=false, pure=false) {
  neutralize(target);
  const before = target.hp;
  m.damage(p, target, 100, magic, pure, null);
  const lost = before - target.hp;
  target.hp = before;
  return lost;
}
function distances(M) {
  const result = {};
  for (const [ids,expected] of [
    [[], [100,100,100,100,100,100]], [[scope],[100,100,150,200,200,130]],
    [[saw],[200,200,150,100,100,170]], [[scope,saw],[200,200,225,200,200,221]]
  ]) {
    const {m,shooter,ally,victim} = fixture(M);
    give(m,ally,ids);
    neutralize(victim);
    const series = [];
    for (const [index,[x,z]] of [[0,0],[2,0],[7,0],[12,0],[30,0],[3,4]].entries()) {
      Object.assign(victim,{x,z});
      const physical = hit(m,shooter,victim), magical = hit(m,shooter,victim,true);
      assert.equal(physical, expected[index], ids.join('+')+' physical at '+x+','+z);
      assert.equal(magical, expected[index], ids.join('+')+' arts at '+x+','+z);
      assert.equal(hit(m,shooter,victim,false,true), 100, 'true damage amplified');
      series.push(physical);
    }
    result[ids.join('+') || 'base'] = series;
    give(m,shooter,ids);
    victim.x=7;victim.z=0;
    assert.equal(hit(m,shooter,victim),expected[2],'same-team duplicates stack');
    neutralize(shooter);
    assert.equal(hit(m,victim,shooter),100,'enemy inherited relic');
  }
  return result;
}
function targeting(M) {
  const {m,shooter,ally,victim} = fixture(M);
  const units = ['minion','camp','crab','summon','hexKnight206','tower','base'].map(kind =>
    m.add({id:'test-'+kind,kind,team:kind==='camp'||kind==='crab'?'N':'E',owner:victim.id,
      x:7,z:0,maxHp:4000,ad:10,armor:0,mr:0,items:[],buffs:{},cd:10,range:1,speed:0}));
  const before = units.map(u=>hit(m,shooter,u));
  const incoming = units.map(u=>hit(m,u,shooter));
  give(m,ally,[scope,saw]);
  const amplified=units.map(u=>hit(m,shooter,u));for(let i=0;i<units.length;i++){const kind=units[i].kind;if(['minion','summon','hexKnight206'].includes(kind)){assert(before[i]>0 && Math.abs(amplified[i]-2.25*before[i])<=2,kind+' target '+before[i]+' -> '+amplified[i]);} assert(!m.hexGrant206(units[i],scope));}
  assert.deepEqual(units.map(u=>hit(m,u,shooter)),incoming);
  const proxy = {...victim};
  assert.equal(m.itemIncoming160(shooter,proxy,100,false),225);
  assert.equal(m.itemIncoming160({...shooter},victim,100,false),100);
  assert.equal(m.itemIncoming160(shooter,ally,100,false),100);
  neutralize(victim);
  assert.equal(m.hexDerived206(()=>hit(m,shooter,victim,true)),100);
  m.itemProcDepth160=1;
  assert.equal(hit(m,shooter,victim),100);
  m.itemProcDepth160=0;
  m.extra23=true;
  assert.equal(hit(m,shooter,victim,true),100);
  return units.map((u,i)=>({kind:u.kind,out:before[i],incoming:incoming[i]}));
}
function sharing(M) {
  const {m,shooter,ally,victim,guard} = fixture(M);
  give(m,ally,[scope,saw]);
  give(m,guard,['UP01-III']);
  victim.x=7;guard.x=8;
  neutralize(victim);neutralize(guard);
  const before=guard.hp;
  assert.equal(hit(m,shooter,victim),180,'primary remainder at 2.25x');
  assert.equal(Math.round(before-guard.hp),20,'transferred portion amplified or lost');
}
function normalMode(M) {
  const {m,shooter,ally,victim}=fixture(M,{mode:'standard'});
  assert(!m.hexGrant206(ally,scope));assert(!m.hexOffer206(ally));
  neutralize(victim);
  assert.equal(hit(m,shooter,victim),100);
}
function selectFromOpening(M) {
  const result = {};
  for (let i=0; i<600 && Object.keys(result).length<2; i++) {
    const seed='hex009-opening-'+i;
    const {m}=fixture(M,{seed});
    for(const p of m.players) {
      const offer=m.hexOffer206(p);
      for(const id of [scope,saw]) {
        if (result[id] || !offer.cards.includes(id)) continue;
        const cmd={type:'hexSelect206', round:offer.round, token:offer.token, cardId:id};
        assert(m.intent(p.id,cmd));
        assert(m.hexHas206(p,id));
        assert(!m.intent(p.id,cmd),'replayed draw');
        result[id]={seed,player:p.id};
        break;
      }
    }
  }
  assert.equal(Object.keys(result).length,2,'missing random opening offer');
  return result;
}
function native(M, cards, action, level) {
  const {m,shooter,ally,victim,guard}=fixture(M);
  const actor= action==='skill'?ally:shooter;
  for (const unit of m.players) {
    for (let next=2;next<=level;next++) {
      unit.xp+=280+100*(next-2);
      m.levelUp(unit);
    }
    assert.equal(unit.level,level);
  }
  give(m,actor===ally?shooter:ally,cards);
  const shop=config.map.fountains28.find(point=>point.team===actor.team);
  Object.assign(actor,{gold:2000,x:shop.x,z:shop.z});
  assert(m.intent(actor.id,{type:'buy',id:action==='skill'?'arena_1026':'arena_1036'}),'equip');
  Object.assign(actor,{x:0,z:0});Object.assign(victim,{x:1,z:0});
  Object.assign(guard,{x:40,z:30});
  Object.assign(actor===ally?shooter:ally,{x:-40,z:-30});
  if(action==='skill') assert(m.intent(actor.id,{type:'learn',i:0}),'learning skill');
  actor.cd=0;actor.mp=actor.maxMp;
  const minion=m.add({id:'adjacent-minion',kind:'minion',team:'E',x:1.2,z:.1,maxHp:2500,hp:2500,
    ad:1,armor:0,mr:0,speed:0,range:1,cd:100,items:[],buffs:{}});
  const events=[],collateral=[];
  const emit=m.emit.bind(m);
  m.emit=e=>{
    if(e.type==='hit' && e.from===actor.id) {
      if(e.to===victim.id) events.push(e.n);
      if(e.to===minion.id) collateral.push(e.n);
    }
    return emit(e);
  };
  const cmd= action==='skill'?{type:'skill',i:0,target:victim.id,p:{x:victim.x,z:victim.z}}:
    {type:'attack',target199:victim.id,p:{x:victim.x,z:victim.z}};
  assert(m.intent(actor.id,cmd),action+' intent');
  for(let i=0;i<40 && !events.length;i++) m.tick(.05);
  assert(events.length,action+' produced no primary damage');
  return {first:events[0],collateral};
}
function travel(M,cards) {
  const {m,shooter,ally,victim}=fixture(M);
  give(m,ally,cards);
  victim.x=7;
  shooter.cd=0;
  let released=false,amount=0,at=0;
  const emit=m.emit.bind(m);
  m.emit=event=>{
    if(event.from===shooter.id && event.to===victim.id) {
      if(event.type==='attack') released=true;
      if(event.type==='hit') {
        amount=event.n;
        at=Math.hypot(shooter.x-victim.x,shooter.z-victim.z);
      }
    }
    return emit(event);
  };
  assert(m.intent(shooter.id,{type:'attack',target199:victim.id,p:{x:7,z:0}}));
  for(let i=0;i<30 && !released;i++)m.tick(.05);
  assert(released && !amount,'projectile had no travel time');
  victim.x=14;
  for(let i=0;i<30 && !amount;i++)m.tick(.05);
  assert(amount>0 && at>=12,'projectile failed to hit its moving target');
  return amount;
}
const report={task:'HEX-009',runtimeSHA256:sha(runtime),source:{game:gameArg,runtime:sha(runtime),core:sha(core),embedded:sha(embeddedBody),config:sha(configBytes)},engines:{}};
for (const [name,M] of Object.entries(engines)) {
  const samples=distances(M),units=targeting(M);
  sharing(M);normalMode(M);
  const natural=selectFromOpening(M);
  const nativeHits={};
  for (const level of [1,18]) {
    for (const action of ['basic','skill']) {
      const base=native(M,[],action,level),near=native(M,[saw],action,level);
      const both=native(M,[scope,saw],action,level);
      assert(Math.abs(base.first*2-near.first)<=1,name+' '+action+' expected doubled '+base.first+' got '+near.first);
      assert.deepEqual(both,near,'distance below two world units gives the scope no extra damage');
      assert.equal(near.collateral.length,base.collateral.length);for(let i=0;i<base.collateral.length;i++)assert(Math.abs(near.collateral[i]-2*base.collateral[i])<=1,'native damage vs minion '+JSON.stringify({near,base}));
      if(action==='skill') assert(base.collateral.length,'native AoE did not include the adjacent minion');
      nativeHits[action+level]={base,near,both};
    }
  }
  const movingBase=travel(M,[]),movingScope=travel(M,[scope]);
  assert(Math.abs(movingBase*2-movingScope)<=1,'relic used attack launch distance');
  report.engines[name]={samples,units,natural,nativeHits,moving:{base:movingBase,scope:movingScope},shared:{primary:180,guard:20},standard:100};
}
const out=path.resolve(root,argument('out')||'reports/hex009/rules.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
report.passed=true;
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log('HEX-009 dual-engine rules passed:',out);
