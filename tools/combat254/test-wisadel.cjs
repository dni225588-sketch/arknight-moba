'use strict';
// node tools/combat254/test-wisadel.cjs GAME [OUT.json]
// Only the known PERF253-b4 baseline is patched in memory. All other game
// directories must contain both deployed patches already.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs'),patch=require('./wisadel.cjs');
const game=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(game,f),'utf8');
const name=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1],rt=read(name),pos=browserCoreRange(rt);
const cores={server:read('lan-core.cjs'),offline:rt.slice(pos.bodyStart,pos.bodyEnd)};
const cfg=JSON.parse(read('lan-config.json')),runtimeSHA256=W.sha(rt);
const baseline=runtimeSHA256==='7507cac27c49f2f50a9c9ee09499bbe2bd86137d69fdae8c9737db5dc268d3f3';
if(baseline)assert.equal(W.sha(cores.server),'47f7fa8ba07f5f66d86eb91498e04c8fa5f3c52caee406ca4483beece56fb7bd');
const result={task:'COMBAT254-03',runtimeSHA256,harnessSHA256:W.fileHash(__filename),baselinePatchedInMemory:baseline,checks:{}};
function engine(body){
  const mod={exports:{}};
  return new Function('module','exports','require',body+';return module.exports;')(mod,mod.exports,require);
}
function fixture(C,map=cfg.map.id,team='A',kind='outer'){
  const m=new C.Match({...cfg,...cfg.maps17[map]},[{id:'p',hero:'wisdel',team,bot:false},{id:'q',hero:'chen',team:team==='A'?'E':'A',bot:false}],{fillAI:false});
  m.t=20;m.wave=1e9;m.ai=()=>{};m.init23=true;
  const p=m.players.find(u=>u.id==='p'),towers=m.units.filter(u=>u.kind==='tower'&&u.team!==team),dir=team==='A'?-1:1;
  const u=kind==='base'?m.units.find(v=>v.kind==='base'&&v.team!==team):kind==='inner'?towers[4]:towers[5]||towers[0];
  for(const t of towers)t.cd=100;
  Object.assign(p,{x:u.x+dir*9,z:u.z+dir*9,level:18,skillLv:[1,1,1]});
  m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
  const order=(mobile=false)=>m.intent(p.id,{type:'attack',p:{x:u.x,z:u.z},...(mobile?{}:{autoAttack199:true,target199:u.id,hardLock200:true})});
  const step=n=>{for(let i=0;i<n;i++)m.tick(.025);};
  const launches=()=>m.events.filter(e=>e.type==='ew195'&&e.action==='launch'&&e.target===u.id);
  return {m,p,u,order,step,launches,towers};
}
function check(C,old){
  const rows=[];
  for(const id of Object.keys(cfg.maps17))for(const team of ['A','E']){
    const {m,p,u,order,step,launches}=fixture(C,id,team);
    assert(m.nav.walkClear24(p.x,p.z)&&m.visible(team,u));
    const direct=m.clearLine23(p,u),duel=m.map.teamSize===1,expected=!old||duel;
    assert.equal(direct,duel);
    assert.equal(m.ewLegalTarget195(p,u),expected);
    assert(order(team==='E'));
    step(24);
    assert.equal(launches().length,expected?1:0);
    assert.equal(u.hp<u.maxHp,expected);
    if(!expected)assert.equal(p.attack188.reason,'invalid-target');
    if(team==='A')assert.equal(p.autoAttackChase200.target,u.id);
    rows.push({map:id,team,target:u.id,direct,damage:u.maxHp-u.hp,phase:p.attack188.phase});
  }
  if(old)return rows;
  let checked=0;
  for(const id of Object.keys(cfg.maps17))for(const team of ['A','E']){
    const {m,p,towers}=fixture(C,id,team);
    for(const u of towers){
      let allowed=0;
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8;
        Object.assign(p,{x:u.x+Math.cos(a)*7,z:u.z+Math.sin(a)*7});
        if(m.nav.walkClear24(p.x,p.z)&&m.ewLegalTarget195(p,u))allowed++;
      }
      assert(allowed>0,'No valid approach to '+id+' '+u.id);
      assert.equal(m.baseFootprint193(u),null);
      checked++;
    }
  }
  for(const kind of ['inner','base']){
    const {u,order,step,launches}=fixture(C,undefined,'A',kind);
    assert(order());step(24);assert.equal(launches().length,1);assert.equal(u.hp,u.maxHp,kind+' protection');
  }
  {
    const {m,p,u,order,step,towers}=fixture(C,undefined,'A','base');
    for(const t of towers){t.alive=false;t.hp=0;}
    assert(m.ewLegalTarget195(p,u));assert(order());step(24);assert(u.hp<u.maxHp);
  }
  for(const mode of ['E','R']){
    const {m,p,u,order,step,launches}=fixture(C);
    if(mode==='R')m.ewState195(p).reserveQuarters=4;
    assert(m.intent(p.id,{type:'skill',i:mode==='E'?1:2,p:{x:u.x,z:u.z}}));
    assert(order());step(24);
    assert.equal(launches().length,mode==='E'?3:1);assert(u.hp<u.maxHp);
  }
  for(const during of [false,true]){
    const {m,p,u,order,step,launches}=fixture(C);
    const addWall=()=>{
      const near=m.nav.near,wall={x:u.x-3,z:u.z-3,r:.8,sourceWall28:'other-wall'};
      m.nav.near=function(x,z){return [...near.call(this,x,z),wall];};
    };
    if(!during){addWall();assert(!m.ewLegalTarget195(p,u));}
    assert(order());
    if(during){while(!launches().length&&m.t<20.5)step(1);assert(launches().length);addWall();}
    step(20);assert.equal(u.hp,u.maxHp);
  }
  {
    const {m,p,u,step}=fixture(C);
    assert(!m.ewLegalTarget195(p,{...u,team:p.team}));
    assert(!m.ewLegalTarget195(p,{...u,alive:false}));
    assert(!m.ewLegalTarget195(p,{...u,kind:'hero'}));
    const pt={x:p.x+4,z:p.z+4};assert(m.intent(p.id,{type:'skill',i:0,p:pt}));
    step(30);assert.equal(u.hp,u.maxHp);assert(m.ewShadows195(p).length);
    p.x-=50;assert(!m.ewLegalTarget195(p,u));
  }
  return {rows,checked,protected:true,base:true,wallBlockedBeforeAndDuringFlight:true,empowered:true,shadowAndInvalidTargets:true};
}
for(const [label,body] of Object.entries(cores)){
  const before=baseline?check(engine(body),true):null,actual=baseline?patch.core(body):body;
  assert(actual.includes('/* COMBAT254_WISADEL_HULL */'));
  result.checks[label]={before,after:check(engine(actual),false)};
}
assert.deepEqual(result.checks.server,result.checks.offline);
result.passed=true;
if(process.argv[3]){fs.mkdirSync(path.dirname(process.argv[3]),{recursive:true});fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n',{flag:'wx'});}
console.log(JSON.stringify({...result,checks:result.checks.server}));
