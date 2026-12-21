'use strict';
// Execute the candidate's actual warmup with Three r150 transforms. The fake
// renderer only checks the state visible at draw time. No GPU claims here.
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {parentFor}=require('../../tools/build-fx222.cjs');
const {apply,strip}=require('./patch.cjs');
const {sha}=require('../../tools/workflow.cjs');

function part(code,start,end) {
  const i=code.indexOf(start),j=code.indexOf(end,i+start.length);
  assert(i>=0 && i===code.lastIndexOf(start) && j>i && j-i<16000,start);
  return code.slice(i,j);
}
function load(profile,tag) {
  const {base,parentTag}=parentFor(profile,tag);
  const dir=path.resolve(__dirname,'../..',base.game,'assets');
  const original=fs.readFileSync(path.join(dir,base.runtime),'utf8');
  assert.equal(sha(original),base.runtimeSHA256);
  const code=apply(original);
  assert.equal(sha(strip(code)),base.runtimeSHA256);
  assert.equal(sha(apply(code)),sha(code));
  const lib='72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272';
  const file=path.join(dir,lib+'.js');
  assert.equal(sha(fs.readFileSync(file)),lib);
  const THREE=require(file);
  assert.equal(THREE.REVISION,'150');
  const shader=id=>part(code,'const '+id+'=\x60','\x60;').split('\x60')[1];
  const script=new vm.Script([
    part(code,'/* PERF-219 PARTICLE PASS */','function nKeys10('),
    part(code,'function drawWarm222(','if(owner)await Promise.race').replace(/\s*try\{\s*$/,''),
    '({drawWarm222,draw})'
  ].join('\n'),{filename:tag+'-warmup.js'});
  return {THREE,script,parentTag,vertexShader:shader('NATIVE_VS10'),fragmentShader:shader('NATIVE_FS10')};
}

function fixture({THREE,script,vertexShader,fragmentShader}) {
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera();
  scene.background=new THREE.Color(0x234567);
  camera.layers.enable(5);
  const nPlane10=new THREE.PlaneGeometry(1,1),geometry=nPlane10.clone();
  const geometryMeta=new WeakMap([[geometry,{base:nPlane10}]]);
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,vertexShader,fragmentShader});
  const mesh=new THREE.InstancedMesh(geometry,material,2);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(2,3,4));
  mesh.setMatrixAt(1,new THREE.Matrix4().makeRotationZ(.3));
  mesh.layers.enable(31);
  const parent=new THREE.Group(),rig=new THREE.Group(),unrelated=new THREE.Group();
  scene.add(parent,rig,unrelated);
  parent.add(mesh);
  const sun=new THREE.DirectionalLight(),frontLight=new THREE.PointLight(),ambient=new THREE.AmbientLight();
  rig.add(sun,frontLight,ambient);
  scene.add(sun.target);
  sun.layers.set(5);
  frontLight.layers.set(31);
  ambient.layers.enable(31);
  mesh.visible=parent.visible=false;
  mesh.frustumCulled=true;
  scene.position.set(2,5,-7);
  parent.position.set(-4,1,2);
  parent.rotation.set(.5,.6,.7);
  parent.scale.set(2,1,3);
  mesh.position.set(3,4,5);
  rig.rotation.y=.8;
  sun.position.set(8,9,10);
  sun.target.position.set(7,-2,1);
  frontLight.position.set(4.5,3.5,2.5);
  unrelated.position.set(2,3,7);
  const nodes=[mesh,parent,rig,sun,sun.target,frontLight,ambient];
  scene.updateMatrixWorld(true);
  const reference=nodes.map(n=>n.matrixWorld.clone());
  for(const n of [...nodes,scene,unrelated])n.matrixWorld.identity();
  const masks=[...nodes,camera].map(o=>[o,o.layers.mask]);
  const instances=mesh.instanceMatrix.array.slice(),background=scene.background;
  function output() {
    const originalTarget={}, style={
      value:'visible',priority:'',
      getPropertyValue(){return this.value;},getPropertyPriority(){return this.priority;},
      setProperty(k,v,p){assert.equal(k,'visibility');this.value=v;this.priority=p;}
    };
    return {
      originalTarget,target:originalTarget,domElement:{style},shadowMap:{enabled:true,autoUpdate:false,needsUpdate:false},
      getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},clear(){},
      properties:{get:()=>({programs:new Map([['shader',{}]])})}
    };
  }
  const renderer=output(),front=output(),passes=[];
  let active=true;
  const ctx={THREE,scene,camera,nPlane10,NATIVE_CACHE173:{geometryMeta},renderer,
    mainTarget:{},bloomOn:true,front:null,j:{ensureForeground:()=>front},maxLeases:48,
    state:{leases:new Map(),gpuTextures:new Set(),errors:[],programKeys:new Set()},
    current:()=>active,performance:{now:()=>0},deadline:100,lastYield:0};
  const api=script.runInNewContext(ctx);
  function observe(s,c) {
    const isMain=this===renderer;
    assert.equal(s,scene);
    assert.equal(c,camera);
    assert.equal(this.target,isMain?ctx.mainTarget:null);
    assert.equal(scene.background,isMain?background:null);
    if(!isMain)assert.equal(front.domElement.style.value,'hidden');
    assert.equal(camera.layers.mask,1<<30);
    assert.equal(mesh.layers.mask,1<<30);
    assert.equal(camera.layers.test(sun.layers),isMain);
    assert.equal(camera.layers.test(frontLight.layers),!isMain);
    assert(camera.layers.test(ambient.layers));
    assert(mesh.visible&&parent.visible&&!mesh.frustumCulled);
    assert.equal(mesh.count,1);
    assert.deepEqual(mesh.instanceMatrix.array.slice(0,16),new Float32Array(new THREE.Matrix4().elements));
    const full=scene.matrixWorldAutoUpdate;
    if(full)scene.updateMatrixWorld();
    else assert(unrelated.matrixWorld.equals(new THREE.Matrix4()),'unrelated transforms should be skipped');
    nodes.forEach((n,i)=>assert(n.matrixWorld.equals(reference[i]),'matrix '+i));
    // Leave every pass with stale matrices. The main renderer may have needed
    // a complete shadow update even when the foreground can use the fast path.
    for(const n of [...nodes,scene,unrelated])n.matrixWorld.identity();
    passes.push([isMain?'main':'front',material.forceSinglePass,full]);
    ctx.onDraw?.(passes.length);
  }
  ctx.performanceRender167=front.render=observe;
  function restored() {
    assert.equal(scene.matrixWorldAutoUpdate,true);
    assert.equal(scene.background,background);
    assert.equal(mesh.parent,parent);
    assert.equal(parent.parent,scene);
    for(const [o,mask] of masks)assert.equal(o.layers.mask,mask);
    assert(!mesh.visible&&!parent.visible&&mesh.frustumCulled);
    assert.equal(mesh.count,2);
    assert.equal(material.forceSinglePass,false);
    assert.deepEqual(mesh.instanceMatrix.array,instances);
    for(const out of [renderer,front]){
      assert.equal(out.target,out.originalTarget);
      assert.equal(out.domElement.style.value,'visible');
      assert.equal(out.domElement.style.priority,'');
    }
  }
  return {...api,scene,mesh,renderer,ctx,passes,sun,unrelated,restored,cancel:()=>{active=false;}};
}

for(const [profile,tag] of [['crown216','c17'],['laterano216','l9']]){
  test('PERF-222-02/03 '+profile+' isolated warmup',async t=>{
    const source=load(profile,tag);
    const sequence=[['main',false,false],['main',true,false],['front',false,false],['front',true,false]];
    await t.test('real transforms, light layers and both renderers on '+source.parentTag,async()=>{
      const f=fixture(source);
      assert.equal(await f.draw(f.mesh),true);
      assert.deepEqual(f.passes,sequence);
      f.restored();
    });
    await t.test('map, shared layer, dirty shadows and automatic shadows keep the full update',async()=>{
      for(const mode of ['map','shared','dirty','auto']){
        const f=fixture(source);
        if(mode==='shared')f.unrelated.layers.enable(30);
        if(mode==='dirty')f.renderer.shadowMap.needsUpdate=true;
        if(mode==='auto')f.renderer.shadowMap.autoUpdate=true;
        assert.equal(await f.draw(f.mesh,mode==='map'),true);
        const expected=mode==='map'?[['main',false,true]]:sequence.map(([channel,pass])=>[channel,pass,mode==='shared'||channel==='main']);
        assert.deepEqual(f.passes,expected);
        f.restored();
      }
    });
    await t.test('missing transform methods or manual matrix control retain original behavior',()=>{
      for(const mode of ['mesh','light','manual']){
        const {mesh,sun,scene,renderer,drawWarm222}=fixture(source);
        if(mode==='mesh')mesh.updateWorldMatrix=null;
        if(mode==='light')sun.updateWorldMatrix=null;
        if(mode==='manual')scene.matrixWorldAutoUpdate=false;
        const result=drawWarm222(mesh,[[sun,sun.layers.mask]],scene,renderer,()=>{
          assert.equal(scene.matrixWorldAutoUpdate,mode!=='manual');
          assert(mesh.matrixWorld.equals(new source.THREE.Matrix4()));
          return 222;
        },true);
        assert.equal(result,222);
      }
    });
    await t.test('synchronous cancellation stops before the next pass, even the first single pass',async()=>{
      for(const stop of [0,1,2,3,4]){
        const f=fixture(source);
        if(!stop)f.cancel();
        f.ctx.onDraw=n=>{if(n===stop)f.cancel();};
        assert.equal(await f.draw(f.mesh),false);
        assert.deepEqual(f.passes,sequence.slice(0,stop));
        f.restored();
      }
    });
    await t.test('throw during either renderer or a light transform restores state',async()=>{
      for(const stop of [0,1,2,3,4]){
        const f=fixture(source);
        const failure=Error('synthetic failure '+stop);
        if(!stop)f.sun.target.updateWorldMatrix=()=>{throw failure;};
        f.ctx.onDraw=n=>{if(n===stop)throw failure;};
        await assert.rejects(f.draw(f.mesh),e=>e===failure);
        assert.deepEqual(f.passes,sequence.slice(0,stop));
        f.restored();
      }
    });
  });
}

