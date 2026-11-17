'use strict';
// Independent isolated dual-engine regression for enemy E. No game files mutated.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'tools/audit-talulah202-multivision.cjs');
const code=fs.readFileSync(src,'utf8'),originalPrefix=code.slice(0,code.indexOf('for(const [name,C] of Object.entries(engines))'));
const start=originalPrefix.indexOf('function load(source)'),end=originalPrefix.indexOf('const engines=',start);
if(start<0||end<0)throw Error('dual-engine fixture anchor missing');
// Exercise the identical source transform used by runtime-preview/build.cjs,
// including damage and collision patches. Never load a partially edited build.
const productionLoader=`const {patchCore}=require('../art-source/talulah202/patch-core.cjs');
function load(source){const module={exports:{}};return new Function('module','exports','require',patchCore(source)+';return module.exports;')(module,module.exports,require);}
`;
const prefix=originalPrefix.slice(0,start)+productionLoader+originalPrefix.slice(end);
const {engines,fixture,step,spec,assert,rawConfig}=new Function('require','__dirname',prefix+'\nreturn {engines,fixture,step,spec,assert,rawConfig};')(require('node:module').createRequire(src),path.dirname(src));
let failed=0;const results=[];
function test(label,fn){try{const evidence=fn();results.push({label,passed:true,evidence});console.log('PASS',label);}catch(e){failed++;results.push({label,passed:false,error:e.stack});console.error('FAIL',label,e.stack);}}
const phase=(m,n)=>m.events.filter(v=>v.type==='talulah202'&&v.phase===n);
const hits=(m,p,u)=>m.events.filter(v=>v.type==='hit'&&v.from===p.id&&v.to===u.id&&v.slot===3);
function enemyAt(C){const f=fixture(C);Object.assign(f.e,{x:8,z:0});Object.assign(f.e2,{x:4,z:0});Object.assign(f.ally,{x:3,z:0});return f;}
for(const [name,C] of Object.entries(engines)){
 test(name+' visible enemy hero, path hit once, friendly safe and exactly three burn ticks',()=>{
  const {m,p,e,e2,ally}=enemyAt(C);
  assert.equal(m.intent(p.id,{type:'talulahExtra',target:e.id}),true);step(m,15);assert.equal(phase(m,'extraEnd').at(-1)?.reason,'arrived');
  assert.equal(hits(m,p,e).length,1);assert.equal(hits(m,p,e2).length,1);assert.equal(hits(m,p,ally).length,0,'friendly must not be hit');assert(!ally.talulahBurn202);
  assert.equal(phase(m,'burn').filter(x=>x.to===e.id).length,1);step(m,61);
  assert.equal(hits(m,p,e).length,4,'one path hit and exactly three burns');assert.equal(hits(m,p,e2).length,4);
  assert(!e.talulahBurn202?.[p.id]);return{heroHits:hits(m,p,e).length,secondaryHits:hits(m,p,e2).length};
 });
 test(name+' neutral monster target can be chosen and hit',()=>{
  const {m,p,e,e2}=enemyAt(C);e.x=e2.x=-20;
  const c=structuredClone(rawConfig);c.heroes.talulah=structuredClone(c.heroes.chen);const original=new C.Match(c,[{id:'p',hero:'talulah',team:'A',bot:false}],{fillAI:false});const camp=original.units.find(u=>u.kind==='camp');assert(camp,'native camp fixture missing');Object.assign(camp,{id:'native-camp',x:8,z:0,home:{x:8,z:0},alive:true,hp:10000,maxHp:10000,speed:0,cd:999,waiting163:false});m.units.push(camp);
  assert.equal(m.intent(p.id,{type:'talulahExtra',target:camp.id}),true);step(m,15);assert.equal(hits(m,p,camp).length,1,'native camp: '+JSON.stringify({camp,events:m.events.filter(v=>v.type==='talulah202'||v.to===camp.id)}));step(m,61);assert.equal(hits(m,p,camp).length,4);return{kind:camp.kind,hits:hits(m,p,camp).length};
 });
 test(name+' hidden target denied without mana/cooldown consumption',()=>{
  const {m,p,e}=enemyAt(C);m.visible=(team,u)=>!(team==='A'&&u?.id===e.id);const mp=p.mp;assert.equal(m.intent(p.id,{type:'talulahExtra',target:e.id}),false);assert.equal(p.mp,mp);assert.equal(m.talulahState202(p).extraCd,0);return{};
 });
 test(name+' ordinary body collision returns after dash ends',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);assert(!m.talulahState202(p).dash);
  const c=structuredClone(rawConfig);c.heroes.talulah=structuredClone(c.heroes.chen);const original=new C.Match(c,[{id:'p',hero:'talulah',team:'A',bot:false}],{fillAI:false});const camp=original.units.find(u=>u.kind==='camp');Object.assign(camp,{id:'native-camp',x:1.5,z:0,home:{x:1.5,z:0},alive:true,hp:10000,maxHp:10000,speed:0,cd:999,waiting163:false});m.units.push(camp);Object.assign(p,{x:0,z:0});const start=Math.hypot(p.x-camp.x,p.z-camp.z);step(m,5);const gap=Math.hypot(p.x-camp.x,p.z-camp.z);assert(gap>start+.01,'normal camp body separation failed after dash: '+gap);return{start,gap};
 });
 test(name+' pre-existing wall denies cast, dynamic wall stops dash before obstruction',()=>{
  let {m,p,e}=enemyAt(C);m.nav.walkClear24=(x,z)=>x<2;const mp=p.mp;assert.equal(m.intent(p.id,{type:'talulahExtra',target:e.id}),false);assert.equal(p.mp,mp);assert.equal(p.x,0);
  ({m,p,e}=enemyAt(C));assert.equal(m.intent(p.id,{type:'talulahExtra',target:e.id}),true);step(m,1);m.nav.walkClear24=(x,z)=>x<2;step(m,10);assert(p.x<2+1e-7);assert.equal(phase(m,'extraEnd').at(-1)?.reason,'collision');assert.equal(hits(m,p,e).length,0);return{x:p.x};
 });
 test(name+' repeat cast refreshes single burn rather than stacking',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);const first=e.talulahBurn202[p.id];assert(first);const priorUntil=first.until;step(m,20);p.x=0;p.z=0;m.talulahState202(p).extraCd=0;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);const next=e.talulahBurn202[p.id];assert(next);assert(next.until>priorUntil);assert.equal(Object.keys(e.talulahBurn202).length,1);const count=hits(m,p,e).length;step(m,61);assert.equal(hits(m,p,e).length-count,3);return{previousEnd:priorUntil,newEnd:next.until};
 });
 test(name+' caster death ends dash and cannot damage target',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,1);m.damage(e,p,10000000,true,false);assert(!p.alive);step(m,14);assert.equal(hits(m,p,e).length,0);assert(!m.talulahState202(p).dash);return{reason:phase(m,'extraEnd').at(-1)?.reason};
 });
 test(name+' target death during dash never applies burn',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,1);e.alive=false;e.hp=0;step(m,14);assert.equal(hits(m,p,e).length,0);assert(!e.talulahBurn202);return{end:phase(m,'extraEnd').at(-1)?.reason};
 });
 test(name+' target killed by dash credits owner and clears burn state',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;e.hp=1;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);assert(!e.alive);const kill=m.events.find(x=>x.type==='heroKill36'&&x.to===e.id);assert(kill,'missing heroKill36');assert.equal(kill.from,p.id);assert.equal(p.kills,1);assert(!e.talulahBurn202);return{killer:kill.from};
 });
 test(name+' lethal burn credits owner once and clears burn on target death',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;e.hp=140;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);assert(e.alive,'fixture must survive initial impact');step(m,61);assert(!e.alive,'burn should kill');const kills=m.events.filter(x=>x.type==='heroKill36'&&x.to===e.id);assert.equal(kills.length,1);assert.equal(kills[0].from,p.id);assert.equal(p.kills,1);assert(!e.talulahBurn202);return{killer:kills[0].from};
 });
 test(name+' visible target snapshots do not expose hidden caster during burn',()=>{
  const {m,p,e,e2}=enemyAt(C);e2.x=-20;assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,15);m.visible=(team,u)=>!(team==='E'&&u?.id===p.id);const snap=m.snapshot('E');assert(!snap.units.some(x=>x.id===p.id));const row=snap.units.find(x=>x.id===e.id);assert(row?.talulahBurn202);assert(!JSON.stringify({row,events:snap.events}).includes('"p"'),'hidden attacker identity leaked');return{burn:row.talulahBurn202};
 });
 test(name+' reconnect snapshot retains visible dash and burn',()=>{
  const {m,p,e}=enemyAt(C);assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));step(m,2);let snap=m.snapshot('A');const dash=snap.units.find(u=>u.id===p.id)?.talulah202?.dash;assert(dash&&dash.progress>0&&dash.progress<1);step(m,13);snap=m.snapshot('A');const burn=snap.units.find(u=>u.id===e.id)?.talulahBurn202;assert(burn&&burn.remaining>0&&burn.stacks===1);return{progress:dash.progress,burn};
 });
}
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const report={passed:failed===0,failed,sha256:{core:sha('art-source/talulah202/core.js'),patch:sha('art-source/talulah202/patch-core.cjs'),spec:sha('art-source/talulah202/spec.json')},tests:results,limitations:['isolated server and embedded core only','not visual, network, performance or balance testing']};const out=path.join(root,'reports/talulah202/enemy-extra-regression.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,failed,checks:results.length,report:out}));if(failed)process.exitCode=1;
