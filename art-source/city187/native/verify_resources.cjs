'use strict';
// CPU verification only: the real browser/renderer acceptance remains separate.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const {packedCity187,assetSpecs,modelIDs}=require(path.join(root,'tools/prepare-city187.cjs'));
const packed=packedCity187(root),data=JSON.parse(packed.bytes);
const source=fs.readFileSync(path.join(root,'art-source/city187/resources.js'),'utf8');
const sourceChurch=JSON.parse(fs.readFileSync(path.join(root,'art-source/church186/native/church-candidates.json')));
const provenance=JSON.parse(fs.readFileSync(path.join(__dirname,'provenance.json')));
const validation=JSON.parse(fs.readFileSync(path.join(__dirname,'native-validation.json')));
assert.equal(validation.passed,true);
for(const bundle of provenance.sourceBundles){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(bundle.path)).digest('hex'),bundle.sha256);}
for(const m of data.models){
  assert.equal(modelIDs.includes(m.id),true);
  if(m.group==='church'){
    const prior=sourceChurch.models.find(v=>v.id===m.id);
    for(const key of ['positions','normals','uv','indices','tangents','groups','bounds'])assert.deepEqual(m[key],prior[key],'Church array changed: '+m.id+'/'+key);
  }
  const n=m.positions.length/3;assert.equal(m.normals.length,n*3);assert.equal(m.uv.length,n*2);
  for(let i=0;i<n;i++){const v=m.normals.slice(i*3,i*3+3);assert(Math.abs(Math.hypot(...v)-1)<1e-5);}
  assert.equal(validation.models.find(v=>v.id===m.id).facesAgainstVertexNormals,0);
}
for(const tex of provenance.textures){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,tex.file))).digest('hex'),tex.sha256);}

async function scenario(options={}){
  const calls={fetch:0,images:0,base:0,crop:0,pixelCorrection:0,mirrorDraws:0};
  class Color{constructor(...v){this.value=v;}}
  class Vector2{constructor(x,y){this.x=x;this.y=y;}}
  class CanvasTexture{constructor(image){this.image=image;this.userData={};}}
  class Material{constructor(opts){Object.assign(this,opts);this.userData={};}}
  const church=new Material({});
  const ctx=vm.createContext({
    URLSearchParams,location:{search:options.search||''},MOBILE_BOOT177:!!options.mobile,
    MAP:{layout185:options.oldMap?null:{}},MAP_ART184:{isNew:()=>!options.legacy},
    CHURCH186:{mode:options.churchOff?'off':'all',ready:!options.churchOff,material:()=>church},
    document:{createElement:()=>({width:0,height:0,getContext:()=>({
      drawImage(...args){if(args.length===9){calls.crop++;const expectedScale=options.mobile?.5:1;assert.deepEqual(args.slice(1,5),[1424,384,160,160].map(v=>v*expectedScale));}if(args.length===5&&args[0].getContext)calls.mirrorDraws++;},
      getImageData(x,y,w,h){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=155;data[i+1]=144;data[i+2]=129;data[i+3]=255;}return {data};},
      putImageData(p){calls.pixelCorrection++;const before=155*.2126+144*.7152+129*.0722,after=p.data[0]*.2126+p.data[1]*.7152+p.data[2]*.0722;assert(Math.abs(before-after)<.6);assert(p.data[0]-p.data[2]<11);},
      save(){},translate(){},scale(){},restore(){}
    })})},
    renderer:{capabilities:{getMaxAnisotropy:()=>8}},
    loadMapArt15:async()=>{calls.base++;},
    fetch:async()=>{calls.fetch++;if(options.failFetch)return {ok:false,status:503};return {ok:true,json:async()=>data};},
    loadImage:async p=>{calls.images++;return {width:p==='__CITY187_UNREAL_D__'?2048:1024,height:p==='__CITY187_UNREAL_D__'?2048:1024};},
    THREE:{Color,Vector2,CanvasTexture,MeshStandardMaterial:Material,sRGBEncoding:3001,LinearEncoding:3000,RepeatWrapping:1000,
      LinearMipmapLinearFilter:1008,LinearFilter:1006,DoubleSide:2,
      ShaderChunk:{normal_fragment_maps:'vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;'} }
  });
  vm.runInContext(source+'\nglobalThis.api={state:CITY187,load:()=>loadMapArt15(),active:()=>cityActive187()};',ctx);
  const api=ctx.api;
  if(options.failFetch){await assert.rejects(api.load(),/503/);assert.equal(api.state.ready,false);assert.equal(api.state.promise,null);assert.equal(api.state.textures.size,0);return {case:'fetch-failure',calls};}
  await Promise.all([api.load(),api.load()]);
  const skipped=!!(options.oldMap||options.legacy||options.churchOff||options.search==='?city187=off');
  assert.equal(api.state.ready,!skipped);assert.equal(api.active(),!skipped);
  if(skipped){assert.equal(calls.fetch,0);assert.equal(calls.images,0);assert.equal(api.state.textures.size,0);return {case:options,calls};}
  assert.equal(calls.fetch,1);assert.equal(calls.images,7);assert.equal(api.state.models.size,16);
  for(const [key,t] of api.state.textures){
    const color=key.endsWith('D')||key.endsWith('E');assert.equal(t.encoding,color?3001:3000);
    assert.equal(t.flipY,true);assert.equal(t.wrapS,1000);assert.equal(t.wrapT,1000);
    assert.equal(t.userData.heroShared179,true);assert.equal(t.userData.artShared180,true);assert.equal(t.userData.cityShared187,true);
    assert(Math.max(t.image.width,t.image.height)<=(options.mobile?1024:2048));
  }
  assert.equal(api.state.material('church'),church);
  const lat=api.state.material('latelan'),unr=api.state.material('unreal');
  assert.equal(api.state.material('latelan'),lat);assert.equal(api.state.material('unreal'),unr);
  assert.equal(lat.normalMap,api.state.textures.get('latelanN'));assert.equal(unr.normalMap,undefined);
  assert.equal(lat.emissiveMap,api.state.textures.get('latelanE'));assert.equal(unr.emissiveMap,api.state.textures.get('unrealE'));
  for(const m of [lat,unr]){
    const shader={fragmentShader:'#include <common>\n#include <normal_fragment_maps>\n#include <metalnessmap_fragment>\n#include <roughnessmap_fragment>'};
    m.onBeforeCompile(shader);assert.equal(m.userData.city187.compiled,true);
    assert(shader.fragmentShader.includes('texture2D(metalnessMap,vUv).r'));assert(shader.fragmentShader.includes('1.0-cityMask187.a'));
    assert.equal(shader.fragmentShader.includes('cityBC5Normal187(texture2D(normalMap,vUv).rg)'),m===lat);
    assert.equal(m.userData.heroShared179,true);assert.equal(m.userData.artShared180,true);
  }
  const stone=api.state.material('stone'),stoneTexture=api.state.textures.get('structuralStone');
  assert.equal(api.state.material('stone'),stone);assert.equal(stone.map,stoneTexture);
  assert.equal(stone.normalMap,undefined);assert.equal(stone.emissiveMap,undefined);assert.equal(stone.metalness,0);assert.equal(stone.roughness,.94);
  assert.equal(stoneTexture.encoding,3001);assert.equal(stoneTexture.wrapS,1000);assert.equal(stoneTexture.wrapT,1000);
  assert.equal(stoneTexture.image.width,options.mobile?256:512);assert.equal(stoneTexture.image.height,options.mobile?256:512);
  assert.equal(stoneTexture.userData.heroShared179,true);assert.equal(stoneTexture.userData.artShared180,true);
  assert.equal(stoneTexture.userData.city187.source.sourceSHA256,provenance.textures.find(t=>t.name==='TX_Unrealshapes_D').sha256);
  assert.equal(calls.crop,1);assert.equal(calls.pixelCorrection,1);assert.equal(calls.mirrorDraws,4);
  assert.throws(()=>api.state.material('wrong'),/Unknown/);
  await api.load();assert.equal(calls.fetch,1);assert.equal(calls.images,7);
  return {case:options.mobile?'mobile':options.search||'desktop',calls,models:api.state.models.size,textures:api.state.textures.size,materials:api.state.materials.size};
}
(async()=>{
  const cases=[];
  for(const opts of [{},{mobile:true},{search:'?city187=sample'},{search:'?city187=off'},{churchOff:true},{oldMap:true},{legacy:true},{failFetch:true}])cases.push(await scenario(opts));
  console.log(JSON.stringify({passed:true,models:data.models.length,triangles:packed.triangles,textures:Object.keys(assetSpecs).length,
    originalSourceHashesVerified:true,churchMeshArraysUnmodified:true,cases},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
