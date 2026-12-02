'use strict';
// PERF-004 R3: narrow allocation/negative-guard optimization, without visibility caching.
// Simulation units are ordinary in-memory data objects. Source order and row keys
// stay unchanged; no visibility decision, source radius or grass rule is replaced.
const assert=require('node:assert/strict'),vm=require('node:vm');
const A=require('../../tools/add-theresis.cjs');
const SHADOW_BEGIN='/* PERF206_SHADOW_GUARD_BEGIN */',SHADOW_END='/* PERF206_SHADOW_GUARD_END */';
const SOURCE_BEGIN='/* PERF206_VISION_SOURCE_LOOP_BEGIN */',SOURCE_END='/* PERF206_VISION_SOURCE_LOOP_END */';
const SHADOW_OLD='function shadowValid(m,u){const p=m.players.find(p=>p.id===u.owner);return u.alive&&u.ewShadow195&&u.ewExpires195>m.t+EPS&&alive(m,p,u.ewOwnerLife195)?p:null;}';
const SHADOW_NEW=SHADOW_BEGIN+'function shadowValid(m,u){if(!(u.alive&&u.ewShadow195&&u.ewExpires195>m.t+EPS))return null;const p=m.players.find(p=>p.id===u.owner);return alive(m,p,u.ewOwnerLife195)?p:null;}'+SHADOW_END;
const SOURCE_OLD="visionSources(team){return this.units.filter(u=>u.alive&&u.team===team&&['hero','minion','tower','base'].includes(u.kind)).map(u=>({x:u.x,z:u.z,r:SYSTEMS.vision[u.kind],kind:u.kind,detectR:u.kind==='tower'?u.range:u.kind==='base'?16:0}));}";
const SOURCE_NEW=SOURCE_BEGIN+"visionSources(team){const units=this.units,out=[];for(let i=0,n=units.length;i<n;i++){if(!(i in units))continue;const u=units[i];if(u.alive&&u.team===team&&['hero','minion','tower','base'].includes(u.kind))out.push({x:u.x,z:u.z,r:SYSTEMS.vision[u.kind],kind:u.kind,detectR:u.kind==='tower'?u.range:u.kind==='base'?16:0});}return out;}"+SOURCE_END;
const rows=[{begin:SHADOW_BEGIN,end:SHADOW_END,old:SHADOW_OLD,next:SHADOW_NEW},{begin:SOURCE_BEGIN,end:SOURCE_END,old:SOURCE_OLD,next:SOURCE_NEW}];
function one(source,value,label){assert.equal(source.split(value).length,2,'One exact '+label+' required');}
function stripCore(source){let out=source;for(const row of rows){if(out.includes(row.begin)){one(out,row.next,'unchanged PERF206 patch');out=out.replace(row.next,row.old);}else assert(!out.includes(row.end),'Orphan PERF206 marker');}return out;}
function patchCore(source){const base=stripCore(source);let out=base;for(const row of rows){one(out,row.old,'original PERF206 anchor');out=out.replace(row.old,row.next);}new vm.Script(out,{filename:'perf206-core.js'});assert.equal(stripCore(out),base,'PERF206 exact source inverse');return out;}
function inRuntime(source,fn){const range=A.browserCoreRange(source),body=source.slice(range.bodyStart,range.bodyEnd);return source.slice(0,range.bodyStart)+fn(body)+source.slice(range.bodyEnd);}
function patchRuntime(source){const out=inRuntime(source,patchCore);new vm.Script(out,{filename:'perf206-runtime.js'});assert.equal(stripRuntime(out),stripRuntime(source),'PERF206 exact runtime inverse');return out;}
function stripRuntime(source){return inRuntime(source,stripCore);}
module.exports={SHADOW_BEGIN,SHADOW_END,SOURCE_BEGIN,SOURCE_END,SHADOW_OLD,SHADOW_NEW,SOURCE_OLD,SOURCE_NEW,patchCore,stripCore,patchRuntime,stripRuntime};
