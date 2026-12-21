'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const {sha}=require('./workflow.cjs');
const {browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..');
const [gameArg,outputArg]=process.argv.slice(2);
const game=path.resolve(root,gameArg);
const output=path.resolve(root,outputArg);
const read=f=>fs.readFileSync(path.join(game,f),'utf8');
const runtime=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]);
const bounds=browserCoreRange(runtime);
const config=JSON.parse(read('lan-config.json'));
const previous=require('../docs/releases/2.0.10-source.json');
const cooldowns=[14,12.5,11,9.5,8];
const report={version:config.version,runtimeSHA256:sha(runtime),cores:{}};

function exercise(body,mode) {
  const coreSHA256=sha(body);
  assert.equal(coreSHA256,mode==='server'?previous.coreSHA256:previous.embeddedCoreSHA256);
  const loader=new Module(mode);loader._compile(body,mode+'.cjs');
  const rows=[];
  for(const [offset,expected] of cooldowns.entries()){
    const rank=offset+1;
    const arena={...config,openingFountain171:{enabled:false},solids:[],map:{...config.map,brushes:[],camps:[],crabs:[],towersA:[],towersE:[]}};
    const m=new loader.exports.Match(arena,[{id:'ray',team:'A',hero:'ray'},{id:'foe',team:'E',hero:'lee'}],{fillAI:false});
    const [p,foe]=m.players;Object.assign(p,{x:0,z:0});Object.assign(foe,{x:40,z:0});m.wave=9999;
    const cast=(x,z)=>m.intent(p.id,{type:'skill',i:0,p:{x,z}});
    const learn=()=>m.intent(p.id,{type:'learn',i:0});
    assert.deepEqual(p.skillLv,[0,0,0]);assert.equal(cast(2,0),false);
    const levels=[];
    while(levels.length<rank){
      if(p.level===1+levels.length*2){
        assert(learn());levels.push(p.level);assert(!learn());
      }
      if(levels.length<rank){p.xp+=280+100*(p.level-1);m.levelUp(p);}
    }
    assert.equal(p.skillLv[0],rank);
    assert(!cast(NaN,0));assert(!cast(200,0));assert.equal(p.skillCd[0],0);
    p.silence23=1;assert(!cast(2,0));p.silence23=0;
    assert(cast(2,0));assert.equal(p.skillCd[0],0);
    assert(cast(3,0));const naked=p.skillCd[0];assert.equal(naked,expected);
    assert(!cast(3,0));assert.equal(p.skillCd[0],expected);
    for(let i=0;i<320;i++)m.tick(.05);
    assert.equal(p.skillCd[0],0);
    p.items.push('arena_2020');m.stats(p);assert.equal(p.haste,10);
    assert(cast(p.x+2,p.z));assert(cast(p.x+2,p.z));
    const equipped=p.skillCd[0];assert.equal(equipped,expected*100/110);
    rows.push({rank,levels,naked,equipped,haste:p.haste});
  }
  return {sha256:coreSHA256,rows,checks:['Byte-identical to the 2.0.10 core','Normal learn gates and all five cooldowns','Unlearned, invalid, distant, silenced and duplicate commands','Initial deployment and returning phase','Naked and +10 ability haste']};
}
report.cores.server=exercise(read('lan-core.cjs'),'server');
report.cores.offline=exercise(runtime.slice(bounds.bodyStart,bounds.bodyEnd),'offline');
assert.deepEqual(report.cores.server.rows,report.cores.offline.rows);
report.passed=true;
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log('Both exact cores and all Ray recall ranks passed.');
