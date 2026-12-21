'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const P = require('./patch.cjs');
const root = path.resolve(__dirname,'../..');
function read(receipt) {
  const meta = require('../../docs/releases/PERF-'+receipt+'-source.json');
  return fs.readFileSync(path.join(root,meta.game,'assets',meta.runtime),'utf8');
}
const runtime = read('218-c15');
function method(start,stop,name,globals){
  const a = runtime.indexOf(start), b = runtime.indexOf(stop,a+start.length);
  assert(a>=0 && b>a,start);
  return vm.runInNewContext(runtime.slice(a,b)+'\n;'+name,globals);
}

for (const [from,to] of [['c14','c15'],['l6','l7']]) {
  test(from+' to '+to+' is an exact, reversible transform, including game logic',()=>{
    const actual=read('218-'+to), parent=read('217-'+from);
    new vm.Script(actual);
    assert(P.apply(parent)===actual);
    assert(P.strip(actual)===parent);
    assert(P.apply(actual)===actual);
    assert.throws(()=>P.apply(parent.replace('function prepareTalulahImpact214(', 'function incompatible(')),/Unexpected PERF-218/);
  });
}
const wis = Object.freeze({hero:'wisdel',x:8,z:6,id:55});
function harness() {
  const state = {leases:new Map(), covered:[], uncovered:[]};
  const expired = new Error('deadline');
  const effects = {loads:0,created:0,disposed:0};
  const ew = {
    preload(){effects.loads++;},
    prepareEW218(){effects.created++;return {meshes:[{},{}],dispose:()=>effects.disposed++};}
  };
  const fn = method('async function prepareObserved214(', '\n const maxLeases=48', 'prepareObserved214',
    {window:{__RANGED_VFX194:{preparePrograms214:{}},__EW_FX195:ew}, prepareSilence214(){}, performance:{now:()=>4}});
  const run = ({participants=[wis],current=()=>true,draw=()=>true,timeout=new Promise(()=>{}),deadline=6,max=48}={})=>
    fn(participants,current,draw,timeout,state,deadline,expired,max);
  return {run,state,expired,effects,ew};
}
test('only prepares present operators, and stops acquiring at the material cap',async()=>{
  const {run,state,effects}=harness();
  await run({participants:[{hero:'ines'}]});
  assert.equal(effects.loads,0);
  await run({draw:mesh=>state.leases.set(mesh,true),max:1});
  assert.equal(state.leases.size,1);
  assert.equal(effects.created,1);
  assert.equal(effects.disposed,1);
  assert.equal(state.covered.length,0);
  assert.match(state.uncovered.at(-1),/lease limit/);
});
test('expiration during draw disposes the active probe and propagates exactly once',async()=>{
  const {run,state,expired,effects}=harness();
  await assert.rejects(run({draw(){throw expired;}}),err=>err===expired);
  assert.equal(effects.loads,1);
  assert.equal(effects.disposed,1);
  assert.equal(state.closeProbe214,null);
  await assert.rejects(run({deadline:4}),err=>err===expired);
  assert.equal(effects.loads,1);
});
test('loading timeout does not create a probe or start another load',async()=>{
  const {run,ew,expired,effects}=harness();
  ew.preload=()=>{effects.loads++;return new Promise(()=>{});};
  await assert.rejects(run({timeout:Promise.reject(expired)}),err=>err===expired);
  assert.deepEqual(effects,{loads:1, created:0,disposed:0});
});
test('exit between frames closes a probe once and never resumes the old match',async()=>{
  const {run,state,effects}=harness();
  let active=true;
  await run({current:()=>active,draw(){active=false;state.closeProbe214();return true;}});
  assert.deepEqual(effects,{loads:1,created:1,disposed:1});
  assert.equal(state.closeProbe214,null);
  assert.equal(state.covered.length,0);
});
test('a renderer failure records its omission and remaining jobs can finish',async()=>{
  const {run,state,effects}=harness();
  await run({draw(){if (effects.created===1) throw Error('test render failure');return true;}});
  assert.equal(effects.created,6);
  assert.equal(effects.disposed,6);
  assert.equal(state.covered.length,5);
  assert.match(state.uncovered[0],/test render failure/);
});
test('EW probe stays detached and releases lines and body even on failed upload',()=>{
  for (const fail of [true,false]) {
    const live = new Set(), sys={}, existing={};
    const root = {position:{set(){}},updateMatrixWorld(){},traverse(fn){fn({isMesh:true,material:{}});}};
    const body = {g:{root},parts:[sys]};
    const NATIVE10 = {systems:[existing,sys],groups:[existing,body.g]};
    const disposed=[];
    const native={live,play(key,{place}){place(body);live.add(body);return body;},release(item){disposed.push(item);}};
    const ribbon = {rows:[{mesh:{visible:true},geometry:{drawRange:{count:2}}}]};
    const ribbons={attach:()=>ribbon,update(){if(fail) throw Error('upload');},release(item){disposed.push(item);}};
    const prepare = method('function prepareEW218(', 'return{prepareEW218,clear,', 'prepareEW218',
      {ready:()=>true,vfxContextFor:()=>({}),native,NATIVE10,ribbons,db:{lines:{fx:[{}]}}});
    if(fail) assert.throws(()=>prepare(wis,'fx'),/upload/);
    else {
      const probe=prepare(wis,'fx');
      assert.equal(probe.meshes.length,2);
      assert.equal(ribbon.rows[0].mesh.visible,false);
      probe.dispose();probe.dispose();
    }
    assert.deepEqual(disposed,[ribbon,body]);
    assert.deepEqual(NATIVE10,{systems:[existing],groups:[existing]});
    assert.equal(live.size,0);
    assert.equal(root.visible,false);
  }
});
test('only the correct effect phases receive the live sector and circular clipping',()=>{
  const calls=[];
  const variant=method('function prepareVariant218(', 'async function prepareObserved214(', 'prepareVariant218',
    {window:{__LOGOS_FX195:{clipParticle218:mesh=>calls.push(mesh)}},droneClipMaterial1515:mat=>calls.push(mat)});
  for(const [hero,slot,phase,label] of [['logos',2,'loop'],['logos',2,'cast'],['logos',0,'loop'],
    ['silence2',1,'loop','silence2/droneLoop'],['silence2',1,'cast','silence2/eCast'],['ines',1,'loop']])
    variant({actor:{hero,x:2,z:3},slot,phase,label},{mesh:'fan',mat:'circle'});
  assert.deepEqual(calls,['fan','circle','circle']);
});

test('a missing shield ring still releases its attached holder, and a successful probe owns one mesh',()=>{
  for (const present of [true,false]){
    const released=[],mesh={},holder={rows:present?[{source:{name:'ring_02'},mesh}]:[]};
    const prepare=method('function prepareShield218(', 'function prepareTalulahImpact214(', 'prepareShield218',{
      context30:()=>({}),THREE:{Group:class{}},fxArena:{add(root){assert.equal(root.visible,false);}},
      NATIVE10:{clock:0},shieldScene:{attach(){return holder;}},disposeNative:h=>released.push(h.ordinary)
    });
    const actor={hero:'talulah',x:1,z:2};
    if (present){
      const probe=prepare(actor);
      assert.equal(probe.meshes.length,1);
      assert.equal(probe.meshes[0],mesh);
      probe.dispose();
    } else assert.throws(()=>prepare(actor),/missing Talulah shield ring/);
    assert.deepEqual(released,[holder]);
  }
});
test('sector probe compiles two representative bands, then disposes all seven',()=>{
  const freed=new Set();
  const part=()=>({dispose(){freed.add(this);}});
  const root={children:Array.from({length:7},()=>({geometry:part(),material:part()})),
    removeFromParent(){this.detached=true;}};
  const prepare=method('function prepareBoundary218(', 'return{prepareBoundary218,clipParticle218:', 'prepareBoundary218',{
    scene:{add(item){assert.equal(item,root);assert.equal(item.visible,false);}},
    field:{boundary(f,isolated){assert.equal(f.arc,240);assert.equal(isolated,true);return root;}}
  });
  const probe=prepare({hero:'logos',x:5,z:7});
  assert.deepEqual([...probe.meshes],[root.children[0],root.children[6]]);
  probe.dispose();
  assert(root.detached);
  assert.equal(freed.size,14);
});

