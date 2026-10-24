'use strict';
// Bounded visual-only upgrade of the accepted Q191 effect. No asset rebuild,
// actor clock, projectile simulation, shade-Q or hit-radius change is needed.
const assert=require('node:assert/strict'),vm=require('node:vm');
const Q191=require('../theresis191/q-visuals.js');
const BEGIN='/* THERESIS_Q192_BEGIN */',END='/* THERESIS_Q192_END */';
const helpers=String.raw`/* THERESIS_Q192_BEGIN */
 // The native image has transparent margins: a 2.50x travelling front reads
 // around two actor heights at the normal view. Keep the release more compact.
 function qWaveScale192(){return qScale191()*2.5;}
 function qReleaseScale192(){return qScale191()*1.5;}
/* THERESIS_Q192_END */`;
const anchors=[
 ["addFx(id,'q-wave',{at:e.time,life:distance/speed+.09,dir,upright:true,nativeScale:qScale191(),", "addFx(id,'q-wave',{at:e.time,life:distance/speed+.09,dir,upright:true,nativeScale:qWaveScale192(),"],
 ["addFx('release:'+id,'q-release',{at:e.time+.0023,life:.35,dir,upright:true,nativeScale:qScale191(),", "addFx('release:'+id,'q-release',{at:e.time+.0023,life:.35,dir,upright:true,nativeScale:qReleaseScale192(),"]
];
function once(s,a,b){assert.equal(s.split(a).length,2,'Q192 unique anchor '+a.slice(0,65));return s.replace(a,b);}
function transformVisuals(input){
 const eol=input.includes('\r\n')?'\r\n':'\n',s=input.replace(/\r\n/g,'\n');
 // Q191 checks its installed shared shader, frame interpolation and helpers.
 assert.equal(Q191.transformVisuals(s),s,'Q192 requires the accepted Q191 implementation');
 if(s.includes(BEGIN)){
  assert.equal(s.split(BEGIN).length,2,'One Q192 helper block');
  const i=s.indexOf(BEGIN),j=s.indexOf(END,i);assert(j>i,'Complete Q192 helper');
  assert.equal(s.slice(i,j+END.length),helpers,'Q192 helper differs from authored source');
  for(const[a,b]of anchors){assert(!s.includes(a),'Mixed old Q192 scale adapter');assert.equal(s.split(b).length,2,'Complete Q192 effect adapter');}
  return input;
 }
 assert(!s.includes(END),'Orphan Q192 end marker');
 let out=once(s,Q191.END,Q191.END+'\n'+helpers);
 for(const[a,b]of anchors)out=once(out,a,b);
 return out.replace(/\n/g,eol);
}
function buildRuntime(input){
 const begin='/* THERESIS_VISUALS_20261023_BEGIN */',end='/* THERESIS_VISUALS_20261023_END */',i=input.indexOf(begin),j=input.indexOf(end,i);
 assert(i>=0&&j>i,'Theresis visuals bounds');assert.equal(input.split(begin).length,2,'One Theresis visuals block');
 const out=input.slice(0,i)+transformVisuals(input.slice(i,j))+input.slice(j);
 new vm.Script(out,{filename:'theresis-q192-candidate.js'});return out;
}
module.exports={buildRuntime,transformVisuals,transformRuntime:buildRuntime,transformAuthor:transformVisuals,helpers,BEGIN,END,waveFactor:2.5,releaseFactor:1.5};
