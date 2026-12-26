'use strict';
const assert=require('node:assert/strict');
const guard=require('./guard.cjs');

// Sample straight into the output buffer. Match nKeys10's endpoint handling,
// including duplicate keys, and round only at the original Float32 write.
function tint219(keys,t,src,scale,out,offset,channels,fallback) {
  let a,b,v=0;
  if (keys?.length) {
    a=keys[0];
    if (!(t<=a[0])) {
      for(let j=1;j<keys.length;j++) {
        const point=keys[j];
        if(t<=point[0]) {
          b=point;
          v=(t-a[0])/(b[0]-a[0]||1);
          break;
        }
        a=point;
      }
    }
  }
  if (channels===1) {
    const alpha=b ? a[1]+(b[1]-a[1])*v : a ? a[1] : Math.min(1,(1-t)*6);
    out[offset+3]=src[3]*(scale[3]??1)*alpha*fallback;
    return;
  }
  for(let j=0;j<3;j++){
    const value=b ? a[j+1]+(b[j+1]-a[j+1])*v : a ? a[j+1] : 1;
    out[offset+j]=Math.min(2.5,src[j]*scale[j]*value);
  }
}

// Three r150 otherwise issues separate back and front draws for each
// transparent plane. Restrict this to a planar quad with no facing-dependent
// shading and one common winding for all instances in an orthographic view.
function plane219(mesh) {
  const m=mesh.material;
  if (!mesh.isInstancedMesh || !m?.isShaderMaterial || m.forceSinglePass ||
      m.side!==THREE.DoubleSide || !m.transparent || !camera.isOrthographicCamera ||
      NATIVE_CACHE173.geometryMeta.get(mesh.geometry)?.base!==nPlane10 ||
      m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile) return false;
  let cached=shaders219.get(m);
  if (!cached || cached.vertex!==m.vertexShader || cached.fragment!==m.fragmentShader) {
    const vertex=m.vertexShader,fragment=m.fragmentShader;
    const valid=!/gl_FrontFacing|DOUBLE_SIDED|FLIP_SIDED|gl_FragDepth/.test(vertex+fragment) &&
      (vertex.match(/gl_Position/g)||[]).length===1 &&
      /gl_Position=projectionMatrix\*modelViewMatrix\*instanceMatrix\*vec4\(position,1\.0?\);/.test(vertex);
    cached={vertex,fragment,valid};
    shaders219.set(m,cached);
  }
  if(!cached.valid) return false;
  const a=mesh.instanceMatrix.array;
  for(let i=0;i<mesh.count*16;i+=16) {
    if(a[i+2]!==0 || a[i+6]!==0 || !(a[i]*a[i+5]-a[i+1]*a[i+4]>0)) return false;
  }
  return true;
}

function render219() {
  if (MOBILE_BOOT177 || !local23 || LAN.token || window.__REPLAY165?.active || busy219) {
    const result=bloomBase.apply(this,arguments);
    renderForeground();
    return result;
  }
  busy219=true;
  try {
    // Late: after all native writers, including EW trail and shield updates.
    // Early: before WebGL traverses, uploads, sorts and binds empty systems.
    for(const sys of NATIVE10.systems) {
      const mesh=sys.mesh;
      if(!mesh?.isInstancedMesh || !mesh.visible || mesh.children.length) continue;
      if(mesh.count===0) {
        if(mesh.onBeforeRender===THREE.Object3D.prototype.onBeforeRender) {
          hidden219.push(mesh);
          mesh.visible=false;
        }
      } else if(plane219(mesh)) {
        single219.push(mesh.material);
        mesh.material.forceSinglePass=true;
      }
    }
    const result=bloomBase.apply(this,arguments);
    renderForeground(true);
    return result;
  } finally {
    for(const m of single219) m.forceSinglePass=false;
    for(const mesh of hidden219) mesh.visible=true;
    single219.length=hidden219.length=0;
    busy219=false;
  }
}

const marker='/* PERF-219 PARTICLE PASS */';
const mods=[
  ['function nKeys10(keys,t,fallback){',marker+'\nconst shaders219=new WeakMap();\n'+plane219.toString()+'\n'+tint219.toString()+'\nfunction nKeys10(keys,t,fallback){'],
  ['const grad=r.enabled.color?r.color?.grad:null,col=nKeys10(grad?.c,t,[1,1,1]),al=nKeys10(grad?.a,t,[Math.min(1,(1-t)*6)])[0];for(let j=0;j<3;j++)colors[count*4+j]=Math.min(2.5,a.color[j]*s.color[j]*col[j]);colors[count*4+3]=a.color[3]*(s.color[3]??1)*al*(r.mflt?._Opacity??1);',
   'const grad=r.enabled.color?r.color?.grad:null;tint219(grad?.c,t,a.color,s.color,colors,count*4,3,1);tint219(grad?.a,t,a.color,s.color,colors,count*4,1,r.mflt?._Opacity??1);'],
  ['function renderForeground(){\n const live=[...foreground.entries.keys()].some(mesh=>mesh.parent&&mesh.visible&&mesh.geometry?.attributes.position?.count>0&&(!mesh.geometry.index||mesh.geometry.index.count>0)&&mesh.geometry.drawRange.count!==0&&(!mesh.isInstancedMesh||mesh.count>0));',
   'const viewport219=new THREE.Vector2(),outputSize219=new THREE.Vector2();\nfunction renderForeground(reuse219=false){\n let live=false;for(const mesh of foreground.entries.keys()){if(mesh.parent&&mesh.visible&&mesh.geometry?.attributes.position?.count>0&&(!mesh.geometry.index||mesh.geometry.index.count>0)&&mesh.geometry.drawRange.count!==0&&(!mesh.isInstancedMesh||mesh.count>0)){live=true;break;}}'],
  ['const output=ensureForeground(),rect=renderer.domElement.getBoundingClientRect(),ratio=renderer.getPixelRatio(),size=output.getSize(new THREE.Vector2());',
   'const output=ensureForeground(),rect=reuse219?renderer.getSize(viewport219):renderer.domElement.getBoundingClientRect(),ratio=renderer.getPixelRatio(),size=output.getSize(outputSize219);'],
  ['const layer=camera.layers.mask,background=scene.background;try{camera.layers.set(foregroundLayer);scene.background=null;output.render(scene,camera);}finally{camera.layers.mask=layer;scene.background=background;}',
   'const layer=camera.layers.mask,background=scene.background,auto219=scene.matrixWorldAutoUpdate;try{camera.layers.set(foregroundLayer);scene.background=null;if(reuse219)scene.matrixWorldAutoUpdate=false;output.render(scene,camera);}finally{scene.matrixWorldAutoUpdate=auto219;camera.layers.mask=layer;scene.background=background;}'],
  ['const bloomBase=bloomRender;bloomRender=function(){const result=bloomBase.apply(this,arguments);renderForeground();return result;};',
   'const bloomBase=bloomRender,hidden219=[],single219=[];let busy219=false;\n'+render219.toString()+'\nbloomRender=render219;'],
  // Warm the exact same side mode as combat, and restore before yielding.
  ['const contexts=[];if(oldMask&1)contexts.push', 'if(!mapOwned214&&plane219(mesh))singleWarm219=mesh.material;\n    const contexts=[];if(oldMask&1)contexts.push'],
  ['mesh.material];let firstMatrix;', 'mesh.material];let firstMatrix,singleWarm219;'],
  ["if(tag==='main')performanceRender167.call(output,scene,camera);else output.render(scene,camera);",
   "const renderWarm219=()=>{if(tag==='main')performanceRender167.call(output,scene,camera);else output.render(scene,camera);};renderWarm219();if(singleWarm219){singleWarm219.forceSinglePass=true;singleWarm219.needsUpdate=true;try{renderWarm219();}finally{singleWarm219.forceSinglePass=false;}}"],
  ['}finally{if(firstMatrix){mesh.instanceMatrix.array.set(firstMatrix,0);','}finally{if(singleWarm219)singleWarm219.forceSinglePass=false;if(firstMatrix){mesh.instanceMatrix.array.set(firstMatrix,0);']
];
function once(s,from,to) {
  const at=s.indexOf(from);
  assert(at>=0 && at===s.lastIndexOf(from),'PERF-219 anchor: '+JSON.stringify(from.slice(0,78)));
  return s.slice(0,at)+to+s.slice(at+from.length);
}
function strip(s) {
  if(s.includes(marker)) for(const [from,to] of mods.slice().reverse()) s=once(s,to,from);
  return guard.strip(s);
}
function apply(s) {
  s=guard.apply(strip(s));
  for(const [from,to] of mods) s=once(s,from,to);
  return s;
}
module.exports={apply,strip,inputs:['art-source/fx219/patch.cjs','art-source/fx219/guard.cjs']};
