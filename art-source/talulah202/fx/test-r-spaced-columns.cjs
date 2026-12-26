'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const spec=require('../spec.json'),{createTalulahFx202}=require('./events.cjs'),source=fs.readFileSync(require.resolve('./native-bridge.js'),'utf8');
assert.equal(spec.r.columns,7);assert.equal(spec.r.columnSlots,13);
const match=source.match(/function rainLayout\(g\)\{[^\n]+\}/);assert(match,'Shared flight/ground layout helper missing');
const layout=vm.runInNewContext('('+match[0]+')',{limits:{columns:7,columnSlots:13}}),rows=layout({width:44,columns:7,columnSlots:13}),old=Array.from({length:13},(_,i)=>((i+.5)/13-.5)*44);
assert.deepEqual(Array.from(rows,r=>r.slot),[0,2,4,6,8,10,12]);assert.equal(rows[0].across,old[0]);assert.equal(rows.at(-1).across,old[12]);
for(const r of rows)assert.equal(r.across,old[r.slot]);for(let i=1;i<rows.length;i++)assert(Math.abs(rows[i].across-rows[i-1].across-88/13)<1e-10);
assert(source.includes('instances:70'));assert(source.includes('for(const {slot,across}of layout)'));assert(source.includes('for(const {i,slot,across}of layout)'));assert(source.includes('object.scale.setScalar(4.6)'),'Single-ball size changed');
for(const supplied of [{columns:7,columnSlots:13},{columns:999,columnSlots:999},{}]){let got;const fx=createTalulahFx202({map:{halfX:147.2,halfZ:147.2},adapter:{create(e){got=e;return{}},update(){},destroy(){}}});fx.frame({time:2,units:[{id:'t',x:0,z:0,alive:true,talulah202:{rain:{origin:{x:0,z:0},dir:{x:1,z:0},life:1,width:44,length:48,speed:38,...supplied,active:[{born:1}]}}}],events:[]});assert.equal(got.geometry.columns,7);assert.equal(got.geometry.columnSlots,13);assert.equal(got.geometry.width,44);assert.equal(got.geometry.length,48);fx.dispose();}
console.log(JSON.stringify({passed:true,slots:Array.from(rows,r=>r.slot),across:Array.from(rows,r=>r.across),oldOuter:[old[0],old[12]],singleBallScale:4.6,maxInstances:70}));
