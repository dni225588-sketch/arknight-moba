// CITY187_RESOURCES_BEGIN
// Original GA-1 / MT-10 geometry and texture coordinates; static render assets.
// City art does not alter collision, visibility, navigation or building state.
const CITY187={
  ready:false,promise:null,error:null,
  requestedMode:(()=>{const v=new URLSearchParams(location.search).get('city187');return ['all','sample','off'].includes(v)?v:'all';})(),
  models:new Map(),textures:new Map(),materials:new Map(),modelData:null,
  assets:{model:'__CITY187_MODELS__',
    latelanD:'__CITY187_LATELAN_D__',latelanN:'__CITY187_LATELAN_N__',latelanM:'__CITY187_LATELAN_M__',latelanE:'__CITY187_LATELAN_E__',
    unrealD:'__CITY187_UNREAL_D__',unrealM:'__CITY187_UNREAL_M__',unrealE:'__CITY187_UNREAL_E__'},
  source:'Arknights / Guiding Ahead GA-1 / The Masses Travels MT-10 / native church186 reuse'
};
// The original church debug switch remains a complete fallback to the 185 art.
CITY187.mode=CHURCH186.mode==='off'?'off':CITY187.requestedMode;
// Select once at map construction. The shipped map uses the corrected native
// material; an explicit off keeps the 187 material for real-camera comparison.
function cityMode188(){const value=new URLSearchParams(location.search).get('city188');return ['off','sample','all'].includes(value)?value:'all';}
function cityActive187(){return !!(MAP.layout185&&MAP_ART184.isNew()&&CITY187.ready&&CITY187.mode!=='off');}
function cityTexture187(image,key,color,maxSize){
  // Keep readable stone albedo on phones while normal/mask/emission maps use
  // the same reduced budget as church186. Original source files stay intact.
  const limit=MOBILE_BOOT177?Math.min(key.endsWith('D')?1024:512,maxSize):Math.min(2048,maxSize);
  const ratio=Math.min(1,limit/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  const t=new THREE.CanvasTexture(canvas);t.name='City187 / '+key;
  t.encoding=color?THREE.sRGBEncoding:THREE.LinearEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  t.userData.heroShared179=true;t.userData.artShared180=true;t.userData.cityShared187=true;
  CITY187.textures.set(key,t);return t;
}
// A visually checked, undecorated stone field from the original MT-10 atlas.
// Pixel coordinates refer to the untouched 2048-square source, not a phone LOD.
const CITY_STONE_SWATCH187={sourceTexture:'TX_Unrealshapes_D',sourceMaterial:'MT_Unrealshapes',sourceSize:[2048,2048],
  sourceSHA256:'c813e0c4d32f8849dc097fc2d2dd21b9083161d4ab42215f305374ec5b1052d5',
  cropPixels:[1424,384,160,160],neutralize:.65,luminanceWeights:[.2126,.7152,.0722],
  seamMethod:'four mirrored quadrants; opposing borders match',noBrightnessGain:true};
function cityStructuralStone187(){
  if(CITY187.textures.has('structuralStone'))return CITY187.textures.get('structuralStone');
  const image=CITY187.textures.get('unrealD')?.image;
  if(!image)throw Error('City187 structural stone requires the native MT-10 atlas');
  const size=MOBILE_BOOT177?256:512,half=size/2,recipe=CITY_STONE_SWATCH187;
  const crop=document.createElement('canvas');crop.width=crop.height=half;
  const cropContext=crop.getContext('2d'),p=recipe.cropPixels,sx=image.width/recipe.sourceSize[0],sy=image.height/recipe.sourceSize[1];
  cropContext.drawImage(image,p[0]*sx,p[1]*sy,p[2]*sx,p[3]*sy,0,0,half,half);
  // Keep each pixel's luminance; only remove most of the original warm cast.
  // This runs once at creation. No source image or mesh UV is modified.
  const pixels=cropContext.getImageData(0,0,half,half),d=pixels.data,a=recipe.neutralize;
  for(let i=0;i<d.length;i+=4){const l=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722;d[i]=Math.round(d[i]*(1-a)+l*a);d[i+1]=Math.round(d[i+1]*(1-a)+l*a);d[i+2]=Math.round(d[i+2]*(1-a)+l*a);}
  cropContext.putImageData(pixels,0,0);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
  for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    ctx.save();ctx.translate(x?size:0,y?size:0);ctx.scale(x?-1:1,y?-1:1);ctx.drawImage(crop,0,0,half,half);ctx.restore();
  }
  const t=new THREE.CanvasTexture(canvas);t.name='City187 / original MT-10 structural stone swatch';
  t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  t.userData.heroShared179=true;t.userData.artShared180=true;t.userData.cityShared187=true;
  t.userData.city187={role:'structuralStone',generatedOnce:true,source:recipe,outputSize:size,worldUVRepeat:true,noPerFrameWork:true};
  CITY187.textures.set('structuralStone',t);return t;
}
const cityLoadBase187=loadMapArt15;
loadMapArt15=async function(){
  await cityLoadBase187.apply(this,arguments);
  if(!MAP.layout185||!MAP_ART184.isNew()||CITY187.mode==='off'||CITY187.ready)return;
  if(!CITY187.promise)CITY187.promise=(async()=>{
    const keys=['latelanD','latelanN','latelanM','latelanE','unrealD','unrealM','unrealE'];
    const [data,...images]=await Promise.all([
      fetch(CITY187.assets.model).then(r=>{if(!r.ok)throw Error('Native city geometry: '+r.status);return r.json();}),
      ...keys.map(key=>loadImage(CITY187.assets[key]))
    ]);
    if(data.format!=='native-city-modules187'||!Array.isArray(data.models)||!data.materials)throw Error('Native city model schema changed');
    const ids=new Set();
    for(const model of data.models){
      const n=model.positions.length/3;
      if(ids.has(model.id)||!['church','latelan','unreal'].includes(model.group)||!Number.isInteger(n)||model.normals.length!==n*3||model.uv.length!==n*2||model.indices.length%3||!model.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n))throw Error('Invalid native city model '+model.id);
      ids.add(model.id);
    }
    if(!CHURCH186.ready)throw Error('City187 requires the native church material to be ready');
    CITY187.modelData=data;
    for(const model of data.models)CITY187.models.set(model.id,model);
    keys.forEach((key,i)=>cityTexture187(images[i],key,key.endsWith('D')||key.endsWith('E'),key==='unrealD'?2048:1024));
    CITY187.ready=true;
  })().catch(e=>{CITY187.error=String(e?.message||e);CITY187.promise=null;throw e;});
  await CITY187.promise;
};
CITY187.material=function(group){
  if(CITY187.materials.has(group))return CITY187.materials.get(group);
  if(!CITY187.ready)throw Error('City187 material requested before assets ready');
  if(group==='church'){
    const material=CHURCH186.material();
    // Shared church material must remain alive across both jungle and city roots.
    material.userData.artShared180=true;material.userData.cityShared187=true;
    CITY187.materials.set(group,material);return material;
  }
  if(group==='stone'){
    const material=new THREE.MeshStandardMaterial({map:cityStructuralStone187(),color:new THREE.Color(1,1,1),
      roughness:.94,metalness:0,side:THREE.DoubleSide,vertexColors:true});
    material.name='City187 / quiet original stone for closed structural volumes';
    material.userData.heroShared179=true;material.userData.artShared180=true;material.userData.cityShared187=true;
    material.userData.city187={group:'stone',originalUV:false,structuralStone:true,swatch:CITY_STONE_SWATCH187,
      normalEncoding:'none',emissionEnabled:false,noPerFrameWork:true,worldUVRepeat:true};
    material.onBeforeCompile=()=>{material.userData.city187.compiled=true;};
    CITY187.materials.set(group,material);return material;
  }
  if(group!=='latelan'&&group!=='unreal')throw Error('Unknown City187 material group '+group);
  const source=CITY187.modelData.materials[group],color=source.colors?source.colors._Color:null;
  const opts={map:CITY187.textures.get(group+'D'),metalnessMap:CITY187.textures.get(group+'M'),
    roughnessMap:CITY187.textures.get(group+'M'),metalness:1,roughness:1,
    color:color?new THREE.Color(color[0],color[1],color[2]):new THREE.Color(1,1,1),side:THREE.DoubleSide};
  if(source.normalEnabled){opts.normalMap=CITY187.textures.get(group+'N');opts.normalScale=new THREE.Vector2(source.floats._BumpScale||1,source.floats._BumpScale||1);}
  if(source.emissionEnabled){opts.emissiveMap=CITY187.textures.get(group+'E');const c=source.colors._EmissionColor||[1,1,1,1];opts.emissive=new THREE.Color(c[0],c[1],c[2]);opts.emissiveIntensity=1;}
  if(source.keywords.includes('_ALPHATEST_ON'))opts.alphaTest=source.floats._Cutoff??.5;
  const m=new THREE.MeshStandardMaterial(opts);m.name='City187 / original '+source.name;
  m.userData.heroShared179=true;m.userData.artShared180=true;m.userData.cityShared187=true;
  m.userData.city187={group,originalUV:true,normalEncoding:source.normalEncoding,metallicChannel:'R',smoothnessChannel:'A',
    originalMaterial:source.name,emissionEnabled:source.emissionEnabled,dissolveEnabled:false,noPerFrameWork:true};
  m.onBeforeCompile=s=>{
    if(source.normalEnabled){
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
vec3 cityBC5Normal187(vec2 rg){vec2 xy=rg*2.0-1.0;return vec3(xy,sqrt(max(0.00001,1.0-dot(xy,xy))));}`);
      const chunk=THREE.ShaderChunk.normal_fragment_maps;
      const decoded=chunk.replace(/texture2D\(\s*normalMap\s*,\s*vUv\s*\)\.xyz\s*\*\s*2\.0\s*-\s*1\.0/g,'cityBC5Normal187(texture2D(normalMap,vUv).rg)');
      if(decoded===chunk)throw Error('City187 BC5 normal-map shader contract changed');
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',decoded);
    }
    s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`float metalnessFactor=metalness;
#ifdef USE_METALNESSMAP
metalnessFactor*=texture2D(metalnessMap,vUv).r;
#endif`).replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
#ifdef USE_ROUGHNESSMAP
vec4 cityMask187=texture2D(roughnessMap,vUv);
roughnessFactor*=clamp(1.0-cityMask187.a,mix(.64,.24,cityMask187.r),1.0);
#endif`);
    m.userData.city187.compiled=true;
  };
  m.customProgramCacheKey=()=> 'city187-native-'+group+'-'+source.normalEncoding+'-metalR-smoothA-v1';
  CITY187.materials.set(group,m);return m;
};
// CITY187_RESOURCES_END
