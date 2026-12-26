'use strict';
// Drive the same actual item command through all four cores. Compare gameplay state as well as rejected input and the presentation event.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), Module=require('node:module');
const {sha}=require('./workflow.cjs');
const {browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'), before=path.join(root,'.local/ray211/game'), after=path.resolve(root,process.argv[2]||'.local/equip212/game');
const output=path.resolve(root,process.argv[3]||'reports/equip212/equipment-rules.json');
function load(dir){
  const text=f=>fs.readFileSync(path.join(dir,f),'utf8'),cfg=JSON.parse(text('lan-config.json'));
  const rt=text(text('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]),bounds=browserCoreRange(rt);
  function from(bytes,file){const mod=new Module(file);mod._compile(bytes,file);return {Match:mod.exports.Match,sha256:sha(bytes)};}
  return {config:cfg,runtimeSHA256:sha(rt),server:from(text('lan-core.cjs'),'server.cjs'),offline:from(rt.slice(bounds.bodyStart,bounds.bodyEnd),'offline.cjs')};
}
function runCase(core,cfg,item,scenario='normal'){
  const arena={...cfg,openingFountain171:{enabled:false},solids:[],map:{...cfg.map,brushes:[],camps:[],crabs:[],towersA:[],towersE:[]}};
  const m=new core.Match(arena,[{id:'wearer',hero:'mudrock',team:'A'},{id:'ally',hero:'lee',team:'A'},{id:'foe',hero:'ray',team:'E'}],{fillAI:false});
  m.wave=99999;
  const p=m.players.find(u=>u.id==='wearer'),ally=m.players.find(u=>u.id==='ally'),foe=m.players.find(u=>u.id==='foe');
  for(const [n,u] of [p,ally,foe].entries()){u.level=12;m.stats(u);Object.assign(u,{x:n*2,z:n,cd:100,hp:u.maxHp*.6,spawnProtection199:0});}
  p.items=[item.id];m.stats(p);const kind=item.effects160.active;
  const target=['vow','mikael'].includes(kind)?ally:foe;
  if(scenario==='dead')p.alive=false;
  if(scenario==='novice')p.level=1;
  if(scenario==='missingEnemy'){foe.alive=false;}
  const since=m.eventSeq,command={type:'item160',slot:0,p:{x:target.x,z:target.z},target:target.id};
  const ok=!!m.intent(p.id,command);
  const castEvents=()=>m.events.filter(e=>e.id>since&&e.type==='equipment160'&&e.kind===kind);
  const first=castEvents()[0];assert.equal(castEvents().length,ok?1:0,item.id+' accepted event count');
  const repeated=!!m.intent(p.id,command);assert(!repeated,item.id+' duplicate accepted');assert.equal(castEvents().length,ok?1:0);
  const beforeTime=m.t;
  if(ok&&kind==='redemption'){for(let i=0;i<55;i++)m.tick(.05);}
  const hits=m.events.filter(e=>e.id>since&&e.type==='equipment160'&&e.kind==='healArea');
  const gameplay={ok,items:p.items.slice(),cd:p.shop160?.cd?.[item.id]||0,hp:[p.hp,ally.hp,foe.hp],coords:[p.x,p.z],partner:p.shop160?.partner||null,wards:(m.wards160||[]).map(w=>[w.x,w.z,w.kind]),stasis:p.shop160?.stasis||0,impactCount:hits.length};
  if(ok)assert(gameplay.cd>beforeTime,'No cooldown for '+item.name);
  return {gameplay,event:first&&{kind:first.kind,x:first.x,z:first.z,to:first.to,from:first.from,equip212:first.equip212},hits};
}
const base=load(before),candidate=load(after),items=candidate.config.items.filter(it=>it.effects160?.active);
assert.deepEqual(candidate.config.items,base.config.items);
const kinds=new Set(items.map(it=>it.effects160.active));
const report={id:'EQUIP-212',runtimeSHA256:candidate.runtimeSHA256,coreSHA256:candidate.server.sha256,embeddedCoreSHA256:candidate.offline.sha256,
  parentRuntimeSHA256:base.runtimeSHA256,allItemDefinitionsUnchanged:true,types:kinds.size,entries:items.length,cases:[],scenarios:0};
const checkingBase=path.resolve(before)===path.resolve(after);
function exercise(item,scenario,accept){
  let expected,reference;
  for(const [bundle,key,label] of [[base,'server','base/server'],[base,'offline','base/offline'],[candidate,'server','candidate/server'],[candidate,'offline','candidate/offline']]){
    const actual=runCase(bundle[key],bundle.config,item,scenario);
    assert.equal(actual.gameplay.ok,accept,item.name+' '+scenario+' '+label);
    if(!expected)expected=actual.gameplay;else assert.deepEqual(actual.gameplay,expected,item.name+' '+scenario+' '+label);
    if(bundle===candidate&&accept){
      if(!checkingBase)assert(actual.event.equip212,item.name+' missing new feedback marker');
      if(reference)assert.deepEqual(actual.event,reference,'Offline/server feedback diverges');else reference=actual.event;
      if(item.effects160.active==='redemption')assert.equal(actual.gameplay.impactCount,1);
    }
  }
  return reference;
}
for(const item of items){
  const kind=item.effects160.active;
  const e=exercise(item,'normal',true);exercise(item,'dead',kind==='redemption');report.scenarios+=2;
  if(kind.endsWith('Elixir')){exercise(item,'novice',false);report.scenarios++;}
  if(kind==='gunblade'){exercise(item,'missingEnemy',false);report.scenarios++;}
  report.cases.push({id:item.id,name:item.name,kind,acceptedEvent:e,cd:item.effects160.cd});
}
report.passed=true;
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log('Equipment invariants passed:',items.length,'items,',kinds.size,'active types,',report.scenarios,'scenarios × 4 cores');

