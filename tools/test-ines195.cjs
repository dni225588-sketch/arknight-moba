'use strict';
// All casts, pickups, regeneration and damage below execute the real Match rules.
// JSON.parse/stringify clones only configuration loaded from JSON; no native structuredClone.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const U=require('./jian186-patch-utils.cjs'),A=require('./add-theresis.cjs'),P=require('../art-source/ines195/patch.js');
const ROOT=path.resolve(__dirname,'..'),arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const game=path.resolve(arg('game')||path.join(ROOT,'game')),installed=process.argv.includes('--installed');
assert(!(installed&&process.argv.includes('--candidate')),'Installed and candidate modes are mutually exclusive');
const read=f=>fs.readFileSync(path.join(game,f),'utf8'),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),copy=x=>JSON.parse(JSON.stringify(x));
const runtimeName=U.linkedRuntime(read('moba_single.html')),files=['moba_single.html','lan-core.cjs','lan-config.json','lan-server.cjs','assets-manifest.json','assets/'+runtimeName];
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(game,f)))])),before=hashes();
if(arg('expected-sha'))assert.equal(before['assets/'+runtimeName],arg('expected-sha'),'Actual input runtime identity');
const raw={core:read('lan-core.cjs'),runtime:read('assets/'+runtimeName),config:read('lan-config.json')};
const code=installed?raw:{core:P.patchCore(raw.core),runtime:P.patchRuntime(raw.runtime),config:P.patchConfig(raw.config)};
const cfg=JSON.parse(code.config),checks=[],observations=[];
const near=(a,b,label='')=>assert(Math.abs(a-b)<1e-6,`${label}: ${a} != ${b}`);
const test=(name,fn)=>{const evidence=fn();checks.push({name,passed:true,evidence});console.log('PASS '+name);};
function load(text,browser=false){if(browser){const r=A.browserCoreRange(text);text=text.slice(r.bodyStart,r.bodyEnd);}const module={exports:{}};return new Function('module','exports','console','require',text+';return module.exports;')(module,module.exports,console,require);}
const engines={server:load(code.core),CORE23:load(code.runtime,true)};
const cycle=(p,i=0)=>(i===0?15-Math.max(1,p.skillLv[0]):30-6*(Math.max(1,p.skillLv[2])-1))*100/(100+Math.max(0,p.haste||0));
const work=p=>p.ines149.charges>=3?0:(2-p.ines149.charges)*cycle(p)+p.ines149.recharge;
const state=p=>({charges:p.ines149.charges,recharge:p.ines149.recharge,rCharges:p.ines149.rCharges,rRecharge:p.ines149.rRecharge,work:work(p),hp:p.hp,mp:p.mp,shield:p.shield||0});
function step(m,seconds){for(let t=0;t<seconds-1e-9;t+=.05)m.tick(Math.min(.05,seconds-t));}
function issue(s,i,point){const ok=s.m.intent(s.p.id,{type:'skill',i,p:point||{x:s.p.x+18,z:s.p.z}});assert(ok,'Real skill intent '+i+' must be accepted');return ok;}
function make(Core,qRank=1,haste=0,rRank=1){
 const c=copy(cfg);c.balance149k||={version:1,heroes:{}};c.balance149k.heroes||={};c.balance149k.heroes.ines={...(c.balance149k.heroes.ines||{}),base:{...(c.balance149k.heroes.ines?.base||{}),haste}};
 const m=new Core.Match(c,[{id:'p',hero:'ines',team:'A',bot:false},{id:'q',hero:'ines',team:'E',bot:false}],{fillAI:false});
 m.t=20;m.wave=1e9;m.ai=()=>{};m.init23=true;m.nav=new Core.Navigator([],84);const[p,q]=m.players;m.units=[p,q];
 for(const u of[p,q]){u.x=u===p?0:-40;u.z=u===p?0:40;u.bot=false;u.items=[];u.buffs={};u.level=18;u.points=30;u.skillLv=[0,0,0];u.skillCd=[0,0,0];u.cd=999;u.target=null;u.input={x:0,z:0};u.inputTime=m.t;u.path=u.dest=u.goal=null;m.stats(u);u.hp=u.maxHp*.5;u.mp=u.maxMp;}
 for(let n=0;n<qRank;n++)assert(m.intent(p.id,{type:'learn',i:0}));
 for(let n=0;n<rRank;n++)assert(m.intent(p.id,{type:'learn',i:2}));
 m.stats(p);p.hp=p.maxHp*.5;p.mp=p.maxMp;near(p.haste,haste);assert.equal(p.skillLv[0],qRank);assert.equal(p.skillLv[2],rRank);
 const trace={pickups:[],heals:[]},oldPick=m.pickSentry149,oldHeal=m.heal;
 m.heal=function(u,n,source,kind,...rest){const hp=u.hp,result=oldHeal.call(this,u,n,source,kind,...rest);if(u===p&&source===p&&kind==='ability')trace.heals.push({time:this.t,requested:n,gain:u.hp-hp,returned:result});return result;};
 m.pickSentry149=function(owner,sentry,teleport=false){const b=owner===p?state(p):null,ok=oldPick.call(this,owner,sentry,teleport);if(owner===p)trace.pickups.push({time:this.t,teleport,accepted:ok,sentry:sentry?.id,before:b,after:state(p)});return ok;};
 return{m,p,q,trace};
}
function throwQ(s,point){const charges=s.p.ines149.charges,mp=s.p.mp;issue(s,0,point);assert.equal(s.p.ines149.charges,charges-1);near(mp-s.p.mp,30);const sentry=s.m.sentries149(s.p).at(-1);assert(sentry&&sentry.owner===s.p.id&&sentry.alive);near(sentry.expires149-s.m.t,60);near(sentry.pickAt149-s.m.t,.4);near(sentry.radius149,10.5);near(sentry.hp,Math.round(250+s.p.maxHp*.3));return sentry;}
function walkTo(s,sentry){const start=s.m.t;while(!s.trace.pickups.some(p=>p.accepted)&&s.m.t-start<4){assert(s.m.intent(s.p.id,{type:'move',x:1,z:0}),'Real refreshed walk intent');s.m.tick(.05);if(s.p.x>=sentry.x)break;}assert(s.trace.pickups.some(p=>p.accepted),'Actual proximity tick must pick up the sentinel');assert(Math.hypot(s.p.x-sentry.x,s.p.z-sentry.z)<=3.2+1e-6);assert(s.m.t-start>0);return s.m.t-start;}
function assertPickup(s,beforeQTime){const t=s.trace.pickups.find(x=>x.accepted);assert(t);near(t.before.work-t.after.work,Math.min(t.before.work,cycle(s.p)*.2),'Only 20% of one current Q cycle is returned');near(t.before.work,cycle(s.p)-(t.time-beforeQTime),'Natural elapsed time is separate from the refund');assert.equal(s.p.shield||0,0);assert(!s.p.buffs.shield);const heal=s.trace.heals.at(-1);assert(heal);near(heal.requested,s.p.maxHp*.05);near(heal.gain,s.p.maxHp*.05);assert.equal(s.p.buffs.ines2.slot,2);near(s.p.buffs.ines2.duration,6);near(s.p.buffs.ines2.t,6);const snap=s.m.snapshot('A').units.find(u=>u.id===s.p.id);assert(snap?.ines149);near(snap.ines149.recharge,s.p.ines149.recharge);assert.equal(snap.ines149.charges,s.p.ines149.charges);return t;}
function textDiff(a,b,prefix='',out=[]){if(JSON.stringify(a)===JSON.stringify(b))return out;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))textDiff(a[k],b[k],prefix?prefix+'.'+k:k,out);}else out.push({path:prefix,before:a,after:b});return out;}

test('The adapter is pure/idempotent and changes only the existing Ines pickup refund in both real rule sources',()=>{
 assert.equal(P.RATIO,.2);const old='s.recharge-=cd*.5',next='s.recharge-=cd*.2';
 for(const[k,fn]of[['core',P.patchCore],['runtime',P.patchRuntime],['config',P.patchConfig]]){const proof=s=>k==='config'?require('./presentation-expectations197.cjs').terminalLF(s,fn(s)):fn(s);assert.equal(proof(code[k]),code[k]);if(installed)assert.equal(proof(raw[k]),raw[k],'Installed mode cannot patch missing/stale '+k);}
 assert.equal(sha(code.core.replace(next,old)),sha(raw.core.replace(next,old)),'No other server rules may change');
 const a=A.browserCoreRange(raw.runtime),b=A.browserCoreRange(code.runtime);assert.equal(sha(code.runtime.slice(b.bodyStart,b.bodyEnd).replace(next,old)),sha(raw.runtime.slice(a.bodyStart,a.bodyEnd).replace(next,old)),'No other CORE23 rules may change');
 assert.throws(()=>P.patchCore(raw.core.replace(old,'s.recharge-=cd*.51').replace(next,'s.recharge-=cd*.51')));
 if(P.assets)assert.deepEqual(P.assets(),[]);
 return{installed,changedRule:'Ines Q recharge work subtraction only',productionWritten:false};
});
test('All other configuration and maps stay exact, and every current Ines refund explanation says 20%',()=>{
 const diffs=textDiff(JSON.parse(raw.config),cfg);for(const d of diffs){if(['heroes.ines.pickupQCooldownRefund195','heroes.ines.mechanics149q.pickupQCooldownRefund195'].includes(d.path)){assert.equal(d.after,.2);continue;}assert(/^heroes\.ines\.(desc\.\d+|skills\.\d+\.desc|talents\.\d+\.desc)$/.test(d.path),'Unexpected configuration edit '+d.path);assert.equal(typeof d.after,'string');}
 const texts=[...cfg.heroes.ines.desc,...cfg.heroes.ines.skills.map(x=>x.desc),...cfg.heroes.ines.talents.map(x=>x.desc)];
 for(const t of texts)assert(!/返还半次|返还.*周期的一半|返还.*50%/.test(t),'Stale half-cycle refund description');
 for(const t of[cfg.heroes.ines.talents[1].desc,cfg.heroes.ines.skills[2].desc,cfg.heroes.ines.desc[0],cfg.heroes.ines.desc[3]])assert(t.includes('20%'),'Live pickup descriptions must expose20%');
 return{changedPaths:diffs.map(x=>x.path),otherConfigurationExact:true};
});
test('The actual HEROES/offline Expansion entry works without a fabricated lanConfig global',()=>{
 const heroes=copy(cfg.heroes),at=U.uniqueIndex(raw.runtime,'window.__EXPANSION={ready:false'),start=raw.runtime.indexOf('config:()=>({',at),end=raw.runtime.indexOf('}),inspect:()=>',start);assert(start>at&&end>start);
 const fn=raw.runtime.slice(start+'config:'.length,end+2),context={HEROES:heroes,BALANCE:copy(cfg.balance),MAP:copy(cfg.map),SOLIDS:copy(cfg.solids),SHOP_ITEMS:copy(cfg.items),LAN_SKILLS:Object.fromEntries(Object.entries(heroes).map(([k,h])=>[k,h.skills.map(s=>s.desc)])),tacticalDescriptions:Object.fromEntries(Object.entries(heroes).map(([k,h])=>[k,h.skills.map(s=>s.desc)])),window:{__EXPANSION:{}}};
 assert(!P.block().includes('lanConfig'));context.window.__EXPANSION.config=new Function('context','with(context){return ('+fn+');}')(context);new Function('context','with(context){'+P.block()+'}')(context);
 const offline=context.window.__EXPANSION.config();assert(!('lanConfig'in context));for(const h of Object.keys(cfg.heroes).filter(h=>h!=='ines'))assert.deepEqual(context.HEROES[h],cfg.heroes[h]);
 for(const t of[context.HEROES.ines.talents[1].desc,context.HEROES.ines.skills[2].desc,offline.heroes.ines.skills[2].desc]){assert(t.includes('20%'));assert(!t.includes('半次'));}
 return{originalExpansionConfigEvaluated:true,heroAndOfflineRDescription20:true};
});

for(const rank of[1,5])for(const haste of[0,50])for(const route of['walk','R'])test(`Actual ${route} pickup Q${rank}, haste${haste}: 20% current cycle, unchanged heal/buff and separate R charges`,()=>{
 const rows=[];for(const[engine,Core]of Object.entries(engines)){const s=make(Core,rank,haste,route==='walk'?0:1),{m,p}=s,baseAD=p.ad,start=m.t,sentry=throwQ(s);const rBefore={charges:p.ines149.rCharges,recharge:p.ines149.rRecharge};
  if(route==='walk')walkTo(s,sentry);else{const mp=p.mp;issue(s,2,sentry);near(mp-p.mp,70);}
  const pickup=assertPickup(s,start);near(p.ad,baseAD*1.15);assert.equal(sentry.alive,false);assert.equal(p.ines149.rCharges,rBefore.charges-(route==='R'?1:0));near(p.ines149.rRecharge,route==='R'?cycle(p,2):rBefore.recharge);
  assert.equal(m.events.filter(e=>e.type==='inesArrival149h'&&e.from===p.id).length,route==='R'?1:0);
  const row={engine,route,qRank:rank,haste,cycle:cycle(p),elapsed:pickup.time-start,workBefore:pickup.before.work,workAfter:pickup.after.work,refund:pickup.before.work-pickup.after.work,heal:s.trace.heals.at(-1).gain,R:state(p),walkingWithoutLearnedR:route==='walk'};rows.push(row);observations.push(row);
 }assert.deepEqual({...rows[0],engine:null},{...rows[1],engine:null});return rows;
});
test('A sub-refund remainder grants at most one missing Q charge and never creates negative work or banks a future refund',()=>{
 return Object.entries(engines).map(([engine,Core])=>{const s=make(Core,5,50),{m,p}=s,sentry=throwQ(s),cd=cycle(p);step(m,cd*.9);near(work(p),cd*.1);const R=p.ines149.rCharges;issue(s,2,sentry);assert.equal(p.ines149.charges,3);near(p.ines149.recharge,0);assert.equal(p.ines149.rCharges,R-1);near(p.ines149.rRecharge,cycle(p,2));const next=throwQ(s,{x:p.x+18,z:p.z});assert(next);assert.equal(p.ines149.charges,2);near(p.ines149.recharge,cd);return{engine,remainingBefore:cd*.1,chargesAfterPickup:3,nextQRecharge:p.ines149.recharge,refundNotBanked:true};});
});
test('Crossing one Q charge boundary carries the remainder correctly and never refunds R recharge work',()=>{
 return Object.entries(engines).map(([engine,Core])=>{const s=make(Core,1,0,3),{m,p}=s;throwQ(s,{x:18,z:0});throwQ(s,{x:0,z:18});const cd=cycle(p);assert.equal(p.ines149.charges,1);step(m,cd*.9);near(work(p),cd*1.1);const baseAD=p.ad;issue(s,2);assert.equal(p.ines149.charges,2);near(p.ines149.recharge,cd*.9);near(p.ines149.rRecharge,cycle(p,2));near(p.ad,baseAD*1.25);const Rrecharge=p.ines149.rRecharge;issue(s,2);assert.equal(p.ines149.rCharges,0);near(p.ines149.rRecharge,Rrecharge);near(p.ines149.recharge,cd*.7);return{engine,qCharges:p.ines149.charges,qRemainder:p.ines149.recharge,Rcharges:0,Rrecharge,rank3BuffMultiplier:1.25};});
});
test('Picking up a lingering sentry at full Q charges does not overflow the cap or accelerate the next Q cycle',()=>{
 return Object.entries(engines).map(([engine,Core])=>{const s=make(Core,1,0),{m,p}=s,sentry=throwQ(s),cd=cycle(p);step(m,cd+.05);assert.equal(p.ines149.charges,3);near(p.ines149.recharge,0);issue(s,2,sentry);assert.equal(p.ines149.charges,3);near(p.ines149.recharge,0);throwQ(s,{x:p.x+18,z:p.z});near(p.ines149.recharge,cd);return{engine,cap:3,nextQCycle:cd,noOverflowCredit:true};});
});
for(const mode of['wrong-owner','dead-sentry','dead-owner'])test(mode+' cannot refund Q, heal, apply a pickup buff or spend R',()=>{
 const rows=[];for(const[engine,Core]of Object.entries(engines)){const s=make(Core,5,50),{m,p,q}=s,own=throwQ(s);let target=own;
  if(mode==='wrong-owner'){m.damage(q,own,1e8,false,true,null,true);assert(!own.alive);assert(m.intent(q.id,{type:'learn',i:0}));m.stats(q);q.mp=q.maxMp;assert(m.intent(q.id,{type:'skill',i:0,p:{x:q.x+18,z:q.z}}));target=m.sentries149(q).at(-1);assert(target&&target.owner===q.id);}
  if(mode==='dead-sentry'){m.damage(q,own,1e8,false,true,null,true);assert(!own.alive);}
  if(mode==='dead-owner'){m.damage(q,p,1e8,false,true,null,true);assert(!p.alive);}
  const prior=state(p),healCount=s.trace.heals.length;assert.equal(m.pickSentry149(p,target,false),false);assert.equal(m.intent(p.id,{type:'skill',i:2,p:target}),false);near(work(p),prior.work);assert.equal(p.ines149.rCharges,prior.rCharges);near(p.ines149.rRecharge,prior.rRecharge);near(p.mp,prior.mp);near(p.hp,prior.hp);assert.equal(s.trace.heals.length,healCount);assert(!p.buffs.ines2);step(m,.1);assert.equal(s.trace.pickups.filter(x=>x.accepted).length,0);near(work(p),prior.work-.1);rows.push({engine,mode,rejected:true,naturalElapsed:.1,extraRefund:0});
 }return rows;
});
test('The unchanged pickup attack buff lasts six seconds and the sentry still provides original shared vision',()=>{
 return Object.entries(engines).map(([engine,Core])=>{const s=make(Core,1,0),{m,p}=s,sentry=throwQ(s),baseAD=p.ad,vision=m.visionSources('A').find(v=>v.kind==='sentry'&&Math.hypot(v.x-sentry.x,v.z-sentry.z)<1e-6);assert(vision);near(vision.r,10.5);near(vision.detectR,10.5);issue(s,2,sentry);near(p.ad,baseAD*1.15);step(m,5.95);assert(p.buffs.ines2?.t>0);step(m,.1);assert(!p.buffs.ines2);m.stats(p);near(p.ad,baseAD);return{engine,sharedVision:10.5,pickupBuffSeconds:6,adRestored:p.ad};});
});
test('All actual production inputs remain untouched',()=>{assert.deepEqual(hashes(),before);return{productionWritten:false};});
const after=hashes();assert.deepEqual(after,before);
const report={kind:'ines195-requested-Q-cycle-refund',passed:true,installed,candidate:!installed,patchBeforeTests:!installed,game,runtime:runtimeName,runtimeSHA256:before['assets/'+runtimeName],testedRuntimeSHA256:sha(code.runtime),testedCoreSHA256:sha(code.core),RATIO:P.RATIO,before,after,sourceUnchanged:true,productionWritten:false,checks,observations,visualAcceptance:false};
const out=path.resolve(arg('out')||path.join(ROOT,'reports/ines195',installed?'installed-cpu.json':'candidate-cpu.json'));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,installed,checks:checks.length,out}));
