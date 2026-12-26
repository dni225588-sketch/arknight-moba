'use strict';
// Usage: node tools/combat254/test-duke.cjs <gameDir> [--in-memory]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const game=path.resolve(process.argv[2]),inMemory=process.argv.includes('--in-memory');
const read=f=>fs.readFileSync(path.join(game,f),'utf8');
const assets=Object.keys(JSON.parse(read('assets-manifest.json'))).filter(f=>f.endsWith('.js')&&read('assets/'+f).includes('/* DUKE234_VISUAL_BEGIN */'));
assert.equal(assets.length,1);
let runtime=read('assets/'+assets[0]),cfg=JSON.parse(read('lan-config.json')),server=read('lan-core.cjs');
let pos=browserCoreRange(runtime),embedded=runtime.slice(pos.bodyStart,pos.bodyEnd);
if(inMemory){
 const patch=require('./duke.cjs');
 server=patch.core(server);embedded=patch.core(embedded);cfg=patch.config(cfg);
 runtime=patch.client(runtime.slice(0,pos.bodyStart)+embedded+runtime.slice(pos.bodyEnd));
}
const spec=JSON.parse(runtime.split('const DUKE_SPEC234=')[1].split(',DUKE_ART234=')[0]);
assert.deepEqual(spec.skills[1],cfg.heroes.duke234.skills[1]);
assert.match(spec.skills[1].desc,/50\/80\/110\/140\/170＋35%法强/);
assert(runtime.includes("q:[['e_atk_bldmnrchmgc',.145,0],['e_atk_bldmnrchfgrls',.18,.26]]"));
assert(runtime.includes("e:[['e_atk_bldmnrchmgc',.095,0],['e_atk_bldmnrchsarls',.15,.18]]"));
assert(runtime.includes("if(courtCues234.q.some(cue=>cue[0]===key))setTimeout("));
assert(runtime.includes("veil250(buf);"));
function load(code){const mod={exports:{}};new Function('module','require',code)(mod,require);return mod.exports;}
const place=(u,x,z=0)=>Object.assign(u,{x,z}),dist=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z);
function scene(Core,rank=1,solids=[]){
 const m=new Core.Match({...structuredClone(cfg),dukeTrialUnlocked:true},[
   {id:'D',team:'A',hero:'duke234'},{id:'U',team:'E',hero:'eyja'},
   {id:'V',team:'E',hero:'chen'},{id:'A',team:'A',hero:'typhon'}
 ],{fillAI:false});
 const [p,u,v,ally]=['D','U','V','A'].map(id=>m.players.find(h=>h.id===id));
 m.t=60;m.wave=9999;m.nav=new Core.Navigator(solids,84);m.units=m.players.slice();m.attack=()=>false;m.ai=()=>{};
 for(const [idx,o] of [p,u,v,ally].entries()){
  Object.assign(o,{x:[0,48,52,-10][idx],z:0,skillLv:[5,rank,3],skillCd:[0,0,0],level:18,items:[],buffs:{},input:{x:0,z:0},target:null});
  m.stats(o);o.hp=o.maxHp;o.mp=o.maxMp;
 }
 const tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
 const cast=(i=1,q=p)=>m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z}});
 const add=(x,kind='minion',team='E',extra={})=>m.add({id:'unit-'+m.units.length,kind,x,z:0,team,ad:0,mr:0,armor:0,items:[],buffs:{},range:0,speed:0,hp:5000,maxHp:5000,stun:5,home:{x,z:0},role:'melee',...extra});
 const pets=(kind='spawn234')=>m.bloodCourt234.pets.filter(a=>a.kind===kind&&a.alive);
 return {m,p,u,v,ally,tick,cast,pets,add};
}
function test(Core){
 const report={};
 report.ranks=[1,2,3,4,5].map(rank=>{
  const {m,p,u,v,ally,cast,pets,add}=scene(Core,rank);
  place(u,4);place(v,12.02);p.ap=100;
  const minion=add(12),camp=add(-9,'camp','N'),tower=add(-8,'tower'),base=add(-7,'base'),stat=add(-3,'minion','E',{shop160:{stasis:100}}),ward=add(-5,'minion','E',{mr:100});
  Object.assign(camp,{waiting163:false,alive:true,mr:0});
  const safe=[v,ally,tower,base,stat].map(q=>q.hp);
  const raw=[50,80,110,140,170][rank-1]+35;
  assert(cast());assert(u.hp<u.maxHp);assert.equal(minion.maxHp-minion.hp,raw);assert.equal(camp.maxHp-camp.hp,raw);assert.equal(ward.maxHp-ward.hp,Math.round(raw/2));
  assert.deepEqual([v,ally,tower,base,stat].map(q=>q.hp),safe);
  assert.equal(p.mp,100-[15,17,19,21,23][rank-1]-15);assert.equal(p.court234.charges,1);assert.equal(pets().length,Math.ceil(rank/2));
  const wave=m.events.filter(e=>e.type==='duke234'&&e.action==='e');assert.equal(wave.length,1);assert.equal(wave[0].radius,12);
  assert(!cast());assert.equal(minion.maxHp-minion.hp,raw);
  return {rank,ap:p.ap,damage:raw,pets:pets().length};
 });
 {
  const {p,m,add,pets,cast}=scene(Core,5);
  const list=Array.from({length:6},()=>add(3));for(const a of list)m.damage(p,a,99999,true,true);
  assert.equal(pets('amber234').length,6);
  const survivor=add(5),doomed=add(-4);doomed.hp=1;
  assert(cast());assert.equal(p.mp,100-23+5);assert.equal(pets().length,6);
  assert.equal(pets('amber234').length,1);assert.equal(doomed.alive,false);
  assert.equal(survivor.maxHp-survivor.hp,Math.round(170+.35*p.ap));
  report.conversion={converted:6,created:1,survivorLoss:survivor.maxHp-survivor.hp};
 }
 {
  const {cast,tick,p,pets,m,u,add}=scene(Core,1,[{x:7,z:0,r:2.7}]);
  assert(cast());const [pet]=pets();place(p,15);
  let flank=0;
  for(let i=0;i<32;i++){
   const before={x:pet.x,z:pet.z};tick(1);
   assert(m.nav.walkClear24(pet.x,pet.z));assert(dist(before,pet)<pet.speed*.05+1e-5);
   flank=Math.max(flank,Math.abs(pet.z));
  }
  assert(dist(pet,p)<3);assert(flank>3.6);
  const initial=pet.x;place(p,26);tick(16);assert(pet.x>initial+8&&dist(pet,p)<3);
  const minion=add(25);place(u,31);const before=u.hp;tick(12);
  assert.equal(pet.target,u.id);assert(u.hp<before);assert(u.slow>0);
  const visible=m.visible.bind(m);m.visible=(team,o,...a)=>o===u?false:visible(team,o,...a);
  tick(8);assert.equal(pet.target,minion.id);
  minion.alive=false;place(p,14);tick(18);assert(!pet.target);assert(dist(pet,p)<3);
  report.follow={wallClear:true,priority:'hero',fogRetarget:true,returnDistance:dist(pet,p)};
  tick(130);assert.equal(pets().length,0);
 }
 {
  const {m,p,u,pets,cast,tick}=scene(Core,3);
  place(u,9);u.hp=1;assert(cast(2,u));tick(8);
  const pet=pets().find(a=>a.fromColumn235);assert(pet);
  place(p,-10);tick(25);assert(dist(pet,p)<3);
  p.alive=false;tick(1);assert.equal(pets().length,0);
  report.columnPet=true;
 }
 {
  const {m,p,u,cast,tick}=scene(Core,2);
  place(u,6);const hp=u.hp;assert(cast(0,u));assert.equal(u.stun,.35);
  tick(10);assert(u.hp<hp);assert.equal(m.events.filter(e=>e.type==='duke234'&&e.action==='q').length,1);
  report.qFirstPulse=hp-u.hp;
  p.mp=0;p.hp=1;assert(!cast());assert.equal(p.court234.charges,2);
  p.mp=100;p.hp=p.maxHp;assert(cast());tick(4);assert(cast());tick(4);assert(!cast());assert.equal(p.court234.charges,0);
  report.chargeChecks=true;
 }
 return report;
}
// Deterministic voice-allocation test only. Actual playback is measured separately.
function voicePressure(){
 const start=runtime.indexOf('const courtCues234='),end=runtime.indexOf('// Suppress the generic demo SFX',start);
 assert(start>0&&end>start);
 const source=runtime.slice(start,end);
 const result=new Function(`const window={document:{hidden:false}},document=window.document,charX=0,charZ=0;
 const sources=new Set(Array.from({length:10},(_,i)=>i)),buffers=new Map(),audioAt={},taps=[];
 const audioCtx={currentTime:5,state:'running',destination:{},createGain(){return {gain:{},connect(){}}},createBufferSource(){return {connect(){},start(at){taps.push(at)}}}};
 const setTimeout=()=>0,files={};let sounds=0;
 ${source}
 for(const [key] of courtCues234.q){
   const input={duration:.5};courtBank234.set(key,input);courtSoft250.set(input,input);
 }
 const event={x:18,z:0,tx:0,tz:0};
 playCourtSound234('q',event);playCourtSound234('q',event);
 return {taps,gains:courtLog234.last.map(r=>r.gain),voices:sources.size};
 `)();
 assert.deepEqual(result,{taps:[5,5.26],gains:[.145,.18],voices:12});return result;
}
const authoritative=test(load(server)),offline=test(load(embedded));assert.deepEqual(authoritative,offline);
const report={id:'COMBAT254-05',passed:true,inMemory,runtimeSHA256:W.sha(runtime),coreSHA256:W.sha(server),embeddedCoreSHA256:W.sha(embedded),authoritative,offline,simulatedVoicePool:voicePressure()};
console.log(JSON.stringify(report));
