'use strict';
// FX251-07. Run node tools/fx251/keys-test.cjs b1.
// Movement checks adapted from tools/accept211-input.cjs and the local SSE
// handshake from tools/op250/network.cjs. The game directory is read-only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net'),cp=require('node:child_process'),vm=require('node:vm'),Module=require('node:module');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const info=json('.local/fx251/'+tag+'.json'),meta=json(info.source),fp=info.fingerprint,game=path.resolve(info.game);
const output='reports/fx251/'+tag+'/keys.json',dir='reports/fx251/'+tag+'/keys';
fs.mkdirSync(dir,{recursive:true});
const cfg=json(path.join(game,'lan-config.json')),rt=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8'),runtime=rt;
const {bodyStart,bodyEnd}=browserCoreRange(rt),embedded=rt.slice(bodyStart,bodyEnd);
const result={passed:false,task:'FX251-07',tag,runtimeSHA256:W.sha(rt),fingerprint:fp,sourceSHA256:W.fileHash(info.source),
 harnessSHA256:W.fileHash(__filename),patchSHA256:W.fileHash(path.join(__dirname,'keys.cjs')),
 coreSHA256:W.fileHash(path.join(game,'lan-core.cjs')),configSHA256:W.fileHash(path.join(game,'lan-config.json')),embeddedCoreSHA256:W.sha(embedded),
 serverSHA256:W.fileHash(path.join(game,'lan-server.cjs')),engines:{},cases:[],shots:[],assertions:[],errors:[],matches:[],
 method:'Edge on loopback, quick deploy, keyboard and simulated touch. CDP observes live slot bindings and commands. Match positions and ranks are staged for casts. Frozen dispatcher VM checks movement using the real offline and server cores. Local HTTP with SSE deltas verifies heartbeat.'};
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function until(fn,label,timeout=28000){const end=Date.now()+timeout;do{if(await fn())return;await delay(40);}while(Date.now()<end);throw Error('Timeout: '+label);}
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
 const m=new Core.Match(structuredClone(cfg),[{id:'a',hero:'qiubai',team:'A',bot:false},{id:'e',hero:'chen',team:'E',bot:false}],{fillAI:false});
 const p=m.players.find(u=>u.id==='a'), tick=(n=1)=>{for(let i=0;i<n;i++)m.tick(.04);};
 tick(130); // Wait until the spawn barrier opens.
 const out=result.engines[kind]={map:m.map.id,hero:p.hero,movement:[]},test=(msg,ok)=>check(kind+' '+msg,ok);
 const win={...events(),__LOAD_UI:{blocking:false}},doc={...events(),getElementById:id=>id==='select'?{hidden:true,style:{display:'none'}}:null,querySelector:()=>null};
 const stick={...events(),dataset:{},classList:{add(){},remove(){}},querySelector(){return {style:{}};},getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}};
 const commands=[], sandbox={window:win,document:doc,stick,keys:{},SET21:{scheme:'ark'},LAN:{me:p,active:true},INPUT_GUARD155:{},TARGETING181:{},performance:{now:()=>m.t*1000},charX:0,charZ:0,mouseWorld:{},lolMoveTarget21:null,gameResult:null,actionKey21:()=>null,keyLayout251:()=>({skills:[]}),stopAim(){},ensureAudio(){},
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


async function logic(){
 assert.equal(result.sourceSHA256,info.sourceSHA256);assert.equal(W.fileHash(info.inventory),info.inventorySHA256);
 for(const name of ['runtimeSHA256','configSHA256','coreSHA256']){assert.equal(result[name],fp[name]);assert.equal(result[name],meta[name]);}
 assert.equal(result.serverSHA256,meta.roots['lan-server.cjs'].sha256);
 assert.equal(meta.version,'2.5.1');
 const mod=new Module(path.join(game,'input-offline.cjs'));mod.filename=mod.id;mod.paths=Module._nodeModulePaths(game);mod._compile(embedded,mod.filename);
 testCore(require(path.join(game,'lan-core.cjs')),'server');testCore(mod.exports,'offline');
 assert.deepEqual(result.engines.server,result.engines.offline);
 for(const id of ['keyboard-directions','point-and-click','stop-cancel','obstacle-routes','touch-direction'])result.cases.push({id,passed:true,engines:['server','offline']});
 console.log('Matched both cores',result.assertions.length);
}
async function live(){
  const begin=runtime.indexOf('function lanDiff41('),end=runtime.indexOf('function lanSyncNet41(',begin);
  assert(begin>=0&&end>begin);
  const mergeSource=runtime.slice(begin,end)+';return lanDiff41';
  fs.mkdirSync(path.dirname(output),{recursive:true});
  const work=path.resolve(dir);
  const portProbe=net.createServer();
  await new Promise(ok=>portProbe.listen(0,'127.0.0.1',ok));
  const port=portProbe.address().port;
  await new Promise(ok=>portProbe.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(work,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(work,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'}),sessions=[];
  let heartbeat;
  async function api(action,body,session,expected=200){
    const r=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-ark-client-capabilities':meta.capability,...(session?{Authorization:'Bearer '+session.token}:{})},body:JSON.stringify(body)});
    const data=await r.json();assert.equal(r.status,expected,action+' '+JSON.stringify(data).slice(0,300));return data;
  }
  const names=['qiubai','hellagur'];
  async function listen(info,spectator=false){
    const c={...info,spectator,controller:new AbortController(),full:0,delta:0,actions:new Set(),delays:[],shown:new Set()},merge=new Function('LAN',mergeSource)({acc41:null});
    sessions.push(c);
    const endpoint=spectator?'spectator-stream':'events';
    const stream=await fetch(base+'/api/'+endpoint+'?token='+encodeURIComponent(c.token)+'&cap202='+encodeURIComponent(meta.capability),{signal:c.controller.signal});assert(stream.ok);
    c.done=(async()=>{let buf='';const decoder=new TextDecoder();
      for await(const chunk of stream.body){buf+=decoder.decode(chunk,{stream:true});let boundary;
        while((boundary=buf.indexOf('\n\n'))>=0){const packet=buf.slice(0,boundary);buf=buf.slice(boundary+2);
          for(const line of packet.split('\n').filter(l=>l.startsWith('data:'))){const v=JSON.parse(line.slice(5));
            if(v.room)c.room=v.room;if(!v.snapshot)continue;
            if(v.delta){c.delta++;c.snap=merge(c.snap,v.snapshot);}else{c.full++;c.snap=v.snapshot;}
            for(const u of c.snap.units)if(u.kind==='hero'&&names.includes(u.hero))c.shown.add(u.hero);
            for(const ev of c.snap.events||[])if(ev.op250)c.actions.add(ev.op250);
            if(spectator&&v.sourceTime)c.delays.push(v.serverTime-v.sourceTime);
          }
        }
      }
    })().catch(e=>{if(!c.controller.signal.aborted)c.error=e;});return c;
  }
  const row=(c,id=c.id)=>c.snap?.units.find(u=>u.id===id),cmd=(c,data)=>api('command',data,c);
  try{
    await until(async()=>{try{return(await fetch(base+'/api/status')).ok;}catch{return false;}},'start server');
    const status=await(await fetch(base+'/api/status')).json(),cap=await(await fetch(base+'/api/capabilities')).json();
    assert.equal(status.build,meta.build);assert.equal(cap.capability,meta.capability);
    const map=status.maps.find(m=>m.teamSize===5);
    const infos=[await api('create',{hero:names[0],name:'测试1',team:'A',mapId:map.id,fillAI:false,bpEnabled:false,dev:true,d41:true})];
    const code=infos[0].room.code;
    for(let i=1;i<names.length;i++)infos.push(await api('join',{code,name:'测试'+(i+1),hero:names[i],team:'E',d41:true}));
    const players=await Promise.all(infos.map(info=>listen(info)));
    const [owner]=players;
    heartbeat=setInterval(()=>{for(const c of sessions)if(!c.controller.signal.aborted)api('heartbeat',{},c).catch(()=>{});},2200);
    for(const c of players)await api('ready',{ready:true},c);
    const config=await api('config',{},owner);
    for(const h of names)assert.equal(config.heroes[h].skills.length,3);
    await api('start',{},owner);for(const c of players)await api('loaded',{progress:100},c);
    await until(()=>players.every((c,i)=>c.room.phase==='playing'&&row(c)?.hero===names[i]),'ready/loaded');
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

    assert(owner.delta>0&&!owner.error);
    result.cases.push({id:'online-heartbeat',passed:true,heartbeats:3,delta:owner.delta});
    for(const c of sessions)c.controller.abort();clearInterval(heartbeat);
    console.log('Local heartbeat',result.online);
    await browserTest(base);
  }finally{clearInterval(heartbeat);for(const c of sessions)c.controller.abort();host.kill();await Promise.allSettled(sessions.map(c=>c.done));}
}

function roster(){
 const helpers=part('function special251(id)','function keyLayout251(');
 const scope={};vm.runInNewContext(helpers,scope);
 const defaults=part('const DEFAULT_KEYS21=', 'const KEYBINDS21=');
 const scheme=part('function lolKeys21 ()','function schemeIsLol21 ()');
 const preset=vm.runInNewContext(defaults+"DEFAULT_KEYS21.beacon1512='KeyZ';DEFAULT_KEYS21.amiyaShift1512='KeyG';let LOL_KEYS21;"+scheme+';({ark:DEFAULT_KEYS21,lol:lolKeys21()})');
 result.roster=[];
 for(const [id,h] of Object.entries(cfg.heroes))for(const s of ['ark','lol'])for(const custom of [false,true]){
   const lol=s==='lol',keys={...preset[s],...(custom?{skill0:'KeyX',skill1:'KeyV',skill2:'KeyU',summon1:'KeyL'}:{})};
   const prev=JSON.stringify(keys),layout=JSON.parse(JSON.stringify(scope.resolve251(id,lol,keys)));
   const expected=custom?['KeyX','KeyV','KeyU']:h.extraSkill202?['KeyQ',lol?'KeyW':'Space','KeyR']:lol&&id!=='amiya'?['KeyQ','KeyW','KeyE']:['KeyQ','KeyE','KeyR'];
   if(h.extraSkill202)expected.push('KeyE');
   assert.deepEqual(layout.skills,expected,id+' '+s);
   const all=[...layout.skills,...layout.summon,keys.recall,keys.heal,keys.shop];if(id==='amiya')all.push(layout.shiftKey);
   assert.equal(new Set(all).size,all.length,id+' collisions');assert.equal(JSON.stringify(keys),prev);
   result.roster.push({id,scheme:s,custom,previewOnly:!!h.previewOnly,...layout});
 }
 assert(result.roster.length>=180);
}
async function testPage(browser,origin,id,mobile=false){
 const four=!!cfg.heroes[id].extraSkill202,pc=!mobile;
 const resultCase={id,device:mobile?'mobile-simulated':'pc',states:[],commands:[]};result.matches.push(resultCase);
 const page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(66000);
 page.on('pageerror',e=>result.errors.push(String(e.stack||e).slice(0,620)));
 const tap=async locator=>mobile?locator.tap():locator.click();
 const wait=(fn,arg,timeout=14000)=>page.waitForFunction(fn,arg,{timeout});
 async function shot(name){
   const label=(pc?'pc':'mobile')+'-'+id+'-'+name,file=dir+'/'+label+'.png';
   await page.screenshot({path:file,timeout:18000});
   result.shots.push({label,path:file,sha256:W.fileHash(file)});
 }
 try{
  await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');});
  const url=origin+'/assets/'+meta.runtime;
  const served=page.waitForResponse(r=>r.url()===url&&r.ok()).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking);
  resultCase.servedSHA256=await served;assert.equal(resultCase.servedSHA256,fp.runtimeSHA256);
  result.servedSHA256=resultCase.servedSHA256;
  const cdp=await page.context().newCDPSession(page);
  const marker="const s=local23.snapshot('A');LAN.snapshot=s;lanSync(s);SNAPSHOT_PERF1513.snapshots++";
  assert.equal(rt.split(marker).length,2);
  const where=rt.slice(0,rt.indexOf(marker)).split('\n');
  await cdp.send('Debugger.enable');
  const expression='window.keysTest251??={m:local23,lan:LAN,sync:syncLocal23,project:worldToScreen,buttons:()=>tacticalUI,keys:()=>[0,1,2,3].map(i=>actionKey21("skill"+i)),aim:()=>aiming,focus(x,z){charX=x;charZ=z;follow=true;updateCamPose()}}';
  await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:where.length-1,columnNumber:where.at(-1).length,condition:'('+expression+',false)'});
  await tap(page.locator('.heroCard[data-search234*="'+id+'"]').first());
  await tap(page.locator('#draftQuick149s'));
  await page.locator('#matchDeployment .deployCard.mine[data-hero="'+id+'"]').waitFor({state:'visible'});
  await page.locator('#matchDeployment').waitFor({state:'hidden'});
  await page.waitForFunction(k=>window.keysTest251?.lan.me?.hero===k&&window.__TACTICALUI?.state().hero===k&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active,id);
  await cdp.send('Debugger.disable');await cdp.detach();
  const initial=await page.evaluate(()=>{
    const api=keysTest251,m=api.m,p=m.players.find(u=>u.id===api.lan.id),q=m.players.find(u=>u.team!==p.team);
    const send=m.intent;api.commands=[];
    m.intent=function(id,c,...rest){const accepted=send.call(m,id,c,...rest);
     if(id===p.id&&!['move','moveTo'].includes(c.type))api.commands.push({type:c.type,i:c.i,accepted,sim:m.t});return accepted;};
    m.ai=()=>{};m.wave=999999;m.t=40;
    for(const u of m.players){u.bot=false;u.cd=999;u.input={x:0,z:0};u.moveTo=null;u.auto=null;u.target=null;}
    function prepare(active=true){
      Object.assign(p,{x:0,z:-7.6,level:18,points:active?1:13,skillLv:active?[4,4,2]:[0,0,0],skillCd:[0,0,0],cd:999});
      m.stats(p);Object.assign(p,{hp:p.maxHp,mp:p.maxMp});
      if(q)Object.assign(q,{x:0,z:-1.3,hp:q.maxHp});
      api.focus(p.x,p.z);api.sync();
      const at=api.project(0,0,-1.3);return {x:at.x,y:at.y};
    }
    api.prepare=prepare;prepare(false);
    return {scheme:__ARK21.settings.scheme,hero:p.hero,keys:api.keys(),skills:__TACTICALUI.state().skills};
  });
  resultCase.initial=initial;
  const state=async(name,expected,aux)=>{
    await page.waitForTimeout(390);
    const s=await page.evaluate(({four,mobile})=>{
      const read=node=>node?.textContent||null,u=keysTest251.buttons();
      const caps= four?[...document.querySelectorAll('#talulah202-preview-hud .t202-key')].map(read):
       mobile?[0,1,2].map(i=>document.getElementById('mobileSkill'+i).getAttribute('aria-label').split(' ')[0]):u.slots.map(v=>read(v.btn.querySelector('kbd')));
      return {scheme:__ARK21.settings.scheme,caps,codes:keysTest251.keys(),aux:u.aux.map(v=>read(v.btn.querySelector('kbd'))),learn:u.slots.map(v=>v.learn.title),recall:read(document.querySelector('#recallButton kbd')),shop:read(document.querySelector('[data-tool="shop"] kbd')),saved:JSON.parse(localStorage.getItem('ark-settings21')||'{}').keys};
    },{four,mobile});
    resultCase.states.push({name,...s});
    console.log(id,pc?'pc':'touch',name,s.caps,s.aux,s.recall);
    assert.deepEqual(s.caps,expected);
    if(pc){
      assert.deepEqual((four?[0,1,3,2]:[0,1,2]).map(i=>s.codes[i]==='Space'?'空格':s.codes[i].slice(3)),expected);
      if(!four)for(let i=0;i<3;i++)assert(s.learn[i].includes('Ctrl + '+expected[i]));
      assert.deepEqual(s.aux,aux);assert.equal(s.recall,s.scheme==='lol'?'B':'T');assert.equal(s.shop,s.scheme==='lol'?'P':'B');
    }
    await shot(name);return s;
  };
  const checkCmd=async(type,i,action)=>{
    const cursor=await page.evaluate(()=>keysTest251.commands.length);
    await action();
    await wait(({cursor,type,i})=>keysTest251.commands.slice(cursor).some(c=>c.type===type&&c.i===i),{cursor,type,i},7000);
    const sent=await page.evaluate(cursor=>keysTest251.commands.slice(cursor),cursor);
    resultCase.commands.push({type,i,sent});
    const matches=sent.filter(c=>c.type===type);
    assert.equal(matches.length,1,JSON.stringify(sent));assert.equal(matches[0].i,i);assert(matches[0].accepted,JSON.stringify(sent));
  };
  const press=key=>page.keyboard.press(key==='空格'?'Space':key.toLowerCase());
  const reset=async()=>{const point=await page.evaluate(()=>keysTest251.prepare());await page.waitForTimeout(240);await page.mouse.move(point.x,point.y);return point;};
  const cast=async(i,key,aim)=>{
   const point=await reset();
   await checkCmd('skill',i,async()=>{
     if(mobile){await page.locator(four?'[data-op250-slot="'+i+'"]':'#mobileSkill'+i).tap();return;}
     await press(key);
     if(aim){
      await wait(i=>keysTest251.aim()===i,i,4800);
      await wait(key=>document.getElementById('aimHint')?.textContent.startsWith(key+' '),key);
      await shot('aim-'+i+'-'+key);await page.mouse.click(point.x,point.y);
     }
   });
  };
  const buttons=four?['Q',mobile?'W':'空格','E','R']:['Q','E','R'];
  await state('default',buttons,['F',id==='amiya'?'C':'G','H']);
  if(mobile){
    await checkCmd('learn',1,()=>page.locator(four?'[data-op250-learn="1"]':'#mobileLearn1').tap());
    await wait(()=>keysTest251.lan.me.skillLv[1]===1);
    await cast(1);await shot('touch-cast');
  }else{
    await checkCmd('learn',1,()=>page.keyboard.press(four?'Control+Space':'Control+e'));
    await wait(()=>keysTest251.lan.me.skillLv[1]===1);
    if(id==='qiubai'){
      await cast(1,'E',true);
      await page.evaluate(()=>__ARK21.open('keys'));
      await page.locator('[data-key21="skill0"]').click();
      await press('W');
      assert.equal(await page.evaluate(()=>__ARK21.get('skill0')),'KeyQ');
      await press('X');
      await wait(()=>__ARK21.get('skill0')==='KeyX');
      await page.locator('[data-key21="summon0"]').click();await press('V');
      await wait(()=>__ARK21.get('summon0')==='KeyV');
      await shot('remap-settings');
      await page.locator('#settings21 .st21x').click();
      const s=await state('remap',['X','E','R'],['V','G','H']);
      assert.equal(s.saved.skill0,'KeyX');assert.equal(s.saved.summon0,'KeyV');
      await reset();await press('Q');assert.equal(await page.evaluate(()=>keysTest251.aim()),-1);
      await cast(0,'X',true);
      await page.evaluate(()=>__ARK21.open('general'));
      await page.locator('[data-scheme21="lol"]').click();await wait(()=>__ARK21.settings.scheme==='lol');
      await page.locator('#settings21 .st21x').click();
      await state('lol',['Q','W','E'],['D','F','H']);
      await cast(1,'W',false);await cast(2,'E',false);
    }else if(id==='chongyue'){
      await cast(1,'空格',true);
      await cast(3,'E',true);
      await cast(2,'R',true);
    }else if(id==='talulah')await cast(1,'空格',false);

  }
  await shot('end');
  resultCase.passed=true;
 }catch(err){
   resultCase.last=await page.evaluate(()=>({ui:window.__TACTICALUI?.state(),commands:window.keysTest251?.commands,aim:window.keysTest251?.aim(),hint:document.getElementById('aimHint')?.textContent,scheme:window.__ARK21?.settings.scheme})).catch(()=>null);
   await shot('failure').catch(()=>{});throw err;
 }finally{await page.close();}
}
async function browserTest(origin){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 try{
   // Amiya is preview-only in this release. Check her special bindings in the
   // roster matrix while deploying the new operators and Talulah here.
   assert.equal(cfg.heroes.amiya.previewOnly,true);
   const queue=[['qiubai'],['chongyue'],['chongyue',true],['talulah'],['crownslayer',true]];
   const worker=async()=>{while(queue.length)await testPage(browser,origin,...queue.shift());};
   const done=await Promise.allSettled([worker(),worker()]);
   for(const v of done)if(v.status==='rejected')throw v.reason;
 }finally{await browser.close();}
}
async function run(){
 await logic();roster();await live();
 assert.deepEqual(result.errors,[]);assert.equal(result.cases.length,6);assert.equal(result.matches.length,5);
 assert(result.matches.every(m=>m.passed));result.passed=true;
}
run().catch(e=>{result.errors.push(String(e.stack||e));console.error(e);process.exitCode=1;}).finally(()=>{
 fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(output,result.passed);
});
