'use strict';
// node tools/combat255/test-texas.cjs [gameDir]
// The COMBAT254-b4 input permits an in-memory rehearsal. Other directories must already be patched.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {browserCoreRange}=require('../add-theresis.cjs'),{sha}=require('../workflow.cjs');
const patch=require('./texas.cjs');
const base=path.resolve(__dirname,'../../.local/combat254/b4/game');
const game=process.argv[2]?path.resolve(process.argv[2]):base;
const report={task:'COMBAT255-01',passed:false,inMemory:base===game};
const before=[[60,65,70,75,85],[70,75,80,85,95],[150,175,210]];
const after=[[75,100,125,150,175],[85,105,125,145,165],[175,225,275]];
function load(dir) {
  const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
  const runtime=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]);
  const {bodyStart,bodyEnd}=browserCoreRange(runtime), config=read('lan-config.json');
  const offline=runtime.slice(bodyStart,bodyEnd), server=read('lan-core.cjs');
  return {server,offline,runtime,cfg:JSON.parse(config),hashes:{runtimeSHA256:sha(runtime),configSHA256:sha(config),
    coreSHA256:sha(server),embeddedCoreSHA256:sha(offline)}};
}
function checkText(data,values) {
  const marker='var TEXAS193_ASSETS=',i=data.runtime.indexOf(marker);assert(i!==-1);
  const hero=JSON.parse(data.runtime.slice(i+marker.length,data.runtime.indexOf(';',i))).hero;
  const server=data.cfg.heroes.texas2;
  assert.deepEqual(hero.desc,server.desc);
  assert.deepEqual(hero.skills.map(s=>s.desc),server.skills.map(s=>s.desc));
  for (const [i,v] of values.entries()) {
    const skill=hero.skills[i];
    const prefix=values===after?skill.label+' · '+skill.name+'：':'';
    assert.equal(prefix+skill.desc,hero.desc[i+1]);
    assert(hero.skills[i].desc.includes(v.join('/')));
  }
  if(values===after) {
    assert.equal(hero.desc[0],'天赋：'+hero.talents[0].desc);
    assert(hero.desc[3].includes('合计上限600（含技艺强度加成，减伤前计算，不含落地伤害）'));
    const hook=data.runtime.match(/const skillBase=skillCdBase;skillCdBase=function\(i\)\{[^\n]+?\};/);
    assert(hook);
    const cd=new Function('hero','skills','skillLv','skillCdBase',hook[0]+'return skillCdBase;');
    for(let lv=1;lv<=5;lv++) {
      const ranks=[lv,lv,Math.min(lv,3)];
      const get=cd(hero,hero.skills,ranks,()=>-1);
      assert.deepEqual([0,1,2].map(get),[5,12,[60,50,45][ranks[2]-1]]);
      for (const other of Object.values(data.cfg.heroes)) if(other.key!=='texas2') {
        const otherCd=cd(other,other.skills,ranks,i=>100+i);
        assert.deepEqual([0,1,2].map(otherCd),[100,101,102]);
      }
    }
  }
}
function suite(code,cfg,bases) {
  const mod={exports:{}};
  new Function('module','exports','require',code)(mod,mod.exports,require);
  const {Match,Navigator}=mod.exports;
  function make() {
    const m=new Match(cfg,[{hero:'texas2',id:'pa',name:'A',team:'A'},{hero:'chen',id:'pe',team:'E',name:'E'}],{fillAI:false});
    m.wave=999;m.t=23;m.nav=new Navigator([],84);m.units=m.players.slice();
    const [p,u]=m.players;
    for (const [i,v] of m.players.entries()) {
      Object.assign(v,{x:i*8.5,z:0,level:18,skillLv:[5,5,3],passiveLv:5,points:0});
      m.stats(v);v.hp=v.maxHp;v.mp=v.maxMp;
    }
    const cast=(i,q=u)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z}});
    const tick=n=>{for(let k=0;k<n;k++)m.tick(.05);};
    const phases=name=>m.events.filter(e=>e.type==='texas193'&&e.phase===name);
    return {p,u,m,cast,tick,phases};
  }
  const rules=make().m.texasRules193();
  assert.deepEqual([rules.q.base,rules.e.base,rules.r.base],bases);
  const damage={};
  for (const equipped of [false,true]) {
    const results=[];
    for (const [i,v] of bases.entries()) {
      const row=[];
      for (const [j,baseValue] of v.entries()) {
        const {p,u,m,cast,tick,phases}=make();
        if(equipped) {p.items=cfg.heroes.texas2.recommendedBuild149m.slice();m.stats(p);}
        assert.equal(p.ap,equipped?643.5:0);
        p.skillLv[i]=j+1;
        const hp=u.hp,mp=p.mp,resist=m.equipmentResist160(p,u,true);
        const dealt=n=>Math.round(n*100/(100+resist));
        const expected=[dealt(baseValue+(i===0?.30*p.ad:0)+[.60,.75,.80][i]*p.ap)];
        assert(cast(i));assert.equal(mp-p.mp,[40,60,100][i]);assert.equal(p.texas193.stacks,1);
        if(!equipped)assert.equal(p.skillCd[i],i===2?[60,50,45][j]:[5,12][i]);
        if(i===0) {
          assert(m.intent(p.id,{type:'move',x:0,z:1}));tick(4);assert.equal(u.hp,hp);tick(1);
          assert.equal(phases('qDash').length,1);assert.equal(p.z,5);assert.equal(u.silence23,1);
        } else if(i===1) {
          assert.equal(p.x,10.3);assert.equal(u.texasMr193[p.id].pct,.15);
          assert.equal(u.texasMr193[p.id].until,m.t+1.5);
        } else {
          assert.equal(u.stun,1.5);tick(101);
          assert.equal(phases('rRainTick').length,5);assert.equal(phases('rEnd').length,1);
          let remaining=600;
          for(let k=0;k<5;k++) {
            const amount=Math.min(remaining,[30,50,70][j]+.10*p.ap);
            if(amount>0)expected.push(dealt(amount));
            remaining-=amount;
          }
        }
        const packets=m.events.filter(e=>e.type==='hit'&&e.from===p.id&&e.to===u.id).map(e=>e.n);
        assert.deepEqual(packets,expected);
        assert.equal(hp-u.hp,packets.reduce((a,b)=>a+b));
        if(row.length)assert(row.at(-1)<hp-u.hp);
        row.push(hp-u.hp);
      }
      results.push(row);
    }
    damage[equipped?'recommendedBuild':'noItems']=results;
  }
  const passive={};
  for(const level of [1,6,7,12,13,18]) {
    const {p,u,m,cast,tick,phases}=make();u.x=4;p.level=level;m.stats(p);p.mp=p.maxMp;
    assert(cast(0));tick(5);assert(!u.silence23);
    p.cd=0;assert(m.attack(p,u));tick(16);
    assert.equal(phases('passiveHit').length,1);assert.equal(p.texas193.stacks,0);
    const raw=phases('passiveHit')[0].damage;
    assert.equal(raw,[55,65,75][level>=13?2:level>=7?1:0]+.3*p.ad);
    passive[level]=raw;
  }
  {
    const {p,u,m,cast,phases}=make();u.hp=1;
    assert(cast(1));assert(!u.alive);assert(p.texas193.eRecastAvailable);
    const target=m.add({kind:'minion',team:'E',id:'next',x:p.x+4,z:0,hp:500,maxHp:500,alive:true,armor:10,mr:10});
    p.mp=0;assert(cast(1,target));assert.equal(p.mp,0);assert(!p.texas193.eRecastAvailable);
    assert.equal(p.texas193.stacks,2);assert.equal(phases('eReset').length,1);assert(!cast(1,target));
  }
  let rejected=0;
  function reject(f,i,q=f.u) {
    const {p,u,cast,tick}=f, prior=[p.mp,p.x,p.z,...p.skillCd,p.texas193.stacks,u.hp];
    assert(!cast(i,q));assert.deepEqual([p.mp,p.x,p.z,...p.skillCd,p.texas193.stacks,u.hp],prior);
    tick(6);assert.equal(u.hp,prior.at(-1));rejected++;
  }
  for(const i of [-1,3,0.5,'0',null])reject(make(),i);
  for(const i of [0,1,2]) for(const reason of ['cooldown','mana','locked','silenced']) {
    const f=make();
    if(reason==='cooldown')f.p.skillCd[i]=1;
    if(reason==='mana')f.p.mp=0;
    if(reason==='locked')f.p.skillLv[i]=0;
    if(reason==='silenced')f.p.silence23=1;
    reject(f,i);
  }
  for(const x of [NaN,Infinity,0])reject(make(),2,{x,z:0});
  const far=make();far.u.x=25;reject(far,1);
  return {damage,passive,rejected,freeRecast:true};
}
function check(data,bases) {
  checkText(data,bases);
  const server=suite(data.server,data.cfg,bases),offline=suite(data.offline,data.cfg,bases);
  assert.deepEqual(server,offline);
  return {server,offline};
}
try {
  const old=load(base);
  assert.equal(old.hashes.runtimeSHA256,'4c27500df1483416e0be439e6a78314ecca7d36e8e584c8b2057805c3317a130');
  assert.equal(old.hashes.coreSHA256,'e7f9cf94cb39cbd54eb2ef3b0d7af8be5a5afcfb25cbf252f6bbd12979f12679');
  assert.equal(old.hashes.configSHA256,'2ec283afa5d62697763407d182f91f4bfb48fbc976c753731c18215410183cf8');
  const current=load(game);
  Object.assign(report,current.hashes);
  if(report.inMemory) {
    current.server=patch.core(current.server);current.offline=patch.core(current.offline);
    current.cfg=patch.config(current.cfg);current.runtime=patch.client(current.runtime);
  }
  report.baseline={...old.hashes,...check(old,before)};
  Object.assign(report,check(current,after));
  for(const key of ['noItems','recommendedBuild'])for(const [i,row] of report.server.damage[key].entries())
    for(const [j,n] of row.entries())assert(n>report.baseline.server.damage[key][i][j]);
  assert.deepEqual(report.server.passive,report.baseline.server.passive);
  report.passed=true;
}catch(e){report.failure=e.stack;process.exitCode=1;}
console.log(JSON.stringify(report,null,2));
