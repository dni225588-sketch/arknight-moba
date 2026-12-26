'use strict';
// One counter scope correction. No tick cadence, commands, state, protocol,
// snapshot schema, vision filtering or serialization behavior is changed.
const assert=require('node:assert/strict'),vm=require('node:vm');
const OLD='r.tick41=++tick41;broadcast(r);',NEW='r.tick41=(r.tick41||0)+1;broadcast(r);';
function once(source,needle){const a=source.indexOf(needle);assert(a>=0&&source.indexOf(needle,a+needle.length)<0,'Exactly one room delta clock statement');return a;}
function patchServer(source){if(source.includes(NEW)){once(source,NEW);assert(!source.includes(OLD));return source;}once(source,OLD);const out=source.replace(OLD,NEW);new vm.Script(out);assert.equal(stripServer(out),source);return out;}
function stripServer(source){if(!source.includes(NEW)){once(source,OLD);return source;}once(source,NEW);assert(!source.includes(OLD));const out=source.replace(NEW,OLD);new vm.Script(out);return out;}
module.exports={OLD,NEW,patchServer,stripServer};
