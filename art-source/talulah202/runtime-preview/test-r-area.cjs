'use strict';
const assert=require('node:assert/strict'),{talulahRArea202,talulahRAim202}=require('./r-area.js'),spec=require('../spec.json'),Input=require('../input-prototype/controller.js');
const area=ps=>Math.abs(ps.reduce((n,p,i)=>{const q=ps[(i+1)%ps.length];return n+p.x*q.z-p.z*q.x;},0))/2;
let cases=0;
for(const origin of [{x:0,z:0},{x:88,z:0},{x:-88,z:0},{x:88,z:88},{x:-88,z:88},{x:-88,z:-88},{x:88,z:-88}])for(const angle of [0,.3,Math.PI/4,Math.PI/2,Math.PI,-1.13]){
 const result=talulahRArea202(origin,{x:Math.cos(angle),z:Math.sin(angle)},spec.r.width,spec.r.length,{half:90});assert(result);
 assert(result.length>=0&&result.length<=48);assert(area(result.polygon)<=2112+1e-6);
 for(const p of result.polygon){assert(Math.abs(p.x)<=90+1e-7&&Math.abs(p.z)<=90+1e-7);const x=p.x-origin.x,z=p.z-origin.z;assert(x*result.dir.x+z*result.dir.z>=-1e-7);assert(Math.abs(x*result.dir.z-z*result.dir.x)<=22+1e-7);}
 if(origin.x===0&&origin.z===0)assert(Math.abs(area(result.polygon)-2112)<1e-6);cases++;
}
assert.equal(talulahRArea202({x:0,z:0},{x:0,z:0},44,48,{half:90}),null);
assert.equal(talulahRArea202({x:0,z:0},{x:NaN,z:1},44,48,{half:90}),null);
const wing=talulahRArea202({x:89,z:0},{x:1,z:1},44,48,{half:90}),point={x:89,z:12*Math.SQRT2};
assert.equal(wing.length,48,'centre-line edge must not prematurely shorten the full field');
const crosses=wing.polygon.map((p,i)=>{const q=wing.polygon[(i+1)%wing.polygon.length];return(q.x-p.x)*(point.z-p.z)-(q.z-p.z)*(point.x-p.x);});assert(crosses.every(v=>v>=-1e-7)||crosses.every(v=>v<=1e-7),'in-map side wing is missing from preview');
for(const cursor of [{x:1000,z:50},{x:-1000,z:50},{x:10,z:1000},{x:-1000,z:-1000}]){const origin={x:89,z:20,alive:true},commands=[],input=Input.make({world:()=>({actor:origin,bounds:{x:90,z:90}}),send:c=>commands.push(c)});input.activate('r');assert(input.confirm(cursor));const actual=commands[0].p;assert.deepEqual(talulahRAim202(origin,cursor,{half:90}),{x:actual.x-origin.x,z:actual.z-origin.z},'preview and actual submitted direction differ');}
console.log(JSON.stringify({passed:true,cases,area:2112,width:44,length:48}));
