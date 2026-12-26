'use strict';
const assert=require('node:assert/strict'),{createTalulahFx202}=require('./events.cjs'),spec=require('../spec.json'),live=new Set();
const adapter={create:e=>{const h={type:e.type};live.add(h);return h;},update(){},destroy:h=>live.delete(h)},fx=createTalulahFx202({adapter,map:{half:500},maxActive:12});
const rain=id=>({id,x:0,z:id==='A'?0:20,alive:true,talulah202:{rain:{origin:{x:0,z:id==='A'?0:20},dir:{x:1,z:0},life:1,width:spec.r.width,speed:spec.r.speed,active:[0,.1,.2,.3,.4].map(d=>({born:-d}))}}}),units=[rain('A'),rain('B'),{id:'victim',x:10,z:0,alive:true}];
fx.frame({time:0,units,events:[]});assert.equal([...live].filter(h=>h.type==='rWave').length,10);
for(let i=0;i<40;i++)fx.frame({time:.01+i*.001,units,events:[{id:i,type:'hit',hero:'talulah',slot:2,from:i%2?'A':'B',to:'victim',x:10,z:0,n:10,time:.01+i*.001}]});
assert.equal([...live].filter(h=>h.type==='rWave').length,10,'transient hit load removed a still-flying wave');assert(live.size<=12);fx.dispose();assert.equal(live.size,0);console.log('PASS two operators x five waves survive forty visible hits within a twelve-effect controller budget');
