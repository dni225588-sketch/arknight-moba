'use strict';
// Isolated diagnostic pass. Do not feed readback samples into the timing benchmark.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const main=path.join(__dirname,'bench-map217.cjs');
function checkPixels219() {
  const report = window.__diff219={active:false, samples:[]};
  const read=r=>{
    if(!r)return null;
    const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
    if(gl.getError()!==gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL readback failed');
    return {w,h,a};
  };
  const diff=(r,source)=>{
    if (!source) return null;
    const {w,h,a}=read(r);
    if(w!==source.w||h!==source.h)throw Error('Frame size changed');
    let nonzero=0,changed=0,maxDelta=0;
    const b=source.a;
    for(let i=0;i<a.length;i+=4){
      if(b[i+3])nonzero++;
      if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]){
        changed++;
        for(let j=i;j<i+4;j++)maxDelta=Math.max(maxDelta,Math.abs(a[j]-b[j]));
      }
    }
    return {w,h,nonzero,changed,maxDelta};
  };
  let last=-1;
  bloomRender=function(){
    const t=NATIVE10.clock;
    if(!report.active || report.samples.length>=5 || NATIVE10.systems.length<30 || t-last<.47)
      return render219.apply(this,arguments);
    last=t;
    const before=NATIVE10.systems.map(s=>[s.mesh,s.mesh.visible,s.mesh.material.forceSinglePass]);
    const eligible=before.filter(([mesh])=>mesh.visible && mesh.count>0 && plane219(mesh)).length;
    const oldMask=camera.layers.mask,auto=scene.matrixWorldAutoUpdate;
    // Same pose, exact camera, no advancement of AI, particles, controls or clocks.
    // Water, leaves and arena uniforms read wall time during a render.
    // Hold it still only inside this synchronous triple draw, then restore it.
    const clock=Object.getOwnPropertyDescriptor(performance,'now'),fixed=performance.now();
    Object.defineProperty(performance,'now',{configurable:true,value:()=>fixed});
    try {
    const first=renderer.info.render.calls;
    bloomBase.apply(this,arguments);
    renderForeground(false);
    const legacyCalls=renderer.info.render.calls-first;
    const main=read(renderer),front=foregroundDirty205?read(foreground.renderer):null;
    bloomBase.apply(this,arguments);
    renderForeground(false);
    const reference={main:diff(renderer,main),foreground:diff(foreground.renderer,front)};
    const start=renderer.info.render.calls;
    const out=render219.apply(this,arguments);
    const optimizedCalls=renderer.info.render.calls-start;
    const restored=oldMask===camera.layers.mask && scene.matrixWorldAutoUpdate===auto &&
      before.every(([m,v,f])=>m.visible===v && m.material.forceSinglePass===f);
    report.samples.push({t,reference,systems:before.length,eligible,legacyCalls,optimizedCalls,restored,
      main:diff(renderer,main),foreground:diff(foreground.renderer,front)});
    return out;
    } finally {if(clock)Object.defineProperty(performance,'now',clock);else delete performance.now;}
  };
}
let js=fs.readFileSync(main,'utf8');
function edit(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b);}
edit("'perf217', 'bench'", "'perf219', 'pixels'");
edit('const payload = Buffer.from(code.replace(anchor,', "const point='bloomRender=render219;', observed=code.replace(point,()=>point+'\\n('+"+JSON.stringify(checkPixels219.toString())+"+')();\\n');assert.equal(code.split(point).length,2);const payload = Buffer.from(observed.replace(anchor,");
edit('report.payloadSHA256 = sha(payload);','report.task="PERF-219";report.requirement="PERF-219-02";report.diagnosticOnly=true;report.probeSHA256=sha(fs.readFileSync('+JSON.stringify(__filename)+'));report.payloadSHA256=sha(payload);');
edit('await page.evaluate(setupSkirmish);','await page.evaluate(()=>{window.__diff219.active=true;});await page.evaluate(setupSkirmish);');
edit('await page.waitForTimeout(8000);',"await page.waitForTimeout(1250);report.effectSHA256=sha(await page.screenshot({path:path.join(out,'effect.png')}));await page.waitForTimeout(6750);");
edit('report.passed=true;',[
  "report.samples=await page.evaluate(()=>window.__diff219.samples);",
  "assert(report.samples.length>=3);",
  "assert(report.samples.some(s=>s.eligible>0&&s.legacyCalls>s.optimizedCalls));",
  "assert(report.samples.some(s=>s.foreground?.nonzero));",
  "for (const r of report.samples){assert(r.restored&&r.main.nonzero>0);assert.equal(r.main.changed,0);if(r.foreground)assert.equal(r.foreground.changed,0);}",
  "report.passed=true;"
].join('\n'));
const mod=new Module(main,module);
mod.filename=main;mod.paths=Module._nodeModulePaths(__dirname);mod._compile(js,main);
