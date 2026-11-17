'use strict';
// PERF-003 opt-in experiment. No product files are read or changed here.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PERF205_REPLAY_PRIMITIVE_BEGIN */',END='/* PERF205_REPLAY_PRIMITIVE_END */';
const OLD='if(JSON.stringify(v)!==JSON.stringify(p))out[k]=v;';
// Object/function identity is deliberately NOT a fast path: toJSON can have
// observable effects on successive calls. BigInt must retain its old throw.
const NEW=BEGIN+"if(!(v===p&&(v===null||v===undefined||typeof v==='string'||typeof v==='number'||typeof v==='boolean'))&&JSON.stringify(v)!==JSON.stringify(p))out[k]=v;"+END;
function one(source,text,label){assert.equal(source.split(text).length,2,'One '+label+' required');}
function strip(source){assert.equal(typeof source,'string');if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan replay marker');return source;}one(source,BEGIN,'replay begin');one(source,END,'replay end');one(source,NEW,'unchanged replay replacement');return source.replace(NEW,OLD);}
function patch(source){const base=strip(source);one(base,OLD,'original replay diff fallback');const output=base.replace(OLD,NEW);new vm.Script(output,{filename:'replay205-experiment.js'});assert.equal(strip(output),base,'Exact original bytes recovered');return output;}
module.exports={BEGIN,END,OLD,NEW,patchRuntime:patch,stripRuntime:strip,patchCore:patch,stripCore:strip};
