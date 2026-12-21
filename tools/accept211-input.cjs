'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), Module=require('node:module');
const {spawn}=require('node:child_process'), net=require('node:net');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'), tag=process.argv[2]||'b16';
assert(/^b[1-9]\d*$/.test(tag));
const src=path.join(root,'docs/releases/BOSS-234-'+tag+'-source.json'), meta=require(src),game=path.join(root,meta.game);
const reportDir=path.join(root,'reports/duke234'), file=path.join(reportDir,'input-'+tag+'.json');
const read=f=>fs.readFileSync(path.join(game,f),'utf8'), rt=read('assets/'+meta.runtime), cfg=JSON.parse(read('lan-config.json'));
const {bodyStart,bodyEnd}=browserCoreRange(rt), embedded=rt.slice(bodyStart,bodyEnd);
const networkPath=path.join(reportDir,'network-'+tag+'.json'), network=require(networkPath);
const result={task:'BOSS-234-26',passed:false,tag,runtimeSHA256:W.sha(rt),sourceSHA256:W.fileHash(src),coreSHA256:W.fileHash(path.join(game,'lan-core.cjs')),configSHA256:W.fileHash(path.join(game,'lan-config.json')),serverSHA256:W.fileHash(path.join(game,'lan-server.cjs')),embeddedCoreSHA256:W.sha(embedded),networkSHA256:W.fileHash(networkPath),testSHA256:W.fileHash(__filename),engines:{},assertions:[],
 scope:'Frozen runtime input handlers in a VM with synthetic DOM events and camera axes on sanctuary-forest-185. Actual server and embedded Match ticks. Separate localhost HTTP/SSE check. No physical touch hardware.'};
function check(label,ok){assert(ok,label);result.assertions.push(label);}
const pos=p=>({x:p.x,z:p.z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function part(a,b){
 const i=rt.indexOf(a),j=rt.indexOf(b,i+1);assert(i>=0&&j>i&&j-i<9000,a);return rt.slice(i,j);
}
const client=[
 part('function schemeIsLol21 ()','function schemeRow21 ()'),
 part('function inputGuardComposing155(', 'function inputGuardScope155('),
 part('window.addEventListener("keydown",function(e){if(inputGuardEditable155(e)||inputGuardComposing155(e))return;if(window.__LOAD_UI.blocking)return;', 'window.addEventListener("mousedown",function(e)'),
 part('let lolMoveSentAt21 = 0',"document.addEventListener('contextmenu', function (e)"),
 part('let holdAttack38=false,lastAttack38=0,lastMove38=0;', "window.addEventListener('mousedown',e=>"),
 part('function mobileNormalize149o(', 'function mobileRangePoint149o('),
 part('const MOBILE149O={enabled:false,','function mobileMouse149o('),
 part('const moveBaseMobile149o=lolMoveDir21;', 'function mobileAttack149o('),
 part('function mobileCapture149o(', 'function mobileButton149o('),
 part('const stickMove=e=>{const a=MOBILE149O.stick;', "const attack=mobileButton149o('mobileAttack149o'"),
 part('const touchMoveBase1511=lolMoveDir21;', 'const touchAttackBase1511='),
 part('const moveDir181=lolMoveDir21;', 'function minimapMoveIssue181('),
 part('const mobileMoveBase188=lolMoveDir21;', 'const mobileAttackBase188='),
 'globalThis.phone=MOBILE149O'
].join('\n');
result.clientSegmentsSHA256=W.sha(client);
function events(){
 const list={};
 return {addEventListener(type,fn){(list[type]??=[]).push(fn);},emit(type,props){for(const fn of list[type]||[])fn({target:{tagName:'CANVAS',nodeType:1},preventDefault(){},stopPropagation(){},...props});}};
}
function testCore(Core,kind){
 const m=new Core.Match(structuredClone(cfg),[{id:'a',hero:'duke234',dukeTrialUnlocked:true,team:'A',bot:false},{id:'e',hero:'chen',team:'E',bot:false}],{fillAI:false});
 const p=m.players.find(u=>u.id==='a'), tick=(n=1)=>{for(let i=0;i<n;i++)m.tick(.04);};
 tick(130); // Wait until the spawn barrier opens.
 const out=result.engines[kind]={map:m.map.id,hero:p.hero,movement:[]},test=(msg,ok)=>check(kind+' '+msg,ok);
 const win={...events(),__LOAD_UI:{blocking:false}},doc={...events(),getElementById:id=>id==='select'?{hidden:true,style:{display:'none'}}:null,querySelector:()=>null};
 const stick={...events(),dataset:{},classList:{add(){},remove(){}},querySelector(){return {style:{}};},getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}};
 const commands=[], sandbox={window:win,document:doc,stick,keys:{},SET21:{scheme:'ark'},LAN:{me:p,active:true},INPUT_GUARD155:{},TARGETING181:{},performance:{now:()=>m.t*1000},charX:0,charZ:0,mouseWorld:{},lolMoveTarget21:null,gameResult:null,actionKey21:()=>null,stopAim(){},ensureAudio(){},
 cameraBasis:()=>({forward:{x:1,z:0},right:{x:0,z:1}}),
 lanCmd(c){commands.push({...c,accepted:m.intent(p.id,c)});}};
 test('camera basis',m.map.view9.az===Math.PI*1.5);
 vm.runInNewContext(client,sandbox,{filename:'frozen-input.js'});
 const key=(code,on)=>win.emit(on?'keydown':'keyup',{code}),send=()=>sandbox.sendMove38(),last=()=>commands.at(-1);
 const point=(dest)=>{sandbox.mouseWorld=dest;doc.emit('mousedown',{button:2});};
 const touch=(type,x,y,id=1)=>(type==='pointerdown'?stick:win).emit(type,{pointerType:'touch',pointerId:id,clientX:50+x,clientY:50+y});
 const stop=label=>{const a=pos(p);tick(3);test(label+' release stops',last().type==='move'&&!last().x&&!last().z&&distance(p,a)<.001);};
 Object.assign(p,{x:0,z:0});
 const cases=[['KeyW',1,0],['KeyA',0,-1],['KeyS',-1,0],['KeyD',0,1],['ArrowUp',1,0],['ArrowDown',-1,0],['ArrowLeft',0,-1],['ArrowRight',0,1]];
 function displacement(name,start,x,z){
   const d={x:p.x-start.x,z:p.z-start.z};
   test(name+' position follows input',d.x*x+d.z*z>.15&&Math.abs(d.x*z-d.z*x)<.001);
   out.movement.push({name,start,end:pos(p),command:last()});
 }
 for(const [code,x,z] of cases){
   const a=pos(p);key(code,true);tick(2);displacement(code,a,x,z);key(code,false);stop(code);
 }
 const wall={x:-90,z:-70},goal={x:-70,z:-70};Object.assign(p,wall);
 test('direct segment blocked',!m.nav.walkLine24(wall,goal));
 sandbox.SET21.scheme='lol';point(goal);test('right click issues moveTo',last().type==='moveTo'&&last().accepted&&distance(p.dest,goal)<.01);
 const sent=commands.length;key('KeyW',true);send();key('KeyW',false);
 test('LOL movement does not send keyboard direction or overwrite goal',commands.length===sent);
 sandbox.lolMoveTarget21=null; // clear client marker only, so periodic neutral movement reaches Match.intent
 let beats=0,peak=0,deviation=0;
 for(let i=0;i<150&&p.dest;i++){
   send();assert(last().accepted&&last().type==='move'&&!last().x&&!last().z&&p.dest,'neutral packet must retain active path');
   beats++;tick();peak=Math.max(peak,p.path?.length||0);deviation=Math.max(deviation,Math.abs(p.z-wall.z));
   assert(m.nav.walkClear24(p.x,p.z),'blocked tile entered');
 }
 out.path={wall,goal,peak,deviation,beats,finish:pos(p)};
 test('idle heartbeats retain obstacle detour and arrive',beats>5&&peak>1&&deviation>1&&!p.dest&&distance(p,goal)<1.5);
 point(wall);tick(2);assert(p.dest);sandbox.SET21.scheme='ark';key('KeyW',true);
 test('keyboard cancels path',!p.dest&&!p.path);key('KeyW',false);stop('cancel path');
 Object.assign(p,{x:0,z:0});sandbox.phone.enabled=true;
 touch('pointerdown',0,0);touch('pointermove',4,3);send();stop('joystick deadzone');
 for(const [name,x,z] of cases.slice(0,4)){
   const a=pos(p);touch('pointermove',80*z,-80*x);touch('pointermove',-80*z,80*x,8);send();
   test('stick '+name+' normalized and ignores second finger',Math.abs(Math.hypot(last().x,last().z)-1)<.001);
   tick(2);displacement('stick '+name,a,x,z);
 }
 touch('pointerup',0,0);stop('stick up');touch('pointerdown',0,-80);send();tick(2);touch('pointercancel',0,-80);stop('stick cancel');
 test('all commands accepted',commands.every(c=>c.accepted));out.commandCount=commands.length;
}

async function run(){
 for(const k of ['runtimeSHA256','configSHA256','coreSHA256','embeddedCoreSHA256'])assert.equal(result[k],meta[k],k);
 assert.equal(result.serverSHA256,meta.roots['lan-server.cjs'].sha256);
 for(const k of ['runtimeSHA256','configSHA256','coreSHA256','sourceSHA256','serverSHA256'])assert.equal(result[k],network[k],k);
 check('same-build SSE evidence',network.passed&&network.full>0&&network.delta>0&&W.fileHash(path.join(root,'tools/test-duke234-network.cjs'))===network.testSHA256);
 const mod=new Module(path.join(game,'input-offline.cjs'));mod.filename=mod.id;mod.paths=Module._nodeModulePaths(game);mod._compile(embedded,mod.filename);
 testCore(require(path.join(game,'lan-core.cjs')),'server');testCore(mod.exports,'offline');
 assert.deepEqual(result.engines.server,result.engines.offline);
 await live();
 result.passed=true;
 fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n');
 console.log(file,result.assertions.length,result.online);
}
run().catch(err=>{console.error(err.stack);process.exitCode=1;});

// Reuse the hash-checked local host, authentication and SSE setup of the
// network test, running only its setup and teardown around this movement case.
// No changes to the game, HTTP server or original acceptance report.
async function live(){
 const fixture=path.join(root,'tools/test-duke234-network.cjs'),s=fs.readFileSync(fixture,'utf8');
 const begin=s.indexOf('    const start=row(owner,owner.id);'),end=s.indexOf('  }finally{clearInterval(heartbeat);');
 assert(begin>0&&end>begin);
 const inject=async ({owner,row,cmd,api,until,delay})=>{
    const player=()=>row(owner,owner.id);
    await until(()=>owner.snap.time>5.3,'spawn barrier opens');
    const start=pos(player()),goal={x:start.x+17,z:start.z+17};
    const go=await cmd(owner,{type:'moveTo',...goal});
    check('live click accepted',go.accepted);
    await until(()=>distance(start,player())>1,'route started',4000);
    const before=pos(player());
    for(let i=0;i<3;i++){
      await api('heartbeat',{},owner);
      const idle=await cmd(owner,{type:'move',x:0,z:0});
      assert(idle.accepted,'live idle accepted');await delay(85);
    }
    await until(()=>distance(before,player())>2,'route after heartbeat',3000);
    const after=pos(player());
    check('live three HTTP heartbeats and idle commands retain path',distance(after,goal)+1<distance(before,goal));
    result.online={transport:'localhost HTTP/SSE',actor:player().hero,start,goal,before,after,heartbeats:3,neutralCommands:3,delta:owner.delta};
 };
 const setup=s.slice(0,begin).replace('tag=process.argv[2];','tag=fixtureTag;');
 const cleanup=s.slice(end,s.indexOf('run().catch(',end));
 assert(cleanup.includes('host.kill()'));
 await new Function('require','__dirname','__filename','fixtureTag','inject',setup+'await inject({owner,row,cmd,api,until,delay});\n'+cleanup+'\nreturn run()')(require,__dirname,fixture,tag,inject);
}

