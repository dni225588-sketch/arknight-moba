'use strict';
// Isolated only: reuse one seam-free crop of the generated sample as stone
// grain; existing clipped roof geometry provides the only visible joints.
const assert=require('node:assert/strict'),base=require('./stone-texture-probe.cjs');
function patchRuntime(source,dataUri){
 let out=base.patchRuntime(source,dataUri);
 const before='texture2D(sampleStone202,clamp(vSampleStoneUV202,vec2(0.0),vec2(1.0)))';
 const after='texture2D(sampleStone202,vec2(.10,.38)+clamp(vSampleStoneUV202,vec2(0.0),vec2(1.0))*.20)';
 assert.equal(out.split(before).length,2);out=out.replace(before,after);
 const old='generatedStone202=.55*mix(generatedStone202,vec3(generatedLum202)*vec3(.98,1.0,1.02),.45);';
 const cool='generatedStone202=mix(vec3(.12,.14,.16),vec3(generatedLum202)*vec3(.50,.54,.58),.45);';
 assert.equal(out.split(old).length,2);out=out.replace(old,cool);return out;
}
module.exports={patchRuntime};
