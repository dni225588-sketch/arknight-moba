'use strict';
const assert=require('node:assert/strict');
const SERVER_A='return {d41:1,time:snap.time,winner:snap.winner,',SERVER_B='return {d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */';
const TABLE_A='snap.vivianaProjectiles196||[]]),tablesChanged195=',TABLE_B='snap.vivianaProjectiles196||[],snap.hexFields206||[],snap.hex206||null]),tablesChanged195=/* HEX206_TABLES */';
const CLIENT_A='if(inc.vision)acc.vision=inc.vision;',CLIENT_B='if(inc.hex206)acc.hex206=inc.hex206;if(inc.hexFields206)acc.hexFields206=inc.hexFields206;/* HEX206_ACCUMULATOR */if(inc.vision)acc.vision=inc.vision;';
function swap(s,a,b,n){assert.equal(s.split(a).length-1,n,'Hex protocol anchors');return s.split(a).join(b);}
function patchServer(s){return swap(swap(s,SERVER_A,SERVER_B,3),TABLE_A,TABLE_B,1);}
function stripServer(s){return swap(swap(s,TABLE_B,TABLE_A,1),SERVER_B,SERVER_A,3);}
function patchRuntime(s){return swap(s,CLIENT_A,CLIENT_B,1);}
function stripRuntime(s){return swap(s,CLIENT_B,CLIENT_A,1);}
module.exports={patchServer,stripServer,patchRuntime,stripRuntime};
