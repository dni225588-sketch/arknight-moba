'use strict';
const assert=require('node:assert/strict');

// PERF-222-01. Spine's batcher calls WebGL for each vertex attribute in
// both Mesh.bind and Mesh.unbind. Locations are fixed for a linked program.
// This Spine build creates a new WebGLProgram on compile/restore.
function installSpineLocations222(output) {
  if (MOBILE_BOOT177 || !output?.batcher || typeof output.enableRenderer!=='function') return;
  const original=output.enableRenderer;
  const local=()=>local23 && !LAN.token && !window.__REPLAY165?.active;
  const installed=new WeakSet();
  function install(shader) {
    if (!shader || installed.has(shader) || !Object.isExtensible(shader) ||
        typeof shader.getAttributeLocation!=='function' || typeof shader.getUniformLocation!=='function' ||
        Object.getOwnPropertyDescriptor(shader,'getAttributeLocation')?.configurable===false ||
        Object.getOwnPropertyDescriptor(shader,'getUniformLocation')?.configurable===false) return;
    const attributes=new Map(),uniforms=new Map();
    let program,context;
    function cached(get,locations) {
      return function(name) {
        if (this!==shader || !local() || typeof name!=='string') return get.apply(this,arguments);
        const gl=shader.context?.gl,linked=shader.program;
        if (!linked || !gl || gl.isContextLost()) {
          program=context=null;
          attributes.clear();uniforms.clear();
          return get.apply(this,arguments);
        }
        if (linked!==program || gl!==context) {
          program=linked;context=gl;
          attributes.clear();uniforms.clear();
        }
        const hit=locations.get(name);
        if (hit!==undefined) return hit;
        const value=get.apply(this,arguments);
        if (locations===attributes ? Number.isInteger(value) && value>=0 : value!=null)
          locations.set(name,value);
        return value;
      };
    }
    Object.defineProperties(shader,{
      getAttributeLocation:{value:cached(shader.getAttributeLocation,attributes),writable:true,configurable:true},
      getUniformLocation:{value:cached(shader.getUniformLocation,uniforms),writable:true,configurable:true}
    });
    installed.add(shader);
  }
  // White chess pieces can swap the batcher's shader. Inspect this renderer
  // alone, leaving the Spine prototype and separate BP renderer untouched.
  output.enableRenderer=function(next) {
    if (this===output && next===output.batcher && local()) install(output.batcherShader);
    return original.apply(this,arguments);
  };
}

const anchor='const wangBodyDrawBase171=fxRenderer.drawSkeleton;';
const marker='/* PERF-222 SPINE LOCATIONS */';
const block=marker+'\n('+installSpineLocations222.toString()+')(fxRenderer);\n';
function once(text,from,to) {
  const at=text.indexOf(from);
  assert(at>=0 && at===text.lastIndexOf(from),'PERF-222 Spine anchor missing or ambiguous');
  return text.slice(0,at)+to+text.slice(at+from.length);
}
function strip(text) {
  if (!text.includes(marker)) return text;
  assert.equal(text.indexOf(marker),text.lastIndexOf(marker),'Duplicated PERF-222 Spine patch');
  return once(text,block+anchor,anchor);
}
function apply(text) {
  return once(strip(text),anchor,block+anchor);
}
module.exports={apply,strip};
