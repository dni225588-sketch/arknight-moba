'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const jungle=require('../art-source/network199/jungle-sample.cjs'),river=require('../art-source/network199/river-sample.cjs'),stone=require('../art-source/sample202/stonecourt.cjs');
const original='D:/CodexBuild/ark-moba-grass199-native-20261109/game',sample='D:/CodexBuild/ark-moba-jungle-sample-v10/game';
const read=(root,n)=>fs.readFileSync(path.join(root,n)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const runtime=root=>{const html=read(root,'moba_single.html').toString('utf8'),name=html.match(/data-runtime-05="assets\/([^"]+)"/)[1];return read(root,'assets/'+name).toString('utf8');};
const before=runtime(original),v10=runtime(sample),combined=river.patchRuntime(stone.patchRuntime(v10));assert.equal(jungle.patchRuntime(before),v10);
assert.equal(river.patchRuntime(stone.patchRuntime(combined)),combined,'composition must be idempotent');
function mask(s){for(const [a,b] of [['// JUNGLE188_BEGIN','// JUNGLE188_END'],['// VERDANT184_WATER_BEGIN','// VERDANT184_WATER_END']]){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);s=s.slice(0,i)+'<MASK:'+a+'>'+s.slice(j+b.length);}return s;}
assert.equal(mask(before),mask(combined),'Unexpected changes outside the intended art blocks');
assert(combined.includes("new URLSearchParams(location.search).get('jungleSample') === '1'"));
assert(combined.includes("if (!root || !cityActive187()")&&combined.includes("MAP.layout185?'1.0':'0.0'"),'old-map gates missing');
for(const name of ['lan-core.cjs','lan-config.json','lan-server.cjs'])assert.equal(sha(read(original,name)),sha(read(sample,name)),name+' changed');
new vm.Script(combined);
console.log(JSON.stringify({passed:true,runtimeSHA256:sha(combined),sourceRuntimeSHA256:sha(v10),serverSHA256:sha(read(sample,'lan-server.cjs')),configSHA256:sha(read(sample,'lan-config.json')),scope:['JUNGLE188','VERDANT184_WATER'],productionChanged:false}));
