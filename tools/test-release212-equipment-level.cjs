'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const {sha}=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const game=path.resolve(process.argv[2]||'.local/release212/game'),out=process.argv[3]||'reports/release212/equipment-level.json';
const read=name=>fs.readFileSync(path.join(game,name),'utf8');
const cfg=JSON.parse(read('lan-config.json')),runtime=read(read('moba_single.html').match(/data-runtime-05="([^"]+)"/)[1]),bounds=browserCoreRange(runtime);
const report={passed:false,runtimeSHA256:sha(runtime),cores:{}};
for(const [name,bytes] of Object.entries({server:read('lan-core.cjs'),offline:runtime.slice(bounds.bodyStart,bounds.bodyEnd)})){
 const mod=new Module(name);mod._compile(bytes,name+'.cjs');
 const test=(level,kind)=>{
  const item=cfg.items.find(i=>i.effects160?.active===kind);assert(item);
  const m=new mod.exports.Match({...cfg,solids:[],openingFountain171:{enabled:false}},[{id:'owner',hero:'skadi',team:'A'},{id:'friend',hero:'ray',team:'A'},{id:'rival',hero:'lee',team:'E'}],{fillAI:false});
  const p=m.players.find(v=>v.id==='owner'),ally=m.players.find(v=>v.id==='friend');p.level=ally.level=level;p.items=[item.id];m.stats(p);m.stats(ally);
  Object.assign(p,{x:0,z:0});Object.assign(ally,{x:2,z:0,hp:10});const hp=ally.hp;
  const accepted=!!m.intent(p.id,{type:'item160',slot:0,p:{x:2,z:0}});const amounts=[];
  if(kind==='redemption'){
   const heal=m.heal;m.heal=function(unit,amount,source){if(unit===ally)amounts.push(amount);return heal.call(this,unit,amount,source);};
   const effect=m.pending13.find(a=>a.at===m.t+2.5);assert(effect);effect.run();
   assert.equal(amounts.length,1,JSON.stringify({level,accepted,player:p.team,friend:ally.team,alive:ally.alive,last:m.events.at(-1)}));assert(Math.abs(amounts[0]-(150+200*(level-1)/17))<1e-8);assert(ally.hp>hp);
  }
  return {level,kind,accepted,amount:amounts[0]??null,effectiveHeal:ally.hp-hp};
 };
 const rows=[];
 for(const level of [1,8,9,12,18]){
  for(const kind of ['ironElixir','artsElixir','wrathElixir']){const r=test(level,kind);assert.equal(r.accepted,level>=9);rows.push(r);}
  const r=test(level,'redemption');assert(r.accepted);rows.push(r);
 }
 report.cores[name]={sha256:sha(bytes),rows};
}
assert.deepEqual(report.cores.offline.rows,report.cores.server.rows);report.passed=true;
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('Both cores matched at levels 1, 8, 9, 12 and 18.');

