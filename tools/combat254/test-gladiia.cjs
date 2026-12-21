'use strict';
// node tools/combat254/test-gladiia.cjs [gameDir]
// Only the known PERF253-b4 input is patched in memory. Any other path must already contain the patch.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {browserCoreRange} = require('../add-theresis.cjs');
const {sha} = require('../workflow.cjs');
const patch = require('./gladiia.cjs');
const base = path.resolve(__dirname,'../../.local/perf253/b4/game');
const game = process.argv[2] ? path.resolve(process.argv[2]) : base;
const read = f => fs.readFileSync(path.join(game,f),'utf8');
const configString = read('lan-config.json'), cfg = JSON.parse(configString);
const file = read('moba_single.html').match(/data-runtime-05="assets\/([^"]+)"/)[1];
const source = read('assets/'+file), {bodyStart,bodyEnd} = browserCoreRange(source);
let rt = source, server = read('lan-core.cjs'), offline = source.slice(bodyStart,bodyEnd);
const test = {task:'COMBAT254-04',runtimeSHA256:sha(source),configSHA256:sha(configString),
  coreSHA256:sha(server),embeddedCoreSHA256:sha(offline),inMemory:game===base,passed:false};
if (test.inMemory) {
  assert.equal(test.runtimeSHA256,'7507cac27c49f2f50a9c9ee09499bbe2bd86137d69fdae8c9737db5dc268d3f3');
  patch.config(cfg);
  rt=patch.client(rt);
  server=patch.core(server);
  offline=patch.core(offline);
}
const hero = cfg.heroes.gladiia;
function row(marker) {
  const start=rt.indexOf(marker);
  assert(start>=0);
  return JSON.parse(rt.slice(start+marker.length,rt.indexOf(';',start)));
}
const presentation = row('HEROES.gladiia=');
for(const h of [presentation,row('CONFIG_PATCH170.heroes.gladiia=')]) {
  assert.equal(h.skills[0].width,4.4);
  assert.deepEqual(h.skills.map(v=>v.desc),hero.skills.map(v=>v.desc));
  for(const key of ['q','e','r'])assert.deepEqual(h.mechanics171[key],hero.mechanics171[key]);
}
assert.equal(row('const GLADIIA_SKINFX_Q171=').desc,hero.skills[0].desc);
assert(hero.skills[2].desc.includes('不能选防御塔或核心'));
function suite(code) {
  const mod={exports:{}};
  new Function('module','exports','require',code)(mod,mod.exports,require);
  const {Match,Navigator}=mod.exports;
  function make() {
    const m=new Match(cfg,[{hero:'gladiia',id:'pa',name:'A',team:'A'},{hero:'chen',id:'pe',team:'E',name:'E'}],{fillAI:false});
    m.wave=999;m.t=23;m.nav=new Navigator([],84);m.units=m.players.slice();
    const [p,u]=m.players;
    for (const [i,v] of m.players.entries()) {
      Object.assign(v,{x:i*5,z:0,level:18,skillLv:[5,5,3],passiveLv:5,points:0});
      m.stats(v);v.hp=v.maxHp;v.mp=v.maxMp;
    }
    const cast=(i,q=u)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z,...(q.id?{target:q.id}:{})}});
    const tick=n=>{for(let k=0;k<n;k++)m.tick(.05);};
    const stages=name=>m.events.filter(e=>e.type==='gladiia171'&&e.stage===name);
    return {p,u,m,cast,tick,stages};
  }
  const damage = [[112,126,141,155,170],[95,107,119,131,143],[369,432,498]];
  for (const [i,ranks] of damage.entries()) for(const [j,want] of ranks.entries()) {
    const {p,u,cast,tick,stages}=make(),hp=u.hp;
    p.skillLv[i]=j+1;
    assert(cast(i));tick(i===2?100:8);
    assert.equal(hp-u.hp,want,'slot '+i+' rank '+(j+1));
    assert.equal(stages(['qHit','eHit','rPulse'][i]).length,i===2?3:1);
    if(i===2)assert.equal(stages('rEnd').length,1);
  }
  for(const [z,success] of [[2.1,true],[-2.2,true],[2.21,false],[-2.35,false]]) {
    const {u,cast,tick,stages}=make(),hp=u.hp;
    u.z=z;
    assert(cast(0,{x:1,z:0}));tick(14);
    assert.equal(stages('qHit').length,Number(success));
    assert.equal(hp>u.hp,success);assert.equal(u.x<5,success);
  }
  const wall=[{x:4,z:0,r:1}];
  {
    const {m,u,cast,tick,stages}=make();
    m.nav=new Navigator(wall,84);u.x=8;
    assert(cast(0));tick(12);
    assert(stages('qCast')[0].tx<2);assert(!stages('qHit').length);
  }
  const allowed=['minion','camp','crab','summon','construct','sentry'];
  const blocked=['tower','base','theresisClone','amber234','spawn234','support1512','trialChest','chess23','trioMimic'];
  for (const kind of [...allowed,...blocked]) {
    const {m,p,cast,stages}=make(), mp=p.mp;
    const unit=m.add({kind:kind==='chess23'?'construct':kind,id:'obj',team:'E',x:2,z:0,alive:true,hp:8000,maxHp:8000,chess23:kind==='chess23'});
    const want=allowed.includes(kind);
    assert.equal(cast(2,unit),want,kind);
    assert.equal(p.mp,mp-(want?100:0));assert.equal(p.skillCd[2],0);
    assert.equal(stages('rWindup').length,Number(want));
  }
  for(const status of ['stun','suppress23','silence23','air','death']) {
    const {m,p,u,cast,tick,stages}=make();
    assert(cast(2));tick(status==='silence23'?2:10);
    if(status==='death')m.damage(u,p,p.maxHp*10,false,true);
    else if(status==='air')m.air149y(u,p,.5);
    else m.control23(p,status,.5);
    tick(1);
    assert(!p.gladiiaState171.r && !p.gladiiaState171.cast);
    assert.equal(stages('rCancel').length,1);assert(stages('rCancel')[0].cause254);
    assert(!m.snapshot('A').gladiiaZones171.length);
    if(status!=='death')assert(p.skillCd[2]>69);
    tick(95);assert(!stages('rEnd').length&&!stages('rPulse').length);
  }
  {
    const {m,p,u,cast,tick,stages}=make();
    assert(cast(2));tick(9);
    m.damage(u,p,150);
    m.control23(p,'slow',.5);m.control23(p,'root23',.3);
    tick(13);
    assert(m.intent(p.id,{type:'move',x:0,z:1}));tick(5);
    assert(p.z>0);
    assert(m.intent(p.id,{type:'move',x:0,z:0}));tick(70);
    assert(p.gladiiaState171.r && !stages('rCancel').length);
    tick(1);assert.equal(stages('rEnd').length,1);assert.equal(stages('rPulse').length,3);
  }
  {
    const {m,p,u}=make();
    const start=rt.indexOf('let gladiiaMap254,'), end=rt.indexOf('const gladiiaCommitBase171=');
    assert(start>0 && end>start);
    const LAN={me:p,snapshot:{units:[p,u,{id:'tower',alive:true,x:5,z:0,kind:'tower',team:'E'}]}};
    const preview=new Function('LAN','CORE23','HEROES','local23','charX','charZ',
      rt.slice(start,end)+'\nreturn gladiiaPreview254;')(LAN,mod.exports,{gladiia:presentation},m,p.x,p.z);
    u.z=2.15;
    const line=preview(0,{x:1,z:0},presentation.skills[0]);
    assert.equal(line.to.x,20);assert.deepEqual(line.marks,[u]);
    assert.deepEqual(preview(1,{x:1,z:0},presentation.skills[1]).marks,[]);
    assert.equal(preview(2,{target:'tower'},presentation.skills[2]).locked,null);
    assert.equal(preview(2,{x:5,z:1.9},presentation.skills[2]).locked,u);
    m.nav=new Navigator(wall,84);
    assert.equal(preview(0,{x:1,z:0},presentation.skills[0]).marks.length,0);
    const selected=()=>preview(2,{target:'pe'},presentation.skills[2]).locked;
    for(const kind of [...allowed,...blocked]){
      LAN.snapshot.units[1]={id:'pe',kind:kind==='chess23'?'construct':kind,team:'E',alive:true,x:5,z:0,chess23:kind==='chess23'};
      assert.equal(!!selected(),allowed.includes(kind),kind+' preview');
    }
    for(const flags of [{team:'A'},{visible:false},{alive:false},{equipment160:{stasis:1}},{schwarz149m:{untargetable:true}},{timeEnd159F:{remaining:1}}]){
      LAN.snapshot.units[1]={...u,...flags};assert.equal(selected(),null);
    }
  }
  return {damage,enemy:'chen',levels:18,items:[],hookWidth:4.4,wall:true,
    allowed,blocked,interrupted:['stun','suppress23','silence23','air','death'],
    uninterrupted:['damage','slow','root23','move command'],indicatorGeometry:true};
}
test.server=suite(server);test.offline=suite(offline);
assert.deepEqual(test.server,test.offline);test.passed=true;
console.log(JSON.stringify(test,null,2));

