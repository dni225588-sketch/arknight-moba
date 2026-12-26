'use strict';
// EMOTE-001: permit the dedicated cosmetic command through the existing public
// lobby gate. Authentication, loading/phase checks, spectators and rate limits
// stay owned by the existing server. No other command is added or relaxed.
const assert=require('node:assert/strict'),vm=require('node:vm');
const ANCHOR="'talulahExtra','kaltsitCommand201'].includes(b.type)";
const PATCHED="'talulahExtra','kaltsitCommand201','emote001'/* EMOTE001_PUBLIC_COMMAND */].includes(b.type)";
function stripServer(source){
 assert.equal(typeof source,'string');
 if(!source.includes('/* EMOTE001_PUBLIC_COMMAND */')){assert(!source.includes(PATCHED),'Orphan emote server patch');return source;}
 assert.equal(source.split(PATCHED).length,2,'Missing, modified or duplicate emote public-command marker');
 const out=source.replace(PATCHED,ANCHOR);assert(!out.includes('/* EMOTE001_PUBLIC_COMMAND */'));return out;
}
function patchServer(source){
 const base=stripServer(source);assert.equal(base.split(ANCHOR).length,2,'Missing or duplicate public-command whitelist anchor');
 const out=base.replace(ANCHOR,PATCHED);new vm.Script(out,{filename:'emote001-server.js'});assert.equal(stripServer(out),base,'Server command whitelist must reverse exactly');return out;
}
module.exports={ANCHOR,PATCHED,patchServer,stripServer};
