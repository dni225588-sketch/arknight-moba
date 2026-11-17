'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),clock=require('./room-clock.cjs'),back=require('./backpressure.cjs'),economy=require('./economy-roster.cjs');
const OLD='r.tick41=(r.tick41||0)+1;broadcast(r);';
const NEW="r.tick41=(r.tick41||0)+1;if(r.phase!=='playing'||r.tick41%2===0)broadcast(r);else lobby199.capture(r);";
function once(s,v){assert.equal(s.split(v).length,2,'Unique network cadence boundary required');}
function strip(s){if(!s.includes(NEW)){assert(!s.includes('LIVE_BACKPRESSURE199_BEGIN'),'Partial network patch');return s;}once(s,NEW);return clock.stripServer(back.stripServer(economy.strip(s.replace(NEW,OLD))));}
function patch(s){if(s.includes(NEW)){assert.equal(patch(strip(s)),s);return s;}const out=economy.patch(back.patchServer(clock.patchServer(s)));once(out,OLD);const v=out.replace(OLD,NEW);new vm.Script(v);assert.equal(strip(v),s);return v;}
module.exports={patch,strip,OLD,NEW};
