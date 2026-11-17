'use strict';
// Diagnostic-only image shader. The supplied image is a generated reference,
// never an original source texture. Only one clipped roof gets continuous UVs.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// JUNGLE188_BEGIN',END='// JUNGLE188_END',MARK='/* ORIGINAL_AI_STONE_PROBE202 */';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Unique '+label+' required');return s.replace(a,b);}
function patchRuntime(source,dataUri){
 assert(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUri),'Expected an in-memory generated PNG');
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0);let block=source.slice(a,b);assert(!block.includes(MARK));
 const cache="  material.customProgramCacheKey = () => cacheKey + '/white-jungle-coping188-v1';";
 const material=`  ${MARK}
  if(new URLSearchParams(location.search).get('jungleSample')==='1'){
    const w=(MAP.walls23||[]).find(w=>w.id==='sr-wall-036');
    if(w){
      const xs=w.points.map(p=>p.x),zs=w.points.map(p=>p.z), x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),span=Math.max(x1-x0,z1-z0);
      const tex=new THREE.Texture(),ready={value:0}, image=new Image();
      tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;
      tex.userData.heroShared179=tex.userData.artShared180=tex.userData.cityShared187=true;tex.name='Generated limestone visual sample (not original level asset)';
      image.onload=()=>{const cap=MOBILE_BOOT177?1024:2048,scale=Math.min(1,cap/Math.max(image.width,image.height));if(scale<1){const c=document.createElement('canvas');c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);c.getContext('2d').drawImage(image,0,0,c.width,c.height);tex.image=c;}else tex.image=image;tex.needsUpdate=true;ready.value=1;};
      image.src=${JSON.stringify(dataUri)};
      CITY187.textures.set('generated-sample-stone202',tex);
      const oldCompile=material.onBeforeCompile;
      material.onBeforeCompile=function(shader){
        oldCompile.call(this,shader);shader.uniforms.sampleStone202={value:tex};shader.uniforms.sampleStoneReady202=ready;
        const vertexCommon='#include <common>',vertexBegin='#include <begin_vertex>',fragmentCommon='#include <common>',color='#include <color_fragment>';
        if(!shader.vertexShader.includes(vertexCommon)||!shader.vertexShader.includes(vertexBegin)||!shader.fragmentShader.includes(fragmentCommon)||!shader.fragmentShader.includes(color))throw Error('Stone sample: shader anchors changed');
        shader.vertexShader=shader.vertexShader.replace(vertexCommon,vertexCommon+'\\nattribute float sampleStoneMask202; varying float vSampleStoneMask202; varying vec2 vSampleStoneUV202;');
        shader.vertexShader=shader.vertexShader.replace(vertexBegin,vertexBegin+'\\nvSampleStoneMask202=sampleStoneMask202; vSampleStoneUV202=(position.xz-vec2('+((x0+x1)/2).toFixed(8)+','+((z0+z1)/2).toFixed(8)+'))/'+span.toFixed(8)+'+vec2(.5);');
        shader.fragmentShader=shader.fragmentShader.replace(fragmentCommon,fragmentCommon+'\\nuniform sampler2D sampleStone202; uniform float sampleStoneReady202; varying float vSampleStoneMask202; varying vec2 vSampleStoneUV202;');
        shader.fragmentShader=shader.fragmentShader.replace(color,color+'\\nvec3 generatedStone202=pow(texture2D(sampleStone202,clamp(vSampleStoneUV202,vec2(0.0),vec2(1.0))).rgb,vec3(2.2)); float generatedLum202=dot(generatedStone202,vec3(.2126,.7152,.0722)); generatedStone202=.55*mix(generatedStone202,vec3(generatedLum202)*vec3(.98,1.0,1.02),.45); diffuseColor.rgb=mix(diffuseColor.rgb,generatedStone202,vSampleStoneMask202*sampleStoneReady202);');
      };
      material.userData.generatedStoneSample202={texture:tex,ready,source:'generated',maxMobile:1024,oneImagePerIsland:true};
    }
  }
`;
 block=once(block,cache,material+cache.replace("'/white-jungle-coping188-v1'","'/white-jungle-coping188-v1-ai-stone-probe202'"),'material hook');
 const geom="  g.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(batch.c, 3)); g.setIndex(batch.index);";
 const add=geom+`
  const mask202=new Float32Array(batch.p.length/3);let tileCount202=0;
  if(new URLSearchParams(location.search).get('jungleSample')==='1')for(const t of report.nativeTiles)if(t.wallId==='sr-wall-036'){mask202.fill(1,t.vertexStart,t.vertexStart+t.vertexCount);tileCount202++;}
  g.setAttribute('sampleStoneMask202',new THREE.Float32BufferAttribute(mask202,1));
  report.generatedStoneSample202={tiles:tileCount202,source:'generated',repeat:false,extraTextures:tileCount202?1:0,extraDrawCalls:0};`;
 block=once(block,geom,add,'geometry mask');
 const output=source.slice(0,a)+block+source.slice(b);new vm.Script(output);return output;
}
module.exports={patchRuntime,BEGIN,END,MARK};
