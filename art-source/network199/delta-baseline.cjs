'use strict';
// The network handler has already set the accumulator to this authoritative
// full snapshot before entering a match. Preserve that baseline for deltas.
const assert=require('node:assert/strict');
const OLD='function lanStartView(snap){LAN.acc41=null;';
const NEW='function lanStartView(snap){LAN.acc41=snap;';
function once(s,v){assert.equal(s.split(v).length,2,'Unique LAN start boundary required');}
function patch(s){if(s.includes(NEW)){once(s,NEW);return s;}once(s,OLD);return s.replace(OLD,NEW);}
function strip(s){if(!s.includes(NEW))return s;once(s,NEW);return s.replace(NEW,OLD);}
module.exports={patch,strip,OLD,NEW};
