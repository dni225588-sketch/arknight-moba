'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function client(source){
 const old=read('../fx251/overlay.js');
 assert.equal(source.split(old).length,2,'unexpected FX251 overlay');
 const draw=old.indexOf('function draw(a,t){');
 const start=old.indexOf(" if(action==='hit'){",draw),end=old.indexOf(' }else if(qb){',start);
 assert(draw>0&&start>draw&&end>start);
 const prefix='const native254='+JSON.stringify(require('./native.json'))+';\n'+read('basic.js')+'\n';
 const next=old.slice(0,draw)+prefix+old.slice(draw,start)+
 ` if(action==='attack'){
  attack254(a,t,theta,len,side,v);
 }else if(action==='hit'&&(a.slot==null||a.slot<0)){
  flash254(a,t,theta,side);
 }else `+old.slice(start+1,old.indexOf(" }else if(action==='attack'){",start))+old.slice(end);
 const out=source.replace(old,()=>next);assert.equal(out.replace(next,()=>old),source);
 return out;
}
module.exports={client};
