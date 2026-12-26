'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),A=require('../../tools/add-theresis.cjs'),{installEmote001}=require('./core.cjs');
const BEGIN='/* EMOTE001_CORE_BEGIN */',END='/* EMOTE001_CORE_END */';
const block=()=>`\n${BEGIN}\n(${installEmote001.toString()})(Match);\n${END}\n`;
function stripCore(source){
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan emote core end');return source;}
 const payload=block();assert.equal(source.split(payload).length,2,'Missing, modified or duplicate emote core block');
 const base=source.replace(payload,'');assert(!base.includes(BEGIN)&&!base.includes(END),'Extra emote core marker');return base;
}
function patchCore(source){const base=stripCore(source);assert(base.includes('class Match{')||base.includes('class Match {'),'Match class is required');const out=base+block();new vm.Script(out,{filename:'emote001-core.js'});assert.equal(stripCore(out),base,'Emote core must reverse exactly');return out;}
function mapRuntime(source,change){const r=A.browserCoreRange(source);return source.slice(0,r.bodyStart)+change(source.slice(r.bodyStart,r.bodyEnd))+source.slice(r.bodyEnd);}
const patchRuntime=source=>{const out=mapRuntime(source,patchCore);new vm.Script(out,{filename:'emote001-runtime-core.js'});return out;};
const stripRuntime=source=>mapRuntime(source,stripCore);
module.exports={BEGIN,END,block,patchCore,stripCore,patchRuntime,stripRuntime};
