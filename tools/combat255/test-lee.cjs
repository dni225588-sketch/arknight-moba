'use strict';
// node tools/combat255/test-lee.cjs [gameDir]. With no candidate, exercise the patch in memory.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const release=require('../../docs/releases/COMBAT254-b4-source.json');
const root=path.resolve(__dirname,'../..'),base=path.resolve(root,release.game);
const target=path.resolve(process.argv[2]||base),inMemory=target===base;
const range=n=>Array.from({length:n},(_,i)=>i+1);
function load(dir,patch) {
  const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
  const names=Object.keys(JSON.parse(read('assets-manifest.json'))).filter(f=>f.endsWith('.js')&&read('assets/'+f).includes('const TRIO209_SPECS='));
  assert.equal(names.length,1);
  let runtime=read('assets/'+names[0]),server=read('lan-core.cjs'),cfg=JSON.parse(read('lan-config.json'));
  if(dir===base) {
    assert.equal(W.sha(runtime),release.runtimeSHA256);
    assert.equal(W.sha(server),release.coreSHA256);
    assert.equal(W.sha(read('lan-config.json')),release.configSHA256);
  }
  const pos=browserCoreRange(runtime);
  let offline=runtime.slice(pos.bodyStart,pos.bodyEnd);
  if(patch){
    cfg=patch.config(cfg);server=patch.core(server);offline=patch.core(offline);
    runtime=patch.client(runtime.slice(0,pos.bodyStart)+offline+runtime.slice(pos.bodyEnd));
  }
  const spec=JSON.parse(runtime.match(/const TRIO209_SPECS=(\{[^\r\n]+\});/)[1]).lee;
  assert.deepEqual(spec,cfg.heroes.lee);
  return {runtime,runtimeSHA256:W.sha(runtime),server,offline,cfg,spec};
}
function evaluate(src,cfg,updated){
  const mod={exports:{}};
  new Function('module','require',src)(mod,require);
  const C=mod.exports;
  function scene(rank=1,level=18){
    const m=new C.Match(structuredClone(cfg),[
      {id:'L',hero:'lee',team:'A'},{id:'U',hero:'eyja',team:'E'},{id:'F',hero:'chen',team:'A'}
    ],{fillAI:false});
    const [p,u,f]=['L','U','F'].map(id=>m.players.find(h=>h.id===id));
    m.t=60;m.wave=9999;m.nav=new C.Navigator([],84);m.units=m.players.slice();m.ai=()=>{};
    const attack=m.attack.bind(m);m.attack=()=>false;
    for(const [idx,o] of [p,u,f].entries()){
      Object.assign(o,{x:[0,4,-5][idx],z:0,skillLv:[rank,rank,Math.min(rank,3)],skillCd:[0,0,0],
        level,items:[],buffs:{},input:{x:0,z:0},target:null});
      m.stats(o);o.hp=o.maxHp;o.mp=o.maxMp;
    }
    const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
    const cast=(i,q)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z}});
    const hits=[],damage=m.damage.bind(m);
    m.damage=(a,b,n,...args)=>{
      const before=b.hp,result=damage(a,b,n,...args);
      if(a===p&&b===u)hits.push({raw:+n.toFixed(4),loss:before-b.hp,slot:args[2]??null});
      return result;
    };
    return {m,p,u,f,tick,cast,attack,hits};
  }
  const growth=range(18).map(lv=>{
    const {m,p,u}=scene(1,lv),hp=(updated?1100:640)+(lv-1)*(updated?90:100),ad=(updated?76:72)+(lv-1)*3.8;
    assert.equal(p.maxHp,hp);assert.equal(p.hp,hp);assert.equal(p.ad,ad);
    const speed=p.as;
    m.damage(u,p,20,false);
    assert(Math.abs(p.ad-ad*(1.1+.1*(lv-1)/17))<1e-6);
    assert(Math.abs(p.as-speed*(1.15+.15*(lv-1)/17))<1e-6);
    return {lv,hp,ad,combatAd:+p.ad.toFixed(3)};
  });
  const ranks=range(5).map(rank=>{
    const {p,u,tick,cast,hits}=scene(rank);
    const cost=45+rank*5,raw=(updated?40:30)+30*rank;
    assert(cast(0,u));assert.equal(p.mp,p.maxMp-cost);assert.equal(p.skillCd[0],11-rank);
    assert.equal(cast(0,u),false);tick(4);assert.equal(p.trioState209.marks.length,3);
    tick(57);assert.equal(hits.length,0);tick(3);assert.equal(hits.length,3);
    assert.equal(hits[0].raw,raw);
    for(const [i,h] of hits.entries()){
      // The first mark puts Lee in combat. The others now see his passive AD bonus.
      const amount=raw+(i ? .8*growth[17].ad*.2 : 0);
      assert(Math.abs(h.raw-amount)<.0001);assert.equal(h.loss,Math.round(amount*100/(100+u.armor)));
    }
    assert.equal(u.slowPct23,.3);assert(u.slow>1.3);assert.equal(p.trioState209.marks.length,0);
    const s=scene(rank);s.u.x=3;
    assert(s.cast(0,s.u));s.tick(4);assert(s.attack(s.p,s.u));s.tick(14);
    assert(s.p.trioState209.marks.every(v=>v.amp===1));assert.equal(s.hits.length,1);
    const mana=s.p.mp;assert(s.cast(1,s.u));assert.equal(s.p.mp,mana-60);assert.equal(s.p.skillCd[1],17-rank);
    s.tick(5);assert.equal(s.hits.length,1);s.tick(2);assert.equal(s.hits.length,4);
    assert.equal(s.p.trioState209.marks.length,0);assert.equal(s.u.x,6);
    const amount=(raw+.8*growth[17].ad*.2)*1.1;
    assert(s.hits.slice(1).every(v=>Math.abs(v.raw-amount)<.0001&&v.loss===Math.round(amount*100/(100+s.u.armor))));
    return {rank,cost,raw,armor:u.armor,q:hits.reduce((n,h)=>n+h.loss,0),qAttackE:s.hits.reduce((n,h)=>n+h.loss,0)};
  });
  const r=range(3).map(rank=>{
    const {m,p,u,f,cast,tick}=scene(rank);
    assert.equal(cast(2,p),false);assert.equal(cast(2,u),false);assert.equal(cast(2,f),false);
    f.hp=f.maxHp*.7;assert.equal(cast(2,f),false);f.hp--;f.x=28.01;assert.equal(cast(2,f),false);
    f.x=8;assert(cast(2,f));const cd=p.skillCd[2];assert.equal(cd,140-20*rank);assert.equal(p.mp,p.maxMp-100);
    assert.equal(cast(1,u),false);tick(59);assert.equal(p.x,0);tick(2);assert.equal(p.x,8);assert.equal(m.baseRange149k(p),8);
    tick(121);assert.equal(m.baseRange149k(p),3.5);return cd;
  });
  for(const x of [3.5,3.51]){
    const {p,u,cast,tick,hits}=scene();u.x=5+x;assert(cast(1,{x:5,z:0}));tick(7);
    assert.equal(p.x,5);assert.equal(hits.length,0);assert.equal(u.x,5+x+(x===3.5?3:0));
  }
  {
    const {p,u,cast}=scene(5);
    for(const x of [NaN,Infinity,'3',1001])for(const i of [0,1,2])assert.equal(cast(i,{x,z:0}),false);
    for(const i of [-1,3,1.2])assert(!cast(i,u));
    assert(!cast(0,p));assert(!cast(1,{x:9.01,z:0}));p.root23=1;assert(!cast(1,u));p.root23=0;
    assert.equal(p.mp,p.maxMp);
    p.mp=69;assert(!cast(0,u));assert.equal(p.mp,69);p.mp=p.maxMp;
    for(const n of updated?[0,.5,-1,6,'5']:[0]){p.skillLv[0]=n;assert(!cast(0,u));}
    assert.equal(p.mp,p.maxMp);assert.deepEqual(p.skillCd,[0,0,0]);
  }
  return {growth,ranks,r,unmarkedE:0,invalidCastRejected:true};
}
function test(){
  const old=load(base),next=load(target,inMemory?require('./lee.cjs'):null);
  const before=evaluate(old.server,old.cfg,false),after=evaluate(next.server,next.cfg,true);
  assert.deepEqual(evaluate(old.offline,old.cfg,false),before);
  assert.deepEqual(evaluate(next.offline,next.cfg,true),after);
  assert(after.ranks.every((v,i)=>v.q>before.ranks[i].q&&v.qAttackE>before.ranks[i].qAttackE));
  const h=next.spec;
  assert.deepEqual(h.desc,[h.talents[0].desc,...h.skills.map(v=>v.desc)]);
  assert.match(h.skills[0].desc,/70\/100\/130\/160\/190/);assert.equal(h.skills[1].radius,3.5);
  const body=next.runtime.split('// LEE255_RANKS_BEGIN')[1].split('// LEE255_RANKS_END')[0];
  const hero=structuredClone(h),skillLv=[1,1,1];
  const cd=new Function('HEROES','hero','skillLv','skillCdBase',body+'\nreturn skillCdBase;')({lee:hero},hero,skillLv,()=>999);
  for(let i=0;i<5;i++){
    skillLv.fill(i+1);assert.equal(hero.skills[0].mana,after.ranks[i].cost);
    assert.equal(cd(0),10-i);assert.equal(cd(1),16-i);if(i<3)assert.equal(cd(2),after.r[i]);
  }
  hero.key='ray';assert.equal(cd(0),999);
  return {id:'COMBAT255-02',passed:true,inMemory,baselineSHA256:old.runtimeSHA256,runtimeSHA256:next.runtimeSHA256,
    coreSHA256:W.sha(next.server),embeddedSHA256:W.sha(next.offline),testSHA256:W.fileHash(__filename),bothCores:true,before,after};
}
try{console.log(JSON.stringify(test()));}catch(err){console.error(err);console.log(JSON.stringify({passed:false,error:err.message}));process.exitCode=1;}
