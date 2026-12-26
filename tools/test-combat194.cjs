'use strict';
// Ordinary lexical evaluation of exact server/embedded CORE23. Never writes game/.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),A=require('./add-theresis.cjs'),U=require('./jian186-patch-utils.cjs'),P=require('../art-source/combat194/patch.js');
const root=path.resolve(__dirname,'..'),arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),game=path.resolve(arg('game')||path.join(root,'game')),installed=process.argv.includes('--installed'),out=path.resolve(arg('out')||path.join(root,'reports/combat194/test-'+(installed?'installed':'candidate')+'.json')),read=p=>fs.readFileSync(path.join(game,p),'utf8'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),copy=x=>JSON.parse(JSON.stringify(x)),rawCore=read('lan-core.cjs'),rawConfig=read('lan-config.json'),runtimeName=U.linkedRuntime(read('moba_single.html')),rawRuntime=read('assets/'+runtimeName),config=JSON.parse(installed?rawConfig:P.patchConfig(rawConfig)),core=installed?rawCore:P.patchCore(rawCore),runtime=installed?rawRuntime:P.patchRuntime(rawRuntime),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pos=p=>({x:p.x,z:p.z});
const production=['lan-core.cjs','lan-config.json','moba_single.html','assets/'+runtimeName],before=Object.fromEntries(production.map(f=>[f,sha(read(f))]));
const current199=config.build==='ark-moba-release-199',referenceProofs=[];
function load(source,browser=false){if(browser){const r=A.browserCoreRange(source);source=source.slice(r.bodyStart,r.bodyEnd);}const module={exports:{}};return new Function('module','console','require',source+';return {...module.exports,FOUNTAIN:FOUNTAIN18};')(module,console,require);}
function reference(input,browser=false){
 let base=input;
 if(current199){
  if(browser)base=require('./release197-source.cjs').peelTo197(input).bare;
  else{
   const outer=require('./client199-proof-layers.cjs').peel199Core(input),AI=require('../art-source/ai-retreat198/patch.cjs');assert(outer.bare.includes(AI.BEGIN),'The declared AI198 layer is required before constructing the historical negative');
   base=AI.stripCore(outer.bare);assert.equal(AI.patchCore(base),outer.bare,'The historical negative must peel the complete exact AI198 layer');assert.equal(outer.restore(AI.patchCore(base)),input,'The historical-only layer reconstruction must restore every installed byte');
  }
 }
 // Undo only the declared original 194 changes. Record and invert each step so
 // the negative case cannot silently substitute an arbitrary different engine.
 let s=base;const undo=[];
 function replace(from,to){const at=U.uniqueIndex(s,from);s=s.slice(0,at)+to+s.slice(at+from.length);undo.push(value=>{if(!to)return value.slice(0,at)+from+value.slice(at);const i=U.uniqueIndex(value,to);return value.slice(0,i)+from+value.slice(i+to.length);});}
 replace(P.AI_NEW,P.AI_OLD);replace(P.AUDIO_NEW,P.AUDIO_OLD);replace('\n'+P.BLOCK+'\n','');
 if(s.includes(P.STRUCTURE_MARK)){const a=U.uniqueIndex(s,'function installStructures170(Match){'),b=U.uniqueIndex(s,'\ninstallStructures170(Match);'),oldBlock=s.slice(a,b);let block=oldBlock.replace(P.STRUCTURE_MARK,'');for(const[old,next,count]of P.STRUCTURE_REPLACEMENTS){assert.equal(block.split(next).length,count+1,'Declared structure reference hook count');block=block.replaceAll(next,old);}replace(oldBlock,block);}
 let restored=s;for(const step of [...undo].reverse())restored=step(restored);assert.equal(restored,base,'Exact reconstruction of the declared historical negative source');
 referenceProofs.push({engine:browser?'CORE23':'server',installedSHA256:sha(input),historicalBefore194SHA256:sha(s),laterLayersPeeled:current199,exactDeclaredInverse:true,usedForNegativeOnly:true});return s;
}
const engines={server:load(core),CORE23:load(runtime,true)},old={server:load(reference(rawCore)),CORE23:load(reference(rawRuntime,true),true)};
const report={passed:false,installed,game,checks:[],AI:[],fountain:[],tower:[],mon3tr:[],referenceProofs,runtimeSHA256:sha(runtime),coreSHA256:sha(core),limits:'CPU real Match.tick. Fixture coordinates establish explicit scenarios, not natural path replay. Normal movement within observation is real. Audio buffer playback and visual QA are separate browser evidence.'},test=(name,fn)=>{fn();report.checks.push({name,passed:true});console.log('PASS '+name);};
if(installed){assert.equal(P.patchCore(rawCore),rawCore);assert.equal(P.patchRuntime(rawRuntime),rawRuntime);assert.equal(config.structures154.tower.maxStacks,6);}
function normal(Core,hero='chen',items=[],team='E'){
 const cfg=copy(config);cfg.theresisUnlocked=true;const m=new Core.Match(cfg,[{id:'actor',team,hero,bot:false,theresisTrialUnlocked:true},{id:'other',team:team==='E'?'A':'E',hero:'chen',bot:false}],{fillAI:false});m.wave=1e9;m.ai=()=>{};m.t=30;
 const p=m.players.find(p=>p.id==='actor');p.level=18;p.skillLv=[5,5,3];p.passiveLv=5;p.points=0;p.items=items.slice();m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
 return{m,p,other:m.players.find(p=>p.id==='other')};
}
function deactivate(m,keep){for(const u of m.units)if(!keep.includes(u)&&u.kind!=='base'){u.alive=false;u.respawn=Infinity;}}
function ticks(m,n,fn){for(let i=0;i<n;i++){fn?.(i);m.tick(.05);}}
function trial(Core,near,reveal=false,sameBrush=false){
 const cfg=Core.TheresisTrial.createTheresisTrialConfig(copy(config),{playerId:'human',matchId:'combat194'}),m=new Core.Match(cfg,[{id:'human',team:'A',hero:'chen',bot:false},{id:'rival',team:'E',hero:'theresis',bot:true}],{fillAI:false}),p=m.players.find(p=>p.id==='rival'),human=m.players.find(p=>p.id==='human');m.wave=1e9;m.snapshot();const ai=m.ai;m.ai=()=>{};deactivate(m,[p,human]);while(m.t<120.05-1e-7)m.tick(.05);
 const slot=m.theresisTrialState.slots[0],brush=m.map.brushes.find(b=>b.id===slot.brushId),dx=Math.cos(brush.a||0),dz=Math.sin(brush.a||0),at=m.nav.resolve(slot.x+dx*(sameBrush?2:12.3),slot.z+dz*(sameBrush?2:12.3));Object.assign(p,at);p.path=p.dest=p.goal=p.pathGoal=null;p.target=null;p.input={x:0,z:0};p.hp=p.maxHp;p.mp=current199?p.maxMp:0;p.skillCd=[999,999,999];p.aiThink=0;
 const h=m.nav.resolve(near?slot.x:slot.x-dx*brush.rx*.8,near?slot.z:slot.z-dz*brush.rx*.8);Object.assign(human,h);human.revealed=reveal?{E:m.t+2}:{};human.brushRevealedUntil=0;m.ai=ai;
 const before={position:pos(p),human:pos(human),distance:D(p,human),visible:m.visible(p.team,human)};m.ai(p,.05);const first={target:p.target,goal:p.goal&&pos(p.goal),state:p.aiState,position:pos(p)};return{m,p,human,slot,before,first};
}
test('Bounded idempotent core/runtime adapters preserve map and previous recovery module',()=>{
 assert.equal(P.patchCore(core),core);assert.equal(P.patchRuntime(runtime),runtime);assert(core.includes('THERESIS_TRIAL_NAVIGATION193_BEGIN'));assert(core.includes('deadlines=new WeakMap()'));
 const next=JSON.parse(P.patchConfig(rawConfig)),prev=JSON.parse(rawConfig);assert.deepEqual(next.maps,prev.maps);assert.deepEqual(next.map,prev.map);assert.deepEqual(next.heroes,prev.heroes);
 assert.throws(()=>P.patchCore(rawCore.replace(P.AI_OLD,'unknown gate').replace(P.AI_NEW,'unknown gate')));
});
for(const[engine,Core]of Object.entries(engines)){
 test(engine+' hidden hero position cannot suppress chest intent; revealed/shared-brush target is acquired',()=>{
  const previousNear=trial(old[engine],true),previousFar=trial(old[engine],false);assert(!previousNear.before.visible&&!previousFar.before.visible);assert.notEqual(previousNear.first.target,previousFar.first.target,'Original proximity leak reproduced');
  const near=trial(Core,true),far=trial(Core,false);assert(!near.before.visible&&!far.before.visible);assert.equal(near.first.target,far.first.target);assert.equal(near.first.target,near.slot.unitId);
  const reveal=trial(Core,true,true),inside=trial(Core,true,false,true);assert(reveal.before.visible&&inside.before.visible);assert.equal(reveal.first.target,'human');assert.equal(inside.first.target,'human');
  const observations=[];for(const s of[near,far]){let max=0;const start=pos(s.p);ticks(s.m,20,()=>{s.human.revealed={};s.human.brushRevealedUntil=0;max=Math.max(max,D(start,s.p));});observations.push({position:pos(s.p),target:s.p.target,maxMovement:max,visible:s.m.visible(s.p.team,s.human)});}assert(observations.every(x=>x.maxMovement>1));
  report.AI.push({engine,previous:{near:previousNear.first,far:previousFar.first},fixed:{near:near.first,far:far.first,revealed:reveal.first,inside:inside.first},observations});
 });
 test(engine+(current199?' fountain bypasses combat shields and lethal sustain only inside the enemy fountain':' fountain harms only enemy inside actual radius with ordinary shield/death/invulnerability chain'),()=>{
  for(const hero of['chen','theresis','zuole','surtr']){
   const{m,p}=normal(Core,hero,['theresis','zuole'].includes(hero)?config.heroes.zuole.recommendedBuild149m:[]),f=Core.FOUNTAIN.center(m.map,'A');deactivate(m,[p]);p.x=f.x;p.z=f.z;if(hero==='theresis')assert(m.skill(p,1,p));if(hero==='zuole'){assert(m.skill(p,1,p));assert(m.skill(p,2,{x:p.x+1,z:p.z}));}
   const initial={hp:p.hp,maxHp:p.maxHp,shield:(p.shield||0)+(p.theresis?.shield?.value||0),items:p.items.slice()};let deathAt=null;for(let i=0;i<240;i++){if(hero==='theresis'&&p.skillCd[1]<=1e-8)m.skill(p,1,p);m.tick(.05);if(!p.alive){deathAt=m.t-30;break;}}const pulses=m.events.filter(e=>e.type==='fountainGuard194'&&e.to===p.id);
   if(current199){
    // Zuole R paid half its HP above. Bypassing the real combat shield now
    // kills that half-health fixture in two pulses; the other three start
    // full and require three. Requiring three for Zuole would demand that
    // the retired shield absorption still protect against the new guard.
    assert.equal(pulses.length,hero==='zuole'?2:3);for(const[index,event]of pulses.entries()){assert(Math.abs(event.ratio-(.3+index*.1))<1e-8);assert(Math.abs(event.rawDamage-(200+p.maxHp*event.ratio))<1e-6);}
   }else{assert(pulses.length>=3);assert(pulses.some(e=>e.ratio>=.5));}
   assert(deathAt>0&&deathAt<12);assert.equal(pulses[0].ratio,.3);assert(pulses.every(e=>e.from===m.units.find(u=>u.kind==='base'&&u.team==='A').id));
   if(hero==='theresis'){assert(initial.shield>0,'E5 must create its real combat shield');if(current199){assert.equal(pulses[0].absorbed,0,'The declared enemy-fountain pulse bypasses combat shields');assert(pulses[0].actualDamage>0);}else assert(pulses[0].absorbed>0,'E5 shield must absorb through native pipeline');}
   if(hero==='surtr'){const ember=m.events.find(e=>e.type==='surtr170'&&e.action==='emberStart');if(current199)assert(!ember,'Enemy-fountain lethal damage must not start Surtr sustain');else{assert(ember,'Native lethal invulnerability entered');const immune=pulses.filter(e=>e.time>ember.time+.05&&e.actualDamage===0&&e.absorbed===0);assert(immune.length>0,'Guard must respect native invulnerable interval');}}
   report.fountain.push({engine,hero,initial,deathAt,pulses});
  }
  const{m,p}=normal(Core,'chen',[],'A'),f=Core.FOUNTAIN.center(m.map,'A');deactivate(m,[p]);p.x=f.x;p.z=f.z;const hp=p.hp;ticks(m,100);assert.equal(p.hp,hp);assert(!m.events.some(e=>e.type==='fountainGuard194'));
 });
 test(engine+' fountain leaves stop harm immediately; short re-entry retains heat, long exit clears',()=>{
  const{m,p}=normal(Core,'theresis'),f=Core.FOUNTAIN.center(m.map,'A'),r=Core.FOUNTAIN.radius28(m.map,'A');deactivate(m,[p]);p.x=f.x;p.z=f.z;ticks(m,16);const stack=Core.CombatFeedback194.state(p).stack;assert(stack>=2);
  p.x=f.x+r;p.z=f.z+r;p.goal=p.path=p.dest=p.pathGoal=null;p.input={x:0,z:0};assert(!Core.FOUNTAIN.contains(m.map,'A',p));const count=()=>m.events.filter(e=>e.type==='fountainGuard194').length;const n=count();ticks(m,10);assert.equal(count(),n);m.heal(p,p.maxHp,p,'fountain');p.x=f.x;p.z=f.z;ticks(m,5);const event=m.events.filter(e=>e.type==='fountainGuard194').at(-1);assert(event.stack>=stack);p.x=f.x+r;p.z=f.z+r;p.goal=p.path=p.dest=p.pathGoal=null;p.input={x:0,z:0};assert(!Core.FOUNTAIN.contains(m.map,'A',p));ticks(m,70);assert.equal(Core.CombatFeedback194.state(p),null);p.x=f.x;p.z=f.z;m.heal(p,p.maxHp,p,'fountain');ticks(m,5);assert.equal(m.events.filter(e=>e.type==='fountainGuard194').at(-1).stack,0);
 });
 test(engine+' tower first four shots unchanged; prolonged heat reaches six',()=>{
  function run(C,cap){const{m,p,other}=normal(C,'theresis',config.heroes.zuole.recommendedBuild149m);m.c.structures154.tower.maxStacks=cap;const t=m.units.find(u=>u.kind==='tower'&&u.team==='A');deactivate(m,[p,t]);other.alive=false;let at;for(let i=0;i<64;i++){const a=i*Math.PI/32,q={x:t.x+Math.cos(a)*(t.range-2),z:t.z+Math.sin(a)*(t.range-2)};if(m.nav.walkClear24(q.x,q.z)){at=q;break;}}assert(at);Object.assign(p,at);ticks(m,600);return{shots:m.events.filter(e=>e.type==='structureHit154'&&e.from===t.id),hp:p.hp,heat:t.focusHits};}
  const prior=run(old[engine],3),fixed=run(Core,6);assert.deepEqual(fixed.shots.slice(0,4).map(e=>e.rawDamage),prior.shots.slice(0,4).map(e=>e.rawDamage));assert(fixed.shots.some(e=>e.stack===6));assert(fixed.hp<prior.hp);report.tower.push({engine,prior,fixed});
 });
 test(engine+' real E absorption without HP loss must warm tower, immunity must not count as shield contact',()=>{
  function run(C,immune=false){const{m,p}=normal(C,immune?'chen':'theresis',config.heroes.zuole.recommendedBuild149m),t=m.units.find(u=>u.kind==='tower'&&u.team==='A');deactivate(m,[p,t]);p.x=t.x+4;p.z=t.z;p.path=p.dest=p.goal=null;if(immune){m.damage(t,p,1e9,false,true,null,true);assert(p.shop160?.reviving&&p.shop160.stasis>m.t);}else assert(m.skill(p,1,p));const hp=p.hp,shield=p.theresis?.shield?.value||0;m.attack(t,p);ticks(m,8);return{hpBefore:hp,hp:p.hp,shieldBefore:shield,shield:p.theresis?.shield?.value||0,heat:t.focusHits,at:t.focusAt41,shots:m.events.filter(e=>e.type==='structureHit154')};}
  const prior=run(old[engine]),fixed=run(Core),immune=run(Core,true);assert.equal(fixed.hp,fixed.hpBefore);assert(fixed.shield<fixed.shieldBefore);assert.equal(fixed.shots.length,1);assert(fixed.at>=30);assert.equal(prior.shots.length,0);assert.equal(immune.shots.length,0);report.tower.push({engine,absorption:{prior,fixed,immune}});
 });
 test(engine+' Mon3tr basic hit metadata follows original captured mode and keeps gameplay slot null',()=>{
  const{m,p,other}=normal(Core,'mon3tr');deactivate(m,[p,other]);const at=m.nav.resolve(0,0);p.x=at.x;p.z=at.z;other.x=p.x+2;other.z=p.z;other.hp=other.maxHp;other.armor=0;m.snapshot();const s=p.mon3tr170;s.energy=100;s.mode='medical';p.cd=0;p.attackMoveUntil153=0;assert(m.attack(p,other));ticks(m,10);const medical=m.events.filter(e=>e.hero==='mon3tr'&&e.type==='hit').at(-1);assert(medical?.mon3trMode194==='medical'&&medical.slot==null);
  assert(m.skill(p,2,p));ticks(m,20);p.cd=0;p.attackMoveUntil153=0;other.hp=other.maxHp;assert(m.attack(p,other));ticks(m,9);const melt=m.events.filter(e=>e.hero==='mon3tr'&&e.type==='hit').at(-1);assert(melt?.mon3trMode194==='meltdown'&&melt.slot==null,JSON.stringify({melt,events:m.events.filter(e=>e.hero==='mon3tr').slice(-12),s:p.mon3tr170,actor:pos(p),target:pos(other)}));assert.equal(melt.damageType160,'true');
  const attack=m.events.filter(e=>e.hero==='mon3tr'&&e.type==='attack').at(-1);assert.equal(attack.mon3trMode194,'meltdown');report.mon3tr.push({engine,medical,melt,attack});
 });
}
for(const f of production)assert.equal(sha(read(f)),before[f],'Production untouched '+f);report.passed=true;report.checkCount=report.checks.length;report.productionWrites=false;fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,installed,checks:report.checkCount,out}));
