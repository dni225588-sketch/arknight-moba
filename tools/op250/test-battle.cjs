'use strict';
// OP250-01. Fixed fixtures use the real candidate room core and the full offline core separately.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {browserCoreRange}=require('../add-theresis.cjs'),W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');
process.chdir(root);
const arg=process.argv[2]||'--local';
const tag=path.basename(arg,'.json'),read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const local=tag==='--local';
assert(local||/^b[1-9]\d*$/.test(tag));
const c=!local&&json('.local/op250/'+tag+'.json');
const meta=local?json('docs/releases/2.4.9-source.json'):W.context(root,c).meta;
const source=p=>read(path.join(meta.game,p)),cfg=JSON.parse(source('lan-config.json'));
const rt=source('assets/'+meta.runtime),range=browserCoreRange(rt);
let server=source('lan-core.cjs'),offline=rt.slice(range.bodyStart,range.bodyEnd);
assert.equal(W.sha(rt),meta.runtimeSHA256);assert.equal(W.sha(server),meta.coreSHA256);
assert.equal(W.sha(source('lan-config.json')),meta.configSHA256);assert.equal(W.sha(offline),meta.embeddedCoreSHA256);
if(local){const b=require('./battle.cjs');b.build(cfg);server=b.patch(server);offline=b.patch(offline);}
const names=['qiubai','hellagur','chongyue','crownslayer'];
function run(core,kind){
  const module={exports:{}};
  new Function('module','exports','require',core)(module,module.exports,require);
  const {Match,Navigator}=module.exports;
  const checks=[];
  function check(name,fn){try{const detail=fn();checks.push({name,...detail});}catch(e){console.error(kind,name);throw e;}}
  function near(x,y,e=.001){assert(Math.abs(x-y)<e,x+' expected '+y);}
  function make(h,op='chen',max=true){
    const m=new Match(cfg,[{hero:h,id:'pa',name:'A',team:'A'},{hero:op,id:'pe',team:'E',name:'E'}],{fillAI:false});
    m.wave=999;m.t=23;
    const [p,u]=m.players;
    for(const [i,v] of m.players.entries()){
      Object.assign(v,{x:-2+i*4,z:0});
      if(max)Object.assign(v,{level:18,hp:100000,skillLv:[5,5,3],passiveLv:5,points:0});
      m.stats(v);v.hp=v.maxHp;v.mp=v.maxMp;
    }
    const row=(v=p,team=v.team)=>m.snapshot(team).units.find(r=>r.id===v.id);
    const view=(v=p)=>row(v).op250;
    const cast=(i,q=u,player=p)=>m.intent(player.id,{type:'skill',i,p:{x:q.x,z:q.z,...(q.id?{target:q.id}:{})}});
    const tick=n=>{for(let k=0;k<Math.round(n/.05);k++)m.tick(.05);};
    const hit=(player=p,victim=u)=>m.events.filter(e=>e.type==='hit'&&e.from===player.id&&e.to===victim.id);
    const attack=(source=p,victim=u,seconds=.9)=>{assert(m.attack(source,victim),'basic accepted');tick(seconds);};
    return {m,p,u,row,view,cast,tick,hit,attack};
  }
  const panels=[[2856,1040,158,103.2,65.5,1.198],[2984,0,150.6,109.6,66.5,1.134],[2964,0,160,109.6,66.5,1.208],[2708,1030,154.3,95.1,63.8,1.245]];
  for(const [index,h] of names.entries()){
    check(h+' level gates, malformed commands, map and controls',()=>{
      const {p,m,u,cast,view}=make(h,'chen',false);
      assert.equal(p.points,1);assert.deepEqual(p.skillLv,[0,0,0]);
      assert(!cast(0));assert(!cast(2));assert.equal(view().extraLv,index>=2?1:0);
      assert(m.intent(p.id,{type:'learn',i:0}));assert(!m.learn(p,0));assert(!m.learn(p,3));
      const seq=[3,0,1,0,2,0,1,0,1,2,1,1,3,3,2,3,3];
      p.xp=1e6;m.levelUp(p);
      assert.equal(p.level,18);assert.equal(p.points,17);
      for(const i of seq)assert(m.learn(p,i),'learn '+i);
      assert.deepEqual(p.skillLv,[5,5,3]);assert.equal(p.passiveLv,5);assert.equal(p.points,0);
      for(const [i,key] of ['maxHp','maxMp','ad','armor','mr','as'].entries())near(p[key],panels[index][i]);
      assert.equal(view().extraLv,index>=2?5:0);
      for(const level of [1,4,5,8,9,12,13,16,17]){p.level=level;assert.equal(view().extraLv,index>=2?1+Math.floor((level-1)/4):0);}
      p.level=18;p.hp=p.maxHp;p.mp=p.maxMp;
      for(const i of [-1,9,NaN,null,3.1,'0','__proto__'])assert(!cast(i));
      assert(!m.intent(p.id,{type:'skill',i:0,p:{x:Infinity,z:3}}));
      assert(!m.intent(p.id,{type:'skill',i:0,p:{x:1,z:2,target:{}}}));
      for(const key of ['stun','suppress23','silence23']){p[key]=1;assert(!cast(0));p[key]=0;}
      assert(!m.intent(p.id,{type:'skill',i:0,p:{x:10000,z:2}}));
      if(h==='qiubai'||h==='crownslayer')assert(!cast(h==='qiubai'?1:3,{x:u.x,z:u.z,id:'wrong'}));
      if(!p.maxMp){p.items=['arena_1027'];m.stats(p);assert.equal(p.maxMp,0);assert.equal(p.mp,0);}
      const {p:low,m:match}=make(h,'chen',false);
      low.points=20;assert(!match.learn(low,2));assert(match.learn(low,1));assert(!match.learn(low,1));low.level=3;assert(match.learn(low,1));
      low.level=6;assert(match.learn(low,2));assert(!match.learn(low,2));low.level=11;assert(match.learn(low,2));low.level=16;assert(match.learn(low,2));
      return {level18:panels[index]};
    });
    check(h+' active skills use normal intent and visible snapshot',()=>{
      const events=[];
      for(const i of index>=2?[0,1,2,3]:[0,1,2]){
        const {m,p,u,cast,row,tick}=make(h);
        assert(cast(i),h+' skill '+i);
        const ev=m.snapshot('A').events.find(e=>e.op250&&e.slot===i&&e.type==='skill');
        assert(ev&&ev.hero===h);
        for(const n of ['tx','tz','ox','oz'])assert(Number.isFinite(ev[n]));
        events.push(ev.op250);
        tick(.85);assert(row(p)?.op250);assert(Number.isFinite(p.hp+u.hp+p.mp+p.x+p.z));
      }
      return {events};
    });
    check(h+' death cleanup, respawn and AI',()=>{
      const {m,p,u,tick,view,cast}=make(h);
      assert(cast([2,1,3,2][index]));tick(.55);
      m.damage(u,p,1e6,false,true,0);assert(!p.alive);assert(!cast(0));
      const s=view();assert.equal(s.activeR+s.activeE+s.power+s.count+s.slashes.length+s.marks.length,0);assert(!s.smoke&&!s.newMoon);
      p.respawn=.05;tick(.1);assert(p.alive);assert(!view().activeR);
      const t=make(h);t.p.bot=true;t.tick(1.6);
      const actions=t.m.events.filter(e=>e.op250&&e.from===t.p.id).map(e=>e.op250);
      assert(actions.length>0,'bot casts a skill');
      const hidden=make(h);hidden.p.bot=true;hidden.u.x=85;hidden.u.z=85;hidden.tick(.5);
      assert(!hidden.m.events.some(e=>e.op250));
      return {actions:[...new Set(actions)]};
    });
  }
  check('qiubai Q pierces, first root only, two petals, chain costs',()=>{
    const {m,p,u,cast,view}=make('qiubai');
    u.x=4;
    const min=m.add({id:'min',kind:'minion',team:'E',x:0,z:0,hp:2000,maxHp:2000,armor:10,mr:0,ad:0,range:1,speed:0});
    const rear=m.add({...min,id:'rear',x:8});
    const initial=p.mp;assert(cast(0));
    assert(min.root23>0&&!u.root23&&!rear.root23);assert(rear.hp<rear.maxHp);
    assert.deepEqual(view().marks.map(x=>x.id),[min.id,u.id]);assert.equal(p.mp,initial-30);
    assert(cast(1,min));assert.equal(p.skillCd[1],0);assert(cast(1));assert.equal(view().slashes.length,2);
    assert(cast(1));assert.equal(view().slashes.length,0);assert.equal(p.skillCd[1],10);assert.equal(initial-p.mp,180);
    return {spent:initial-p.mp,slashes:m.events.find(e=>e.action==='sheath').slashes.length};
  });
  check('qiubai fifth dash forces sheath despite mark, 100 armor',()=>{
    const {m,p,u,cast,view,hit}=make('qiubai','bagpipe');
    u.level=16;m.stats(u);assert.equal(u.armor,100);
    for(let i=0;i<5;i++){
      p.skillCd[0]=0;assert(cast(0));assert.equal(view().marks.length,1);
      if(i===4)u.hp=u.maxHp-1000+88;
      assert(cast(1));
      if(i<4)assert.equal(p.skillCd[1],0);
    }
    assert.equal(view().slashes.length,0);assert(p.skillCd[1]>0);
    assert.equal(m.events.find(e=>e.action==='sheath').slashes.length,5);
    assert.equal(hit().at(-1).n,229);return {sheath:hit().at(-1).n};
  });
  check('qiubai fifth attack with snow, haste ramp, final snow',()=>{
    const {p,u,m,cast,tick,attack,view}=make('qiubai');
    for(let i=0;i<4;i++)attack();
    assert.equal(view().count,4);assert.equal(p.range,10.5);
    assert(cast(2));near(p.as,1.198*1.5);assert.equal(p.range,11);
    attack();assert.equal(view().count,0);assert.equal(view().marks.length,1);assert(u.slow>0);
    tick(3.2);near(p.as,2.5);tick(6);assert.equal(view().activeR,0);near(p.as,1.198);
    assert(m.events.some(e=>e.action==='snow'));assert(view().marks.length);
  });
  check('terrain stops dash and slash, root and invalid target preserve resources',()=>{
    for(const h of ['qiubai','hellagur']){
      const {p,m,u,cast,tick}=make(h);
      m.nav=new Navigator([{x:0,z:0,r:.4}],100);
      const hp=u.hp,i=h==='qiubai'?1:0,mp=p.mp;
      p.root23=.5;assert(!cast(i));assert.equal(mp,p.mp);p.root23=0;
      assert(cast(i));tick(.55);assert(p.x<0);assert.equal(u.hp,hp);
      if(i===1)assert(p.skillCd[1]>0);
    }
  });
  check('hellagur moon block, true and arts penetration, assist charge',()=>{
    const {m,p,u,cast,view,attack}=make('hellagur');
    p.hp*=.4;m.stats(p);near(p.as,1.134*1.45);
    const before=p.hp;
    assert(cast(1));assert.equal(view().charges,1);assert(!cast(1));
    u.items=['arena_1043'];m.stats(u);attack(u,p,.4);near(p.hp,before);
    assert(view().counter>0);m.damage(u,p,60,false,false,1);near(p.hp,before);
    m.damage(u,p,60,true,false,1);assert(p.hp<before);
    const hp=p.hp;m.damage(u,p,60,false,true,1);near(hp-p.hp,60);
    const tower=m.units.find(x=>x.team==='E'&&x.kind==='tower');m.damage(tower,p,100);assert(p.hp<hp-60);
    m.damage(p,u,1e6,false,true,0);assert(!u.alive&&p.kills===1);assert.equal(view().charges,2);assert(!cast(1));
    return {attackBlocked:true,killRefund:view().charges};
  });
  check('hellagur double attack and healing window, 3-second R memory, independent cooldown',()=>{
    const {m,p,u,attack,cast,tick,hit,view}=make('hellagur');
    p.hp*=.4;m.stats(p);const before=p.hp;
    assert(cast(1));attack();assert.equal(hit().length,2);
    const healed=p.hp-before;near(healed,118.712);
    const hp=p.hp;attack();near(p.hp-hp,(65+.03*(p.maxHp-hp))*.5);
    m.heal(p,9999);near(p.as,1.134);assert(cast(2));tick(1.3);
    const count=m.events.filter(e=>e.action==='slash').length;assert.equal(count,4);assert.equal(view().charges,1);
    tick(9);assert.equal(view().charges,2);assert.equal(view().slashesReady,1);
    return {healed,count};
  });
  check('hellagur Q adds a hit without using a banked double attack',()=>{
    const {p,u,view,cast,tick}=make('hellagur');
    assert(cast(1));assert(cast(0));tick(.55);assert(p.x>u.x);assert(view().newMoon);assert.equal(view().count,1);assert(view().activeE>0);
  });

  check('chongyue lost health only, power selection, shield decays after two seconds',()=>{
    const {m,p,u,cast,tick,view}=make('chongyue');
    m.shield23(p,p,300,1);m.damage(u,p,60,false,false,0);assert.equal(view().power,0);
    m.damage(u,p,500,false,true,1);assert.equal(view().power,0);
    const hp=p.hp;m.damage(u,p,1400,false,false,0);
    near(view().power,(hp-p.hp)*.3);const power=view().power;
    assert(cast(0));near(view().power,power);assert(!view().shield);
    assert(m.intent(p.id,{type:'skill',i:4}));assert(view().empower);assert(!cast(0));assert(view().empower);
    assert(cast(1));const shield=view().shield;near(shield,p.maxHp*.054);near(power-view().power,shield);assert(!view().empower);
    tick(1.95);near(view().shield,shield);
    tick(1.05);near(view().shield,.5*shield);
    tick(1.7);assert.equal(view().shield,0);assert(view().power<power-shield);
    return {power,shield};
  });
  check('chongyue W airborne, Q partial refund, E double-hit cap and finisher',()=>{
    const {m,p,u,view,cast,tick,attack}=make('chongyue');
    assert(cast(1));assert(u.stun>0&&u.air149y?.until>m.t);
    assert(cast(0,{x:1,z:0}));near(view().chargeCd,4);assert.equal(view().charges,1);tick(.6);
    assert.equal(view().marks[0].n,2);
    assert(cast(3));for(let i=0;i<3;i++)attack();
    assert.equal(view().marks[0].n,4);
    const hp=u.hp;assert(cast(3));assert(u.hp<hp);assert(view().extraCd>0&&!view().activeE);
    assert(m.events.some(e=>e.action==='drop'));assert(m.events.some(e=>e.action==='finish'));
  });
  check('chongyue R interrupted by terrain, target stun, no reserve cost on miss',()=>{
    const {m,p,u,view,cast,tick}=make('chongyue');
    m.nav=new Navigator([{x:5,z:0,r:.5}],100);
    m.damage(u,p,150,false,false,0);assert(m.intent(p.id,{type:'skill',i:4}));
    assert(cast(0,p));assert.equal(view().charges,1);
    m.damage(u,p,50,false,false,0);assert(m.intent(p.id,{type:'skill',i:4}));
    assert(cast(2,{x:6,z:0}));m.control23(p,'stun',2);assert(!p.stun);
    tick(.7);assert(p.x<4&&u.x>2&&u.stun>0&&view().charges===2);
    assert(m.events.some(e=>e.action==='slam'&&e.wall));
    const empty=make('chongyue');empty.m.damage(empty.u,empty.p,100,false,false,0);empty.cast(4);
    const power=empty.view().power;assert(empty.cast(2,{x:-6,z:0}));empty.tick(.7);near(empty.view().power,power);
  });
  check('crownslayer visibility, 0.3s passive, armor bypass, healing, recast and enhanced charges',()=>{
    const {m,p,u,view,row,cast,tick,hit,attack}=make('crownslayer');
    u.x=8;p.hp-=450;
    assert(row(p,'E'));assert(!cast(3));assert(cast(0,p));assert(!row(p,'E'));
    near(p.as,1.245*1.3);tick(.35);assert(cast(3));
    assert(difference(p,u)<2);assert.equal(hit()[0].n,281);near(p.hp,p.maxHp-309);
    assert.equal(view().count,1);assert(!cast(1));tick(.55);
    attack();attack();assert.equal(view().count,3);
    const before=p.mp;assert(cast(0));assert(u.stun>0);assert.equal(view().count,0);
    assert.equal(p.mp,before);assert.equal(p.skillCd[0],6);assert.equal(hit().at(-1).n,181);
    return {openingDamage:hit()[0].n,recastDamage:hit().at(-1).n};
  });
  function difference(p,u){return Math.hypot(p.x-u.x,p.z-u.z);}
  check('crownslayer interrupted jump, no impact; successful jump spends one boost',()=>{
    const {m,p,u,cast,tick,view}=make('crownslayer');
    assert(cast(1,{x:8,z:0}));m.control23(p,'stun',.5);tick(.6);
    assert.equal(u.hp,u.maxHp);assert(!m.events.some(e=>e.action==='land'));
    assert(cast(0));assert.equal(p.skillCd[1],0);
    assert(cast(1));tick(.3);assert.equal(view().count,1);assert(u.hp<u.maxHp);
    assert(m.events.some(e=>e.action==='land'));assert(p.skillCd[1]>0);
  });
  check('crownslayer smoke health cost, reveal, detonation, enemy blind only, skill shots legal',()=>{
    const {m,p,u,cast,view,row,tick}=make('crownslayer','qiubai');const hp=p.hp;
    assert(cast(2));near(p.hp,hp*.9);assert(!view().smoke);tick(.55);
    assert(view().smoke);assert(!row(p,'E'));
    assert.deepEqual(JSON.stringify(row(u,'E').smokeAreas250),JSON.stringify([view().smoke]));
    m.damage(p,u,100,false,false,1);assert(row(p,'E'));
    tick(1);assert(!row(p,'E'));near(p.hp,hp*.9*.98);
    const mp=p.mp;assert(cast(2));assert.equal(p.mp,mp);assert(!view().smoke);
    near(view(u).blind,2);near(view().blind,0);
    assert(!cast(1,p,u));assert(!m.attack(u,p));assert(cast(0,p,u));
    tick(2.05);assert(!view(u).blind);assert(cast(1,p,u));
    return {enemyBlindSeconds:2};
  });
  check('crownslayer brush smoke migration retains original timer',()=>{
    const {m,p,cast,view,tick}=make('crownslayer');
    const old=m.map.brushes;
    try{
      m.map.brushes=[{x:p.x,z:p.z,rx:1,rz:1}];
      assert(cast(2));tick(1);p.z+=3;const remain=view().activeR;assert(cast(2));
      near(view().smoke.z,p.z);near(view().activeR,remain);
      assert(cast(2));assert(!view().smoke);
    }finally{m.map.brushes=old;}
  });
  return {kind,coreSHA256:W.sha(core),checks};
}
const runs=[run(server,'lan-core.cjs'),run(offline,'embedded')];
assert.deepEqual(runs[0].checks,runs[1].checks);
const result={task:'OP250-01',passed:true,heroes:names,runtimeSHA256:local?null:meta.runtimeSHA256,
  configSHA256:local?null:meta.configSHA256,coreSHA256:W.sha(server),embeddedCoreSHA256:W.sha(offline),testSHA256:W.fileHash(__filename),
  method:'Two production cores, fixed map positions, real skill/attack intent and simulation ticks, explicit terrain/control/HP fixtures. AI and snapshot checks. No browser, performance or WAN claims.',
  checksPerCore:runs[0].checks.length,runs};
if(!local){
  const report='reports/op250/'+tag+'/battle.json';fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');
}
console.log({passed:true,heroes:names,checksPerCore:result.checksPerCore,runtimeSHA256:result.runtimeSHA256});
