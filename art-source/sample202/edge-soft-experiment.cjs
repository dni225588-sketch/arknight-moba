'use strict';
// One-wall cosmetic diagnostic: exact footing geometry/collision unchanged.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// CHURCH186_WALLS_BEGIN',END='// CHURCH186_WALLS_END',MARK='/* EDGE_SOFT_EXPERIMENT */';
function replace(s,a,b,label){assert.equal(s.split(a).length,2,'Unexpected '+label);return s.replace(a,b);}
function patchRuntime(source){
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0);let block=source.slice(a,b);if(block.includes(MARK))return source;
 block=replace(block,BEGIN,BEGIN+'\n'+MARK,'marker');
 block=replace(block,'const native = { p: [], n: [], uv: [], tangent: [], index: [] }, footing = { p: [], n: [], uv: [], index: [] };','const native = { p: [], n: [], uv: [], tangent: [], index: [] }, footing = { p: [], n: [], uv: [], index: [], edgeTone199: [] };\n  let edgePolygon199 = null;','batch');
 block=replace(block,'    batch.uv.push(...ua, ...ub, ...uc); batch.index.push(start, start + 1, start + 2);',`    batch.uv.push(...ua, ...ub, ...uc); batch.index.push(start, start + 1, start + 2);
    if(batch===footing)for(const p of [a,b,c]){
      const d=edgePolygon199&&p[1]<=.311?Math.min(...edgePolygon199.map((q,i)=>Arena160.segment({x:p[0],z:p[2]},q,edgePolygon199[(i+1)%edgePolygon199.length]))):Infinity;
      batch.edgeTone199.push(Number.isFinite(d)?Math.max(0,Math.min(1,d/.75)):1);
    }`,'attribute');
 block=replace(block,'    if (ps.length < 3 || forestArea185(ps) < .1) continue;','    if (ps.length < 3 || forestArea185(ps) < .1) continue;\n    edgePolygon199=w.id === "sr-wall-035" ? ps : null;','wall selection');
 block=replace(block,"  const material = CHURCH186.material();",`  const material = CHURCH186.material();
  const edgeMaterial199=material.clone();
  edgeMaterial199.userData={...material.userData,heroShared179:false,churchShared186:false};
  edgeMaterial199.onBeforeCompile=function(shader){
    material.onBeforeCompile(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\\nattribute float edgeTone199; varying float vEdgeTone199;').replace('#include <begin_vertex>','#include <begin_vertex>\\nvEdgeTone199=edgeTone199;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\\nvarying float vEdgeTone199;').replace('#include <map_fragment>','#include <map_fragment>\\ndiffuseColor.rgb=mix(vec3(.29,.36,.40),diffuseColor.rgb,mix(.3,1.0,vEdgeTone199));');
  };
  edgeMaterial199.customProgramCacheKey=()=>material.customProgramCacheKey()+'/edge-soft-experiment';`,'material');
 block=replace(block,"    g.setIndex(batch.index); g.computeBoundingBox(); g.computeBoundingSphere();","    if(role==='foundation')g.setAttribute('edgeTone199',new THREE.Float32BufferAttribute(batch.edgeTone199,1));\n    g.setIndex(batch.index); g.computeBoundingBox(); g.computeBoundingSphere();",'bind attribute');
 block=replace(block,'const object = new THREE.Mesh(g, material); object.name',"const object = new THREE.Mesh(g, role==='foundation'?edgeMaterial199:material); object.name",'material selection');
 const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;
}
module.exports={patchRuntime,BEGIN,END,MARK};
