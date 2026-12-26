'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {apply, strip} = require('./patch.cjs');

function section(src, begin, end) {
  const start = src.indexOf(begin), stop = src.indexOf(end, start + begin.length);
  assert(start >= 0 && stop > start && stop - start < 16000, 'runtime anchors: ' + begin);
  return src.slice(start, stop);
}

// Load the verified runtime, both original shaders and its own Three revision.
// Only the narrow functions below execute, without the browser or a GL context.
function read(tag) {
  const meta = require('../../docs/releases/PERF-218-' + tag + '-source.json');
  const assets = path.resolve(__dirname, '../..', meta.game, 'assets');
  const src = fs.readFileSync(path.join(assets, meta.runtime), 'utf8');
  assert.equal(crypto.createHash('sha256').update(src).digest('hex'), meta.runtimeSHA256);
  const THREE = require(path.join(assets, '72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
  assert.equal(THREE.REVISION, '150');
  const code = apply(src);
  assert(code !== src);
  assert(strip(code) === src, 'strip restores the original bytes');
  assert(strip(src) === src, 'unpatched strip');
  assert(apply(code) === code, 'apply is idempotent');
  new vm.Script(code, {filename:tag + '-patched.js'});
  const script = new vm.Script([
    section(src, 'function nKeys10(keys,t,fallback){', 'function nGeo10('),
    section(code, '/* PERF-219 PARTICLE PASS */', 'function nKeys10('),
    section(code, 'const viewport219=', '/* PERF205_FOREGROUND_IDLE_END */'),
    section(code, 'const bloomBase=bloomRender,hidden219=', 'bloomRender=render219;'),
    section(code, 'async function draw(mesh,mapOwned214=false)', 'if(owner)await Promise.race').replace(/\s*try\{\s*$/, ''),
    '({plane219,tint219,nKeys10,render219,draw,idle:()=>!busy219&&!single219.length&&!hidden219.length})'
  ].join('\n'), {filename:tag + '-particle-pass.js'});
  function shader(key) { return section(src, 'const ' + key + '=\x60', '\x60;').split('\x60')[1]; }
  return {THREE, script, vertexShader:shader('NATIVE_VS10'), fragmentShader:shader('NATIVE_FS10')};
}

function setup({THREE, script, vertexShader, fragmentShader}) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera();
  scene.background = new THREE.Color(0x123456);
  camera.layers.enable(3);
  const nPlane10 = new THREE.PlaneGeometry(1, 1), geometryMeta = new WeakMap();
  const systems = [], entries = new Map();
  const renderer = {
    getSize:v=>v.set(1920,1080), getPixelRatio:()=>1, properties:{get:()=>({})},
    domElement:{getBoundingClientRect:()=>({width:1920,height:1080})},
    target:{}, getRenderTarget(){return this.target;}, setRenderTarget(to){this.target=to;}
  };
  const output = {...renderer, clear(){}, render(){}};
  const ctx = {
    THREE, scene, camera, nPlane10, NATIVE_CACHE173:{geometryMeta}, NATIVE10:{systems},
    local23:{}, LAN:{}, MOBILE_BOOT177:false, window:{__REPLAY165:{}}, renderer,
    foreground:{entries,renderer:output}, foregroundDirty205:false, foregroundLayer:31,
    ensureForeground:()=>output, bloomRender(...args){return ctx.base.apply(this,args);},
    performance:{now:()=>0}, lastYield:0, deadline:100, current:()=>true,
    bloomOn:true, mainTarget:{}, state:{gpuTextures:new Set()}
  };
  function add(count=2) {
    const geometry = nPlane10.clone();
    geometryMeta.set(geometry,{base:nPlane10});
    const material = new THREE.ShaderMaterial({vertexShader,fragmentShader,side:THREE.DoubleSide,transparent:true});
    const mesh = new THREE.InstancedMesh(geometry,material,2);
    mesh.count = count;
    mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(1,2,3));
    mesh.setMatrixAt(1,new THREE.Matrix4().makeRotationZ(0.2));
    systems.push({mesh});
    scene.add(mesh);
    return mesh;
  }
  return {...script.runInNewContext(ctx), ctx, add, output, entries, geometryMeta};
}

function compareTint({tint219, nKeys10}) {
  let seed = 219;
  function random() { seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296; }
  function values(n) { return Array.from({length:n},()=>random()*3-0.5); }
  function check(times, t, scaleAlpha, opacity) {
    const c=times?.map(time=>[time,...values(3)]), a=times?.map(time=>[time,...values(1)]);
    const color=values(4), scale=[...values(3),scaleAlpha];
    const ref=new Float32Array(12).fill(-17), out=ref.slice();
    const rgb=nKeys10(c,t,[1,1,1]), alpha=nKeys10(a,t,[Math.min(1,(1-t)*6)])[0];
    for(let j=0;j<3;j++) ref[4+j]=Math.min(2.5,color[j]*scale[j]*rgb[j]);
    ref[7]=color[3]*(scale[3]??1)*alpha*opacity;
    tint219(c,t,color,scale,out,4,3,1);
    tint219(a,t,color,scale,out,4,1,opacity);
    // Compare bits including the sign of zero and both untouched neighbors.
    assert.deepEqual(new Uint32Array(out.buffer),new Uint32Array(ref.buffer),'time='+t+' keys='+times);
  }
  for(const times of [undefined,[],[0.5],[0,0,0.5,0.5,1,1]]) {
    for(const t of [-1,0,Number.EPSILON,0.5-Number.EPSILON,0.5,0.5+Number.EPSILON,0.9,1,2]) {
      check(times,t,undefined,1);
      check(times,t,0,0);
    }
  }
  for(let j=0;j<2048;j++) {
    const times=Array.from({length:j%10},()=>Math.floor(random()*9)/8).sort((a,b)=>a-b);
    check(times,random()*1.2-0.1,random(),random());
  }
}

function filterPlanes({THREE}, {plane219,add,geometryMeta,ctx}) {
  const mesh=add();
  assert.equal(plane219(mesh),true);
  const saved=mesh.material.fragmentShader;
  for(const keyword of ['gl_FrontFacing','DOUBLE_SIDED','FLIP_SIDED','gl_FragDepth']) {
    mesh.material.fragmentShader=saved+'\n#ifdef '+keyword+'\n#endif';
    assert.equal(plane219(mesh),false,keyword);
  }
  mesh.material.fragmentShader=saved;
  assert.equal(plane219(mesh),true,'shader cache invalidated');
  mesh.material.vertexShader+='\ngl_Position=vec4(0.0);';
  assert.equal(plane219(mesh),false);
  const cases = {
    mixedWinding:m=>m.setMatrixAt(1,new THREE.Matrix4().makeScale(-1,1,1)),
    tiltedX:m=>m.setMatrixAt(1,new THREE.Matrix4().makeRotationX(0.001)),
    tiltedY:m=>m.setMatrixAt(1,new THREE.Matrix4().makeRotationY(0.001)),
    degenerate:m=>m.setMatrixAt(0,new THREE.Matrix4().makeScale(0,1,1)),
    otherBase:m=>geometryMeta.set(m.geometry,{base:new THREE.BoxGeometry()}),
    unknown:m=>geometryMeta.delete(m.geometry),
    opaque:m=>{m.material.transparent=false;},
    oneSide:m=>{m.material.side=THREE.FrontSide;},
    single:m=>{m.material.forceSinglePass=true;},
    custom:m=>{m.material.onBeforeCompile=()=>{};},
    basic:m=>{m.material=new THREE.MeshBasicMaterial();},
    plain:m=>{m.isInstancedMesh=false;}
  };
  for(const [name,mutate] of Object.entries(cases)) {
    const candidate=add();
    mutate(candidate);
    assert.equal(plane219(candidate),false,name);
  }
  const partial=add(1);
  partial.setMatrixAt(1,new THREE.Matrix4().makeScale(-1,1,1));
  assert.equal(plane219(partial),true,'unused instances do not count');
  ctx.camera=new THREE.PerspectiveCamera();
  assert.equal(plane219(partial),false);
}

function renderPaths({THREE}, {ctx,add,entries,output,render219,idle}) {
  const empty=add(0), live=add(), child=add(0), custom=add(0), hidden=add(0), single=add();
  child.add(new THREE.Group());
  custom.onBeforeRender=()=>{};
  hidden.visible=false;
  single.material.forceSinglePass=true;
  const {scene,camera}=ctx, bg=scene.background, mask=camera.layers.mask;
  entries.set(live,{});
  function check(active) {
    assert.equal(empty.visible,!active);
    assert.equal(live.material.forceSinglePass,active);
    assert.equal(child.visible,true);
    assert.equal(custom.visible,true);
    assert.equal(hidden.visible,false);
    assert.equal(single.material.forceSinglePass,true);
  }
  function restored() {
    check(false);
    assert(idle());
    assert.equal(scene.matrixWorldAutoUpdate,true);
    assert.equal(scene.background,bg);
    assert.equal(camera.layers.mask,mask);
  }
  let active=true, failure='', front=0;
  const receiver={};
  ctx.base=function(arg) {
    assert.equal(this,receiver);
    assert.equal(arg,219);
    check(active);
    if(failure==='base') throw Error('base throw');
    return false;
  };
  output.render=()=>{
    front++;
    check(active);
    assert.equal(camera.layers.mask,(1<<31)>>>0);
    assert.equal(scene.background,null);
    assert.equal(scene.matrixWorldAutoUpdate,!active);
    if(failure==='front') throw Error('front throw');
  };
  const run=()=>render219.call(receiver,219);
  assert.equal(run(),false);
  restored();
  for(failure of ['base','front']) {
    assert.throws(run,new RegExp(failure+' throw'));
    restored();
  }
  assert.equal(front,2);
  failure='';
  active=false;
  for(const [target,key,value] of [[ctx,'MOBILE_BOOT177',true],[ctx,'local23',null],
    [ctx.LAN,'token','online'],[ctx.window.__REPLAY165,'active',true]]) {
    const old=target[key];
    target[key]=value;
    assert.equal(run(),false);
    restored();
    target[key]=old;
  }
  assert.equal(front,6);
  active=true;
  live.count=0;
  let clears=0;
  output.clear=()=>{clears++;};
  ctx.base=()=>assert.equal(live.visible,false);
  run(); run();
  assert.equal(clears,1,'clear stale foreground exactly once');
  assert.equal(live.visible,true);
  restored();
}

async function warmup({ctx,add,draw}) {
  const mesh=add(), {scene,camera,renderer}=ctx;
  mesh.visible=false;
  mesh.frustumCulled=true;
  const mask=camera.layers.mask, bg=scene.background, target=renderer.target;
  const matrix=mesh.instanceMatrix.array.slice();
  for(const mode of ['cancel','throw','map']) {
    let current=true;
    const passes=[];
    ctx.current=()=>current;
    ctx.performanceRender167=()=>{
      assert.equal(mesh.visible,true);
      assert.equal(mesh.frustumCulled,false);
      assert.equal(mesh.count,1);
      assert.equal(renderer.target,ctx.mainTarget);
      passes.push(mesh.material.forceSinglePass);
      if(mesh.material.forceSinglePass) {
        if(mode==='throw') throw Error('warm throw');
        current=false;
      }
    };
    const task=draw(mesh,mode==='map');
    if(mode==='throw') await assert.rejects(task,/warm throw/);
    else assert.equal(await task,false);
    assert.deepEqual(passes,mode==='map'?[false]:[false,true]);
    assert.equal(mesh.material.forceSinglePass,false);
    assert.equal(mesh.visible,false);
    assert.equal(mesh.count,2);
    assert.equal(mesh.frustumCulled,true);
    assert.equal(mesh.layers.mask,1);
    assert.deepEqual(mesh.instanceMatrix.array,matrix);
    assert.equal(camera.layers.mask,mask);
    assert.equal(scene.background,bg);
    assert.equal(renderer.target,target);
  }
}

for(const tag of ['c15','l7']) {
  test('PERF-219-02 '+tag+' verified runtime and reversible patch',async t=>{
    const data=read(tag);
    await t.test('Float32 tint against nKeys10',()=>compareTint(setup(data)));
    await t.test('planar eligibility and shader fallbacks',()=>filterPlanes(data,setup(data)));
    await t.test('render return, exceptions, bypasses and cleanup',()=>renderPaths(data,setup(data)));
    await t.test('warmup cancellation, exceptions and map exclusion',()=>warmup(setup(data)));
  });
}
