'use strict';
// Executes the shipped input scheduler/adapters and deduplication against the
// actual Match/navigation. Rendering is omitted; this is not a browser/WAN test.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),vm=require('node:vm');
const P=require('./movement.cjs');
const root=path.resolve(__dirname,'../..');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const fileHash=p=>hash(fs.readFileSync(p));
const args=process.argv.slice(2),options={};
for(const a of args){const m=/^--(game|out)=(.+)$/.exec(a);assert(m&&!options[m[1]],'Use unique --game= or --out= options');options[m[1]]=m[2];}
const game=path.resolve(root,options.game||'game');
const meta=read(path.join(root,'docs/releases/2.0.3-source.json'));
const manifest=read(path.join(game,'assets-manifest.json'));
const runtimes=Object.keys(manifest).filter(k=>/^runtime-05-[a-f0-9]+\.js$/.test(k));
assert.equal(runtimes.length,1,'One installed runtime');
const runtimeFile=path.join(game,'assets',runtimes[0]),coreFile=path.join(game,'lan-core.cjs'),configFile=path.join(game,'lan-config.json');
const source=fs.readFileSync(runtimeFile,'utf8'),configText=fs.readFileSync(configFile,'utf8');
assert.equal(fileHash(coreFile),meta.coreSHA256,'R1 must not change the authority');
assert.equal(hash(configText),meta.configSHA256,'R1 must not change combat/map config');
if(!options.game)assert.equal(hash(source),meta.runtimeSHA256,'Frozen 203 input');
else assert(source.includes(P.BEGIN),'Installed candidate must already contain the fix');
const base=P.stripRuntime(source),fixed=P.patchRuntime(source),Core=require(coreFile);
if(options.game)assert.equal(fixed,source,'No in-memory repatch may hide an installed candidate error');
const cases=[];
function test(id,fn){const detail=fn();cases.push({id,passed:true,...(detail?{detail}:{})});}
const copy=x=>JSON.parse(JSON.stringify(x));
const point=p=>({x:p.x,z:p.z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function between(text,start,end){const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert(a>=0&&b>a,'Exact input extraction: '+start);assert.equal(text.indexOf(start,a+start.length),-1,'Unique input extraction: '+start);return text.slice(a,b);}
function make(runtime=fixed,{remote=false,mobile=false,start=[-130,-140]}={}){
  const m=new Core.Match(JSON.parse(configText),[{id:'perf204-human',team:'A',hero:'wisdel',bot:false},{id:'perf204-opponent',team:'E',hero:'wisdel',bot:false}],{fillAI:false});
  // Past the shipped opening-fountain position guard, so the fixtures can put
  // both teams at actual wall/junction coordinates without replacing navigation.
  m.t=10;
  const p=m.players[0],enemy=m.players[1];Object.assign(p,m.nav.resolve(...start));Object.assign(enemy,m.nav.resolve(120,120));
  assert.deepEqual(point(p),m.nav.resolve(...start),'Fixture position must not be altered by the opening guard');
  const calls=[],refreshes=[],windowEvents={},documentEvents={},panel={hidden:true};
  const LAN={active:true,me:p,id:p.id,token:remote?'session-before':null,lastInput:0,views:new Map()};
  const context={console,Math,URLSearchParams,location:{search:''},clock:0,LAN,keys:{},SET21:{scheme:'lol'},charX:p.x,charZ:p.z,mouseWorld:{x:p.x,z:p.z},aiming:-1,gameResult:null,selectHero:()=>{},stopAim:()=>{},MOBILE149O:{enabled:mobile,vector:{x:0,y:0}},TARGETING181:{},commandSerial200:0,moveSerial200:0,
    cameraBasis:()=>({right:{x:1,z:0},forward:{x:0,z:1}}),
    performance:{now:()=>context.clock},
    window:{addEventListener:(type,fn)=>(windowEvents[type]??=[]).push(fn)},
    document:{getElementById:id=>id==='lanPanel'?panel:null,addEventListener:(type,fn)=>(documentEvents[type]??=[]).push(fn)},
    mobilePlayable149o:()=>LAN.active&&LAN.me?.alive,
    healing200:()=>false,candidates200:()=>enemy,oldIssue:()=>{throw Error('Unexpected offline fallback');},
    baseAttack:{legacyAttack194:()=>{throw Error('Unexpected healing fallback');}},
    __dispatch(c){calls.push({at:context.clock,command:copy(c)});if(c.type==='moveTo'||c.type==='move'&&Math.hypot(c.x||0,c.z||0)>.05)context.moveSerial200++;if(['moveTo','attack','recall','skill'].includes(c.type))context.commandSerial200++;return m.intent(p.id,c);}
  };
  context.local23=remote?null:{intent(id,c){refreshes.push({at:context.clock,command:copy(c)});return m.intent(id,c);}};
  const branch=runtime.includes(P.NEW)?P.NEW:P.OLD;
  assert(runtime.includes(branch));
  const program=[
    'let lolMoveTarget21=null;function schemeIsLol21(){return SET21.scheme===\'lol\';}',
    between(runtime,'function movementKey177(code)','/* 右键移动目标'),
    between(runtime,'function lolMoveDir21 () {','function schemeRow21'),
    between(runtime,'function lolMoveIssue21 () {',"document.addEventListener('mousedown',"),
    'function lanCmd(c){return __dispatch(c);}function lanFrame(dt,now){'+branch+'}',
    between(runtime,'let holdAttack38=false,lastAttack38=0,lastMove38=0;','const select38=selectHero;'),
    between(runtime,'function mobileWorldVector149o(dx,dy,basis)','function mobileRangePoint149o'),
    between(runtime,'const moveBaseMobile149o=lolMoveDir21;','function mobileAttack149o(){'),
    between(runtime,'const mobileMoveBase188=lolMoveDir21;','const mobileAttackBase188=mobileAttack149o;'),
    between(runtime,'const MOVEMENT_PERFORMANCE173={enabled:true','/* MOVEMENT_PERFORMANCE173_END */'),
    between(runtime,'const baseAttack=window.__ATTACK_TARGETING199','window.__TARGETING181.attack=issueAttack181;window.__ATTACK_TARGETING199=').split('const oldIssue=issueAttack181;')[1]
  ].join('\n');
  vm.createContext(context);vm.runInContext(program,context,{filename:'actual-input-chains204.js'});
  let accumulator=0;
  const run=code=>vm.runInContext(code,context);
  function frame(ms=1000/60){context.clock+=ms;run('lanFrame('+ms/1000+',clock)');accumulator+=ms/1000;while(accumulator>=.05-1e-9){m.tick(.05);accumulator-=.05;assert(m.nav.walkClear24(p.x,p.z),'Authority must stay outside real terrain');}}
  function advance(seconds){for(let t=0;t<seconds*1000-1;t+=1000/60)frame();}
  function click(target){Object.assign(context.mouseWorld,target);return run('lolMoveIssue21()');}
  function key(code,on){context.keys[code]=on;for(const fn of windowEvents[on?'keydown':'keyup']||[])fn({code,repeat:false,target:{tagName:'CANVAS'}});}
  return {m,p,enemy,LAN,context,calls,refreshes,panel,run,frame,advance,click,key,windowEvents,stats:()=>copy(context.window.__MOVEMENT_PERFORMANCE173.status())};
}

test('patch-unique-anchors-and-exact-reversal',()=>{
  assert.equal(P.stripRuntime(fixed),base);assert.equal(P.patchRuntime(fixed),fixed);assert.equal(P.stripRuntime(base),base);
  assert.equal(fixed,base.replace(P.OLD,P.NEW),'Only the obsolete sender changes');
  assert.throws(()=>P.patchRuntime(base.replace(P.OLD,P.OLD+P.OLD)),/Expected one/);
  assert.throws(()=>P.patchRuntime(base.replace(P.REQUIRED[0],P.REQUIRED[0].replace('if(_ld21&&','if(false&&'))),/Expected one/);
  assert.throws(()=>P.stripRuntime(fixed.replace('Input is sent only','Input was changed')),/unchanged movement patch/);
  return {patchBytes:Buffer.byteLength(fixed)-Buffer.byteLength(base),fullRuntimeCompiles:true};
});
test('negative-control-original-80ms-overwrites-real-Astar-path',()=>{
  const h=make(base);h.click({x:-110,z:-120});h.m.tick(.05);assert(h.p.dest&&h.p.path?.length>1);const before=copy(h.p.path);h.advance(.15);
  assert.equal(h.p.dest,null);assert.equal(h.p.path,null);assert(h.calls.some(r=>r.command.type==='move'&&Math.hypot(r.command.x,r.command.z)>.05));
  return {pathBefore:before.length,pathAfter:h.p.path,commands:h.calls.length};
});
test('wall-corner-real-route-remains-authoritative-with-no-direction-churn',()=>{
  const h=make();const start=point(h.p);assert(!h.m.nav.walkLine24(start,{x:-110,z:-120}));h.click({x:-110,z:-120});h.m.tick(.05);assert(h.p.path.length>1);const dest=copy(h.p.dest);h.advance(1.5);
  assert.deepEqual(h.p.dest,dest);assert(h.p.path?.length);assert(distance(h.p,start)>1);assert.equal(h.calls.length,1);assert.equal(h.refreshes.length,0);assert.equal(h.stats().edges,0);
  return {distance:distance(h.p,start),remainingPath:h.p.path.length,immediateCommands:h.calls.length};
});
test('junction-continuous-rightclicks-latest-resolved-goal-wins',()=>{
  const h=make(fixed,{start:[-41.78603994,-20]});const goals=[{x:-20,z:-40},{x:-28,z:-47},{x:-20,z:-40},{x:-15,z:-32}];
  for(const raw of goals){h.click(raw);const goal=h.m.nav.resolve(raw.x,raw.z);h.advance(.25);assert.deepEqual(h.p.dest,goal);assert(h.p.path?.length);}
  assert.equal(h.calls.filter(r=>r.command.type==='moveTo').length,goals.length);assert(!h.calls.some(r=>r.command.type==='move'));return {goals:goals.length,final:point(h.p),destination:h.p.dest};
});
test('blocked-raw-target-server-resolution-is-not-overwritten-by-raw-direction',()=>{
  const h=make();const raw={x:-120,z:-120},resolved=h.m.nav.resolve(raw.x,raw.z);assert(!h.m.nav.walkClear24(raw.x,raw.z));assert(distance(raw,resolved)>1.5);h.click(raw);h.advance(.6);
  assert.deepEqual(h.p.dest,resolved);assert(h.p.path?.length);assert.equal(h.calls.length,1);return {raw,resolved,path:h.p.path.length};
});
test('explicit-click-at-self-stops-without-resurrecting-old-path',()=>{
  const h=make();h.click({x:-110,z:-120});h.advance(.2);const stopAt=point(h.p);h.click(stopAt);h.advance(.4);
  assert.equal(h.p.dest,null);assert.equal(h.p.path,null);assert(distance(stopAt,h.p)<.05);assert.equal(h.run('lolMoveTarget21'),null);assert.equal(Math.hypot(h.p.input.x,h.p.input.z),0);
  return {distanceAfterStop:distance(stopAt,h.p)};
});
test('accepted-targeted-attack-cancels-route-and-does-not-regain-stale-goal',()=>{
  const h=make(fixed,{start:[-20,-20]});h.click({x:10,z:10});h.advance(.1);Object.assign(h.enemy,h.m.nav.resolve(h.p.x+3,h.p.z));h.p.cd=0;
  assert(h.run('issueAttack181(clock)'),'Actual accepted-attack callback must succeed: '+JSON.stringify({commands:h.calls,me:{basicAttackCd199:h.p.basicAttackCd199,cd:h.p.cd,attack188:h.p.attack188},visible:h.m.visible('A',h.enemy),enemy:point(h.enemy)}));assert.equal(h.run('lolMoveTarget21'),null);h.advance(.15);
  assert.equal(h.p.dest,null);assert.equal(h.p.path,null);assert.equal(h.p.target,h.enemy.id);assert(!h.calls.some(r=>r.command.type==='move'&&Math.hypot(r.command.x,r.command.z)>.05));return {target:h.p.target,commands:h.calls.map(r=>r.command.type)};
});
test('recall-clears-navigation-and-new-rightclick-explicitly-cancels-recall',()=>{
  const h=make();h.click({x:-110,z:-120});h.advance(.1);assert(h.run("lanCmd({type:'recall'})"));assert.equal(h.p.dest,null);h.advance(.2);assert(h.p.recall);assert.equal(h.p.dest,null);
  h.click({x:-110,z:-120});assert.equal(h.p.recall,null);h.advance(.15);assert(h.p.dest&&h.p.path?.length);return {recallCancelledByNewOrder:true};
});
test('WASD-keydown-and-keyup-still-send-immediate-move-and-stop',()=>{
  const h=make(fixed,{start:[-20,-20]});h.click({x:20,z:20});h.run("SET21.scheme='ark';movementReset177()");h.key('KeyW',true);assert.equal(h.p.dest,null);assert.equal(h.p.input.z,1);h.advance(.3);const atRelease=point(h.p);h.key('KeyW',false);assert.equal(h.p.input.z,0);h.advance(.3);assert(distance(h.p,atRelease)<.05);
  const moves=h.calls.filter(r=>r.command.type==='move');assert(moves.some(r=>r.command.z===1)&&moves.some(r=>r.command.z===0));return {immediateEdges:h.stats().edges,authorityRefreshes:h.refreshes.length};
});
test('40ms-scheduler-is-single-producer-and-mobile-adapter-retains-real-vector',()=>{
  const h=make(fixed,{mobile:true,start:[-20,-20]});h.context.MOBILE149O.vector={x:.4,y:-.2};h.advance(.3);
  const all=h.calls.concat(h.refreshes);assert(all.length>=5&&all.length<=7,'Only one 40ms chain, not the additional 80ms chain');for(const r of all){assert.equal(r.command.type,'move');assert.equal(r.command.x,.4);assert.equal(r.command.z,.2);}assert.equal(h.p.input.x,.4);assert.equal(h.p.input.z,.2);
  h.context.MOBILE149O.vector={x:0,y:0};h.run('sendMove38()');assert.equal(h.p.input.x,0);assert.equal(h.p.input.z,0);return {beforeReleaseCommands:all.length,adapter:'original MOBILE149O sendMove38 + final mobileMoveBase188',authoritativeInputStopped:true};
});
test('remote-heartbeats-disconnect-and-new-session-remain-through-existing-dedup',()=>{
  const h=make(fixed,{remote:true,start:[-20,-20]});h.run("SET21.scheme='ark'");h.key('KeyW',true);h.advance(.5);let moves=h.calls.filter(r=>r.command.type==='move');assert(moves.length>=4&&moves.length<=6);for(let i=1;i<moves.length;i++)assert(moves[i].at-moves[i-1].at<=151);
  const count=h.calls.length;h.LAN.active=false;h.advance(.2);assert.equal(h.calls.length,count);const edges=h.stats().edges;h.LAN.token='session-after';h.LAN.active=true;h.run('sendMove38()');assert.equal(h.calls.length,count+1);assert.equal(h.stats().edges,edges+1);
  h.run("SET21.scheme='lol'");h.click({x:10,z:10});const after=h.calls.length;h.advance(.2);assert(h.p.dest);assert.equal(h.calls.length,after);return {heartbeats:moves.length,newSessionForwardsImmediately:true,transport:'captured payloads into real Match; no WAN claim'};
});
test('panel-blocking-and-death-guards-preserved-in-existing-sender',()=>{
  const h=make(fixed,{start:[-20,-20]});h.run("SET21.scheme='ark'");h.context.keys.KeyW=true;h.panel.hidden=false;h.run('sendMove38()');assert.equal(Math.hypot(h.p.input.x,h.p.input.z),0);h.panel.hidden=true;h.p.alive=false;const count=h.calls.length;h.advance(.2);assert.equal(h.calls.length,count);return {blockedAndDeadDoNotSendDirectionalInput:true};
});

assert.equal(fileHash(runtimeFile),hash(source),'Input runtime must remain unchanged');
assert.equal(fileHash(coreFile),meta.coreSHA256);assert.equal(fileHash(configFile),meta.configSHA256);
const report={schema:1,task:'PERF-002',requirement:'PERF-002-R1',passed:true,createdAt:new Date().toISOString(),mode:options.game?'exact-installed-candidate':'in-memory-maintenance-patch-on-frozen-203',runtimeSHA256:hash(fixed),inputRuntimeSHA256:hash(source),coreSHA256:meta.coreSHA256,configSHA256:meta.configSHA256,patchSHA256:fileHash(path.join(__dirname,'movement.cjs')),testSHA256:fileHash(__filename),sourceUnchanged:true,cases,limitations:['Input VM executes extracted shipped senders, event handlers, mobile adapters and movement deduplication; rendering and unrelated DOM are omitted.','All intents/ticks/navigation/collision use the actual frozen Match/config. Remote transport is captured locally; this does not establish HTTP/SSE, reconnect transport or WAN performance.','Normal-entry PC/mobile browser and performance acceptance remain separate candidate checks.']};
const out=path.resolve(root,options.out||'reports/perf002/movement.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,cases:cases.length,mode:report.mode,runtimeSHA256:report.runtimeSHA256,patchSHA256:report.patchSHA256,report:out,reportSHA256:fileHash(out)}));
