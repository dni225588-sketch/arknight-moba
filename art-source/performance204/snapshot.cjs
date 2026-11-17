'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PERF204_SNAPSHOT_QUERY_BEGIN */',END='/* PERF204_SNAPSHOT_QUERY_END */';
const ANCHOR='return module.exports;})();';

// Client-only: the authority source and its visibility rules stay unchanged.
// Scope covers the COMPLETE plugin stack, rather than only the older V171 base.
function installSnapshot204(Core){
 'use strict';
 if(Core.SnapshotVision204)return Core.SnapshotVision204;
 const P=Core.Match.prototype,original=P.snapshot,scopes=new WeakMap(),measurements=new WeakMap();
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function note(m,k){const n=measurements.get(m);if(n)n[k]++;}
 function copy(rows){return rows.map(row=>({...row}));}
 function template(rows){
  if(!Array.isArray(rows)||Reflect.ownKeys(rows).length!==rows.length+1)return null;
  for(const row of rows){
   if(!row||Object.prototype.toString.call(row)!=='[object Object]')return null;
   const proto=Object.getPrototypeOf(row);
   if(proto!==null&&(Object.getPrototypeOf(proto)!==null||!own(proto,'constructor')||proto.constructor.name!=='Object'))return null;
   for(const key of Reflect.ownKeys(row)){
    const d=Object.getOwnPropertyDescriptor(row,key),v=d.value;
    if(typeof key!=='string'||!own(d,'value')||!d.enumerable||!d.writable||!d.configurable||v!==null&&['object','function','symbol','bigint'].includes(typeof v))return null;
   }
  }
  return copy(rows);
 }
 P.snapshot=function(){
  const m=this,previous=scopes.get(m),descriptor=Object.getOwnPropertyDescriptor(m,'visionSources');
  // Preserve accessors, locked instrumentation and non-extensible receivers.
  if(descriptor&&(!own(descriptor,'value')||!descriptor.configurable)||!descriptor&&!Object.isExtensible(m)){note(m,'bypasses');return original.apply(m,arguments);}
  const source=previous?previous.source:m.visionSources;
  if(typeof source!=='function')return original.apply(m,arguments);
  const scope={source,values:new Map()};
  const query=function(team){
   if(this!==m||arguments.length!==1)return source.apply(this,arguments);
   if(scope.values.has(team)){note(m,'sourceReuses');return copy(scope.values.get(team));}
   note(m,'sourceBuilds');const result=source.apply(m,arguments),saved=template(result);
   if(saved){scope.values.set(team,saved);return copy(saved);}
   note(m,'uncacheableSources');return result;
  };
  Object.defineProperty(m,'visionSources',{configurable:true,writable:true,enumerable:descriptor?.enumerable??false,value:query});
  scopes.set(m,scope);note(m,'snapshots');
  try{return original.apply(m,arguments);}
  finally{if(descriptor)Object.defineProperty(m,'visionSources',descriptor);else delete m.visionSources;if(previous)scopes.set(m,previous);else scopes.delete(m);}
 };
 Core.SnapshotVision204=Object.freeze({version:'2.0.4-complete-snapshot-read-scope-1',scope:'one synchronous complete snapshot, per match and team; no tick/intent reuse',
  measure(m,on=true){if(!on){measurements.delete(m);return null;}const n={snapshots:0,sourceBuilds:0,sourceReuses:0,bypasses:0,uncacheableSources:0};measurements.set(m,n);return {...n};},
  stats(m){const n=measurements.get(m);return n?{...n,scopeActive:scopes.has(m)}:null;}
 });
 return Core.SnapshotVision204;
}
function block(){return '\n'+BEGIN+'\n;('+installSnapshot204.toString()+')(CORE23);\n'+END+'\n';}
function unique(source,text,label){assert.equal(source.split(text).length,2,'Expected one '+label);}
function stripRuntime(source){
 if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan snapshot query marker');return source;}
 unique(source,BEGIN,'snapshot start marker');unique(source,END,'snapshot end marker');unique(source,block(),'unchanged snapshot query patch');
 return source.replace(block(),'');
}
function patchRuntime(source){
 const base=stripRuntime(source);unique(base,ANCHOR,'embedded core close');
 for(const anchor of ['const CORE23=(()=>{const module={exports:{}};',"P.visionSources=function(team){return O.visionSources.call(this,team).concat(this.units.filter(u=>pet(u)","P.visionSources=function(team){return O.visionSources.call(this,team).concat(this.units.filter(u=>u.team===team&&shadowValid(this,u))"])
  unique(base,anchor,'complete current visibility dependency');
 const output=base.replace(ANCHOR,ANCHOR+block());new vm.Script(output,{filename:'snapshot204-runtime.js'});assert.equal(stripRuntime(output),base);return output;
}
module.exports={patchRuntime,stripRuntime,installSnapshot204,block,BEGIN,END,ANCHOR};
