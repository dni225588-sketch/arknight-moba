'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),p=require('../art-source/network199/grass-density.cjs');
const paths=[
 'C:/Users/20769/Documents/Codex/network-stress199/web-elision199-candidate/assets/runtime-05-fd26bb4d5be66e95c7a2.js',
 'D:/CodexBuild/ark-moba-room-elision-20261106-clean/game/assets/runtime-05-593136082197b7992116.js'
];
for(const file of paths){
 const before=fs.readFileSync(file,'utf8'),after=p.patchRuntime(before);
 const mask=s=>{const a=s.indexOf(p.BEGIN),b=s.indexOf(p.END,a);assert(a>=0&&b>a);return s.slice(0,a)+'<GRASS>'+s.slice(b+p.END.length);};
 assert.equal(mask(before),mask(after),'only the grass renderer can change');
 assert.notEqual(after,before);assert.equal(p.patchRuntime(after),after,'idempotent patch');
 console.log('PASS '+file);
}
