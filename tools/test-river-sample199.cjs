'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const patch=require('../art-source/network199/river-sample.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const games=['D:/CodexBuild/ark-moba-grass199-native-20261109/game','C:/Users/20769/Documents/Codex/network-stress199/web-grass199-candidate'];
for(const game of games){
 const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),runtime=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],file=path.join(game,'assets',runtime),before=fs.readFileSync(file,'utf8'),after=patch.patchRuntime(before);
 const mask=s=>{const a=s.indexOf(patch.BEGIN),b=s.indexOf(patch.END,a);assert(a>=0&&b>a);return s.slice(0,a)+'<WATER>'+s.slice(b+patch.END.length);};
 assert.notEqual(before,after);assert.equal(mask(before),mask(after),'All code outside existing water block must remain exact');
 assert.equal(patch.patchRuntime(after),after,'Idempotence');assert.equal(sha(fs.readFileSync(file)),sha(before),'Source must not be mutated');
 assert(after.includes('vec2(-49.0,52.0)'));assert(after.includes('riverShallows199*riverReeds199'));
 const start=after.indexOf('function verdantWaterMaterial184('),end=after.indexOf('const verdantWaterBase184',start);assert(start>=0&&end>start);
 const ctx={MAP:{layout185:true},VERDANT_WATER184:{palette:{shallow:'a',middle:'b',deep:'c',foam:'d',silt:'e',sky:'f'},time:{value:0}},sRGB:x=>x,THREE:{MeshStandardMaterial:class{constructor(){this.userData={}}},DoubleSide:2}};
 vm.createContext(ctx);vm.runInContext(after.slice(start,end)+';this.create=verdantWaterMaterial184;',ctx);
 function material(enabled){ctx.MAP.layout185=enabled;const m=ctx.create({}, {texture:{},half:{}}),shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <normal_fragment_maps>\n#include <output_fragment>'};m.onBeforeCompile(shader);return{key:m.customProgramCacheKey(),shader:shader.fragmentShader};}
 const active=material(true),legacy=material(false);assert(active.shader.includes('float riverSample199=1.0*'));assert(legacy.shader.includes('float riverSample199=0.0*'));assert.notEqual(active.key,legacy.key,'Different map profiles require distinct compiled program keys');
 console.log('PASS scoped local shore material sample '+file);
}
