'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'..'),P=require('./patch-theresis-audio.cjs'),U=require('./jian186-patch-utils.cjs');
const meta=P.readAudioMeta(),results=[],hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const nativeSource=process.argv.find(a=>a.startsWith('--native-source='))?.slice('--native-source='.length),nativeSourceStatus=nativeSource?{verified:false,directory:path.resolve(nativeSource)}:{verified:false,reason:'Original decoded clips are optional authoring inputs. Pass --native-source=<clips directory> to verify their preserved provenance hashes.'};
const template=fs.readFileSync(path.join(ROOT,'heroes/theresis-audio-client.block.js'),'utf8').replace('__THERESIS_AUDIO_META__',()=>JSON.stringify(meta));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function test(name,fn){await fn();results.push(name);console.log('PASS',name);}
function harness({delayed=false,mobile=false,failOnce=false}={}){
 const listeners=new Map(),sources=[],gains=[],fetches=new Map(),decoded=[],calls=[],deferred=[];let wall=0,serial=0;
 const units=[{id:'p',kind:'hero',hero:'theresis',team:'A',x:0,z:0,alive:true},{id:'u',kind:'hero',hero:'theresis',team:'E',x:8,z:0,alive:true},...Array.from({length:3},(_,i)=>({id:'c'+i,kind:'theresisClone',hero:'theresis',owner:'p',team:'A',x:2+i,z:0,alive:true}))];
 const context={state:'running',currentTime:0,destination:{tag:'existing audio destination'},
  decodeAudioData:async data=>{decoded.push(data);return{duration:1,tag:data};},
  createBufferSource(){const s={playbackRate:{value:1},loop:false,started:false,stopped:false,disconnected:false,connect(target){this.target=target;},disconnect(){this.disconnected=true;},start(){this.started=true;},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;},
  createGain(){const g={gain:{value:1},disconnected:false,connect(target){this.target=target;},disconnect(){this.disconnected=true;}};gains.push(g);return g;}};
 const add=(scope,type,fn)=>{const key=scope+':'+type;if(!listeners.has(key))listeners.set(key,[]);listeners.get(key).push(fn);};
 const LAN={active:true,id:'p',token:'TEST',room:{code:'TEST'},lastRx:0,lastEvent:0,snapshot:{time:20,units,events:[]}};
 const sandbox={console,Map,Set,Promise,performance:{now:()=>wall},audioCtx:context,ensureAudio:()=>context,LAN,charX:0,charZ:0,gameResult:null,hero:{key:'theresis'},BGM:{enabled:false,volume:0},
  document:{hidden:false,addEventListener:(t,fn)=>add('document',t,fn)},window:{addEventListener:(t,fn)=>add('window',t,fn)},
  fetch:async url=>{fetches.set(url,(fetches.get(url)||0)+1);if(delayed)await new Promise(resolve=>deferred.push(resolve));return{ok:!(failOnce&&fetches.get(url)===1),status:failOnce&&fetches.get(url)===1?503:200,arrayBuffer:async()=>url};},
  lanSync(snap){LAN.snapshot=snap;LAN.lastEvent=Math.max(0,...snap.events.map(e=>e.id));for(const e of snap.events)if(e.type==='hit')calls.push(['float',e.n]);},
  lanStartView(){LAN.active=true;},lanFrame(){},selectHero(h){sandbox.hero.key=h;},combatClear(){calls.push(['clear']);},
  playSfx(k){calls.push(['sfx',k]);},playCastSfx(){calls.push(['cast']);}};
 if(mobile){sandbox.MOBILE_BOOT177=true;sandbox.MOBILE177={ready:true,audioUrls:new Map(),audioQueue:Promise.resolve(),loadCounts:{audio:0}};sandbox.mobileDecodeAudio177=url=>{const M=sandbox.MOBILE177;if(!M.audioUrls.has(url)){const pending=M.audioQueue.then(async()=>{M.loadCounts.audio++;return{duration:1,url};});M.audioQueue=pending.catch(()=>{});M.audioUrls.set(url,pending);}return M.audioUrls.get(url);};}
 vm.runInNewContext(template,sandbox,{filename:'theresis-audio-client.block.js'});
 return{sandbox,LAN,units,sources,gains,fetches,decoded,calls,deferred,
  status:()=>JSON.parse(JSON.stringify(sandbox.window.__THERESIS_AUDIO.status())),preload:()=>sandbox.window.__THERESIS_AUDIO.preload(),
  event(type,phase,extra={}){return{id:++serial,time:20,type,phase,hero:'theresis',from:'p',owner:'p',x:0,z:0,...extra};},
  sync(events,time=20,more={}){const snap={time,units,events,...more};sandbox.lanSync(snap);return snap;},
  fire(scope,type){for(const fn of listeners.get(scope+':'+type)||[])fn();},wall(v){wall=v;},reset(){sandbox.window.__THERESIS_AUDIO.reset();}};
}
async function warmed(){const h=harness();await h.preload();return h;}
(async()=>{
 await test('all eight original PCM hashes/byte lengths validate; PathIDs remain exact strings; only seven scheduled clips preload once',async()=>{
  assert.equal(P.validateAssets().length,8);for(const c of Object.values(meta.clips)){assert.equal(typeof c.native.pathID,'string');if(nativeSource){const name=path.win32.basename(c.source);assert(/^[a-zA-Z0-9_-]+\.wav$/.test(name),'Recognized original clip name');const native=fs.readFileSync(path.join(nativeSourceStatus.directory,name));assert.equal(hash(native),c.sha256);assert.equal(native.length,c.bytes);}}if(nativeSource)Object.assign(nativeSourceStatus,{verified:true,clips:Object.keys(meta.clips).length});
  assert.equal(meta.clips.shadeBorn.native.pathID,'8015815660688944648');
  const h=await warmed();await h.preload();assert.equal(h.fetches.size,7);assert.equal(h.decoded.length,7);for(const n of h.fetches.values())assert.equal(n,1);assert(!h.status().loaded.includes('orbWindup'));
 });
 await test('real mobile shape has no enabled flag; native serialized mobile decode/cache is reused',async()=>{
  const h=harness({mobile:true});await h.preload();await h.preload();assert.equal(h.sandbox.MOBILE177.enabled,undefined);assert.equal(h.fetches.size,0);assert.equal(h.sandbox.MOBILE177.loadCounts.audio,7);assert.equal(h.status().loaded.length,7);
 });
 await test('single preload promise and5s retry backoff prevent per-snapshot failures from hammering fetch/decode',async()=>{
  const h=harness({failOnce:true}),one=h.preload(),two=h.preload();assert.equal(one,two);await one;assert.equal(h.status().preloadReady,false);for(let i=0;i<50;i++)h.sync([]);await h.preload();for(const n of h.fetches.values())assert.equal(n,1);h.wall(5001);await h.preload();assert.equal(h.status().preloadReady,true);for(const n of h.fetches.values())assert.equal(n,2);
 });
 await test('Q cast/launch and split generic damage do not invent sound; authoritative actual hit plays original once',async()=>{
  const h=await warmed(),cast=h.event('theresisQ','cast',{castId:'q'}),launch=h.event('theresisQ','launch',{castId:'q'});
  h.sync([cast,launch]);assert.equal(h.sources.length,0);
  const hit=h.event('theresisQ','hit',{castId:'q',to:'u',x:7,z:1,toPoint:{x:18,z:0}}),damage=[h.event('hit',null,{n:100}),h.event('hit',null,{n:50})];
  const snap=h.sync([cast,launch,hit,...damage]);h.sandbox.lanSync(snap);assert.equal(h.sources.length,1);assert.equal(h.status().played[0].key,'qHit');assert.equal(h.status().played[0].x,7);assert.equal(h.status().played[0].z,1);assert.equal(h.calls.filter(c=>c[0]==='float').length,4);
 });
 await test('three births and synchronized clone contacts coalesce, preserving bounded body/shade timbres and no frame retrigger',async()=>{
  const h=await warmed();const events=Array.from({length:3},(_,i)=>h.event('theresisR','cloneSpawn',{group:'r',cloneId:'c'+i,x:i+2}));
  events.push(h.event('theresisQ','hit',{castId:'q',to:'u',x:8}));for(let i=0;i<3;i++)events.push(h.event('theresisQ','hit',{castId:'q',to:'u',from:'c'+i,clone:true,x:8}));
  const snap=h.sync(events);for(let i=0;i<50;i++)h.sandbox.lanSync(snap);
  assert.equal(h.sources.length,3);assert.deepEqual(h.status().played.map(e=>e.key),['shadeBorn','qHit','shadeHit']);
  const hits=h.status().played.filter(e=>/Hit$/.test(e.key));assert(hits.reduce((n,e)=>n+e.volume,0)<.48);
 });
 await test('E orb maps ON/HIT/REACH separately; instant launch never overlaps the reference START clip or invents shield audio',async()=>{
  const h=await warmed();h.sync([h.event('theresisE','shieldStart'),h.event('theresisE','recastReady'),h.event('theresisE','orbLaunch',{orbId:'o',fromPoint:{x:0,z:0}}),h.event('theresisE','orbHit',{orbId:'o',to:'u',x:8,z:2})]);
  assert.deepEqual(h.status().played.map(e=>e.key),['orbLaunch','orbHit']);assert.equal(h.status().played[1].x,8);
  h.sync([h.event('theresisE','orbEnd',{orbId:'x',reason:'cancelled',x:18}),h.event('theresisE','orbEnd',{orbId:'y',reason:'range',x:18})]);assert.equal(h.status().played.at(-1).key,'orbReach');assert(!h.status().loaded.includes('orbWindup'));
 });
 await test('native shared token death only plays for real defeat and simultaneous group deaths coalesce',async()=>{
  const h=await warmed();h.sync([h.event('theresisR','cloneEnd',{group:'r',cloneId:'c0',reason:'expired'}),...Array.from({length:3},(_,i)=>h.event('theresisR','cloneEnd',{group:'r',cloneId:'c'+i,reason:'defeated'}))]);
  assert.deepEqual(h.status().played.map(e=>e.key),['shadeDead']);assert(meta.clips.shadeDead.sharedNativeClip);assert(meta.clips.shadeBorn.sharedNativeClip);
 });
 await test('own and visible enemy events sound; hidden source, stale event, future event and beyond55u never leak audio',async()=>{
  const h=await warmed();h.sync([h.event('theresisQ','hit',{from:'u',owner:'u',castId:'visible',x:8}),h.event('theresisQ','hit',{from:'hidden',owner:'u',castId:'hidden',x:8}),h.event('theresisQ','hit',{from:'u',owner:'u',castId:'far',x:56}),h.event('theresisQ','hit',{castId:'old',time:18}),h.event('theresisQ','hit',{castId:'future',time:25})]);assert.equal(h.sources.length,1);assert.equal(h.status().played[0].from,'u');
 });
 await test('music preference remains music-only, source rate stays1, suspended context stays silent and hidden tab releases nodes',async()=>{
  const h=await warmed();h.sync([h.event('theresisE','orbLaunch',{orbId:'one'})]);assert.equal(h.sources.length,1);assert.equal(h.sources[0].playbackRate.value,1);assert.equal(h.sources[0].loop,false);assert.equal(h.gains[0].target,h.sandbox.audioCtx.destination);assert.deepEqual(h.sandbox.BGM,{enabled:false,volume:0});
  h.sandbox.audioCtx.state='suspended';h.sync([h.event('theresisE','orbLaunch',{orbId:'blocked'})]);assert.equal(h.sources.length,1);
  h.sandbox.document.hidden=true;h.fire('document','visibilitychange');assert.equal(h.status().voices,0);assert(h.sources.every(s=>s.stopped&&s.disconnected));assert(h.gains.every(g=>g.disconnected));
  h.sandbox.document.hidden=false;h.sandbox.audioCtx.state='running';h.sandbox.lanSync(h.LAN.snapshot);assert.equal(h.sources.length,1,'resume must not replay already consumed snapshot events');
 });
 await test('voice cap8/per-clip3 bounds mass simultaneous activity; ended and evicted nodes disconnect',async()=>{
  const h=await warmed();const events=[];for(let i=0;i<24;i++){const key=i%3;events.push(h.event('theresisE',key===0?'orbLaunch':key===1?'orbHit':'orbEnd',{orbId:'o'+i,reason:'range'}));}h.sync(events);
  assert(h.status().voices<=8);const active=h.sources.filter(s=>s.started&&!s.stopped&&!s.disconnected);assert.equal(active.length,h.status().voices);for(const clip of ['orbLaunch','orbHit','orbReach'])assert(h.status().played.filter(e=>e.key===clip).length>0);
  for(const s of active)s.onended();assert.equal(h.status().voices,0);assert(h.sources.every(s=>s.disconnected));assert(h.gains.every(g=>g.disconnected));
 });
 await test('one lazy fetch/decode serves repeated requests; reset epoch and700ms stale deadline reject late sounds',async()=>{
  const h=harness({delayed:true});h.sync([h.event('theresisE','orbLaunch',{orbId:'one'}),h.event('theresisE','orbLaunch',{orbId:'two'})]);h.reset();h.deferred.splice(0).forEach(f=>f());await flush();await flush();assert.equal(h.sources.length,0);for(const n of h.fetches.values())assert.equal(n,1);
  const late=harness({delayed:true});late.sync([late.event('theresisQ','hit',{castId:'late'})]);late.wall(701);late.deferred.splice(0).forEach(f=>f());await flush();await flush();assert.equal(late.sources.length,0);
 });
 await test('visibility lost during decode rejects sound even if the event source was initially visible',async()=>{
  const h=harness({delayed:true});h.sync([h.event('theresisQ','hit',{from:'u',owner:'u',castId:'v',x:8})]);h.LAN.snapshot={units:h.units.filter(u=>u.id!=='u')};h.deferred.splice(0).forEach(f=>f());await flush();await flush();assert.equal(h.sources.length,0);
 });
 await test('start/select/combat clear/pagehide/frame exit stop all own nodes without discarding shared decode cache',async()=>{
  for(const hook of ['start','select','clear','pagehide','frame']){const h=await warmed();h.sync([h.event('theresisE','orbLaunch',{orbId:'one'})]);assert.equal(h.status().voices,1);if(hook==='start')h.sandbox.lanStartView();if(hook==='select')h.sandbox.selectHero('chen');if(hook==='clear')h.sandbox.combatClear();if(hook==='pagehide')h.fire('window','pagehide');if(hook==='frame'){h.LAN.active=false;h.sandbox.lanFrame(.01,3000);}assert.equal(h.status().voices,0,hook);assert.equal(h.status().loaded.length,7);assert(h.sources.every(s=>s.stopped&&s.disconnected));}
 });
 await test('only legacy Theresis operator fallback sounds are suppressed; other hero and summoner paths survive',async()=>{
  const h=await warmed();h.sandbox.playSfx('attack');h.sandbox.playSfx('q');h.sandbox.playCastSfx();h.sandbox.playSfx('other');h.sandbox.selectHero('chen');h.sandbox.playSfx('attack');h.sandbox.playCastSfx();assert.deepEqual(h.calls,[['sfx','other'],['sfx','attack'],['cast']]);
 });
 await test('real Match E/R/Q events trigger exact audio, while ordinary hero events retain baseline behavior',async()=>{
  const {Match,Navigator}=require('../game/lan-core.cjs'),cfg=JSON.parse(fs.readFileSync(path.join(ROOT,'game/lan-config.json'),'utf8'));cfg.theresisUnlocked=true;
  const m=new Match(cfg,[{id:'p',team:'A',hero:'theresis'},{id:'u',team:'E',hero:'chen'}],{fillAI:false});m.t=20;m.wave=1e8;m.ai=()=>{};m.attack=()=>false;m.nav=new Navigator([],84);m.clearLine23=()=>true;
  const [p,u]=m.players;for(const x of [p,u]){x.x=x===p?0:8;x.z=0;x.level=18;x.skillLv=[5,5,3];x.skillCd=[0,0,0];x.items=[];x.buffs={};m.stats(x);x.hp=x.maxHp;x.mp=1e6;x.input={x:0,z:0};x.target=null;x.attackUntil=0;}m.units=[p,u];u.x=40;
  const target=m.add({id:'target',kind:'minion',team:'E',x:8,z:0,maxHp:100000,hp:100000,armor:0,mr:0,ad:0,range:0,speed:0,cd:999,atkCd:999,items:[],buffs:{},noBounty149f:true});
  const h=await warmed();assert(m.skill(p,1,p));assert(m.skill(p,2,p));assert(m.skill(p,0,{x:18,z:0}));h.sandbox.lanSync(m.snapshot());assert.equal(h.status().played.filter(e=>e.key==='shadeBorn').length,1);assert(!h.status().played.some(e=>e.key==='qHit'));
  for(let t=0;t<1;t+=.025){m.tick(.025);h.sandbox.lanSync(m.snapshot());}assert(h.status().played.some(e=>e.key==='qHit'));assert(h.status().played.some(e=>e.key==='shadeHit'));assert(target.hp<100000);
  const before=h.sources.length;u.x=4;u.z=0;assert(m.skill(u,0,{x:0,z:0}));h.sandbox.lanSync(m.snapshot());assert.equal(h.sources.length,before);
  u.hp=1;m.damage(p,u,10000,false,true,0);assert(p.theresis.eRecast.ready);assert(m.skill(p,1,{x:18,z:0}));h.sandbox.lanSync(m.snapshot());for(let t=0;t<.6;t+=.025){m.tick(.025);h.sandbox.lanSync(m.snapshot());}assert(h.status().played.some(e=>e.key==='orbLaunch'));assert(h.status().played.some(e=>e.key==='orbHit'));
  const shade=m.units.find(x=>x.kind==='theresisClone'&&x.alive);assert(shade);m.damage(target,shade,1e9,false,true,0);h.sandbox.lanSync(m.snapshot());assert(h.status().played.some(e=>e.key==='shadeDead'));
 });
 await test('pure patch preserves all exterior bytes, composes with A/B/C, rejects ambiguous anchor and is byte-idempotent',async()=>{
  const name=U.linkedRuntime(fs.readFileSync(path.join(ROOT,'game/moba_single.html'),'utf8')),source=fs.readFileSync(path.join(ROOT,'game/assets',name),'utf8'),before=hash(source),out=P.buildRuntime(source);
  assert.equal(P.buildRuntime(out),out);const strip=s=>s.replace(/\/\* THERESIS_AUDIO_20261024_BEGIN \*\/[\s\S]*?\/\* THERESIS_AUDIO_20261024_END \*\/\r?\n?/,'');assert.equal(strip(out),strip(source));assert.equal(hash(source),before);
  const A=require('./add-theresis.cjs'),B=require('./patch-theresis-client.cjs'),C=require('./patch-theresis-trial.cjs'),cfg=JSON.parse(fs.readFileSync(path.join(ROOT,'game/lan-config.json'),'utf8')).heroes.theresis,bmeta=JSON.parse(fs.readFileSync(path.join(ROOT,'heroes/theresis-client-assets.json'),'utf8'));
  // Preserve the later embedded Viviana core around A's pure installer proof.
  // Its inverse must reproduce every installed byte first. No Match input or
  // sound harness source is changed, and B/C/audio transforms remain intact.
  const V=require('../art-source/viviana196/patch-core.cjs'),layers=require('./client199-proof-layers.cjs'),buildCore=s=>layers.runtime(s,source=>{if(!source.includes(V.BEGIN))return A.buildBrowserCore(source);const bare=V.stripRuntime(source);assert.equal(V.patchRuntime(bare),source,'Exact installed Viviana core inverse required');return V.patchRuntime(A.buildBrowserCore(bare));});
  const compose=s=>C.buildRuntime(P.buildRuntime(B.buildRuntime(buildCore(s),cfg,bmeta).out));const once=compose(source);assert.equal(compose(once),once);assert.throws(()=>P.buildRuntime('var x=1;'),/anchor/);assert.throws(()=>P.buildRuntime('window.__EXPANSION.ready=true;window.__EXPANSION.ready=true;'),/anchor/);
 });
 const report={passed:true,tests:results.length,results,clips:P.validateAssets(),nativeSource:nativeSourceStatus,api:'buildRuntime(source, meta=readAudioMeta()) -> string',productionWrites:false,note:'VM tests execute the real authored client block with instrumented WebAudio nodes, plus real Match snapshots. This verifies scheduling and disposal, not physical loudspeaker output.'};
 fs.mkdirSync(path.join(ROOT,'reports'),{recursive:true});fs.writeFileSync(path.join(ROOT,'reports/theresis-audio-tests.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,tests:results.length,nativeSource:nativeSourceStatus}));
})().catch(error=>{console.error(error);process.exitCode=1;});
