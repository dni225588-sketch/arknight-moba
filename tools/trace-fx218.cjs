'use strict';
// Diagnostic variant. Observe actual program queries in both WebGL contexts.
// Only the intercepted browser response changes. The benchmark stays untouched.
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), assert = require('node:assert/strict');
const main = path.join(__dirname,'bench-map217.cjs');
function observe218() {
  const rows=[], sources=new WeakMap(), outputs=new WeakSet(), live=new Map();
  let current=null;
  const trace=window.__fx218={rows,phase:'load',attach};
  const factory=nNewSystem10;
  nNewSystem10=function(r,g,c) {
    const sys=factory.apply(this,arguments);
    if(sys?.mesh) sources.set(sys.mesh,{hero:c?.hero,slot:c?.slot,phase:g?.phase,path:r.path||r.name,effect:r.effect});
    return sys;
  };
  function hash(s) {
    let v=0x811c9dc5;
    for(let i=0;i<s.length;i++)v=Math.imul(v^s.charCodeAt(i),16777619);
    return (v>>>0).toString(16);
  }
  function attach(out){
    if(outputs.has(out))return;
    outputs.add(out);
    const gl=out.getContext(), log=gl.getProgramInfoLog, link=gl.linkProgram, draw=out.renderBufferDirect;
    const results=new WeakMap(), canvas=out.domElement.id;
    gl.linkProgram=function(program){
      results.set(program,{t:performance.now()});
      return link.apply(this,arguments);
    };
    gl.getProgramInfoLog=function(program){
      const start=performance.now(), value=log.apply(this,arguments), duration=performance.now()-start;
      const row={phase:trace.phase,canvas,start,duration,link:results.get(program)?.t};
      if(current){
        const {object:o,material:m}=current;
        row.material=m.name||m.type;
        row.object=o.name;
        row.actor=sources.get(o);
        row.attributes=Object.keys(o.geometry.attributes);
        row.defines=m.defines;
        row.materialKeys=Object.keys(m.userData||{});
        row.shader=hash((m.vertexShader||'')+'\n'+(m.fragmentShader||''));
        row.uniforms=Object.keys(m.uniforms||{}).slice(0,10);
        current.jobs.push(row);
      }
      rows.push(row);
      return value;
    };
    out.renderBufferDirect=function(cam,s,geo,material,object){
      const before=current;
      current={object,material,jobs:[]};
      try{return draw.apply(this,arguments);}
      finally{
        for(const entry of current.jobs){
          const program=out.properties.get(material).currentProgram;
          if(program){entry.cache=program.cacheKey;entry.id=program.id;entry.relink=live.has(canvas+':'+entry.cache);live.set(canvas+':'+entry.cache,entry.id);}
        }
        current=before;
      }
    };
  }
  attach(renderer);
}
let js=fs.readFileSync(main,'utf8');
function edit(a,b){assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b);}
edit("const payload = Buffer.from(code.replace(anchor,", "const observed = code.replace('foreground.renderer=output;', 'foreground.renderer=output;window.__fx218?.attach(output);');assert.notEqual(observed,code);const payload = Buffer.from(observed.replace(anchor,");
edit("')();\\n' + anchor", "')();\\n('+"+JSON.stringify(observe218.toString())+"+')();\\n'+anchor");
edit("'perf217', 'bench'", "'perf218', 'trace'");
edit('report.payloadSHA256 = sha(payload);','report.payloadSHA256 = sha(payload);report.diagnosticOnly=true;report.probeSHA256=sha(fs.readFileSync('+JSON.stringify(__filename)+'));');
edit('await page.evaluate(()=>window.__bench217.begin());', 'await page.evaluate(name=>{window.__fx218.phase=name;window.__bench217.begin();},name);');
edit('assert.equal(initial.style,style);', 'report.warmup=await page.evaluate(()=>window.__PERFORMANCE204_WARMUP.status());assert.equal(initial.style,style);');
edit('report.end=await page.evaluate(()=>window.__bench217.state());', 'report.end=await page.evaluate(()=>window.__bench217.state());report.gl=await page.evaluate(()=>window.__fx218.rows);');
// Capture the visible skills for review only. Never mix these samples into frame metrics.
edit("await page.waitForTimeout(8000);", `
      const started = Date.now();
      await page.waitForTimeout(660);
      report.effectSHA256=sha(await page.screenshot({path:path.join(out,'effect.png')}));
      await page.waitForTimeout(Math.max(1,8000-(Date.now()-started)));
`);
edit("report.warmup=await page.evaluate", "report.task='PERF-218';report.requirement='PERF-218-01';report.warmup=await page.evaluate");
const mod=new Module(main,module);
mod.filename=main;mod.paths=Module._nodeModulePaths(__dirname);mod._compile(js,main);

