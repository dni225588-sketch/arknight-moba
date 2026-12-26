'use strict';
// OP250-08. Fixed world positions use the game's actual walkable grass polygons.
// Both simulation kernels, the published LAN differential encoder and the runtime decoder.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const read=file=>fs.readFileSync(file,'utf8'),json=file=>JSON.parse(read(file));
const tag=path.basename(process.argv[2]||'--local','.json'),local=tag==='--local';
assert(local||/^b[1-9]\d*$/.test(tag));
const candidate=json('.local/op250/'+(local?'b3':tag)+'.json'),meta=W.context(root,candidate).meta;
const game=x=>read(meta.game+'/'+x),rt=game('assets/'+meta.runtime),bounds=browserCoreRange(rt);
const config=game('lan-config.json'),cfg=JSON.parse(config),lan=game('lan-server.cjs');
let core=game('lan-core.cjs'),offline=rt.slice(bounds.bodyStart,bounds.bodyEnd);
assert.equal(W.sha(core),meta.coreSHA256);assert.equal(W.sha(offline),meta.embeddedCoreSHA256);
assert.equal(W.sha(rt),meta.runtimeSHA256);assert.equal(W.sha(config),meta.configSHA256);
assert.equal(W.sha(lan),meta.roots['lan-server.cjs'].sha256);
if(local){const patch=require('./ther-core.cjs').patch;core=patch(core);offline=patch(offline);}
function slice(source,x,y){const a=source.indexOf(x),b=source.indexOf(y,a);assert(a>0&&b>a);return source.slice(a,b);}
const send=slice(lan,'const FIXED41=','/* MOVE_ORDER_SERVER199_BEGIN */');
const receive=slice(rt,'function lanDiff41(','function lanSyncNet41(');
const encoder=new Function(send+';return buildDelta41;')();
function wire(team){
  const merge=new Function('LAN',receive+';return lanDiff41;')({acc41:null});
  let client=null;const room={phase:'playing',tick41:0};
  return snap=>{
    const packet=JSON.parse(JSON.stringify(encoder(room,team,snap)));room.tick41++;
    client=merge(client,packet);
    return {packet,data:client};
  };
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
const row=(s,p)=>s.units.find(u=>u.id===p.id),where=p=>({x:p.x,z:p.z});
function test(source,kind){
  const module={exports:{}};
  new Function('module','exports','require',source)(module,module.exports,require);
  const {Match,BRUSH9}=module.exports;
  const checks=[];
  function run(name,fn){try{checks.push({name,...fn()});}catch(e){console.error(kind,name);throw e;}}
  function fixture(){
    const m=new Match(cfg,[{id:'pa',team:'A',name:'A',hero:'theresis',theresisTrialUnlocked:true},
      {id:'pe',team:'E',name:'E',hero:'chen'}],{fillAI:false});
    m.wave=999;m.t=23;
    const [p,u]=m.players,grass=m.map.brushes.find(v=>v.id==='sr-grass-001');
    assert(grass);const inside=where(grass),outside={x:grass.x,z:grass.z-6};
    Object.assign(p,inside);Object.assign(u,{x:grass.x,z:grass.z-10});
    assert.equal(BRUSH9.at(m.map,p)?.id,grass.id);assert(!BRUSH9.at(m.map,u)&&!BRUSH9.at(m.map,outside));
    for(const unit of [p,u,outside])assert(m.nav.walkClear24(unit.x,unit.z));
    const cast=(i,q=u)=>m.intent(p.id,{type:'skill',i,p:where(q)});
    const learn=i=>m.intent(p.id,{type:'learn',i});
    const tick=n=>{for(let k=0;k<Math.round(n/.05);k++)m.tick(.05);};
    const max=()=>{Object.assign(p,{level:18,points:18});for(let i=0;i<5;i++)assert(learn(0));assert(learn(1));assert(learn(2));m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;};
    return {m,p,u,cast,tick,inside,outside,learn,max};
  }
  run('skill gates, charge gap, level scaling and rejected orders',()=>{
    const {p,u,m,cast,learn,tick}=fixture();
    assert(!cast(0));assert(!learn(2));assert(learn(0));p.points=18;assert(!learn(0));
    for(const k of ['stun','silence23','suppress23']){
      p[k]=1;assert(!cast(0));p[k]=0;
    }
    assert(!cast(0,p));assert(!cast(0,{x:NaN,z:1}));assert(!cast(0,{x:Number.MAX_VALUE,z:-1}));
    assert.equal(p.theresis.qCharges,2);const mp=p.mp;
    assert(cast(0));assert.equal(mp-p.mp,50);near(p.theresis.qRechargeRemaining,16*100/(100+p.haste));
    assert(!cast(0));tick(.7);assert(!cast(0));tick(.05);assert(cast(0));
    assert.equal(p.theresis.qCharges,0);assert(!cast(0));
    const lv5=fixture();lv5.max();assert(lv5.cast(0));near(lv5.p.theresis.qRechargeRemaining,12*100/(100+lv5.p.haste));
    return {rank1BaseSeconds:16,rank5BaseSeconds:12,haste:p.haste,chargeGap:.75};
  });
  run('real movement into brush, same brush, detector, damage exposure, release',()=>{
    const {p,u,m,cast,max,tick,inside,outside}=fixture();max();
    Object.assign(p,outside);
    assert(row(m.snapshot('E'),p));assert(m.visible('E',p));
    assert(m.intent(p.id,{type:'moveTo',...inside}));tick(.65);
    assert(BRUSH9.at(m.map,p));assert(!m.visible('E',p));
    assert(!row(m.snapshot('E'),p));assert(!m.attack(u,p));
    assert.deepEqual(row(m.snapshot('A'),p).theresisBrush250,{inside:true,hidden:true});
    const origin=where(u);Object.assign(u,{x:inside.x,z:inside.z+.5});
    assert(m.visible('E',p));assert(!row(m.snapshot('A'),p).theresisBrush250.hidden);
    Object.assign(u,origin);
    const detector=m.units.find(v=>v.kind==='tower'&&v.team==='E'),old=where(detector);
    Object.assign(detector,origin);assert(row(m.snapshot('E'),p));assert(!row(m.snapshot('A'),p).theresisBrush250.hidden);
    Object.assign(detector,old);assert(!m.visible('E',p));
    m.damage(p,u,12,false,false,0);assert(m.visible('E',p));tick(1.4);assert(m.visible('E',p));tick(.2);
    assert(!m.visible('E',p));assert(row(m.snapshot('A'),p).theresisBrush250.hidden);
    Object.assign(p,outside);assert(m.visible('E',p));assert(!row(m.snapshot('A'),p).theresisBrush250.inside);
    return {brush:BRUSH9.at(m.map,inside).id,inside,exposureSeconds:1.5};
  });
  run('Q aim follows eight world directions from cast through launch',()=>{
    const axes=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,-1],[-1,1]];
    for(const [x,z] of axes){
      const {m,p,u,max,cast,tick}=fixture();max();
      Object.assign(p,{x:0,z:0});const len=Math.hypot(x,z),aim={x:x/len*7,z:z/len*7};
      Object.assign(u,aim);p.face=z>=0?-1:1;
      assert(cast(0,aim));const start=m.t;
      const castEvent=m.events.find(e=>e.type==='theresisQ'&&e.phase==='cast'&&!e.clone);
      const skill=m.events.find(e=>e.type==='skill'&&e.from===p.id);
      assert(castEvent&&skill);
      for(const a of [castEvent.theresisAim250,skill.theresisAim250,row(m.snapshot('A'),p).theresisAim250]){
        near(a.x,x/len);near(a.z,z/len);near(a.until,start+.95);
      }
      if(z)assert.equal(p.face,Math.sign(z));
      tick(.5);const launch=m.events.find(e=>e.type==='theresisQ'&&e.phase==='launch'&&!e.clone);
      assert(launch);near(launch.toPoint.x,x/len*22);near(launch.toPoint.z,z/len*22);
      near(launch.theresisAim250.x,x/len);near(launch.theresisAim250.z,z/len);
      tick(.6);assert(u.hp<u.maxHp);assert.equal(row(m.snapshot('A'),p).theresisAim250,null);
    }
    return {axes:axes.length,range:22,windup:.45};
  });
  run('R clones aim independently at the selected point; zero-distance clone fallback',()=>{
    const {p,u,m,cast,max,tick}=fixture();max();Object.assign(p,{x:0,z:0});Object.assign(u,{x:12,z:0});
    assert(cast(2));const clones=m.units.filter(v=>v.kind==='theresisClone');assert.equal(clones.length,3);
    const aim=where(clones[0]);assert(cast(0,aim));const before=m.snapshot('A');
    tick(.5);
    for(const v of [p,...clones]){
      const r=row(before,v),launch=m.events.find(e=>e.type==='theresisQ'&&e.phase==='launch'&&e.from===v.id);
      assert(r&&launch&&r.theresisAim250);const dx=launch.toPoint.x-launch.fromPoint.x,dz=launch.toPoint.z-launch.fromPoint.z;
      near(dx/22,r.theresisAim250.x);near(dz/22,r.theresisAim250.z);
      near(row(m.snapshot('A'),v).theresisAim250.x,dx/22);
    }
    return {sources:4};
  });
  run('full snapshot, enemy and allied deltas, hidden reconnect, delayed reveal, Q direction reset',()=>{
    const {p,u,m,max,cast,tick,inside,outside}=fixture();max();
    const away=wire('E'),home=wire('A');
    Object.assign(p,outside);
    assert(row(away(m.snapshot('E')).data,p));assert(row(home(m.snapshot('A')).data,p));
    tick(.1);Object.assign(p,inside);
    const hidden=away(m.snapshot('E'));assert(hidden.packet.removed.includes(p.id));assert(!row(hidden.data,p));
    assert(cast(1));assert(cast(0));tick(.2);
    const enemy=m.snapshot('E'),reconnect=wire('E')(enemy),allies=home(m.snapshot('A'));
    assert(!row(enemy,p));assert(!row(reconnect.data,p));
    for(const x of [enemy,reconnect.data,away(enemy).data]){
      const opponent=x.roster.find(v=>v.id===p.id);assert(opponent);assert(!opponent.theresis&&!opponent.shield);
      assert(!x.events.some(e=>e.from===p.id&&e.type==='theresisQ'));
    }
    const self=row(allies.data,p);
    assert(self.theresisAim250.z<-.99);assert(self.theresisBrush250.hidden);assert(self.theresis.shield);
    tick(.55);assert(row(away(m.snapshot('E')).data,p));assert(row(home(m.snapshot('A')).data,p).theresisAim250);
    tick(.5);const reset=home(m.snapshot('A'));assert.equal(row(reset.data,p).theresisAim250,null);
    assert(reset.packet.units.some(v=>v.id===p.id&&v.theresisAim250===null));
    tick(1.5);assert(!row(away(m.snapshot('E')).data,p));
    return {hiddenRemoved:true,enemyRejoinRedacted:true,alliedAimDelta:true,explicitAimClear:true};
  });
  return {kind,coreSHA256:W.sha(source),checks};
}
const runs=[test(core,'server'),test(offline,'offline')];
assert.deepEqual(runs[0].checks,runs[1].checks);
const report={task:'OP250-08',passed:true,runtimeSHA256:local?null:W.sha(rt),serverSHA256:W.sha(lan),
  configSHA256:W.sha(config),coreSHA256:W.sha(core),embeddedCoreSHA256:W.sha(offline),harnessSHA256:W.fileHash(__filename),
  method:'Real map grass and movement, fixed test seats, shared simulation, candidate server buildDelta41 and client lanDiff41 in-memory JSON round trips. No public network or hardware performance claim.',
  encoderSHA256:W.sha(send),decoderSHA256:W.sha(receive),runs};
if(!local){const dir='reports/op250/'+tag;fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/ther.json',JSON.stringify(report,null,2)+'\n');}
console.log({passed:report.passed,tag,runtimeSHA256:report.runtimeSHA256,cases:runs[0].checks.length});
