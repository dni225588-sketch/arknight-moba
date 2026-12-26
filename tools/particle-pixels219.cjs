'use strict';
// Reuse the same fight and strict assertions. Only redirect the two render passes
// to fixed transparent RGBA8 targets, and remove non-particle drawables by layer.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const parent=path.join(__dirname,'pixel-fx219.cjs');
function checkPixels219(makeRenderer) {
  const report=window.__diff219={active:false,samples:[]};
  const compare=(a,b)=>{
    let nonzero=0,changed=0,maxDelta=0;
    for(let i=0;i<a.length;i+=4){
      if(a[i]|a[i+1]|a[i+2]|a[i+3])nonzero++;
      if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]){
        changed++;
        for(let j=i;j<i+4;j++)maxDelta=Math.max(maxDelta,Math.abs(a[j]-b[j]));
      }
    }
    return {nonzero,changed,maxDelta};
  };
  let last=-1;
  bloomRender=function(){
    const value=render219.apply(this,arguments), t=NATIVE10.clock;
    if(!report.active || report.samples.length>=5 || NATIVE10.systems.length<30 ||
       !foreground.renderer || t-last<.47) return value;
    last=t;
    const before=NATIVE10.systems.map(s=>[s.mesh,s.mesh.visible,s.mesh.material.forceSinglePass]);
    const eligible=before.filter(([m])=>m.visible && m.count>0 && plane219(m)).length;
    const systems=new Set(before.map(r=>r[0])),layers=[];
    const mask=camera.layers.mask,sky=scene.background;
    const targets=new Map();
    const draw=(r,layer)=>{
      const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      let rt=targets.get(r);
      if(!rt) {rt=new THREE.WebGLRenderTarget(w,h); targets.set(r,rt);}
      const prev=r.getRenderTarget(),c=r.getClearColor(new THREE.Color()),alpha=r.getClearAlpha();
      const a=new Uint8Array(w*h*4);
      try {
        camera.layers.set(layer);
        r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();
        const base=r.info.autoReset?0:r.info.render.calls;
        if(r===renderer)performanceRender167.call(r,scene,camera);
        else r.render(scene,camera);
        const calls=r.info.render.calls-base;
        r.readRenderTargetPixels(rt,0,0,w,h,a);
        if(gl.getError()!==gl.NO_ERROR || gl.isContextLost())throw Error('particle readback');
        return {w,h,calls,a};
      } finally {r.setRenderTarget(prev);r.setClearColor(c,alpha);}
    };
    let a,b,refA,refB,na,nb;
    try {
      scene.traverse(o=>{if(!systems.has(o)&&!o.isLight){layers.push([o,o.layers.mask]);o.layers.mask=0;}});
      scene.background=null;
      a=draw(renderer,0);b=draw(foreground.renderer,foregroundLayer);
      refA=draw(renderer,0);refB=draw(foreground.renderer,foregroundLayer);
      const test=makeRenderer(()=>{na=draw(renderer,0);},()=>{nb=draw(foreground.renderer,foregroundLayer);});
      test();
    } finally {
      for(const [o,l] of layers)o.layers.mask=l;
      camera.layers.mask=mask;scene.background=sky;
      for(const rt of targets.values())rt.dispose();
    }
    const restored=before.every(([m,v,f])=>m.visible===v && m.material.forceSinglePass===f);
    const stats=(old,n)=>({w:old.w,h:old.h,oldCalls:old.calls,newCalls:n.calls,...compare(old.a,n.a)});
    report.samples.push({t,systems:before.length,eligible,restored,
      legacyCalls:a.calls+b.calls,optimizedCalls:na.calls+nb.calls,
      reference:{main:stats(a,refA),foreground:stats(b,refB)},main:stats(a,na),foreground:stats(b,nb)});
    return value;
  };
}
let src=fs.readFileSync(parent,'utf8');
assert.equal(src.split('function checkPixels219()').length,2);
src=src.slice(0,src.indexOf('function checkPixels219()'))+checkPixels219.toString()+'\n'+src.slice(src.indexOf('let js=fs.readFileSync(main'));
const from="observed=code.replace(point,()=>point+";
const to="fn=code.slice(code.indexOf('function render219()'),code.indexOf(point)).trim(),observed=code.replace(point,()=>point+";
assert(src.includes(from)&&src.includes("+')();"));
src=src.replace(from,to).replace("+')();", "+')((bloomBase,renderForeground)=>('+fn+'));");
src=src.replace('report.diagnosticOnly=true;', 'report.particlesOnly=true;report.diagnosticOnly=true;report.parentSHA256=sha(fs.readFileSync(path.join(__dirname,"pixel-fx219.cjs")));');
src=src.replace('assert(r.restored','assert(!r.reference.main.changed&&!r.reference.foreground.changed);assert(r.restored');
const child=new Module(__filename,module);
child.filename=__filename;child.paths=module.paths;child._compile(src,__filename);

