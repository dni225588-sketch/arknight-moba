// CHURCH186_RESOURCES_BEGIN
// Original HE-1 church geometry and texture coordinates. Rendering adaptation
// decodes the original BC5 normals; map selection continues to own collision.
const CHURCH186={
  ready:false,promise:null,error:null,mode:(()=>{const v=new URLSearchParams(location.search).get('church186');return ['sample','all','off'].includes(v)?v:'all';})(),
  albedo:null,normal:null,mask:null,modelData:null,textures:new Map(),materials:new Map(),
  assets:{model:'__CHURCH_MODELS186__',albedo:'__CHURCH_ALBEDO186__',normal:'__CHURCH_NORMAL186__',mask:'__CHURCH_MASK186__'},
  source:'Arknights / Hortus de Escapismo / HE-1 / map_church'
};
CHURCH186.sampleOnly=CHURCH186.mode==='sample';
function churchTexture186(image,key,size,color){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  canvas.getContext('2d').drawImage(image,0,0,size,size);
  const texture=new THREE.CanvasTexture(canvas);texture.name='Church186 / '+key;
  texture.encoding=color?THREE.sRGBEncoding:THREE.LinearEncoding;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.flipY=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  texture.userData.heroShared179=true;texture.userData.artShared180=true;texture.userData.churchShared186=true;
  CHURCH186.textures.set(key,texture);return texture;
}
const churchLoadBase186=loadMapArt15;
loadMapArt15=async function(){
  await churchLoadBase186.apply(this,arguments);
  if(!MAP.layout185||!MAP_ART184.isNew()||CHURCH186.mode==='off'||CHURCH186.ready)return;
  if(!CHURCH186.promise)CHURCH186.promise=(async()=>{
    const [data,...images]=await Promise.all([
      fetch(CHURCH186.assets.model).then(r=>{if(!r.ok)throw Error('Native church geometry: '+r.status);return r.json();}),
      loadImage(CHURCH186.assets.albedo),loadImage(CHURCH186.assets.normal),loadImage(CHURCH186.assets.mask)
    ]);
    if(data.format!=='native-church-modules186'||!Array.isArray(data.models))throw Error('Native church model schema changed');
    for(const m of data.models){const n=m.positions.length/3;if(!Number.isInteger(n)||m.normals.length!==n*3||m.uv.length!==n*2||m.indices.length%3||!m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n))throw Error('Invalid native mesh '+m.id);}
    CHURCH186.modelData=data;
    CHURCH186.albedo=churchTexture186(images[0],'native albedo',MOBILE_BOOT177?1024:2048,true);
    CHURCH186.normal=churchTexture186(images[1],'native BC5 normal RG',MOBILE_BOOT177?512:1024,false);
    CHURCH186.mask=churchTexture186(images[2],'native metallic smoothness',MOBILE_BOOT177?512:1024,false);
    CHURCH186.ready=true;
  })().catch(e=>{CHURCH186.error=String(e?.message||e);CHURCH186.promise=null;throw e;});
  await CHURCH186.promise;
};
CHURCH186.material=function(){
  if(CHURCH186.materials.has('native'))return CHURCH186.materials.get('native');
  const m=new THREE.MeshStandardMaterial({map:CHURCH186.albedo,normalMap:CHURCH186.normal,
    metalnessMap:CHURCH186.mask,roughnessMap:CHURCH186.mask,metalness:1,roughness:1,
    color:new THREE.Color(.941176,.941176,.941176),normalScale:new THREE.Vector2(1,1),
    side:THREE.DoubleSide,alphaTest:.5});
  m.name='Church186 / original MT_Church adaptation';m.userData.heroShared179=true;m.userData.churchShared186=true;
  m.userData.church186={normalEncoding:'BC5-RG-positive-Z',metallicChannel:'R',smoothnessChannel:'A',originalUV:true};
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
vec3 churchBC5Normal186(vec2 rg){vec2 xy=rg*2.0-1.0;return vec3(xy,sqrt(max(0.00001,1.0-dot(xy,xy))));}`);
    const original=THREE.ShaderChunk.normal_fragment_maps;
    const decoded=original.replace(/texture2D\(\s*normalMap\s*,\s*vUv\s*\)\.xyz\s*\*\s*2\.0\s*-\s*1\.0/g,'churchBC5Normal186(texture2D(normalMap,vUv).rg)');
    if(decoded===original)throw Error('Church186 normal-map shader contract changed');
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',decoded)
      .replace('#include <metalnessmap_fragment>',`float metalnessFactor=metalness;
#ifdef USE_METALNESSMAP
metalnessFactor*=texture2D(metalnessMap,vUv).r;
#endif`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
#ifdef USE_ROUGHNESSMAP
vec4 churchMask186=texture2D(roughnessMap,vUv);
roughnessFactor*=clamp(1.0-churchMask186.a,mix(.64,.24,churchMask186.r),1.0);
#endif`);
    m.userData.church186.compiled=true;
  };
  m.customProgramCacheKey=()=> 'church186-native-BC5RG-metalR-smoothA-v1';
  CHURCH186.materials.set('native',m);return m;
};
// CHURCH186_RESOURCES_END
