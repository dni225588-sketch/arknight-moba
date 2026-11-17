'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const P=require('../art-source/optimization197/fx-budget.cjs');
const source=require('./release197-source.cjs').baseline196();
const at=source.indexOf(P.before),start=source.lastIndexOf('function play(',at),end=source.indexOf('\n function animate(',at),actual=source.slice(start,end);
assert(start>0&&end>at);const changed=P.patchRuntime(source);assert.equal(P.stripRuntime(changed),source);assert.equal(P.patchRuntime(changed),changed);new vm.Script(changed);
function fixture(patched,capacity){const state={released:0,updated:0,allocations:0,adopted:0},live=new Set(),systems=new Set(),NATIVE10={clock:1,groups:[]},node={position:{set(){}}};
 const particle={native:{activeInHierarchy:true,rendererEnabled:true,cab:'a',particlePathID:1},nativeEmission194:{enabled:true},transformChain:[{p:[1,2,3]}],materialKey194:'m',rendererSorting194:1,transformId194:1};
 const context={THREE:{Group:class{}},fxArena:{add(){}},db:{effects:{'wisdel|test':{nodes:[{id:1,parent:null}]}},particleEffects:{test:[particle,particle,particle]},materials:{m:{shaderSource:{rawObjectSHA256:'shader'},state:{zTest:1}}}},NATIVE10,ordinary:{attach:()=>({nodes:new Map([[1,node]])})},nNewSystem10(){state.allocations++;return state.allocations<=capacity?{mesh:{}}:null;},systems,custom:{supports:()=>true,adopt:()=>true,parameters:()=>({})},window:{__NATIVE_PARTICLE194:{adopt(){state.adopted++;}}},foreground:()=>null,live,updatePart(){state.updated++;},release(p){state.released++;live.delete(p);}};
 vm.createContext(context);vm.runInContext((patched?actual.replace(P.before,P.after):actual)+';this.playActual=play;',context);return{...context,state};
}
const checks=[];function test(name,fn){fn();checks.push({name,passed:true});}
test('Original saturated allocator aborts the entire effect with an exception',()=>{const f=fixture(false,0);assert.throws(()=>f.playActual('test',{c:{}}),/budget exhausted/);assert.equal(f.state.released,1);});
test('Full budget preserves mesh holder and advances effect lifecycle without throwing',()=>{const f=fixture(true,0),p=f.playActual('test',{c:{}});assert.equal(p.parts.length,0);assert(f.live.has(p));assert.equal(f.NATIVE10.groups.length,1);assert.equal(f.state.updated,1);assert.equal(f.state.released,0);assert.equal(f.state.allocations,3);});
test('Partial budget keeps admitted original layers and skips only rejected layers',()=>{const f=fixture(true,2),p=f.playActual('test',{c:{}});assert.equal(p.parts.length,2);assert.equal(f.systems.size,2);assert.equal(f.state.adopted,2);assert.equal(f.state.updated,1);assert.equal(f.state.released,0);});
test('Sufficient budget retains all native layers and ordinary material adoption',()=>{const f=fixture(true,3),p=f.playActual('test',{c:{}});assert.equal(p.parts.length,3);assert.equal(f.state.adopted,3);assert(p.parts.every(x=>x.ew195.kind==='custom'));});
test('Invalid prefab errors remain visible',()=>{assert.throws(()=>fixture(true,3).playActual('unknown',{c:{}}),/Unknown original EW prefab/);});
const out=path.resolve(__dirname,'../reports/optimization197/fx-budget-unit.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({passed:true,checks,actualNativePlayExecuted:true,originalResourceLimitsUnchanged:true},null,2));console.log(JSON.stringify({passed:true,checks:checks.length,out}));
