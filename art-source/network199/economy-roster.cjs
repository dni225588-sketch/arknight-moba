'use strict';
// Preserve public scoreboard data when a compact roster replaces the full row.
const assert=require('node:assert/strict');
const OLD='connected:p.connected,bounty1953:p.bounty1953})):snap.roster;';
const NEW='connected:p.connected,gold:p.gold,items:p.items,cs:p.cs||0,summons:p.summons,bounty1953:p.bounty1953})):snap.roster;';
function once(s,v){assert.equal(s.split(v).length,2,'Unique compact roster boundary required');}
function patch(s){if(s.includes(NEW)){once(s,NEW);return s;}once(s,OLD);return s.replace(OLD,NEW);}
function strip(s){if(!s.includes(NEW))return s;once(s,NEW);return s.replace(NEW,OLD);}
module.exports={patch,strip,OLD,NEW};
