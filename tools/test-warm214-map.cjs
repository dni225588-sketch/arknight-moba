'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {patch,strip} = require('../art-source/warm214/map.cjs');
const root = path.join(__dirname,'..');
const base = JSON.parse(fs.readFileSync(path.join(root,'docs/releases/WALL-213-source.json')));
const frozen = fs.readFileSync(path.resolve(root,base.game,'assets',base.runtime),'utf8');
const runtime = patch(frozen);
const start = runtime.indexOf('async function prepareMapMaterials214(');
const end = runtime.indexOf('  try{\n   if(owner)',start);
assert(start >= 0 && end > start);
const functions = runtime.slice(start,end);
const layers = mask => ({mask,set(i){this.mask=1<<i;}});

function fixture({bloom=true,fail=false,stop=false,now=0}={}) {
  const state={covered:[],uncovered:[],gpuTextures:new Set(),programKeys:new Set(),leases:new Map()};
  const saved={name:'original target'}, mainTarget={name:'warm target'},background={};
  const styleMap=new Map([['visibility',['initial','important']]]);
  const style={getPropertyValue:k=>styleMap.get(k)?.[0],getPropertyPriority:k=>styleMap.get(k)?.[1],
    setProperty:(k,v,p)=>styleMap.set(k,[v,p]),removeProperty:k=>styleMap.delete(k)};
  const scene={visible:true,background}, parent={parent:scene,visible:false}, camera={layers:layers(1)};
  const light={isLight:true,layers:layers(1)}, otherLight={isLight:true,layers:layers(1<<31)};
  const meshes=[], draws=[], textures=new Set();
  function material(name) {
    const map={isTexture:true,dispose(){assert.fail('map texture disposed');}};
    textures.add(map);
    return {name,isMeshStandardMaterial:true,visible:true,map,dispose(){assert.fail('scene material disposed');}};
  }
  function mesh(name,tag,mat,mask=1){
    const o={name,userData:tag,material:mat,isMesh:true,visible:false,parent,frustumCulled:true,layers:layers(mask)};
    meshes.push(o);return o;
  }
  const water=material('Verdant184 / clear jade shallows'),city=material('City187 / original MT_Latelan / sanctuary arcade');
  mesh('River / painted depth and slow current',{verdantWater184:true},water);
  mesh('City187 / architecture',{city187:{role:'surfaces-native-decoration'}},city,1|(1<<31));
  mesh('City187 / duplicate',{city187:{role:'surfaces-native-decoration'}},city);
  const tower={heroFacilityMesh179:'tower',sentinelLOD183:'high'};
  mesh('Sentinel183 / Ceremonial_Carbine/0',tower,material('Sentinel183 / atlas:A'));
  mesh('Sentinel183 / Ceremonial_Carbine/0',tower,material('Sentinel183 / atlas:E'));
  mesh('Sentinel183 / Ceremonial_Carbine/0',{...tower,sentinelLOD183:'low'},material('low'));
  mesh('Sentinel183 / Ceremonial_Carbine/0',tower,material('foreground only'),1<<31);
  scene.traverse=fn=>[parent,light,otherLight,...meshes].forEach(fn);
  const dispose = meshes.map(m=>m.material.dispose), masks=meshes.map(m=>m.layers.mask);
  let target=saved,live=true;
  const renderer={domElement:{style},getRenderTarget:()=>target,setRenderTarget:v=>{target=v;},clear(){},
    properties:{get(m){assert(!textures.has(m),'Never track borrowed maps');return {programs:new Map([['physical',{}]])};}}};
  const ctx={scene,camera,renderer,state,bloomOn:bloom,mainTarget,nullTarget:null,
    current:()=>live,performance:{now:()=>now},deadline:6,expired:Error('budget'),timeout:new Promise(()=>{}),
    lastYield:now,j:{ensureForeground(){assert.fail('foreground created');}},tick:async()=>{},front:null,
    performanceRender167(s,c){
      assert.equal(this,renderer);assert.equal(s,scene);assert.equal(c,camera);
      assert.equal(target,bloom?mainTarget:null);assert.equal(c.layers.mask,1<<30);
      assert.equal(light.layers.mask,1|(1<<30));assert.equal(otherLight.layers.mask,1<<31);
      const mesh=meshes.find(o=>o.layers.mask===1<<30);
      assert(mesh && mesh.visible && parent.visible && !mesh.frustumCulled);
      assert.equal(mesh.material.dispose,dispose[meshes.indexOf(mesh)]);
      if(!bloom)assert.equal(style.getPropertyValue('visibility'),'hidden');
      draws.push(mesh.material.name);
      if(stop)live=false;
      if(fail)throw Error('renderer interrupted');
    }};
  const run=vm.runInNewContext(functions+'\n()=>prepareMapMaterials214(scene,current,draw,state)',ctx);
  return {run,draws,state,restored(){
    assert.equal(target,saved);assert.equal(scene.background,background);assert.equal(parent.visible,false);
    assert.equal(camera.layers.mask,1);assert.equal(light.layers.mask,1);assert.equal(otherLight.layers.mask,1<<31);
    assert.deepEqual(styleMap.get('visibility'),['initial','important']);
    meshes.forEach((m,i)=>{assert.equal(m.frustumCulled,true);assert.equal(m.visible,false);
      assert.equal(m.layers.mask,masks[i]);assert.equal(m.material.dispose,dispose[i]);});
    assert.equal(state.leases.size,0);assert.equal(state.programKeys.size,0);assert.equal(state.gpuTextures.size,0);
  }};
}
test('both independent patch layers compose, are reversible, and parse',()=>{
  const fx=require('../art-source/warm214/patch.cjs');
  const joined=patch(fx.patch(frozen));
  assert.equal(patch(runtime),runtime);assert.equal(strip(runtime),frozen);
  assert.equal(fx.strip(strip(joined)),frozen);new vm.Script(joined);
});
for (const bloom of [true,false]) test('map materials warm once across both teams with bloom='+bloom,async()=>{
  const f=fixture({bloom});await f.run();
  assert.equal(f.draws.length,4);
  assert.equal(f.state.covered.length,4);assert.equal(f.state.uncovered.length,0);f.restored();
});
test('cancelling, timing out or a draw failure restore map resources and render state',async()=>{
  const cancelled=fixture({stop:true});await cancelled.run();assert.equal(cancelled.draws.length,1);
  assert.equal(cancelled.state.covered.length,0);cancelled.restored();
  const timed=fixture({now:7});await assert.rejects(timed.run(),/budget/);
  assert.equal(timed.draws.length,0);timed.restored();
  const thrown=fixture({fail:true,bloom:false});await assert.rejects(thrown.run(),/renderer interrupted/);thrown.restored();
});
