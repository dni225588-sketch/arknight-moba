'use strict';
// Extra instrumentation is confined to a local, intercepted copy of the measurement page.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const main=path.join(__dirname,'bench-map217.cjs');
function probe219(){
  const seen=new WeakSet(), rows=[];
  let current;
  const now=()=>performance.now();
  function track(key,fn){
    return function(){
      if (!current) return fn.apply(this,arguments);
      const t=now();
      try {return fn.apply(this,arguments);}
      finally {current[key]=(current[key]||0)+now()-t;}
    };
  }
  function attach(r) {
    if (seen.has(r)) return;
    seen.add(r);
    const gl=r.getContext();
    for(const name of ['texImage2D','texSubImage2D','compressedTexImage2D','bufferData','bufferSubData','getProgramInfoLog']){
      const native=gl[name];
      gl[name]=function(){
        if(!current)return native.apply(this,arguments);
        const buffer=name.startsWith('buffer'), k=buffer?'buffer':name==='getProgramInfoLog'?'compile':'texture';
        const t=now(), value=native.apply(this,arguments);
        current[k]=(current[k]||0)+now()-t;
        current[k+'Count']=(current[k+'Count']||0)+1;
        if(buffer)current.bytes=(current.bytes||0)+(arguments[name==='bufferData'?1:2]?.byteLength||0);
        return value;
      };
    }
    r.render=track(r===renderer?'main':'front',r.render);
  }
  window.__diag219={attach,rows};
  attach(renderer);
  nTick10=track('particles',nTick10);
  bloomRender=track('render',bloomRender);
  lanSync=track('sync',lanSync);
  const normal=frame;
  frame=function(time){
    const t=now();
    current={time};
    try{return normal.apply(this,arguments);}
    finally{
      current.total=now()-t;
      current.systems=NATIVE10.systems.length;
      rows.push(current);
      current=null;
    }
  };
}
let js=fs.readFileSync(main,'utf8');
function edit(from,to){assert.equal(js.split(from).length,2,from);js=js.replace(from,()=>to);}
edit("'perf217', 'bench'", "'perf219', 'diagnostic'");
edit("const payload = Buffer.from(code.replace(anchor,", "const observed = code.replace('foreground.renderer=output;', 'foreground.renderer=output;window.__diag219?.attach(output);');assert.notEqual(code,observed);const payload=Buffer.from(observed.replace(anchor,");
edit("')();\\n' + anchor","')();\\n('+"+JSON.stringify(probe219.toString())+"+')();\\n'+anchor");
edit('report.payloadSHA256 = sha(payload);','report.task="PERF-219"; report.requirement="PERF-219-01";report.diagnosticOnly=true;report.probeSHA256=sha(fs.readFileSync('+JSON.stringify(__filename)+'));report.payloadSHA256=sha(payload);');
edit("await sample('skirmish',async()=>{",[
 "const session=await page.context().newCDPSession(page);",
 "await session.send('Profiler.enable');",
 "await session.send('Profiler.setSamplingInterval',{interval:750});",
 "report.warmup=await page.evaluate(()=>window.__PERFORMANCE204_WARMUP.status());",
 "await page.evaluate(()=>window.__diag219.rows.length=0);",
 "await session.send('Profiler.start');",
 "await sample('skirmish',async()=>{"
].join('\n'));
edit('report.combat=await page.evaluate(finishSkirmish);',[
 "const {profile}=await session.send('Profiler.stop');",
 "const timings=await page.evaluate(()=>window.__diag219.rows);",
 "for(const [name,data] of Object.entries({timings,profile})){const bytes=Buffer.from(JSON.stringify(data));fs.writeFileSync(path.join(out,name+'.json'),bytes);report[name+'SHA256']=sha(bytes);}",
 "report.combat=await page.evaluate(finishSkirmish);",
 "console.log('sample',timings.length,'profile',profile.samples.length);"
].join('\n'));
const mod=new Module(main,module);
mod.filename=main;mod.paths=Module._nodeModulePaths(__dirname);mod._compile(js,main);
