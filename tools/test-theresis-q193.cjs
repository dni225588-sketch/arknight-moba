'use strict';
// Run actual Match.skill -> queued launch -> tick/swept hit detection in both
// production engines. --installed rejects a candidate-only pass: it reads and
// executes the linked runtime/core/config exactly as installed on disk.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),Module=require('node:module');
const U=require('./jian186-patch-utils.cjs'),A=require('./add-theresis.cjs'),Q=require('../art-source/theresis193/q-range.js');
const root=path.resolve(__dirname,'..'),arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),game=path.resolve(arg('game')||path.join(root,'game')),installed=process.argv.includes('--installed');
const files={core:path.join(game,'lan-core.cjs'),config:path.join(game,'lan-config.json'),html:path.join(game,'moba_single.html'),manifest:path.join(game,'assets-manifest.json')};
const raw=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,fs.readFileSync(f,'utf8')]));files.runtime=path.join(game,'assets',U.linkedRuntime(raw.html));raw.runtime=fs.readFileSync(files.runtime,'utf8');
const watched=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,U.sha256(fs.readFileSync(f))]));
const next={core:Q.patchCore(raw.core),config:Q.patchConfig(raw.config),runtime:Q.patchRuntime(raw.runtime)};
const report={passed:false,installed,game,runtime:path.basename(files.runtime),inputSHA256:watched,embeddedEvalMode:'native Function in a separate lexical scope; exact CORE23 source, no VM global proxy or intrinsic overrides',tests:[],cases:[],parameters:{range:Q.RANGE,width:Q.WIDTH,widthSemantics:'full-width capsule swept along the centerline; target body radius remains additive'}};
function test(name,fn){const detail=fn();report.tests.push({name,passed:true,...(detail||{})});console.log('PASS',name);}
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<=eps,`${a} != ${b}`);
function theresisIndicatorHook(source){
 const begin=U.uniqueIndex(source,'/* THERESIS_VISUALS_20261023_BEGIN */'),end=U.uniqueIndex(source,'/* THERESIS_VISUALS_20261023_END */');assert(end>begin,'Theresis authored visual bounds are reversed');
 const body=source.slice(begin,end),start=U.uniqueIndex(body,'const indicatorBase=indicatorSkill;'),stop=U.uniqueIndex(body,'const beginBase=beginAim;');assert(stop>start,'Theresis indicator hook bounds are reversed');return body.slice(start,stop);
}
test('Installed mode validates on-disk rules, registration, indicator and tooltip before execution',()=>{if(installed)for(const k of Object.keys(next))assert.equal(next[k],raw[k],k+' is not installed Q193');return{mode:installed?'installed-bytes':'candidate-in-memory'};});
test('Bounded transforms are byte-idempotent and reject mixed dimensions / ambiguous anchors',()=>{
 for(const[k,fn]of [['core',Q.patchCore],['config',Q.patchConfig],['runtime',Q.patchRuntime]])assert.equal(fn(next[k]),next[k]);
 assert.throws(()=>Q.patchCore(next.core.replace(Q.NEW_RULE,'speed:36, range:22, width:2.4')));
 assert.throws(()=>Q.patchRuntime(next.runtime.replace(Q.NEW_INDICATOR,"if(i===0){sk.shape='line';sk.width=2.4;sk.range=22;}")));
 assert.throws(()=>Q.patchCore(next.core+'\n/* THERESIS_HERO_BEGIN */'));
 const src=fs.readFileSync(path.join(root,'heroes/theresis.cjs'),'utf8'),vis=fs.readFileSync(path.join(root,'heroes/theresis-client-visuals.block.js'),'utf8');
 assert.equal(Q.patchAuthor(Q.patchAuthor(src)),Q.patchAuthor(src));assert.equal(Q.patchVisualAuthor(Q.patchVisualAuthor(vis)),Q.patchVisualAuthor(vis));
 if(installed){assert.equal(Q.patchAuthor(src),src,'Authored gameplay differs from installed rules');assert.equal(Q.patchVisualAuthor(vis),vis,'Authored visuals differ from installed UI');}
});
test('Config changes only Theresis Q dimensions/tooltip; damage, timers, other skills/heroes remain exact',()=>{
 const old=JSON.parse(raw.config),now=JSON.parse(next.config),oq=old.heroes.theresis.skills[0],nq=now.heroes.theresis.skills[0];
 assert.equal(nq.range,22);assert.equal(nq.width,3.2);assert(nq.desc.startsWith(Q.NEW_DESC));
 nq.range=oq.range;nq.width=oq.width;nq.desc=oq.desc;assert.deepEqual(now,old);
 // All other runtime bytes (including Q192 native art/scale helpers) survive.
 let undone=next.runtime.replace(Q.NEW_RULE,Q.OLD_RULE).replace(Q.NEW_INDICATOR,Q.OLD_INDICATOR).split(Q.NEW_DISTANCE).join(Q.OLD_DISTANCE);
 const h=U.jsonProperty(next.config,0,'heroes');assert(h);
 if(!installed){const originalSkill=JSON.parse(raw.config).heroes.theresis.skills[0],newSkill=JSON.parse(next.config).heroes.theresis.skills[0];undone=undone.replace(JSON.stringify(newSkill.desc),JSON.stringify(originalSkill.desc));
 // Runtime JSON range/width appear once inside the scoped hero registration.
 const start=undone.indexOf('HEROES.theresis='),end=undone.indexOf(';AVATARS.theresis=',start),reg=undone.slice(start,end).replace('"range":22,"width":3.2','"range":18,"width":2.4');undone=undone.slice(0,start)+reg+undone.slice(end);assert.equal(undone,raw.runtime);}
});
function server(s){const m=new Module(files.core,module);m.filename=files.core;m.paths=Module._nodeModulePaths(path.dirname(files.core));m._compile(s,files.core);return m.exports;}
// The long cross-realm projectile fixtures can hit Node 24's intermittent VM
// intrinsic-binding failure, just as the lane regression did. Execute the exact
// embedded engine in its own native lexical scope; small UI fixtures stay in VM.
function browser(s){const r=A.browserCoreRange(s);return new Function(s.slice(r.start,r.end)+';return CORE23;')();}
const config=JSON.parse(next.config);config.theresisUnlocked=true;
function make(Core){
 const m=new Core.Match(config,[{id:'p',team:'A',hero:'theresis'},{id:'u',team:'E',hero:'chen'}],{fillAI:false});m.t=20;m.wave=1e8;m.ai=()=>{};m.attack=()=>false;m.nav=new Core.Navigator([],84);m.clearLine23=()=>true;
 const[p,u]=m.players;for(const x of[p,u]){x.x=x===p?0:50;x.z=0;x.level=18;x.skillLv=[5,5,3];x.skillCd=[0,0,0];x.items=[];x.buffs={};m.stats(x);x.hp=x.maxHp;x.mp=x.maxMp;x.input={x:0,z:0};x.target=null;x.attackUntil=0;x.bodySize=.75;x.r172=.75;}u.armor=u.mr=0;m.units=[p,u];return{m,p,u};
}
function step(m,seconds,dt=.01){for(let t=0;t<seconds-1e-8;t+=dt)m.tick(Math.min(dt,seconds-t));}
const directions=[{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1},{x:Math.SQRT1_2,z:Math.SQRT1_2},{x:-Math.SQRT1_2,z:Math.SQRT1_2}];
function shoot(Core,d,along,lateral,clone=false,range=22,width=3.2){
 const{m,p,u}=make(Core);let origin={x:0,z:0},from=p;
 if(clone){assert(m.skill(p,2,p),'Real R creates source clone');from=m.units.find(x=>x.kind==='theresisClone');assert(from);for(const c of m.units.filter(x=>x.kind==='theresisClone')){c.theresisClone.followOwner=false;if(c!==from)c.alive=false;}from.x=from.z=0;p.x=-50;p.z=-50;}
 u.x=origin.x+d.x*along-d.z*lateral;u.z=origin.z+d.z*along+d.x*lateral;const before={x:u.x,z:u.z,hp:u.hp},mp=p.mp,charges=p.theresis.qCharges;
 const point={x:from.x+d.x*range,z:from.z+d.z*range};assert(m.skill(p,0,point),'Real Q accepted');near(mp-p.mp,50);step(m,.44);assert(!m.events.some(e=>e.type==='theresisQ'&&e.phase==='launch'),'Windup remains .45');step(m,.03);const shot=m.theresisProjectiles.find(b=>b.source===from.id);assert(shot,'Actual source projectile launched');const launchStats={ratio:shot.ratio,ad:shot.ad,ownerAD:p.ad};step(m,.77);
 const launches=m.events.filter(e=>e.type==='theresisQ'&&e.phase==='launch'&&e.from===from.id),hits=m.events.filter(e=>e.type==='theresisQ'&&e.phase==='hit'&&e.from===from.id&&e.to===u.id),launch=launches[0],end=m.events.find(e=>e.type==='theresisQ'&&e.phase==='end'&&e.from===from.id);
 assert.equal(launches.length,1);assert(launch&&end);near(launch.range,range);near(launch.width,width);near(launch.speed,36);near(launch.windup,.45);near(Math.hypot(launch.toPoint.x-launch.fromPoint.x,launch.toPoint.z-launch.fromPoint.z),range);
 assert(end.time>=launch.time+range/36-1e-6&&end.time<=launch.time+range/36+.010001,'Range end retains flight speed');near(u.x,before.x);near(u.z,before.z);assert.equal(charges-p.theresis.qCharges,1);assert.equal(m.theresisProjectiles.length,0);assert.equal(hits.length,u.hp<before.hp?1:0,'Exactly one grouped hit per front');
 return{hit:hits.length>0,damage:before.hp-u.hp,launch,launchStats,flightTime:end.time-launch.time,from:from.id,clone,along,lateral,direction:d};
}
for(const[name,Core,prior]of [['server',server(installed?raw.core:next.core),server(next.core.replace(Q.NEW_RULE,Q.OLD_RULE))],['browser CORE23',browser(installed?raw.runtime:next.runtime),browser(next.runtime.replace(Q.NEW_RULE,Q.OLD_RULE))]]){
 test(name+': real old-rule control misses targets newly covered by Q193 in six directions',()=>{
  const rows=[];for(const d of directions)for(const[along,lateral]of [[10,2.15],[21,0]]){const r=shoot(prior,d,along,lateral,false,18,2.4);assert.equal(r.hit,false);rows.push(r);}report.cases.push({engine:name,baseline:rows});return{cases:rows.length};
 });
 test(name+': six directions cover widened side capsule, old-reach exterior and exact far endpoint',()=>{
  const cases=[];for(const d of directions)for(const[along,lateral,hit]of [[10,2.15,true],[10,2.34,true],[10,2.36,false],[21,0,true],[24.34,0,true],[24.36,0,false],[22,2.34,true],[22,2.36,false]]){const r=shoot(Core,d,along,lateral);assert.equal(r.hit,hit,JSON.stringify({name,along,lateral,d}));cases.push(r);}report.cases.push({engine:name,body:cases});return{cases:cases.length};
 });
 test(name+': R clone Q uses the same enlarged dimensions, independent actual source and unchanged ratio',()=>{
  const cases=[];for(const d of directions)for(const[along,lateral,hit]of [[21,2.15,true],[21,2.36,false],[24.34,0,true],[24.36,0,false]]){const r=shoot(Core,d,along,lateral,true);assert.equal(r.hit,hit,JSON.stringify({name,along,lateral,d,clone:true}));near(r.launchStats.ratio,.5);near(r.launchStats.ad,r.launchStats.ownerAD);if(hit)assert(r.damage>0);cases.push(r);}report.cases.push({engine:name,clone:cases});return{cases:cases.length};
 });
 test(name+': physical/true packets, two charges and E/R rules stay unchanged',()=>{
  const{m,p,u}=make(Core),rules=m.theresisRules();assert.equal(rules.q.range,22);assert.equal(rules.q.width,3.2);assert.deepEqual(JSON.parse(JSON.stringify(rules.q.ad)),[2.4,2.6,2.8,3,3.2]);assert.equal(rules.q.gap,.75);assert.equal(rules.q.mana,50);assert.equal(rules.e.range,18);assert.equal(rules.r.duration,15);u.x=12;u.z=0;const hp=u.hp;assert(m.skill(p,0,{x:22,z:0}));assert(!m.skill(p,0,{x:22,z:0}),'Charge gap enforced');step(m,.75);assert(m.skill(p,0,{x:22,z:0}));assert.equal(p.theresis.qCharges,0);step(m,1);const hits=m.events.filter(e=>e.type==='hit'&&e.from===p.id&&e.to===u.id);assert.equal(hits.length,4);assert(u.hp<hp);assert.equal(m.events.filter(e=>e.type==='theresisQ'&&e.phase==='hit'&&e.from===p.id).length,2);
 });
}
test('PC/mobile aim and presentation dimensions come from the new scoped Q indicator',()=>{
 const s=installed?raw.runtime:next.runtime;assert.equal(s.split(Q.NEW_INDICATOR).length,2);assert.equal(s.split(Q.NEW_DISTANCE).length,3);assert(!s.includes(Q.OLD_INDICATOR));
 const hook=theresisIndicatorHook(s),ctx={hero:{key:'theresis'},indicatorSkill:(i,k='theresis')=>({...config.heroes[k].skills[i]}),recast:()=>false};
 // Other operators legitimately use the same local wrapper names. Only the
 // authored Theresis block can be executed as this isolated UI fixture.
 assert.equal(theresisIndicatorHook('const indicatorBase=indicatorSkill;return{foreign:true};const beginBase=beginAim;'+s),hook);assert.throws(()=>theresisIndicatorHook(s.replace('/* THERESIS_VISUALS_20261023_BEGIN */','/* missing authored bounds */')));assert(!hook.includes('return{wait,'));
 vm.runInNewContext(hook,ctx);const sk=ctx.indicatorSkill(0);assert.equal(sk.range,22);assert.equal(sk.width,3.2);assert.equal(sk.shape,'line');
 // Both input paths actually consult indicatorSkill: changing config alone
 // would leave the former hardcoded 18/2.4 override in place.
 const aimAt=s.indexOf('function aimTargetFor(i)'),aimEnd=s.indexOf('const tacticalAimLineGeo=',aimAt);const aimCtx={indicatorSkill:ctx.indicatorSkill,hero:{key:'theresis'},mouseWorld:{x:50,z:0},charX:0,charZ:0};vm.runInNewContext(s.slice(aimAt,aimEnd),aimCtx);near(aimCtx.aimTargetFor(0).x,22);near(aimCtx.aimTargetFor(0).z,0);
 assert(s.includes("const rect=el.getBoundingClientRect(),range=kind==='skill'?(indicatorSkill(i).range||ATTACK_RANGE)"),'Mobile drag range must use patched indicator');
 assert(s.includes('function qWaveScale192(){return qScale191()*2.5;}'));assert(s.includes('function qReleaseScale192(){return qScale191()*1.5;}'));
});
test('No production source was written by the test',()=>{for(const[k,f]of Object.entries(files))assert.equal(U.sha256(fs.readFileSync(f)),watched[k],k);});
report.passed=true;const out=path.resolve(arg('out')||path.join(root,'reports/theresis-q193-'+(installed?'installed':'candidate')+'.json'));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({passed:true,installed,checks:report.tests.length,engineCaseCount:report.cases.reduce((n,x)=>n+(x.body||x.clone||x.baseline).length,0),report:out}));
