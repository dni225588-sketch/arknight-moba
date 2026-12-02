'use strict';
// PERF-005 last bounded, distance-only experiment. A ticket lives only inside
// one native visible call; public/explicit arrays never acquire lasting trust.
const assert=require('node:assert/strict'),vm=require('node:vm'),A=require('../../tools/add-theresis.cjs');
const BEGIN='/* PERF005_VISION_DISTANCE_BEGIN */',END='/* PERF005_VISION_DISTANCE_END */';
const OLD='const near=sources.filter(v=>Math.hypot(v.x-u.x,v.z-u.z)<=v.r);if(!near.length)return false;';
const NEW='const distanceNative005=VisionDistance005.accept(map,team,u,sources);const near=sources.filter(v=>distanceNative005?VisionDistance005.inside(v,u):Math.hypot(v.x-u.x,v.z-u.z)<=v.r);if(!near.length)return false;';
function installVisionDistance005(Match){
 const P=Match.prototype,vd=Object.getOwnPropertyDescriptor(P,'visible'),sd=Object.getOwnPropertyDescriptor(P,'visionSources'),items=Object.getOwnPropertyDescriptor(P,'items160')?.value;
 const visible=vd?.value,source=sd?.value;
 const installed=!!vd?.configurable&&!!vd.writable&&!!sd?.configurable&&!!sd.writable&&typeof visible==='function'&&typeof source==='function'&&typeof items==='function';
 let active=null,counts=null;
 const native=m=>installed&&Object.getPrototypeOf(m)===P&&!Object.hasOwn(m,'visible')&&!Object.hasOwn(m,'visionSources')&&!Object.hasOwn(m,'items160')&&
  Object.getOwnPropertyDescriptor(P,'visible')?.value===wrappedVisible&&Object.getOwnPropertyDescriptor(P,'visionSources')?.value===wrappedSource&&Object.getOwnPropertyDescriptor(P,'items160')?.value===items;
 function ordinaryRows(rows){
  if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype)return false;
  // The captured core chain constructs source rows as plain object literals.
  // Check numeric values once per return, without per-source descriptors.
  for(let i=0;i<rows.length;i++){const v=rows[i];if(!v||typeof v.x!=='number'||typeof v.z!=='number'||typeof v.r!=='number'||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.r)||v.r<0)return false;}
  return true;
 }
 function wrappedSource(team){
  const frame=active;if(frame?.match===this)frame.rows=null;
  const rows=source.apply(this,arguments);
  if(active===frame&&frame?.match===this&&arguments.length===1&&team===frame.team&&ordinaryRows(rows))frame.rows=rows;
  return rows;
 }
 function wrappedVisible(team,u,sources){
  const previous=active;
  active=!sources&&native(this)?{match:this,map:this.map,team,u,rows:null}:null;
  try{return visible.apply(this,arguments);}finally{active=previous;}
 }
 if(installed){Object.defineProperty(P,'visible',{...vd,value:wrappedVisible});Object.defineProperty(P,'visionSources',{...sd,value:wrappedSource});}
 function accept(map,team,u,sources){
  const frame=active;
  if(!frame||frame.map!==map||frame.team!==team||frame.u!==u||frame.rows!==sources){if(counts)counts.fallbackQueries++;return false;}
  const x=Object.getOwnPropertyDescriptor(u,'x'),z=Object.getOwnPropertyDescriptor(u,'z');
  const okay=!!x&&!!z&&Object.hasOwn(x,'value')&&Object.hasOwn(z,'value')&&typeof x.value==='number'&&typeof z.value==='number'&&Number.isFinite(x.value)&&Number.isFinite(z.value);
  if(counts)counts[okay?'nativeQueries':'fallbackQueries']++;return okay;
 }
 function inside(v,u){
  const dx=v.x-u.x,dz=v.z-u.z,r=v.r;
  // Fail open near the axis boundary, and on subtraction overflow. The
  // surviving candidates retain the original hypot expression and comparison.
  if(Number.isFinite(dx)&&Number.isFinite(dz)){
   const bound=r+1e-9*Math.max(1,Math.abs(r),Math.abs(dx),Math.abs(dz));
   if(Math.abs(dx)>bound||Math.abs(dz)>bound){if(counts)counts.farRejects++;return false;}
  }
  if(counts)counts.hypotCalls++;return Math.hypot(v.x-u.x,v.z-u.z)<=v.r;
 }
 return{accept,inside,status:()=>({version:'perf005-vision-distance-ticket-v1',installed,scopeActive:!!active,persistentArrayTrust:false}),
  measure(on=true){counts=on?{nativeQueries:0,fallbackQueries:0,farRejects:0,hypotCalls:0}:null;return counts?{...counts}:null;},stats:()=>counts?{...counts}:null};
}
const BLOCK='\n'+BEGIN+'\n'+installVisionDistance005.toString()+'\nconst VisionDistance005=installVisionDistance005(Match);\nmodule.exports.VisionDistancePerformance005=Object.freeze({status:VisionDistance005.status,measure:VisionDistance005.measure,stats:VisionDistance005.stats});\n'+END+'\n';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'One exact vision-distance anchor required');return s.replace(a,b);};
function stripCore(s){if(!s.includes(BEGIN)){assert(!s.includes(END)&&!s.includes(NEW),'Orphan distance patch');return s;}return once(once(s,BLOCK,''),NEW,OLD);}
function patchCore(s){const base=stripCore(s),out=once(base,OLD,NEW)+BLOCK;new vm.Script(out);assert.equal(stripCore(out),base);return out;}
function through(s,f){const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+f(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
function stripRuntime(s){return through(s,stripCore);}
function patchRuntime(s){const out=through(s,patchCore);new vm.Script(out);assert.equal(stripRuntime(out),stripRuntime(s));return out;}
module.exports={BEGIN,END,OLD,NEW,BLOCK,installVisionDistance005,patchCore,stripCore,patchRuntime,stripRuntime};
