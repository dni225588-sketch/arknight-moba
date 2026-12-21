'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const source=require('../docs/releases/MAP-ART-001-b4-source.json');
const {browserCoreRange}=require('./add-theresis.cjs');
const {applyOperatorCore,applyOperatorNativeBodies}=require('../art-source/hex008/core.cjs');
const arg=process.argv.find(a=>a.startsWith('--game='));
const game=path.resolve(root,arg?arg.slice(7):source.game);
const read=f=>fs.readFileSync(f,'utf8'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const config=JSON.parse(read(path.join(game,'lan-config.json')));
const server=read(path.join(game,'lan-core.cjs'));
const html=read(path.join(game,'moba_single.html'));
const runtime=html.match(/data-runtime-05="assets\/([^"]+)"/)?.[1];
assert(runtime,'normal HTML runtime');
const raw=read(path.join(game,'assets',runtime));
const {bodyStart,bodyEnd}=browserCoreRange(raw);
const offline=raw.slice(bodyStart,bodyEnd);
const legacy=require('../art-source/hex007/core.cjs').installHex206.toString();
const changed=applyOperatorCore(legacy);
function loadCore(text){
  if(!arg){assert(text.includes(legacy));text=applyOperatorNativeBodies(text.replace(legacy,()=>changed));}
  else {
    const expected = config.version === '2.0.7'
      ? require('../art-source/hex009/rules.cjs').applyRelicRules(changed)
      : changed;
    assert(text.includes(expected),'candidate contains exact domain-scoped installer');
  }
  const mod=new Module(path.join(game,'_passive_scope_check.cjs'));mod.filename=mod.id;mod.paths=Module._nodeModulePaths(game);
  mod._compile(text,mod.filename);return mod.exports.Match;
}
const rows=[];
function run(engine,M){
  const cfg={...config,solids:[],map:{...config.map,camps:[],crabs:[],towersA:[],towersE:[]}};
  function make(hero='typhon',mode='hex'){
    const m=new M(cfg,[{id:'a',team:'A',hero},{id:'h',team:'A',hero:'saria'},{id:'b',team:'E',hero:'zuole'},{id:'e',team:'E',hero:'exusiai'}],{fillAI:false,mode});
    m.hexInit206({mode});m.t=30;
    for(const [i,p] of m.players.entries()){p.bot=false;p.connected=true;p.x=i%2*2;p.z=i<2?0:3;p.hp=p.maxHp;p.mp=p.maxMp;}
    return m;
  }
  function test(name,fn){try{rows.push({engine,name,ok:true,detail:fn()});}catch(error){rows.push({engine,name,ok:false,error:error.stack});}}
  function go(m,n){for(let i=0;i<n;i++)m.tick(.05);}
  const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
  const stat=u=>[u.maxHp,u.ad,u.armor,u.mr,u.as,u.speed];
  const byId=id=>require('../art-source/hex007/live-cards.json').cards.find(c=>c.id===id);
  function add(m,id,kind,team){return m.add({id,team,kind,x:0,z:1,maxHp:600,hp:300,ad:35,armor:20,mr:12,as:.9,range:13,speed:0,cd:100,atkCd:1,items:[],buffs:{},noBounty149f:true});}
  test('roster identity rejects minion, structure, summon, neutral and hero-shaped training/proxy objects',()=>{
    const m=make(),[a]=m.players,targets=['minion','camp','tower','summon','hero'].map((k,i)=>add(m,'fixture'+i,k,'E'));
    for(const u of targets){
      assert(!m.hexOperator208(u));assert(!m.hexEligible206(u,byId('UC08')));assert.equal(m.hexOffer206(u),null);assert(!m.hexGrant206(u,'UC08'));
    }
    assert(!m.hexOperator208({...a}));assert(m.hexOperator208(a));
    return targets.map(u=>u.kind);
  });
  test('global maxHP, attack and regen changes apply to operators only including isolated friendly soldiers and a neutral',()=>{
    const m=make(),[a,h,b]=m.players;
    const targets=[add(m,'soldier','minion','A'),add(m,'red','minion','E'),add(m,'wild','camp','N'),add(m,'building','tower','E')];
    const prior=targets.map(u=>[u.maxHp,u.ad,u.hp]);const ad=a.ad,enemyHp=b.maxHp;
    m.hexGrant206(a,'UC02');m.hexGrant206(a,'UC03');m.hexGrant206(a,'UC08');
    close(b.maxHp,enemyHp*.8);close(a.ad,ad*1.35);
    h.hp=h.maxHp*.4;const injured=h.hp;go(m,12);assert(h.hp>injured);
    for(const [i,u] of targets.entries()){assert.deepEqual([u.maxHp,u.ad,u.hp],prior[i],u.id);}
    return {operatorHp:b.maxHp,operatorAttack:a.ad,nonOperators:prior};
  });
  test('ordinary income, vision contracts/sections, survivor growth and XP from farming still work',()=>{
    const m=make(),[a]=m.players;
    for(const id of ['A01','A05','UC04','UC07'])m.hexGrant206(a,id);
    const g=a.gold, xp=a.xp, hp=a.maxHp;
    for(let i=0;i<6;i++){const u=add(m,'farm'+i,'minion','E');u.noBounty149f=false;u.hp=1;m.damage(a,u,99,false,true);}
    assert.equal(a.hex206.stacks.A01,1);assert.equal(a.hex206.stacks.UC04,6);assert(a.maxHp>hp);assert(a.gold>g);
    assert(m.units.some(u=>u.hexSection206&&u.owner===a.id));assert(a.xp>xp||a.level>1);
    return {contracts:a.hex206.stacks.A01,growth:a.hex206.stacks.UC04,level:a.level,goldEarned:a.gold-g};
  });
  test('reflected damage can hit opposing operators but never an attacking native summon',()=>{
    const m=make(),[a,,b]=m.players;
    m.hexGrant206(a,'UP01-IV');a.hp=a.maxHp*.5;
    const pet=add(m,'native-pet','summon','E');pet.owner=b.id;
    const petHp=pet.hp,heroHp=b.hp;m.damage(pet,a,100,false,true);assert.equal(pet.hp,petHp);
    m.damage(b,a,100,false,true);assert(b.hp<heroHp);
    return {petLoss:petHp-pet.hp,enemyLoss:heroHp-b.hp};
  });
  test('sand and generated sections strike only actual operators',()=>{
    const m=make(),[a,,b,e]=m.players;
    m.hexGrant206(a,'A05');for(let k=0;k<4;k++){const u=add(m,'last'+k,'minion','E');u.hp=1;m.damage(a,u,99,false,true);}
    const shadow=m.units.find(u=>u.hexSection206);assert(shadow);b.x=45;b.z=45;e.x=45;e.z=50;
    const mob=add(m,'nonhero','minion','E');mob.x=shadow.x;mob.z=shadow.z;mob.stun=30;
    m.hex206.zones.push({owner:a.id,x:mob.x,z:mob.z,r:3,end:m.t+8,kind:'sand'});const hp=mob.hp;
    go(m,26);assert.equal(mob.hp,hp);assert(!mob.hexSand206);
    b.x=shadow.x;b.z=shadow.z;go(m,23);
    assert(b.hexSand206);assert(m.events.some(x=>x.kind==='sectionAttack'&&x.to===b.id));
    return{mobHealth:mob.hp,enemySand:!!b.hexSand206};
  });
  test('real M3 basic shields its operator owner only; gear inheritance survives independent of hex stats',()=>{
    function sample(grant){
      const m=make('kaltsit'),[p,,b]=m.players;go(m,1);
      const pet=m.kaltsitPet201(p),base=stat(pet);
      p.items.push('arena_1038','arena_1042');m.stats(p);m.stats(pet);const geared=stat(pet);
      assert(geared[1]>base[1]&&geared[4]>base[4],'native gear changes pet stats');
      if(grant){p.gold=550;m.hexGrant206(p,'UC05');m.hexGrant206(b,'UC02');m.hexGrant206(p,'C04');}
      p.hp=p.maxHp;go(m,2);m.stats(pet);const withCards=stat(pet);
      b.x=pet.x+.2;b.z=pet.z;
      assert(m.intent(p.id,{type:'attack',target:b.id,kaltsitPetOrder201:true}));
      go(m,28);
      const hits=m.events.filter(e=>e.type==='hit'&&e.from===pet.id&&e.to===b.id).length;assert(hits>0);
      const shields=m.events.filter(e=>e.kind==='shield'&&e.cardId==='C04').map(e=>e.to);
      if(grant){assert.deepEqual(shields,[p.id]);assert(p.shield>0);assert.equal(pet.shield||0,0);}
      return{base,geared,withCards,hits,shields};
    }
    const control=sample(false),withCards=sample(true);assert.deepEqual(control.geared,withCards.geared);assert.deepEqual(control.withCards,withCards.withCards);
    return withCards;
  });
  test('spawned native Wisdel shadow uses only native gear and grants its owner C04 on a normal shadow hit',()=>{
    function sample(grant){
      const m=make('wisdel'),[p,,b]=m.players;
      p.skillLv=[1,0,0];p.items.push('arena_1038','arena_1042');m.stats(p);
      if(grant){p.gold=550;m.hexGrant206(p,'UC03');m.hexGrant206(p,'UC05');m.hexGrant206(b,'UC02');m.hexGrant206(p,'C04');}
      go(m,1);p.mp=p.maxMp;assert(m.intent(p.id,{type:'skill',i:0,p:{x:p.x,z:p.z}}));
      const u=m.ewShadows195(p)[0];assert(u);const starting=stat(u);go(m,32);const settled=stat(u);
      const hits=m.events.filter(e=>e.type==='hit'&&e.from===u.id&&e.to===b.id);assert(hits.length>0);
      if(grant){assert(m.events.some(e=>e.cardId==='C04'&&e.to===p.id));assert.equal(u.shield||0,0);}
      return{starting,settled,hit:hits[0].n};
    }
    const normal=sample(false),hex=sample(true);assert.deepEqual(normal,hex);
    return hex;
  });
  test('a native original basic hit still hurts a minion and cannot mark it with freeze',()=>{
    const m=make(),[a]=m.players,neutral=add(m,'creep','minion','E');
    m.hexGrant206(a,'A02');m.hexGrant206(a,'A03');m.hexGrant206(a,'A04');
    const old=neutral.hp;a.oldBasic154={primary:neutral};
    try{m.damage(a,neutral,1,false,true);}finally{a.oldBasic154=null;}
    assert(!neutral.hex206?.stacks?.A02);assert(!a.hex206.frost);assert.equal(neutral.hp,old-1);
    return {nativeHit:old-neutral.hp};
  });
  test('full contract does not grant section HP or extend allied sections; operator bonus and damage remain',()=>{
    const m=make(),[a,h]=m.players;
    m.hexGrant206(a,'A05');m.hexGrant206(h,'A05');
    function group(player,tag){
      for(let i=0;i<4;i++){
        const u=add(m,'section-farm-'+tag+i,'minion','E');u.hp=1;m.damage(player,u,99,false,true);
      }
      return m.units.filter(x=>x.owner===player.id&&x.hexSection206).at(-1);
    }
    const original=group(h,'ally');assert(original);const expiry=original.hexSection206.end;
    a.hex206.stacks.A05=12;const upgraded=group(a,'holder');assert(upgraded.hexSection206.up);
    close(upgraded.maxHp,60+8*a.level);close(original.hexSection206.end,expiry);
    assert(upgraded.hexSection206.damage>10+1.5*a.level);
    return{max:upgraded.maxHp,damage:upgraded.hexSection206.damage,extend:original.hexSection206.end-expiry};
  });
  test('only the final increased operator HP ceiling limits health while resting, taking damage or dying',()=>{
    const measured=[];
    for(const ids of [['UP01-I'],['UP01-II'],['UP01-III'],['UP01-IV'],['UP02-V'],['UC04'],['UP01-II','UP02-V','UC04']]){
      const m=make(),[p,h,b]=m.players;h.x=40;const initial=p.maxHp;
      for(const id of ids)m.hexGrant206(p,id);
      if(ids.includes('UC04')){
        const prey=add(m,'hp-farm','minion','E');prey.hp=1;m.damage(p,prey,5,false,true);
      }
      assert(p.maxHp>initial);
      for(const fraction of [1,.5]){
        p.hp=p.maxHp*fraction;const before=p.hp;
        go(m,3);close(p.hp,before);
        m.damage(b,p,1,false,true);close(p.hp,before-1);
      }
      m.damage(b,p,1e8,false,true);assert(!p.alive);m.stats(p);go(m,2);assert(!p.alive);assert(p.hp<=0);
      measured.push({cards:ids,maxHp:p.maxHp});
    }
    return measured;
  });
  test('solo in/out preserves current HP ratio; normal mode and a hex match without cards retain native HP',()=>{
    const m=make(),[p,h]=m.players;m.hexGrant206(p,'UP02-V');p.hp=p.maxHp*.5;
    h.x=42;go(m,3);close(p.hp/p.maxHp,.5);
    h.x=1;go(m,4);close(p.hp/p.maxHp,.5);
    function plain(mode){const n=make('typhon',mode),[actor,,b]=n.players;
      go(n,2);n.damage(b,actor,25,false,true);go(n,2);return [actor.hp,actor.maxHp];}
    assert.deepEqual(plain('hex'),plain('normal'));
    return{fraction:p.hp/p.maxHp,plain:plain('normal')};
  });
}
run('server',loadCore(server));run('offline-embedded',loadCore(offline));
const actual=!!arg;
const report={scope:'HEX-008 operator-only passive effects',actualCandidate:actual,game:path.relative(root,game),hashes:{server:hash(server),runtime:hash(raw),embedded:hash(offline)},rows};
const out=process.argv.find(a=>a.startsWith('--report-dir='))?.slice(13)||'reports/hex008';
const file=path.join(root,out,'passives-'+(actual?'candidate':'source')+'.json');
fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
const errors=rows.filter(r=>!r.ok);
console.log(JSON.stringify({actual,passed:rows.length-errors.length,total:rows.length,errors:errors.map(v=>[v.engine,v.name,v.error.split('\n').slice(0,3)])},null,2));
if(errors.length)process.exitCode=1;
