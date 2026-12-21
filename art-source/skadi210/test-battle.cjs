'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),Module=require('node:module');
const {patchConfig,patchCore}=require('./battle.cjs'),{browserCoreRange}=require('../../tools/add-theresis.cjs');
const root=path.resolve(__dirname,'../..'),candidate=!!process.argv[2];
const game=path.resolve(process.argv[2]||path.join(root,'.local/trio209/game-b2'));
const js=process.argv[3]||fs.readdirSync(path.join(game,'assets')).find(k=>(candidate?/^skadi210-[a-f\d]+\.js$/:/^trio209-[a-f\d]+\.js$/).test(k));
const runtime=fs.readFileSync(path.join(game,'assets',js),'utf8'),range=browserCoreRange(runtime);
const configFile=fs.readFileSync(path.join(game,'lan-config.json'));const config=JSON.parse(configFile);if(!candidate)patchConfig(config);
assert.equal(config.heroes.skadi.skills.length,3);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const report={passed:true,scope:candidate?'candidate-bytes':'in-memory-development',runtime:js,candidate,runtimeSHA256:hash(runtime),configSHA256:hash(candidate?configFile:JSON.stringify(config)),cores:{}};
for(const [id,body] of Object.entries({server:fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline:runtime.slice(range.bodyStart,range.bodyEnd)})){
  const source=candidate?body:patchCore(body);assert(source.includes('/* SKADI210_BATTLE_BEGIN */'));const loader=new Module(id);loader._compile(source,id+'.cjs');
  const {Match}=loader.exports,checks=[];function test(name,fn){try{fn();checks.push(name);}catch(e){console.error(id,name);throw e;}}
  function arena(allies=['skadi','gladiia'],enemies=['typhon','exusiai']){
    const c={...config,openingFountain171:{enabled:false},solids:[],map:{...config.map,brushes:[],camps:[],crabs:[],towersE:[],towersA:[]}};
    const seats=[...allies.map((hero,i)=>({hero,id:'a'+i,name:'a'+i,team:'A'})),...enemies.map((hero,i)=>({hero,id:'e'+i,name:'e'+i,team:'E'}))];
    const m=new Match(c,seats,{fillAI:false});m.wave=9999;
    const [p,f]=m.players,e=m.players[allies.length];for(const [i,u] of m.players.entries())Object.assign(u,{x:i*3,z:0,cd:999});
    const cast=(i,q=p)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z,...(q.id?{target:q.id}:{})}});
    function level(){p.level=16;p.skillLv=[5,5,3];m.stats(p);p.mp=p.maxMp;}
    function step(t){for(let j=0;j<Math.round(t/.05);j++)m.tick(.05);}
    const hit=(source,target,magic=false,True=false)=>{const before=target.hp;m.damage(source,target,100,magic,True,1);return before-target.hp;};
    return {m,p,f,e,cast,level,step,hit};
  }
  test('learn from normal entry, masteries and locked ultimate',()=>{
    const {p,m,cast}=arena();assert.deepEqual(p.skillLv,[0,0,0]);assert(!cast(0));assert(!m.intent(p.id,{type:'learn',i:2}));assert(m.intent(p.id,{type:'learn',i:0}));assert(cast(0));assert.equal(p.skillCd[0],14);
  });
  test('all skill ranks use their configured costs, cooldowns, damage and shields',()=>{
    const cooldownsQ=[14,13,12,11,10], cooldownsE=[12,11,10,9,8], cooldownsR=[110,95,80];
    for(let rank=1;rank<=5;rank++){
      const {m,p,e,f,level,cast,step}=arena();level();
      p.skillLv=[rank,rank,Math.min(rank,3)];
      const mana=p.mp;
      assert(cast(0));assert.equal(p.skillCd[0],cooldownsQ[rank-1]);assert.equal(p.mp,mana-40);
      const baseDamage=m.damage;
      let requested=0;
      m.damage=function(source,victim,amount,...args){
        if(source===p&&victim===e)requested=amount;
        return baseDamage.call(this,source,victim,amount,...args);
      };
      e.x=3;const attack=p.ad;
      assert(cast(1,e));assert.equal(p.mp,mana-95);
      assert(Math.abs(requested-([35,50,65,80,95][rank-1]+.55*attack))<1e-6);
      step(.35);assert(cast(1,{x:p.x+5,z:p.z}));step(.35);assert(cast(1,{x:p.x+5,z:p.z}));
      assert.equal(p.skillCd[1],cooldownsE[rank-1]);
      if(rank<=3){
        step(.35);const before=p.mp;assert(cast(2,f));
        assert.equal(p.mp,before-90);assert.equal(p.skillCd[2],cooldownsR[rank-1]);
        for(const u of [p,f])assert(Math.abs(u.skadiShields210[0].left-p.maxHp*[.12,.16,.20][rank-1])<1e-6);
      }
    }
  });
  test('physical aura and AP apply to faction operators only, independent of death and duplicates',()=>{
    const lineup=['skadi','gladiia','ulpian','lee','typhon'];
    const {p,m,e,hit}=arena(lineup),ref=arena(['zuole','gladiia','ulpian','lee','typhon']);
    // A restored/custom roster may contain duplicates even though normal draft rejects them.
    m.players[3].hero='skadi';m.skadiInit210();
    for(let i=1;i<lineup.length;i++){if(i===3)continue;const a=m.players[i],b=ref.m.players[i];
      a.items=b.items=['arena_1052'];m.stats(a);ref.m.stats(b);assert(b.ap>0);
      assert.equal(a.ap,b.ap*(i===4?1:1.07));
      const phys=hit(a,e),reference=ref.hit(b,ref.e);assert(Math.abs(phys-reference*(i===4?1:1.07))<=1);
      assert.equal(hit(a,e,true),ref.hit(b,ref.e,true));assert.equal(hit(a,e,false,true),ref.hit(b,ref.e,false,true));
    }
    p.alive=false;m.players[3].alive=false;assert(m.skadiHunter210(m.players[1]));
    assert(!m.skadiHunter210({hero:'ulpian',kind:'minion',team:'A'}));assert(!m.skadiHunter210({...m.players[1],team:'E'}));
  });
  test('Q speed doubles, blocks standard and legacy CC, reduces physical/magic only; effects expire',()=>{
    const {m,p,e,cast,level,step,hit}=arena();level();const base=p.speed;
    const mob=m.add({id:'source',team:'E',kind:'minion',x:30,z:10,maxHp:100,armor:0,mr:0,buffs:{},cd:100,atkCd:1,range:1});
    const phys=hit(mob,p),mag=hit(mob,p,true),truth=hit(mob,p,false,true);assert(cast(0));assert.equal(p.speed,2*base);
    assert(Math.abs(hit(mob,p)-phys*.30)<=1);assert(Math.abs(hit(mob,p,true)-mag*.30)<=1);assert.equal(hit(mob,p,false,true),truth);
    const start={x:p.x,z:p.z};m.control23(p,'stun',2);m.air149y(e,p,.8);m.swireKnock158(e,p,1,0);m.gladiiaPull171(e,p,e,4,12,0);
    p.slow=2;p.root23=2;p.charm23={x:4,z:0,t:1};assert(!p.stun&&!p.slow&&!p.root23&&!p.air149y&&!p.charm23&&!p.gladiiaMotion171);assert.deepEqual({x:p.x,z:p.z},start);
    step(1.05);assert.equal(p.speed,base);assert(!m.skadiGuard210(p));m.control23(p,'stun',1);assert(p.stun>0);assert(m.events.some(v=>v.action==='qEnd'));
  });
  test('E checks cone, every enemy/mob heals sequentially, wall sweep, recovery and three casts for one cost',()=>{
    const {m,p,e,level,cast,step}=arena();level();p.hp=p.maxHp/2;e.x=3;
    const behind=m.players.at(-1);behind.x=-2;
    for(const [j,kind] of ['minion','camp','minion','minion','minion','minion'].entries())m.add({id:'mob'+j,kind,team:kind==='camp'?'N':'E',role:'melee',x:3+j*.08,z:.4,maxHp:1000,armor:0,mr:0,ad:1,buffs:{},cd:100,home:{x:3,z:.4},atkCd:3,speed:1,range:1});
    Object.assign(m.units.find(u=>u.id==='mob1'),{alive:true,waiting163:false,respawn:0});
    const before=p.hp,mana=p.mp,behindHp=behind.hp,wall=m.nav.walkClear24.bind(m.nav);
    m.nav.walkClear24=(x,z)=>x<1.25&&wall(x,z);
    assert(cast(1,{x:6,z:0}));m.nav.walkClear24=wall;assert(p.x>0&&p.x<=1.25);assert.equal(behind.hp,behindHp);
    const hits=m.events.filter(u=>u.action==='eHit');assert.equal(hits.length,7);assert(Math.abs((p.maxHp-p.hp)-(p.maxHp-before)*.95**7)<.001);
    assert(!cast(1,{x:8,z:0}));step(.35);assert(cast(1,{x:9,z:0}));step(.35);assert(cast(1,{x:11,z:0}));assert(p.mp>=mana-55&&p.mp<mana-48);assert.equal(p.skillCd[1],8);assert(!cast(1,{x:15,z:0}));
    assert.deepEqual(m.events.filter(e=>e.action==='eSlash').map(e=>e.stage),[1,2,3]);
  });
  test('E expires after one full second following recovery',()=>{
    const {p,level,cast,step}=arena();level();assert(cast(1,{x:8,z:1}));step(1.25);assert(cast(1,{x:8,z:1}));step(1.40);
    assert(p.skillCd[1]>7);assert(!cast(1,{x:12,z:0}));
  });
  test('R validates ally and range, refreshes Q on start, tracks moving ally and removes only own shields',()=>{
    const {m,p,f,e,level,cast,step}=arena();level();
    f.x=50;assert(!cast(2,f));assert(!cast(2,p));assert(!cast(2,e));f.x=15;
    p.skillCd[0]=8;const nativeShield=70;f.shield=nativeShield;
    assert(cast(2,f));assert.equal(p.skillCd[0],0);assert.equal(cast(0),false);
    const shield=p.maxHp*.2;assert.equal(p.skadiShields210[0].left,shield);assert.equal(f.skadiShields210[0].left,shield);
    const hp=f.hp;m.damage(e,f,80,false,true);assert.equal(f.hp,hp);assert.equal(f.shield,nativeShield);assert.equal(f.skadiShields210[0].left,shield-80);
    const snap=m.snapshot('A'),s=snap.units.find(v=>v.id===p.id).skadi210;assert.equal(s.targetId,f.id);assert(s.channelRemaining>0);
    const allyRow=snap.units.find(v=>v.id===f.id);assert.equal(allyRow.skadiShield210,shield-80);assert.equal(allyRow.shield,nativeShield+shield-80);
    const before={x:p.x,z:p.z};m.move(p,8,0,.1);assert.deepEqual({x:p.x,z:p.z},before);
    f.x=24;f.z=3;step(2.05);assert(Math.hypot(p.x-f.x,p.z-f.z)<.1);assert(!p.skadiShields210.length&&!f.skadiShields210.length);assert.equal(f.shield,nativeShield);assert(m.events.some(ev=>ev.action==='rEnd'));
  });
  test('R interruption, dead target, self death and respawn reduction',()=>{
    for(const why of ['control','target','caster']){const {m,p,f,e,level,cast,step}=arena();level();assert(cast(2,f));
      if(why==='control')m.control23(p,'stun',1);else m.damage(e,why==='target'?f:p,1e7,false,true);
      if(why==='caster'){assert(!p.alive);assert.equal(p.respawn,Math.ceil(12+p.level*1.2)*.8);}
      step(.05);assert(!p.skadiShields210.length&&!f.skadiShields210.length);assert(m.events.some(ev=>ev.action==='rCancel'));assert.equal(p.skillCd[0],0);
    }
  });
  test('enemy snapshots conceal unknown R endpoint, spectators see it, AI can E',()=>{
    const {m,p,f,e,level,cast}=arena();level();f.x=34;e.x=-1;m.players.at(-1).x=-1;assert(cast(2,f));
    const snap=m.snapshot('E');assert(snap.units.some(v=>v.id===p.id));assert(!snap.units.some(u=>u.id===f.id));assert(!snap.events.some(ev=>ev.action==='rStart'));assert(!snap.units.find(v=>v.id===p.id).skadi210.targetId);
    assert(m.snapshot(null).events.some(ev=>ev.action==='rStart'));const ai=arena();ai.level();ai.e.x=2;ai.p.bot=true;ai.m.ai(ai.p,.1);assert(ai.m.events.some(ev=>ev.action==='eSlash'));
  });
  report.cores[id]={sha256:hash(source),checks};
}
console.log(JSON.stringify(report,null,2));
