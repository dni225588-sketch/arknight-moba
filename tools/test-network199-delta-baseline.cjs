'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const p=require('../art-source/network199/delta-baseline.cjs');
const filename=process.argv[2]||'D:/CodexBuild/ark-moba-network199-publish/game/assets/runtime-05-1dc6b46fb9d082f55bf3.js';
const raw=fs.readFileSync(filename,'utf8'),patched=p.patch(raw);assert.equal(p.strip(patched),raw);
function harness(source){
 const start=source.indexOf('function lanDiff41('),end=source.indexOf('function lanConnect()',start);
 assert(start>=0&&end>start);
 const prefix=source.match(/function lanStartView\(snap\)\{LAN\.acc41=(?:null|snap);/);assert(prefix);
 const ctx={LAN:{acc41:null,room41:null},Set,structuredClone};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end)+'\n'+prefix[0]+'}\nthis.net=lanSyncNet41;this.begin=lanStartView;',ctx);return ctx;
}
const full=(id,cd)=>({time:1,winner:null,units:[{id,kind:'hero',sumCd:[cd,0],skillCd:[0,0,0],items:['one']}],roster:[{id}],vision:[],events:[]});
function packet(h,id,cd){return h.net({delta:true,snapshot:{time:2,units:[{id,sumCd:[cd,0]}],removed:[],events:[]}}).snapshot;}
const broken=harness(raw);let first=broken.net({delta:false,snapshot:full('old',.1)}).snapshot;broken.begin(first);
assert.equal(packet(broken,'old',0).units[0].items,undefined,'old behavior loses unchanged fields after first delta');
const h=harness(patched);first=h.net({delta:false,snapshot:full('player',.1)}).snapshot;h.begin(first);
let next=packet(h,'player',0);assert.equal(next.units[0].sumCd[0],0);assert.equal(next.units[0].items[0],'one');assert.equal(next.units[0].skillCd.length,3);
// A stream reconnect carries an authoritative full snapshot and replaces the
// old accumulator even while the game view is still active.
const recon=h.net({delta:false,snapshot:full('new',.1)}).snapshot;assert.equal(recon.units.length,1);assert.equal(recon.units[0].id,'new');
next=packet(h,'new',0);assert.equal(next.units[0].sumCd[0],0);assert.equal(next.units[0].items[0],'one');assert(!next.units.some(u=>u.id==='player'));
// A new match's full baseline must also replace the previous game's state.
first=h.net({delta:false,snapshot:full('next-match',.1)}).snapshot;h.begin(first);next=packet(h,'next-match',0);assert.equal(next.units.length,1);assert.equal(next.units[0].id,'next-match');
console.log('PASS reproduced old missing fields, first match baseline, final cooldown zero, stream reconnect and new match isolation');
