'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const root='D:/CodexBuild/ark-moba-stonecourt-sample202-v2/game',native='D:/CodexBuild/ark-moba-grass199-native-20261109/game',read=(base,file)=>fs.readFileSync(path.join(base,file)),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const html=read(root,'moba_single.html').toString(),name=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],before=read(root,'assets/'+name).toString(),after=require('../art-source/sample202/stone-v12-combined.cjs').patchRuntime(before);
function mask(s){for(const [a,b] of [['// JUNGLE188_BEGIN','// JUNGLE188_END'],['// VERDANT184_WATER_BEGIN','// VERDANT184_WATER_END']]){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);s=s.slice(0,i)+'<MASK>'+s.slice(j+b.length);}return s;}
assert.equal(mask(before),mask(after));for(const file of ['lan-core.cjs','lan-config.json','lan-server.cjs'])assert.equal(sha(read(root,file)),sha(read(native,file)),file+' changed');new vm.Script(after);
console.log(JSON.stringify({passed:true,baselineSha:sha(before),inMemorySha:sha(after),scope:['JUNGLE188','VERDANT184_WATER'],serverSha:sha(read(root,'lan-server.cjs')),configSha:sha(read(root,'lan-config.json')),productionChanged:false}));
