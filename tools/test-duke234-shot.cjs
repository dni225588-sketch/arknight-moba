'use strict';
// BOSS-234-22. Replay real team snapshots through the shipped shot routers.
// The VM spies on the fallback, court effects and hex shot queues. No GPU or audio assertions.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');
function only(a,label){assert.equal(a.length,1,label);return a[0];}
function extract(rt){
  function fn(head,start=0){
    const left=rt.indexOf(head,start);
    assert(left>=0,head);
    // Let the JS parser identify the matching brace, including nested objects/blocks.
    for(let i=rt.indexOf('}',left);i>0&&i-left<14000;i=rt.indexOf('}',i+1)){
      const source=rt.slice(left,i+1);
      try{new vm.Script('('+source+')');return source;}catch(err){if(!(err instanceof SyntaxError))throw err;}
    }
    throw Error('Cannot extract '+head);
  }
  const attack=fn('function combatAttackVisual('),hexStart=rt.indexOf('/* HEX206_RENDER_BEGIN */'),
    dukeSync=rt.lastIndexOf('const oldSync=lanSync;',rt.indexOf('const ammo=key===')),hexEnd=rt.indexOf('/* HEX206_RENDER_END */',hexStart);
  assert(dukeSync>0&&hexStart>dukeSync&&hexEnd>hexStart);
  const spec=JSON.parse(rt.slice(rt.indexOf('})({"projectiles":',hexStart)+3,rt.lastIndexOf(');',hexEnd)));
  const wrappers=[...rt.matchAll(/const (\w+)\s*=\s*combatAttackVisual;\s*combatAttackVisual\s*=\s*function/g)]
    .map(m=>'{const '+m[1]+'=combatAttackVisual;combatAttackVisual='+fn('function(',m.index+m[0].length-8)+';}');
  assert.equal(wrappers.length,rt.match(/combatAttackVisual\s*=\s*function/g).length);
  assert(wrappers.length>0);
  assert.equal(rt.match(/\bnAttackRemote10\(caster,e\)/g).length,2,'only declaration and guarded fallback');
  const begin=rt.indexOf('function lanSync(snap)'),
    loop=rt.match(/for\(const e of snap\.events\)\{if\(e\.id<=LAN\.lastEvent\)continue;LAN\.lastEvent=e\.id;/)?.[0],
    caster=rt.slice(begin).match(/const caster=e\.from===LAN\.id\?[^;]*;/)?.[0],
    dispatch=rt.slice(begin).match(/if\(e\.type==="attack"&&caster\)combatAttackVisual\(caster,e\);/)?.[0];
  assert(loop&&caster&&dispatch);
  const script=new vm.Script([
    attack,...wrappers,
    'function lanSync(snap){LAN.snapshot=snap;const me=LAN.me=unit(LAN.id);'+loop+caster+dispatch+'}}',
    '{const oldSync=lanSync;',fn('function event(e,snap)',dukeSync),'lanSync='+fn('function(s)',dukeSync)+';}',
    '{const oldSync=lanSync;',fn('function validPoint(',hexStart),fn('function isArrowStreak(',hexStart),
    fn('function spawnShot(',hexStart),fn('function seenEvent(',hexStart),fn('function event(e,snap)',hexStart),
    'lanSync='+fn('function(snap)',rt.indexOf('const oldSync=lanSync;',hexStart))+';}',
    'lanSync'
  ].join('\n'),{filename:'shipped-shot-router.js'});
  const trioIds=Object.keys(JSON.parse(rt.match(/TRIO209_SPECS=(\{[^;]+\});/)[1]));
  return {spec,script,trioIds,wrappers:wrappers.length};
}
function client(router,id){
  const LAN={id,views:new Map(),lastEvent:0},effects=[],SHOTS=[],fallback=[],notes=[],noop=()=>{},
    unit=id=>LAN.snapshot.units.find(u=>u.id===id),ctx={
      LAN,unit,rows:()=>new Map(LAN.snapshot.units.map(u=>[u.id,u])),towerUnit149n:unit,
      duoKeys149y:['bagpipe','haruka'],trioIds:router.trioIds,nativeRole170:noop,isHarvesterView171:()=>false,
      window:{__DUKE234_VISUAL:{note:k=>notes.push(k)}},nAttackRemote10:(c,e)=>fallback.push(e.id),
      effects,tally:{},poses:{},sound:noop,clock:0,last:-1,rigs:new Map(),
      spec:router.spec,SHOTS,seen:new Map(),diagnostics:{shots:0,maxLiveShots:0},local23:null,watching:()=>false,
      lastTime:0,lastScope:false,lastSnapshot:null,clear:noop,preload:noop,syncKnights:noop,syncMirrors:noop,syncSections:noop,syncFields:noop,
      projectileSound:noop,burst:noop,ringEffect:noop,scene:{add:noop},texture:noop,size:{},colors:{},faceArrowMotion:noop,
      THREE:{SpriteMaterial:class{},Sprite:class{constructor(material){this.material=material;this.scale=this.position={set:noop};}}},
      modelCache:new Map([['lotus',{}]]),nativePose:()=>({skeleton:{getBounds:noop}}),spine:{Vector2:class{x=0;y=1;}}
    };
  const sync=router.script.runInNewContext(ctx);
  return {
    replay(snapshot){
      LAN.views=new Map(snapshot.units.map(u=>[u.id,{net:u}]));
      sync(snapshot);
      sync(snapshot); // Same packet delivered twice must not launch a second shot.
    },
    counts:()=>({fallback:fallback.length,blocked:notes.filter(n=>n==='basicSuppressed').length,
      custom:effects.filter(e=>e.action==='attack').length,contact:effects.filter(e=>e.action==='hit').length,
      ammo:SHOTS.map(s=>s.cardId)})
  };
}
function setup(Core,cfg,hero='duke234',hex=null){
  cfg.dukeTrialUnlocked=true;
  const m=new Core.Match(cfg,[{id:'D',hero,team:'A'},{id:'U',hero:'chen',team:'E'}],{fillAI:false,hex206:!!hex,hexSeed206:23});
  const p=m.players.find(h=>h.id==='D'),u=m.players.find(h=>h.id==='U');
  m.wave=1e6;m.t=60;m.nav=new Core.Navigator([],84);m.units=m.players.slice();
  for(const h of m.players){
    Object.assign(h,{x:h===p?-5:5,z:0,level:h===p?1:18,cd:0,items:[],buffs:{},input:{x:0,z:0},target:null});
    m.stats(h);h.hp=h.maxHp;h.mp=h.maxMp;
  }
  assert.equal(p.hero,hero);
  if(hex)assert(m.hexGrant206(p,hex));
  return {m,p,u};
}

function pairing(router,snapshot){
  // Stress event ordering separately from real packets. Widen the gap to
  // twelve ids, then ensure stale or unrelated ammo never hides a fresh shot.
  const attack=only(snapshot.events.filter(e=>e.type==='attack'),'pair attack');
  const fx=only(snapshot.events.filter(e=>e.type==='duke234'&&e.action==='attack'),'pair fx');
  const probes=[];
  for(const [name,override,expected] of [
    ['same shot',{},0],['old timestamp',{time:attack.time-.05},1],
    ['other shooter',{from:'U'},1],['other target',{to:'D'},1]
  ]){
    const c=client(router,'D');
    const events=[{...attack,...override},...Array.from({length:11},(_,i)=>({type:'gap',id:attack.id+i+1})),{...fx,id:attack.id+12}];
    c.replay({...snapshot,events});
    assert.equal(c.counts().custom,expected,name);
    probes.push({name,custom:c.counts().custom});
  }
  return probes;
}
function run(Core,cfg,router,hero='duke234',hex=null,count=1){
  const {m,p,u}=setup(Core,cfg,hero,hex),duke=hero==='duke234';
  const players=[client(router,'D'),client(router,'U')],events=new Map(),stacks=[],initialHP=u.hp;
  let probes;
  for(let i=0;i<31*(count-1)+105;i++){
    if(i%31===0&&i<31*count){
      p.cd=0;m.attack(p,u);p.cd=u.cd=999;
    }
    m.tick(.05);
    if(i%31===12&&i<31*count&&duke){
      const mark=only(m.bloodCourt234.marks.filter(b=>b.p===p&&b.u===u),'bad blood');
      stacks.push(mark.stacks);assert.equal(mark.stacks,Math.min(5,stacks.length));
    }
    if(i%5!==4)continue;
    const a=m.snapshot('A'),b=m.snapshot('E');
    for(const e of a.events)if(e.from==='D'&&e.to==='U')events.set(e.id,e);
    if(hex==='P03'&&duke&&i===9)probes=pairing(router,a);
    players[0].replay(a);players[1].replay(b);
  }
  const list=Array.from(events.values()),byType=type=>list.filter(e=>e.type===type),
    attacks=byType('attack'),hits=byType('hit'),custom=byType('duke234').filter(e=>e.action==='attack'),
    receipts=players.map(c=>c.counts());
  assert.equal(byType('attackWindup188').length,count);
  assert.equal(attacks.length,count);
  assert.equal(custom.length,duke?count:0);
  assert.equal(new Set(attacks.map(e=>e.attack188Id)).size,count);
  assert.equal(initialHP-u.hp,hits.reduce((sum,e)=>sum+e.n,0),'HP delta equals recorded damage');
  for(const row of receipts){
    assert.deepEqual(row,{
      fallback:hero==='eyja'&&!hex?count:0,
      blocked:duke&&!hex?count:0,
      custom:duke&&!hex?count:0,
      contact:duke?count:0,
      ammo:hex?Array(count).fill(hex):[]
    },hero+' '+hex);
  }
  const detail={hero,hex,count,hpLost:initialHP-u.hp,shooter:receipts[0],target:receipts[1]};
  if(!duke){
    if(hero==='ceobe')assert.equal(byType('ceobeShot149w').length,1);
    assert(hits.length>0);return detail;
  }
  const primary=hits.filter(e=>e.slot==null&&(!hex||e.hexPrimaryHit206===true)),
    bonus=hits.filter(e=>e.slot==null&&!primary.includes(e)),
    ticks=hits.filter(e=>e.slot===3);
  assert.equal(primary.length,count,'one immediate hit per attack');
  assert.equal(hits.length,primary.length+bonus.length+ticks.length);
  assert.deepEqual(bonus.map(e=>e.n),({P02:[9],EP02:[8,8,8],EP04:[6]})[hex]||[],'independent ammunition procs');
  assert.deepEqual(ticks.map(e=>e.n),count===1?[10,10,10,10]:[10,12,12,13,15,15,17,17,17,17,17]);
  assert(ticks.every((e,i)=>e.damageType160==='arts'&&Math.abs(e.time-primary[0].time-(i+1))<1e-6));
  assert.equal(m.bloodCourt234.marks.filter(b=>b.p===p&&b.u===u).length,0,'mark expires');
  for(let i=0;i<count;i++){
    const shot=attacks[i],impact=primary[i],flight=custom[i];
    assert.equal(shot.hero,hero);
    assert.equal(shot.hexProjectile206||null,hex);
    assert.equal(shot.time,flight.time);
    assert.equal(shot.attack188Id,flight.attack188Id);
    assert.equal(shot.flight40,flight.duration);
    assert.equal(impact.damageType160,'arts');
    assert.equal(impact.n,79);
    assert(impact.time>=shot.time+shot.flight40-1e-6&&impact.time<=shot.time+shot.flight40+.050001);
  }
  if(hex){
    const launch=only(byType('hex206').filter(e=>e.kind==='projectile'),'hex launch');
    assert.equal(launch.cardId,hex);assert.equal(launch.shotId,attacks[0].hexShot206);
    assert.equal(only(byType('hex206').filter(e=>e.kind==='projectileHit'),'hex impact').cardId,hex);
  }
  return {...detail,primary:primary.map(e=>e.n),bonus:bonus.map(e=>e.n),ticks:ticks.map(e=>e.n),stacks,probes};
}
function suite(text,cfg,router){
  const mod={exports:{}};
  new Function('module','require',text)(mod,require);
  const cases=[['duke234'],['duke234',null,6],['eyja'],['ceobe'],['eyja','P03'],
    ...Object.keys(router.spec.projectiles).map(id=>['duke234',id])];
  assert.equal(cases.length,19);
  return cases.map(args=>{
    try{return {passed:true,detail:run(mod.exports,cfg,router,...args)};}
    catch(err){console.error(args);throw err;}
  });
}
function main(tag){
  assert(/^b[1-9]\d*$/.test(tag),'Expected bN');
  const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
  const game=W.verifyGame(path.join(root,entry.game),ctx,{full:false});
  const runtime=fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8'),pos=browserCoreRange(runtime);
  const server=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline=runtime.slice(pos.bodyStart,pos.bodyEnd);
  assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
  assert.equal(W.sha(server),ctx.fp.coreSHA256);
  assert.equal(W.sha(offline),ctx.meta.embeddedCoreSHA256);
  const router=extract(runtime),cfg=()=>JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8'));
  const report={task:'BOSS-234-22',tag,runtimeSHA256:ctx.fp.runtimeSHA256,fingerprint:ctx.fp,
    embeddedCoreSHA256:ctx.meta.embeddedCoreSHA256,harnessSHA256:W.fileHash(__filename),
    scope:'Real attacks and two team snapshots in both cores. VM evaluates packaged attack wrappers and court/hex dispatch, including repeated packets. Rendering, loaded lotus model, audio and unrelated sync work are stubbed. This does not assess visuals, sound or hardware.',
    wrappers:router.wrappers,server:suite(server,cfg(),router),offline:suite(offline,cfg(),router)};
  assert.deepEqual(report.server,report.offline);
  report.passed=[...report.server,...report.offline].every(t=>t.passed);
  assert(report.passed);
  const out=path.join(root,'reports/duke234/shot-'+tag+'.json');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(out,report.server.length+' server + '+report.offline.length+' offline / '+router.wrappers+' client wrappers');
}
if(require.main===module)main(process.argv[2]);
