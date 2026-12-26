'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const [gameArg, outArg] = process.argv.slice(2);
assert(gameArg && outArg, 'Pass the actual game and a report path');
const game = path.resolve(root, gameArg), out = path.resolve(root, outArg);
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const read = file => fs.readFileSync(path.join(game, file));
const html = read('moba_single.html').toString();
const asset = html.match(/data-runtime-05="(assets\/[^"]+)"/)[1];
const runtime = read(asset).toString(), bounds = browserCoreRange(runtime);
const configBytes = read('lan-config.json'), config = JSON.parse(configBytes);
const report = {passed:false, game:path.relative(root, game), version:config.version, runtimeSHA256:hash(runtime),
  configSHA256:hash(configBytes), fixture:'Real learn/cast commands in ordinary mode. Constant naked level-16 stats, zero-armor enemy minion. Includes own 7% hunter physical buff. No injected skill ranks.', cores:{}};
const qCD = [14,13,12,11,10], eCD = [12,11,10,9,8], damage = [35,50,65,80,95], rCD = [110,95,80], shield = [.12,.16,.2];

function runCore(blob, name) {
  const loader = new Module(name); loader._compile(blob, name + '.cjs');
  function arena(slot, rank) {
    const c = {...config, solids:[], openingFountain171:{enabled:false}, map:{...config.map, brushes:[], camps:[], towersA:[], towersE:[], crabs:[]}};
    const seats = [{id:'skadi',hero:'skadi',team:'A'}, {id:'ally',hero:'gladiia',team:'A'}, {id:'target',hero:'typhon',team:'E'}];
    const m = new loader.exports.Match(c, seats, {fillAI:false}); m.wave=9999;
    const [p, ally, foe] = m.players; Object.assign(p,{x:0,z:0}); Object.assign(ally,{x:10,z:0}); Object.assign(foe,{x:-15,z:0});
    const target=m.add({id:'rank-test',kind:'minion',team:'E',role:'melee',x:3,z:0,maxHp:5000,armor:0,mr:0,ad:1,range:1,speed:0,cd:999,atkCd:1,buffs:{}});
    const learn = () => m.intent(p.id,{type:'learn',i:slot});
    const levels=[];
    assert.deepEqual(p.skillLv,[0,0,0]);
    for(let lvl=1;lvl<=16;lvl++){
      if(lvl>1){p.xp+=280+100*(p.level-1);m.levelUp(p);assert.equal(p.level,lvl);}
      const next=slot===2?[6,11,16][levels.length]:1+2*levels.length;
      if(levels.length<rank){
        const before=p.points;
        if(lvl<next){assert(!learn());assert.equal(before,p.points);}
        else {
          assert(learn());assert.equal(before-1,p.points);levels.push(lvl);assert.equal(p.skillLv[slot],levels.length);
        }
      }
    }
    assert.equal(levels.length,rank);assert.equal(p.haste,0);
    if(rank===(slot===2?3:5)){const before=p.points;assert(!learn());assert.equal(p.points,before);}
    p.hp=p.maxHp; p.mp=p.maxMp;
    const cast = point => m.intent(p.id,{type:'skill',i:slot,p:{x:point.x,z:point.z,...(point.id?{target:point.id}:{})}});
    const step = n => {for(let j=0;j<n;j++)m.tick(.05);};
    return {m,p,ally,target,cast,step,levels};
  }
  function loss(m,actor,victim,magic,truth) {
    const hp=victim.hp;m.damage(actor,victim,100,magic,truth);return hp-victim.hp;
  }
  const rows={q:[],e:[],r:[]};
  for(let rank=1;rank<=5;rank++){
    const {p,m,cast,target,step,levels}=arena(0,rank); const speed=p.speed,mp=p.mp;
    const baseline=loss(m,target,p,false,false),baseMagic=loss(m,target,p,true,false);
    assert(cast(p));assert.equal(mp-p.mp,40);const cd=p.skillCd[0];assert.equal(cd,qCD[rank-1]);
    const multiplier=p.speed/speed;assert.equal(multiplier,2);
    assert(Math.abs(loss(m,target,p,false,false)-baseline*.3)<=1);
    assert(Math.abs(loss(m,target,p,true,false)-baseMagic*.3)<=1);
    assert.equal(loss(m,target,p,false,true),100);
    const guard=m.snapshot('A').units.find(v=>v.id===p.id).skadi210.qRemaining;
    assert.equal(guard,1);step(21);assert.equal(p.speed,speed);
    rows.q.push({rank,learnLevels:levels,cooldown:cd,mana:40,speedMultiplier:multiplier,guardSeconds:guard});
  }
  for(let rank=1;rank<=5;rank++){
    const {p,cast,target,step,levels}=arena(1,rank);
    p.hp=p.maxHp-1000;const hp=p.hp,enemyHP=target.hp,mp=p.mp,ad=p.ad;
    assert.equal(target.armor,0);assert(cast(target));const loss=enemyHP-target.hp;
    assert.equal(mp-p.mp,55);assert(Math.abs(p.hp-hp-50)<.0001);
    assert.equal(loss,Math.round((damage[rank-1]+.55*ad)*1.07));assert.equal(p.x,2.4);
    for(let i=0;i<2;i++){step(7);const before=p.mp;assert(cast({x:p.x+5,z:0}));assert.equal(p.mp,before);}
    const cd=p.skillCd[1];assert.equal(cd,eCD[rank-1]);rows.e.push({rank,learnLevels:levels,ad,baseDamage:damage[rank-1],enemyArmor:0,
      healthLoss:loss,missingHpBeforeHit:1000,firstHitHealing:50,mana:55,cooldownAfterThreeHits:cd});
  }
  for(let rank=1;rank<=3;rank++){
    const {m,p,ally,target,cast,levels}=arena(2,rank);const hp=ally.hp, mp=p.mp;
    assert(cast(ally));assert.equal(mp-p.mp,90);
    const s=m.snapshot('A'), shields=[p,ally].map(u=>s.units.find(r=>r.id===u.id).skadiShield210);
    const expected=p.maxHp*shield[rank-1]; for(const n of shields)assert(Math.abs(n-expected)<.001);
    m.damage(target,ally,100,false,true);assert.equal(hp,ally.hp);
    const after=m.snapshot('A');assert.equal(after.units.find(v=>v.id===ally.id).skadiShield210,expected-100);
    assert.equal(after.units.find(v=>v.id===p.id).skadiShield210,expected);assert.equal(p.skillCd[2],rCD[rank-1]);
    rows.r.push({rank,learnLevels:levels,maxHp:p.maxHp,shieldOnEach:expected,after100TrueDamageToAlly:expected-100,mana:90,cooldown:p.skillCd[2]});
  }
  return {sha256:hash(blob),rows};
}
report.cores.server=runCore(read('lan-core.cjs').toString(),'server');
report.cores.offline=runCore(runtime.slice(bounds.bodyStart,bounds.bodyEnd),'offline');
assert.deepEqual(report.cores.server.rows,report.cores.offline.rows);
report.passed=true;
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.cores.server.rows));
