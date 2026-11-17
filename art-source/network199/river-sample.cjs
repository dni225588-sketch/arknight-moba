'use strict';
// One presentation-only river sample, within the existing water surface.
// Map data, banks, fog, movement, cover and old-map water remain untouched.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// VERDANT184_WATER_BEGIN', END='// VERDANT184_WATER_END', MARK='/* RIVER_SAMPLE199_BEGIN */';
const ANCHOR='waterColor184=mix(waterColor184,verdantFoam184,waterFoam184);';
const INSERT=`${ANCHOR}
/* RIVER_SAMPLE199_BEGIN */
// Western river sample, softly faded into the existing jade water. The mask is
// world-space and affects only this water material; no shore mesh is added.
float riverSample199=\${MAP.layout185?'1.0':'0.0'}*(1.0-smoothstep(17.0,27.0,length(verdantWaterWorld184-vec2(-49.0,52.0))));
float riverShallows199=1.0-smoothstep(.5,5.0,waterDistance184);
float riverReeds199=1.0-waterField184.g;
// Low-contrast submerged joint lines suggest dressed stone at the waterline.
// Grid is faded away in deep water and beneath brush, preserving readability.
vec2 riverStone199=mat2(.8192,-.5736,.5736,.8192)*verdantWaterWorld184/2.65;
riverStone199.x+=mod(floor(riverStone199.y),2.0)*.5;
vec2 riverCell199=abs(fract(riverStone199)-.5);
float riverJoint199=smoothstep(.455,.495,max(riverCell199.x,riverCell199.y));
float riverVariation199=.5+.5*cos(riverStone199.x*2.7+riverStone199.y*3.1);
vec3 riverBed199=mix(vec3(.12,.23,.20),vec3(.22,.31,.26),riverVariation199*.38);
riverBed199*=.93+.14*waterNoiseA184;
waterColor184=mix(waterColor184,riverBed199,riverSample199*riverShallows199*riverReeds199*.52);
waterColor184*=1.0-riverSample199*riverShallows199*riverReeds199*riverJoint199*(.12+.10*waterNoiseB184);
/* RIVER_SAMPLE199_END */`;
function patchRuntime(source){
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);
 assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0,'Unique original water block required');
 let block=source.slice(a,b);if(block.includes(MARK))return source;
 assert.equal(block.split(ANCHOR).length,2,'Unique water shader anchor required');
 block=block.replace(ANCHOR,INSERT);
 const key="'verdant184-jade-water-fine-refraction-v3'";
 assert.equal(block.split(key).length,2,'Unique water program cache key required');
 block=block.replace(key,"('verdant184-jade-water-fine-refraction-v3-river-sample199-'+(MAP.layout185?'185':'legacy'))");
 const result=source.slice(0,a)+block+source.slice(b);new vm.Script(result);return result;
}
module.exports={patchRuntime,BEGIN,END,MARK,INSERT};
