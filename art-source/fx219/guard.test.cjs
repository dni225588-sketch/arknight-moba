'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {apply,strip} = require('./guard.cjs');

const root = path.resolve(__dirname,'../..');
const effect = 'token_wisdel_attack_01_line';
const key = 'wisdel|' + effect;
function read(tag) {
  const m = require('../../docs/releases/PERF-218-' + tag + '-source.json');
  const assets = path.join(root,m.game,'assets');
  const source = fs.readFileSync(path.join(assets,m.runtime),'utf8');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),m.runtimeSHA256);
  const THREE = require(path.join(assets,'72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
  return {THREE,source};
}

// Execute the actual hierarchy, placement and teardown functions with the
// shipped Three.js classes. No WebGL context is needed for fault injection.
function fixture({THREE,source}) {
  const arena = new THREE.Group(), state={clock:0,groups:[],systems:[]};
  const bound = new Set(), tagged = new Set();
  const fault = new Error('interrupted EW creation');
  let fail;
  const renderer = {name:'r',mesh:'quad',material:'m',node:1,enabled:true,sorting:1};
  const original = {hero:'wisdel',effect,animations:[],particleAnimations:[],
    nodes:[{id:1,path:'root',active:true,trs:{p:[2,3,4],r:[0,0,0,1],s:[1,1,1]}}],
    renderers:[{...renderer},{...renderer}]};
  const db = {effects:{[key]:original},materials:{m:{state:{zTest:0}}},particleEffects:{},lines:{},
    meshes:{quad:{v:[[0,0,0],[1,0,0],[0,1,0]],uv:[[0,0],[1,0],[0,1]],tri:[0,1,2]}}};
  const foreground = {
    tag(owner,mesh){tagged.add(mesh); if(fail==='foreground' && tagged.size===4) throw fault;},
    release(mesh){tagged.delete(mesh);}
  };
  const materials = {
    make(mesh){
      mesh.material=new THREE.MeshBasicMaterial();
      bound.add(mesh);
      if(fail==='material' && bound.size===4) throw fault;
      return {props:{}};
    },
    release(mesh){assert(bound.delete(mesh),'unowned or duplicate material release');mesh.material.dispose();}
  };
  const extract=(from,to)=>{
    const i=source.indexOf(from),j=source.indexOf(to,i+from.length);
    assert(i>=0 && j>i);
    return source.slice(i,j);
  };
  const globals = {THREE,fxArena:arena,NATIVE10:state,FX3_WHITE:null,
    window:{__NATIVE_FOREGROUND193:foreground},createNativeCustomMaterials194:()=>({}),
    createEwBaseMaterials195:()=>({}),createEwOrdinaryMaterials195:()=>materials,createEwWorld195:()=>({}),
    ready:()=>true,vfxContextFor:()=>({}),db};
  const native = vm.runInNewContext(
    extract('function createEwScene195(', 'function createEwWorld195(') +
    extract('function createEwNative195(', 'function createEwRibbons195(') +
    '\ncreateEwNative195({db})', globals);
  const prepare = vm.runInNewContext(extract('function prepareEW218(', 'return{prepareEW218,clear,')+
    '\nprepareEW218', {...globals,native});
  const counts = ()=>[arena.children.length,state.groups.length,native.live.size,
    native.ordinary.status().holders,bound.size,tagged.size];
  const warm = ()=>prepare({id:55,hero:'wisdel',x:4,z:5},effect);
  return {native,warm,attach:()=>native.play(effect),counts,original,fault,
    failAt:stage=>{fail=stage;}};
}

for (const tag of ['c15','l7']) {
  const parent = read(tag), patched = {...parent,source:apply(parent.source)};
  test(tag+' guarded runtime parses, is reversible and matches the expected factory',()=>{
    new vm.Script(patched.source);
    assert(strip(patched.source)===parent.source);
    assert(apply(patched.source)===patched.source);
    assert.throws(()=>apply(parent.source.replace('function createEwScene195(', 'function changed(')),/EW factory changed/);
  });
  test(tag+' parent reproduces interrupted warmup, guarded warmup releases even the failing row',()=>{
    for (const candidate of [parent,patched]) {
      const f=fixture(candidate), existing=f.attach();
      const before=f.counts();
      assert.deepEqual(before,[1,1,1,1,2,2]);
      f.failAt('material');
      assert.throws(f.warm,e=>e===f.fault);
      if(candidate===parent) assert.deepEqual(f.counts(),[2,2,1,1,4,3]);
      else {
        assert.deepEqual(f.counts(),before);
        f.native.release(existing);
        assert.deepEqual(f.counts(),[0,0,0,0,0,0]);
      }
    }
  });
  test(tag+' partial foreground registration, invalid transforms, failed placement leave prior effect intact',()=>{
    const f=fixture(patched), existing=f.attach();
    const before=f.counts();
    f.failAt('foreground');
    assert.throws(f.attach,e=>e===f.fault);
    assert.deepEqual(f.counts(),before);
    f.failAt(null);
    f.original.renderers[1].node=42;
    assert.throws(f.attach,/add/);
    assert.deepEqual(f.counts(),before);
    f.original.renderers[1].node=1;
    f.original.nodes[0].parent=1;
    assert.throws(f.attach,/transform cycle/);
    assert.deepEqual(f.counts(),before);
    delete f.original.nodes[0].parent;
    assert.throws(()=>f.native.play(effect,{place(){ throw f.fault; }}),e=>e===f.fault);
    assert.deepEqual(f.counts(),before);
    const probe=f.warm();
    assert.equal(probe.meshes.length,2);
    probe.dispose();probe.dispose();
    assert.deepEqual(f.counts(),before);
    f.native.release(existing);
    assert.deepEqual(f.counts(),[0,0,0,0,0,0]);
  });
}

