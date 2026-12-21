'use strict';
// Use the established combat and loopback fixtures against the unchanged candidate.
// Only the blood expectations and input/output paths differ from the original tests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const W=require('../workflow.cjs');
const root=path.resolve(__dirname,'../..');
process.chdir(root);
const [tag,mode]=process.argv.slice(2);
assert(/^b[1-9]\d*$/.test(tag)&&['summons','network'].includes(mode));
const out='reports/combat256/'+tag;
fs.mkdirSync(out,{recursive:true});
const source='docs/releases/COMBAT256-'+tag+'-source.json';
const meta=JSON.parse(fs.readFileSync(source,'utf8'));
const network=mode==='network';
const fixture=path.resolve(network?'tools/test-duke234-network.cjs':'tools/combat254/test-duke.cjs');
let test=fs.readFileSync(fixture,'utf8');
function change(a,b) {
  assert.equal(test.split(a).length,2,a);
  test=test.replace(a,()=>b);
}
if(network){
  change("'docs/releases/BOSS-234-'+tag+'-source.json'",JSON.stringify(source));
  change("'reports/duke234/network-'+tag+'.json'",JSON.stringify(out+'/network.json'));
  change('.local/duke234/network-runtime','.local/combat256/network-runtime');
  change("task:'BOSS-234'","task:'COMBAT256-02'");
  change('testSHA256:hashFile(__filename)','testSHA256:hashFile(wrapper),fixtureSHA256:hashFile(__filename)');
  change('assert.equal(row(owner,owner.id).maxMp,100);',[
    'assert.equal(start.maxMp,100);',
    "await until(()=>row(owner,owner.id)?.level===6 && row(ally,owner.id)?.level===6,'level 6 delivered to both players');",
    'for(const view of [owner,ally]){const p=row(view,owner.id);assert.equal(p.maxMp,120);assert.equal(p.duke234.maxBlood,120);}'
  ].join('\n'));
  change('assert(row(rejoined,owner.id).skillCd[0]>0);',[
    'const back=row(rejoined,owner.id);assert.equal(back.maxMp,120);assert.equal(back.duke234.maxBlood,120);',
    'assert(back.duke234.blood>0&&back.duke234.blood<120);assert(back.skillCd[0]>0);'
  ].join('\n'));
  change("assertions:['Select and learn'", "bloodAfterReconnect:back.duke234.blood,maxBlood:back.duke234.maxBlood,assertions:['Level growth, ally view and reconnect blood','Select and learn'");
}else{
  change('100-[15,17,19,21,23][rank-1]-15','168-[14,15,16,17,18][rank-1]-10');
  change('100-23+5','168-18+5');
  change('process.argv[2]',JSON.stringify(meta.game));
  change("id:'COMBAT254-05'","id:'COMBAT256-02',testSHA256:W.fileHash(wrapper),fixtureSHA256:W.fileHash(__filename)");
  change('console.log(JSON.stringify(report));',"fs.writeFileSync("+JSON.stringify(out+'/summons.json')+",JSON.stringify(report,null,2)+'\\n');console.log(report.id,report.passed,report.runtimeSHA256);");
}
new Function('require','__filename','__dirname','wrapper',test)(createRequire(fixture),fixture,path.dirname(fixture),__filename);
