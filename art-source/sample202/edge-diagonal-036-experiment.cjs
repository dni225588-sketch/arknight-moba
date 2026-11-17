'use strict';
// Isolated second-wall probe. Fail closed on a different map or polygon revision.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const base=require('./edge-diagonal-experiment.cjs');
const cfg=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json','utf8'));
const map=cfg.maps17['sanctuary-forest-185'].map,original=map.walls23.find(w=>w.id==='sr-wall-036').points;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
assert.equal(hash(map),'466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4','wrong map revision');
assert.equal(hash(original),'6d5e72bb9fd006095068515821312eb574c60e38477dc6958933654f0b4af623','wrong wall revision');
function patchRuntime(source){
 let s=base.patchRuntime(source);
 const changes=[
  ["if(w.id==='sr-wall-035'){", "if(w.id==='sr-wall-036'&&MAP.id==='sanctuary-forest-185'){"],
  ["if(ps.length!==46||Math.abs(ps[4].x+66.97082108)>.0001||Math.abs(ps[10].x+61.79910391)>.0001)throw Error('Unexpected sample polygon; do not reshape');",`if(JSON.stringify(ps)!==${JSON.stringify(JSON.stringify(original))})throw Error('Unexpected sample polygon; do not reshape');`],
  ['const a=ps[4],b=ps[10]', 'const start=ps.findIndex(v=>v.x===-68.71627563&&v.z===20.47102481),end=ps.findIndex(v=>v.x===-71.30213421&&v.z===17.88516622);if(start<0||end<=start)throw Error(\'sample anchors missing\');const a=ps[start],b=ps[end]'],
  ['ps.slice(4,11)', 'ps.slice(start,end+1)'],
  ['ps.slice(0,5),p,q,...ps.slice(10)', 'ps.slice(0,start+1),p,q,...ps.slice(end)'],
  ["wallId:w.id,segment:[4,10]", "wallId:w.id,segment:[[a.x,a.z],[b.x,b.z]]"]
 ];
 for(const [a,b] of changes){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}new vm.Script(s);return s;
}
module.exports={patchRuntime};
