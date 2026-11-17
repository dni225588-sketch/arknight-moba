'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE201_TALULAH_Q_MOTION_BEGIN */',END='/* RELEASE201_TALULAH_Q_MOTION_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const native=JSON.parse(fs.readFileSync(path.join(__dirname,'talulah-q-motion-source.json'),'utf8'));
function block(){return `(function(){
 'use strict';
 const entries=${JSON.stringify(native.entries)},byPath=new Map(entries.map(e=>[e.path,e])),previous=nMotionLookup172;let matched=0;
 nMotionLookup172=function(row){
  const source=byPath.get(row?.path);
  if(source&&row.enabled?.limit&&row.native?.rawObjectSHA256===source.rawObjectSHA256){matched++;return source.limit;}
  return previous.apply(this,arguments);
 };
 window.__TALULAH_Q_PARTICLES201=Object.freeze({status:()=>({layers:entries.length,matched,sourceSHA256:${JSON.stringify(native.sourceSHA256)},paths:entries.map(e=>e.path)})});
})();`;}
function stripRuntime(s){const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END),'Orphan Q motion marker');return s;}const b=s.indexOf(END,a);assert(b>=0&&s.indexOf(BEGIN,a+BEGIN.length)<0&&s.indexOf(END,b+END.length)<0,'Ambiguous Q motion markers');assert(s[a-1]==='\n'&&s[b+END.length]==='\n','Q motion marker boundaries changed');return s.slice(0,a-1)+s.slice(b+END.length+1);}
function patchRuntime(source){const original=stripRuntime(source),at=original.indexOf(ANCHOR);assert(at>=0&&original.indexOf(ANCHOR,at+ANCHOR.length)<0,'Unique startup Q motion anchor');assert(original.includes('function nMotionLookup172(r)'),'Existing source172 integrator required');const out=original.slice(0,at)+'\n'+BEGIN+'\n'+block()+'\n'+END+'\n'+original.slice(at);new vm.Script(out,{filename:'release201-talulah-q-motion-runtime.js'});assert.equal(stripRuntime(out),original);return out;}
module.exports={patchRuntime,stripRuntime,block,native,BEGIN,END};
