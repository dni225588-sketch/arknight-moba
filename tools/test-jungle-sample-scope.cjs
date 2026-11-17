'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const patch=require('../art-source/network199/jungle-sample.cjs');
const original='D:/CodexBuild/ark-moba-grass199-native-20261109/game',preview='D:/CodexBuild/ark-moba-jungle-sample-v10/game';
const read=(root,name)=>fs.readFileSync(path.join(root,name));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function runtime(root){const h=read(root,'moba_single.html').toString(),name=h.match(/data-runtime-05="assets\/([^"]+)"/)[1];return read(root,'assets/'+name).toString();}
const before=runtime(original),after=runtime(preview);assert.equal(patch.patchRuntime(before),after);assert.equal(patch.patchRuntime(after),after);
function mask(s){const a=s.indexOf('// JUNGLE188_BEGIN'),b=s.indexOf('// JUNGLE188_END',a);assert(a>=0&&b>a);return s.slice(0,a)+'<masked>'+s.slice(b);}
assert.equal(mask(before),mask(after),'Changes must remain within jungle cosmetic block');
for(const name of ['lan-core.cjs','lan-config.json','lan-server.cjs'])assert.equal(sha(read(original,name)),sha(read(preview,name)),name+' must be identical');
assert(after.includes("new URLSearchParams(location.search).get('jungleSample') === '1'"),'Sample must opt in');
console.log(JSON.stringify({passed:true,scope:'isolated JUNGLE188 block',gameplayCoreConfigServer:'identical sha256',explicitOptIn:true}));
