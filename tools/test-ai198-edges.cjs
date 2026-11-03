'use strict';
// Independent integration regressions for AI retreat review findings.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const arg=k=>process.argv.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3),game=path.resolve(arg('game')||'D:/CodexBuild/ark-moba-art198/game'),repo=path.resolve(arg('repo')||'D:/CodexBuild/ark-moba-pr190-ci');
const A=require(path.join(repo,'tools/add-theresis.cjs')),read=n=>fs.readFileSync(path.join(game,n),'utf8'),sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const html=read('moba_single.html'),runtime='assets/'+html.match(/data-runtime-05\s*=\s*["']assets\/(runtime-05-[a-f0-9]+\.js)["']/i)[1],raw=read(runtime),r=A.browserCoreRange(raw),config=JSON.parse(read('lan-config.json'));
const watched=['lan-core.cjs','lan-config.json','moba_single.html','assets-manifest.json',runtime],hashes=()=>Object.fromEntries(watched.map(n=>[n,sha(read(n))])),before=hashes();
function load(source){const mod={exports:{}},math=Object.create(Math);math.random=()=>.99;return new Function('module','exports','require','__filename','__dirname','Math',source+'\nreturn module.exports;')(mod,mod.exports,createRequire(path.join(game,'lan-core.cjs')),path.join(game,'lan-core.cjs'),game,math);}
const engines=[['server',load(read('lan-core.cjs'))],['CORE23',load(raw.slice(r.bodyStart,r.bodyEnd))]],checks=[];
function test(name,fn){try{const evidence=fn();checks.push({name,passed:true,evidence});console.log('PASS '+name);}catch(e){checks.push({name,passed:false,error:e.stack});console.error('FAIL '+name+' '+e.message);}}
const point=u=>({x:u.x,z:u.z}),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function fixture(C){
 const c=structuredClone(config);c.training176=false;c.devSandbox=false;
 const m=new C.Match(c,[{id:'p',hero:'chen',team:'A',bot:false},{id:'ally',hero:'saria',team:'A',bot:false},{id:'q',hero:'chen',team:'E',bot:false},{id:'r',hero:'saria',team:'E',bot:false}],{fillAI:false});
 m.t=60;m.wave=1e9;m.init23=true;m.map.brushes=[];m.nav=new C.Navigator([],Math.max(180,m.map.halfX||0,m.map.halfZ||0));m.units=m.players.slice();
 const ids=Object.fromEntries(m.players.map(u=>[u.id,u]));
 for(const u of m.players){Object.assign(u,{x:110,z:110,bot:false,level:18,points:0,passiveLv:0,items:[],buffs:{},skillLv:[0,0,0],skillCd:[0,0,0],sumCd:[999,999],input:{x:0,z:0},inputTime:0,path:null,pathGoal:null,dest:null,goal:null,target:null,attackUntil:0,attack188:null,attackMoveUntil153:0,homeLane38:'mid',lane:'mid',aiThink:0,retreat:false,stun:0,root23:0,slow:0,support38:false});m.stats(u);u.hp=u.maxHp;u.mp=u.maxMp;}
 Object.assign(ids.p,{x:-30,z:-30,bot:true});return{C,m,...ids};
}
function at(u,x,z){u.x=x;u.z=z;u.path=u.pathGoal=u.goal=u.dest=null;return u;}
function step(s,t){for(let elapsed=0;elapsed<t-1e-8;elapsed+=.025)s.m.tick(Math.min(.025,t-elapsed));}
function state(s){return s.m.aiState198(s.p);}
function startRecall(s){s.p.hp=s.p.maxHp*.25;for(let t=0;t<5&&!s.p.recall;t+=.025)s.m.tick(.025);assert(s.p.recall,'fixture must enter an actual normal recall');}
for(const[label,C]of engines){
 test(label+' damage on another target can recursively splash a bot and update its quiet clock',()=>{
  const s=fixture(C),luden=s.m.c.items.find(i=>i.effects160?.luden);assert(luden,'real Luden item required');
  at(s.q,s.p.x+6,s.p.z);at(s.ally,s.p.x+2,s.p.z);s.q.items=[luden.id];s.m.stats(s.q);s.p.hp=s.p.maxHp*.5;
  const old=s.p.hp,atTime=s.m.t;s.m.damage(s.q,s.ally,10,true,false,0,true);
  assert(s.p.hp<old,'real equipment chain must damage the bot');
  assert(s.m.events.some(e=>e.type==='equipment160'&&e.kind==='chain'&&e.from===s.q.id),'real equipment chain event required');
  assert.equal(state(s)?.lastDamage,atTime,'nested damage must update the secondary victim, not only primary');
  return{item:luden.id,actualLoss:old-s.p.hp,lastDamage:state(s).lastDamage};
 });
 test(label+' an extended-range visible attacker interrupts recall beyond the old fixed scan radius',()=>{
  const s=fixture(C);startRecall(s);at(s.q,s.p.x+30,s.p.z);s.q.range=40;at(s.ally,s.q.x-3,s.q.z+2);
  assert(s.m.visible(s.p.team,s.q),'shared allied vision must reveal the distant attacker');
  s.m.tick(.025);assert(!s.p.recall,'a visible attacker in effective range must cancel recall even past 28');
  assert.equal(state(s).mode,'withdraw');return{distance:30,declaredAttackRange:40,mode:state(s).mode};
 });
 test(label+' an invisible extended-range attacker still cannot influence recall',()=>{
  const s=fixture(C);startRecall(s);at(s.q,s.p.x+30,s.p.z);s.q.range=40;s.m.map.brushes=[{x:s.q.x,z:s.q.z,rx:3,rz:3,a:0}];
  assert(!s.m.visible(s.p.team,s.q));s.m.tick(.025);assert(s.p.recall,'hidden extended range must not become omniscient danger');return{recalling:true};
 });
 for(const kind of ['minion','camp','crab'])test(label+' an engaged visible '+kind+' prevents unsafe recall',()=>{
  const s=fixture(C);startRecall(s);
  const u=s.m.add({id:'edge-chaser-'+kind,kind,role:'ranged',camp:kind==='camp'?'golem':undefined,team:kind==='minion'?'E':'N',x:s.p.x+8,z:s.p.z,maxHp:900,hp:900,ad:10,armor:0,mr:0,range:12,speed:0,atkCd:9,cd:9,target:s.p.id,home:{x:s.p.x+8,z:s.p.z},items:[],buffs:{},route:[point(s.p),{x:s.p.x+10,z:s.p.z}],routeIndex:1});
  if(kind!=='minion'){
   // Neutral add() schedules the first spawn and clears the requested target.
   // Set up the same authoritative live-spawn fields, then acquire aggro via
   // real damage rather than treating a not-yet-spawned camp as an attacker.
   s.m.neutralStats163(u);u.alive=true;u.waiting163=false;u.respawn=0;u.cd=9;
   s.m.damage(s.p,u,1,false,true,null,true);
  }
  assert(u.alive,'the attacker must be spawned and alive');assert.equal(u.target,s.p.id,'real engagement must target the bot');assert(s.m.visible(s.p.team,u));s.m.tick(.025);assert(!s.p.recall,'visible engaged non-hero must cancel recall');assert.equal(state(s).mode,'withdraw');return{kind,target:u.target,mode:state(s).mode};
 });
 test(label+' distant unengaged neutrals do not cause blind recalls or retreat',()=>{
  const s=fixture(C);s.p.hp=s.p.maxHp*.6;s.m.add({id:'distant-neutral',kind:'camp',camp:'golem',team:'N',x:110,z:-110,maxHp:900,hp:900,ad:1e6,range:50,speed:0,atkCd:9,cd:9,home:{x:110,z:-110},items:[],buffs:{},target:s.p.id});
  step(s,.2);assert.equal(state(s).mode,'fight');assert(!s.p.recall);return{mode:state(s).mode};
 });
 test(label+' real death clears retreat state and real revival receives fresh orders',()=>{
  const s=fixture(C);startRecall(s);at(s.q,s.p.x+5,s.p.z);s.m.damage(s.q,s.p,1e9,false,true,null,true);assert(!s.p.alive);step(s,.025);assert.equal(state(s),null,'death must release old brain state');assert.equal(s.p.retreat,false);
  s.p.respawn=.025;step(s,.1);assert(s.p.alive,'normal respawn must complete');assert(state(s),'fresh AI state must be created on following live tick');assert.equal(state(s).mode,'fight');assert(!s.p.recall);return{mode:state(s).mode,alive:s.p.alive,deaths:s.p.deaths};
 });
 test(label+' training AI toggle preserves frozen controls without starting recall',()=>{
  const s=fixture(C);s.m.c.training176=true;s.m.c.devSandbox=true;
  assert(s.m.intent(s.ally.id,{type:'training176',action:'controls',ai:false}),'human training command must initialize and disable AI');assert(s.m.trainingState176?.controls,'real training controls must initialize');assert.equal(s.m.trainingState176.controls.ai,false);
  s.p.hp=s.p.maxHp*.1;const beforePos=point(s.p);step(s,1);assert(D(beforePos,s.p)<1e-8);assert(!s.p.recall);assert.equal(state(s),null);return{position:point(s.p),aiEnabled:false};
 });
}
test('review edge checks leave installed product inputs unchanged',()=>{assert.deepEqual(hashes(),before);return{sourceUnchanged:true};});
const report={passed:checks.every(c=>c.passed),kind:'ai198-independent-review-regressions',game,runtime,sourceUnchanged:JSON.stringify(hashes())===JSON.stringify(before),before,checks};
if(arg('out')){const out=path.resolve(arg('out'));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({passed:report.passed,checks:checks.length,failed:checks.filter(c=>!c.passed).map(c=>c.name)}));if(!report.passed)process.exitCode=1;
