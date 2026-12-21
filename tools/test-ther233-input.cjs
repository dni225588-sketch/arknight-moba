'use strict';
// THER-233-01. Run a bounded subset of the shipped touch handlers with a simulated
// pointer source, then submit their real skill commands to the linked offline core.
// 2100/b4 are controls: a successful reproduction is NOT a fixed build.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname,'..'), tag = process.argv[2];
assert(/^(2100|b4|m[1-9]\d*)$/.test(tag), 'Use 2100, b4 or m<number>');
const old = !tag.startsWith('m');
const entry = tag==='2100' ? require('../docs/project-state.json').latestNativeDelivery
  : require(path.join(root,'.local',tag==='b4'?'aim229':'ther233',tag+'.json'));
if(tag==='2100') assert.equal(entry.version,'2.1.0');
const ctx = W.context(root,entry);
const game = W.verifyGame(path.join(root,ctx.meta.game),ctx,{full:false});
const runtime = fs.readFileSync(path.join(game,'assets',ctx.meta.runtime),'utf8');
const config = fs.readFileSync(path.join(game,'lan-config.json'),'utf8');
const r = browserCoreRange(runtime);
const report = {
  task:'THER-233-01',tag,mode:old?'reproduction':'regression',fingerprint:ctx.fp,
  runtimeSHA256:W.sha(runtime),sourceSHA256:entry.sourceSHA256,harnessSHA256:W.fileHash(__filename),
  embeddedBodySHA256:W.sha(runtime.slice(r.bodyStart,r.bodyEnd)),
  environment:'Node '+process.version+' with simulated pointer capture, 60px skill button, orthonormal camera, mocked window.__FEEDBACK_TARGETING199.manualTarget(), screen and HUD. No native touch injection.',
  route:'Runtime mobileCapture149o + mobileAim* + aimTargetFor + Theresis recast/indicator/commit hooks -> LAN command adapter -> exact embedded Match.intent / tick / snapshot.',
  fixture:'Level 18, no items. Player (0,0), Chen (14,0). AI, waves and normal attacks disabled. Optional real tower (0,-5). Step .05 s. E2 unlocked by killing a separate 1 HP enemy under shield. Other-operator controls compare submitted coordinates only.',
  limitations:['The virtual element and window dispatch touch pointer events without a browser. No rendering, platform, audio, latency, live server or physical Android checks.',
    'Team snapshots are used. Visibility edge cases remove a row or override its visible flag in the client copy only.',
    'Tests cover the input slice and selected wrappers, not full scene startup or all HUD hooks.'],
  passed:false,cases:[]
};
assert.equal(report.runtimeSHA256,ctx.fp.runtimeSHA256);
assert.equal(report.embeddedBodySHA256,ctx.meta.embeddedCoreSHA256);
const Core = new Function(runtime.slice(r.start,r.end)+';return CORE23;')();
function extract(start,end,source=runtime) {
  const i=source.indexOf(start), j=source.indexOf(end,i+start.length);
  assert(i>=0&&j>i,'Runtime slice missing: '+start);
  return source.slice(i,j);
}
const visual = extract('/* THERESIS_VISUALS_20261023_BEGIN */','/* THERESIS_VISUALS_20261023_END */');
const input = [
  extract('function mobileNormalize149o','const MOBILE149O='),
  extract('function mobileDefaultPoint149o','function mobileReset149o'),
  extract('function mobileAttack149o()','/* MOBILE_CAPTURE188_END */'),
  extract('function indicatorSkill(i','const tacticalAimLineGeo='),
  extract('function stopAim()','function commitSkillImpl('),
  extract('function recast(){const p=unit(LAN.id)','function needsTheresis(',visual),
  extract('const recastBase=tacticalRecast;','const statusBase=tacticalStatus;',visual),
  extract('const indicatorBase=indicatorSkill;','const beginBase=beginAim;',visual),
  extract('const commitBase=commitSkill;','const syncBase=lanSync;',visual),
  'syncSkillUi();',
  extract("mobileCapture149o(b,e=>mobileAimStart149o(e,'skill',i,b)",';')+';'
].join('\n');
report.handlersSHA256 = W.sha(input);
const handlers = new vm.Script(input,{filename:ctx.meta.runtime+'#touch'});
const xy = u => ({x:u.x,z:u.z});
function events() {
  const listeners=new Map();
  return {
    classList:{add(){},remove(){},toggle(){}},dataset:{},
    getBoundingClientRect:()=>({left:470,top:70,width:60,height:60}),
    addEventListener(type,fn){assert(!listeners.has(type));listeners.set(type,fn);},
    fire(type,[x,y],pointerId=2){
      const e={pointerId,pointerType:'touch',button:0,clientX:x,clientY:y,cancelable:true,preventDefault(){},stopPropagation(){}};
      listeners.get(type)(e);
    }
  };
}
function scenario(name,opt={}) {
  const cfg=JSON.parse(config), key=opt.other?'ines':'theresis';
  cfg.theresisUnlocked=true;
  const roster=[{id:'p',team:'A',hero:key},{id:'u',team:'E',hero:'chen'}];
  if(opt.e || opt.lock)roster.push({id:'v',team:'E',hero:'ulpian'});
  if(opt.ally)roster.push({id:'a',team:'A',hero:'saria'});
  const m = new Core.Match(cfg,roster,{fillAI:false});
  m.t=20;m.wave=1e8;m.ai=()=>{};m.attack=()=>false;m.nav=new Core.Navigator([],84);
  const [p,u,v,ally]=['p','u','v','a'].map(id=>m.players.find(x=>x.id===id));
  assert(p.team==='A' && u.team==='E' && (!ally || ally.team==='A') && (!v || v.team==='E'));
  const tower=m.units.find(t=>t.team==='E'&&t.kind==='tower');
  m.units=m.players.slice();
  for(const x of m.players) {
    Object.assign(x,{level:18,skillLv:[5,5,3],skillCd:[0,0,0],items:[],buffs:{}});
    m.stats(x);
    Object.assign(x,{x:x===u?14:0,z:x===v?(opt.e?-10:-17):x===ally?8:opt.lateral&&x===u?opt.lateral:0,
      hp:x.maxHp,mp:x.maxMp,input:{x:0,z:0},target:null,attackUntil:0});
  }
  if(opt.e){
    assert(m.intent(p.id,{type:'skill',i:1,p:xy(p)}));
    v.hp=1;
    assert(m.intent(p.id,{type:'skill',i:0,p:xy(v)}));
    for(let n=0;n<24;n++)m.tick(.05);
    assert(!v.alive && p.theresis.eRecast.ready,'E2 unlock');
    assert.equal(u.hp,u.maxHp);
  }
  if(opt.ally){
    if(opt.intercept)Object.assign(ally,{x:6,z:0});
    ally.hp=Math.floor(ally.maxHp*.45);ally.mp=10;ally.skillCd[2]=12;
  }
  if(opt.r)assert(m.intent(p.id,{type:'skill',i:2,p:xy(p)}));
  if(opt.tower)m.units.push(Object.assign(tower,{x:0,z:-5,cd:100}));
  const startHP=u.hp, since=m.eventSeq;
  const snap=m.snapshot('A'), me=snap.units.find(x=>x.id===p.id);
  assert(snap.units.some(x=>x.id===u.id),'Chen must be in sight');
  if(opt.tower) assert(snap.units.some(x=>x.id===tower.id));
  if(opt.lock) assert(snap.units.some(x=>x.id===v.id));
  const hero=cfg.heroes[key], i=opt.e||opt.shield?1:opt.ultimate?2:0;
  const commands=[],button=events(),win=events(),touch={root:events(),lastDirection:{x:0,y:1}};
  // The targeting object is private to its own module, as in the browser.
  // Expose only the public manualTarget() selector, never its internal state.
  win.__FEEDBACK_TARGETING199={manualTarget:()=>opt.lock?v.id:null};
  const client={performance,
    LAN:{me,active:true,id:p.id,snapshot:snap},hero,HEROES:cfg.heroes,skills:hero.skills,
    originalSkills:cfg.heroes.theresis.skills.map(s=>({...s})),skillLv:p.skillLv,champMana:p.mp,
    MOBILE149O:touch,
    unit:id=>snap.units.find(x=>x.id===id),now:()=>snap.time,window:win,b:button,i,
    document:{getElementById:id=>id==='mobileCancel149o'?{getBoundingClientRect:()=>({left:800,right:880,top:0,bottom:25})}:null},
    mobilePlayable149o:()=>true,mobileMe149o:()=>me,skillGate:j=>p.skillLv[j]>0,
    tacticalCharges:()=>0,tacticalRecast:()=>false,tacticalCooldown:j=>me.skillCd[j],
    charX:p.x,charZ:p.z,aiming:-1,indicatorGroup:{visible:true},mouseWorld:{},
    mobileMouse149o(pt){Object.assign(client.mouseWorld,xy(pt));},
    cameraBasis:()=>({right:{x:1,z:0},forward:{x:0,z:-1}}),updateIndicator(){},mobileHint229(){},recallCancel(){},
    lanCmd(c){
      assert.equal(c.type,'skill');assert.equal(c.i,i);
      const command={type:c.type,i:c.i,p:xy(c.p)};
      commands.push({...command,accepted:m.intent(p.id,command)});
    }
  };
  handlers.runInNewContext(client);
  const sk=client.indicatorSkill(i);
  if(opt.e) {assert.equal(sk.self,false);assert.equal(sk.width,old?1.8:1.1);}
  const start=opt.down||[500,100];
  button.fire('pointerdown',start);
  assert.equal(button.__mobilePointerBinding188.owner(),2);
  const initial=xy(touch.aim.p);
  if(opt.hide==='removed')snap.units=snap.units.filter(x=>x.id!==v.id);
  if(opt.hide==='flag')client.unit(v.id).visible=false;
  if(opt.expire){for(let n=0;n<124;n++)m.tick(.05);snap.time=m.t;assert(!client.recast());}
  if(opt.move)win.fire('pointermove',opt.move);
  if(opt.second){
    win.fire('pointermove',[500,160],3);win.fire('pointerup',[500,160],3);
    assert.equal(button.__mobilePointerBinding188.owner(),2);
    assert.equal(commands.length,0);
  }
  const end=opt.up||opt.move||start, startMP=p.mp;
  win.fire(opt.cancel?'pointercancel':'pointerup',end);
  win.fire('lostpointercapture',end);
  assert.equal(button.__mobilePointerBinding188.owner(),null);
  assert.equal(touch.aim,null);assert(commands.length<=1);
  const contact=commands[0]?.p, mpSpent=startMP-p.mp;
  let prediction=null;
  if(!old&&!opt.other&&contact){
    const tip=client.theresisEnd233(contact,sk.range);
    prediction={tip,marks:Array.from(client.theresisMarks233(i,tip,sk),x=>x.id)};
  }
  for(let n=0;n<30;n++){
    if(opt.walk&&n<9)assert(m.intent(p.id,{type:'move',x:0,z:1}));
    if(opt.walk&&n===9)m.intent(p.id,{type:'move',x:0,z:0});
    m.tick(.05);
  }
  const emitted=m.events.filter(e=>e.id>since);
  const loss=startHP-u.hp, hits=emitted.filter(e=>e.type==='hit'&&e.to===u.id);
  if(!opt.other)assert.equal(loss,hits.reduce((n,h)=>n+h.n,0),name+' hit log');
  const orb=emitted.find(e=>e.type==='theresisE'&&e.phase==='orbHit');
  const row={name,input:opt,initial,command:commands[0]||null,loss,hits:hits.length,
    launch:emitted.filter(e=>e.type==='theresisQ'&&e.phase==='launch').map(e=>({from:e.from,a:e.fromPoint,b:e.toPoint})),
    orb:orb&&{to:orb.to,heal:orb.heal,refreshed:orb.refreshedSlot},prediction,mpSpent};
  report.cases.push(row);
  if(opt.walk)assert(p.z>4);
  if(opt.ally)assert(orb?.to===ally.id && orb.refreshedSlot===2 && orb.heal>0 && ally.hp>ally.maxHp*.45 && ally.skillCd[2]===0);
  if(opt.shield)assert(p.theresis.shield?.value>0);
  if(opt.ultimate)assert.equal(p.theresis.r?.cloneIds.length,3);
  return row;
}
function suite(){
  const rows=report.cases;
  function check(name,opt,baseLost,fixedLost=baseLost,marks){
    const row=scenario(name,opt);
    if(!opt.other)assert.equal(row.loss,old?baseLost:fixedLost,name+' Chen HP');
    if(!old&&marks)assert.deepEqual(row.prediction.marks,marks,name+' indicated enemy');
    if(opt.cancel||opt.cancelZone||opt.expire||opt.lastCancel&&!old) {
      assert.equal(row.command,null,name+' cancelled');assert.equal(row.loss,0);
    } else assert(row.command?.accepted,name+' accepted');
    return row;
  }
  const right=[570,100], up=[500,30], cancel=[830,12];
  check('Q point',{},489,489,['u']);
  check('E2 point',{e:true},391,391,['u']);
  check('R + Q point',{r:true},657,657,['u']);
  check('E1 shield',{shield:true},0,0,[]);
  check('R summon',{ultimate:true},0,0,[]);
  check('Q tower',{tower:true},0,489,['u']);
  check('E2 tower',{e:true,tower:true},0,391,['u']);
  check('R + Q tower',{r:true,tower:true},0,657,['u']);
  check('Q off-center jitter',{down:[500,115],move:[500,116]},0,489,['u']);
  check('E2 off-center jitter',{e:true,down:[500,115],move:[500,116]},0,391,['u']);
  check('Q short drag plus walking',{move:[513,100],walk:true},0,489,['u']);
  check('Q full drag plus walking',{move:right,walk:true},489,489,['u']);
  check('Q final delta only',{move:up,up:right},0,489,['u']);
  check('Q move missing until release',{tower:true,up:right},0,489,['u']);
  check('Q cancelled by pointer',{move:right,cancel:true},0);
  check('Q dragged to cancel zone',{move:cancel,cancelZone:true},0);
  check('Q release in cancel zone',{move:right,up:cancel,lastCancel:true},489,0);
  check('Q foreign pointer ignored',{move:right,second:true},489,489,['u']);
  const locked=check('Q visible hard lock',{lock:true},489,0,['v']);
  if(!old)assert.deepEqual(locked.command.p,{x:0,z:-17});
  check('Q hard lock left sight',{lock:true,hide:'removed'},489,489,['u']);
  check('Q hard lock hidden',{lock:true,hide:'flag'},489,489,['u']);
  check('Q explicit drag overrides lock',{lock:true,move:right},489,489,['u']);
  check('E2 ally manual',{e:true,ally:true,move:[500,170]},0,0,[]);
  check('E2 ally intercept',{e:true,ally:true,intercept:true,move:right},0,0,[]);
  check('Q inside edge',{move:right,lateral:2.34},489,489,['u']);
  check('Q outside edge',{move:right,lateral:2.36},0,0,[]);
  check('E2 inside edge',{move:right,lateral:1.29,e:true},391,391,['u']);
  check('E2 outside edge',{move:right,lateral:1.31,e:true},0,0,[]);
  if(!old)check('E2 expired while aiming',{e:true,expire:true},0);
  const ordinary = [
    check('Ines normal tap',{other:true,tower:true}),
    check('Ines normal drag',{other:true,move:right}),
    check('Ines center-relative drag',{other:true,down:[500,115],move:[500,116]}),
    check('Ines original final delta',{other:true,move:up,up:right})
  ].map(x=>x.command.p);
  assert.deepEqual(ordinary,[{x:0,z:-5},{x:18,z:0},{x:0,z:16/70*18},{x:0,z:-18}]);
  report.summary={cases:rows.length,mode:report.mode,regressionFixed:!old,
    chenLost:Object.fromEntries(rows.filter(x=>!x.input.other).map(x=>[x.name,x.loss])),
    otherOperatorPoints:ordinary};
}
try{
  suite();report.passed=true;
  console.log(tag,report.summary);
} catch(error){
  report.error=error.stack;
  console.error(report.cases.at(-1));
  throw error;
} finally{
  const dir=path.join(root,'reports','ther233');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'input-'+tag+'.json'),JSON.stringify(report,null,2)+'\n');
}
