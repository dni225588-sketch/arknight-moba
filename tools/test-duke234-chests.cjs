'use strict';
// BOSS-234-20. Same isolated duel fixture for both actual match engines.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const {load}=require('../art-source/duke234/trial-test.cjs');
const {browserCoreRange}=require('./add-theresis.cjs'),W=require('./workflow.cjs');
const duel='prts-duel149h';
const boxes=m=>m.units.filter(u=>u.kind==='trialChest'&&u.alive);
const boundary=(m,time)=>{m.t=time-.05;m.tick(.05)};
const getStats=p=>[p.gold,p.maxHp,p.hp,p.ad,p.armor];
const delta=(old,p)=>getStats(p).map((v,i)=>Math.round((v-old[i])*100)/100);

function exercise(Core,cfg){
  const create=(config,hero='duke234')=>new Core.Match(config,[
    {id:'local23',hero:'ulpian',team:'A',name:'A',bot:false},
    {id:'boss',hero,team:'E',name:'E',bot:true}
  ],{fillAI:false});
  const fresh=()=>create(Core.DukeTrial234.createConfig(cfg,{matchId:'duke-chests-test'}));
  const m=fresh(),old=create(Core.TheresisTrial.createTheresisTrialConfig(cfg),'theresis');
  const normal=create({...cfg,...structuredClone(cfg.maps17[duel])},'chen');
  for(const game of [m,old,normal]){
    boundary(game,119.95);assert.equal(boxes(game).length,0);
    boundary(game,120);
  }
  assert.equal(boxes(normal).length,0);
  assert(!normal.dukeChestState234&&!normal.theresisTrialState&&!normal.snapshot().dukeChests234);
  assert(!old.dukeChestState234&&!old.snapshot().dukeChests234);
  assert(!m.theresisTrialState&&!m.c.theresisTrial&&!m.snapshot().theresisTrial);
  assert.equal(boxes(old).length,2);assert.equal(boxes(m).length,2);
  const summary=m.snapshot().dukeChests234,slots=summary.slots;
  assert.equal(summary.nextChestAt,240);
  assert.equal(slots.length,2);
  assert.deepEqual(slots.map(s=>s.brushId).sort(),['duel-brush-north','duel-brush-south']);
  const [x,y]=boxes(m),[a,b]=m.players;
  for(const [idx,box] of boxes(m).entries()){
    const base=boxes(old)[idx],slot=slots[idx],brush=m.map.brushes.find(t=>t.id===slot.brushId);
    assert.equal(base.maxHp,3000);assert.equal(box.maxHp,base.maxHp*1.5);assert.equal(box.hp,4500);
    assert.equal(box.dukeChest234.source,'trap_066_rarebox');
    assert.deepEqual(box.dukeChest234,base.theresisTrialChest);
    assert.equal(slot.unitId,box.id);assert.equal(slot.slot,box.dukeChest234.slot);
    for(const k of ['x','z','role','name','team','speed','armor','mr','noBounty149f'])assert.equal(box[k],base[k],k);
    assert.equal(box.team,'N');assert.equal(box.armor,50);assert.equal(box.mr,30);
    assert(brush&&Math.hypot(brush.x-box.x,brush.z-box.z)<1e-6);
    assert(m.nav.walkClear24(box.x,box.z)&&m.nav.path({x:0,z:0},box).length>0);
  }
  assert.equal(boxes(m.snapshot('A')).length,0);
  assert.equal(m.intent(a.id,{type:'attack',target:x.id}),false);
  Object.assign(a,{x:x.x-.8,z:x.z,cd:0});
  const shown=boxes(m.snapshot('A'));
  assert.equal(shown.length,1);assert.equal(shown[0].id,x.id);
  assert.deepEqual(shown[0].dukeChest234,x.dukeChest234);
  assert.equal(shown[0].maxHp,4500);assert(!shown[0].theresisTrialChest);
  assert.equal(m.intent(a.id,{type:'attack',target:x.id}),true);
  for(let i=0;i<50&&x.hp===x.maxHp;i++)m.tick(.05);
  assert(x.hp>0&&x.hp<x.maxHp);
  const firstHit=x.maxHp-x.hp;
  function finish(p,box){
    Object.assign(p,{x:box.x-.8,z:box.z});
    const before=getStats(p);m.damage(p,box,1e7,false,true,null,true);
    assert(!box.alive&&box.hp===0);
    // A late hit against the same dead chest cannot grant a second reward.
    m.damage(p,box,1e7,false,true,null,true);
    return delta(before,p);
  }
  const bGold=b.gold,first=finish(a,x);
  assert.deepEqual(first,[500,100,100,30,30]);assert.equal(b.gold,bGold);
  assert(!m.dukeChestState234.rewards[b.id]);
  const paid=m.snapshot('A').roster.find(p=>p.id===a.id);
  assert(!paid.theresisTrialReward);
  assert.deepEqual(paid.dukeChestReward234,{gold:500,hp:100,ad:30,armor:30,killCount:1});
  const remaining=y.hp;
  boundary(m,239.95);assert.equal(boxes(m).length,1);assert(!m.units.includes(x));
  boundary(m,240);assert.equal(boxes(m).length,2);
  const refill=boxes(m).find(u=>u.id!==y.id);
  assert(m.units.includes(y)&&y.hp===remaining);
  assert(refill&&refill.id!==x.id&&refill.x===x.x&&refill.z===x.z&&refill.hp===4500);
  assert.equal(m.snapshot().dukeChests234.nextChestAt,360);
  const second=finish(a,refill),rival=finish(b,y);
  assert.deepEqual(second,[600,120,120,36,36]);assert.deepEqual(rival,first);
  assert(!m.units.some(u=>u.kind==='amber234'));
  assert(!m.result&&!m.dukeCompletion234&&!m.theresisTrialState&&!m.snapshot().theresisTrial);
  assert(!m.events.some(e=>e.type==='theresisTrial'));
  const s=m.snapshot('A').dukeChests234;
  assert.deepEqual(s.rewards[a.id],{gold:1100,hp:220,ad:66,armor:66,killCount:2});
  assert.deepEqual(s.rewards[b.id],{gold:500,hp:100,ad:30,armor:30,killCount:1});
  const legacy=boxes(old).map(u=>u.id);boundary(old,240);
  assert.deepEqual(boxes(old).map(u=>u.id),legacy);
  assert.equal(old.snapshot().theresisTrial.nextChestAt,360);
  const bot=fresh();boundary(bot,120);const rivalAI=bot.players[1];
  Object.assign(rivalAI,{x:0,z:0,goal:null,dest:null,target:null,path:null,cd:0});
  for(let n=0;n<180&&!boxes(bot).some(v=>v.hp<4500);n++)bot.tick(.05);
  const damaged=boxes(bot).find(v=>v.hp<4500);
  assert(damaged&&bot.visible('E',damaged),'AI must enter the brush and actually hit the box');
  return {slots,hp:x.maxHp,legacyHP:boxes(old)[0].maxHp,armor:x.armor,mr:x.mr,period:120,
    hiddenOutsideBrush:true,firstHit,emptySlotOnly:true,aiFirstHit:4500-damaged.hp,
    rewards:s.rewards,independentTrials:true,normalDuelHasNoBoxes:true};
}

function run(tag){
  assert(/^b[1-9]\d*$/.test(tag));
  const root=path.resolve(__dirname,'..'),{game,fp,runtime,cfg}=load(path.join(root,'.local/duke234/'+tag+'.json'));
  const {bodyStart,bodyEnd}=browserCoreRange(runtime);
  const report={task:'BOSS-234-20',tag,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename),
    method:'Server and embedded offline Match, tick boundary clock skips, normal attack and accelerated finishing damage. No browser or physical device claims.',engines:{}};
  for(const [name,src] of Object.entries({server:fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8'),offline:runtime.slice(bodyStart,bodyEnd)})){
    const filename=path.join(game,name+'-chest-test.cjs'),mod=new Module(filename);
    mod.filename=filename;mod.paths=Module._nodeModulePaths(game);
    mod._compile(src,filename);
    report.engines[name]=exercise(mod.exports,structuredClone(cfg));
  }
  assert.deepEqual(report.engines.server,report.engines.offline);
  assert(runtime.includes('loadTheresisChest().catch(console.warn)'));
  assert(runtime.includes("u.kind==='trialChest'||u.theresisTrialChest"));
  report.passed=true;
  const out=path.join(root,'reports/duke234/chests-'+tag+'.json');
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log('Trial chest checks passed',out);
}
if(require.main===module)run(process.argv[2]);
module.exports={exercise};
