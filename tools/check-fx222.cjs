'use strict';
// Independent hardware test. Readback and repeated draws cannot be used for performance claims.
// Reuse the frozen 217 fight and 219 renderer isolation on diagnostic bytes only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const main=path.join(__dirname,'bench-map217.cjs');
const previous=fs.readFileSync(path.join(__dirname,'particle-pixels219.cjs'),'utf8');
const isolate=previous.slice(previous.indexOf('function checkPixels219(makeRenderer)'),previous.indexOf('let src=fs.readFileSync(parent')).trim();
assert(isolate.startsWith('function checkPixels219(')&&isolate.endsWith('}'));
function attach222(){
  const d=window.__validation222;
  const gl=fxRenderer.context.gl,shader=fxRenderer.batcherShader;
  for (const [key,f] of [['attributes','getAttribLocation'],['uniforms','getUniformLocation']]){
    const raw=gl[f];
    gl[f]=function(){if(d.observe)d[key]++;return raw.apply(this,arguments);};
  }
  // Count all skeleton submissions made during the observed fight.
  const draw=fxRenderer.drawSkeleton;
  fxRenderer.drawSkeleton=function(){if(d.observe)d.skeletons++;return draw.apply(this,arguments);};
  d.spine=!!shader;
}
function observe222(code,anchor){
  const one=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b);};
  const p='bloomRender=render219;',fn=code.slice(code.indexOf('function render219()'),code.indexOf(p)).trim();
  assert(fn.endsWith('}')&&fn.startsWith('function render219('));
  one(p,p+'\n('+isolate+')((bloomBase,renderForeground)=>('+fn+'));\n');
  const begin='function drawWarm222(mesh,lights,scene,output,render,exclusive) {';
  one(begin,begin+'const counters=window.__validation222;counters.draws++;');
  const auto='try {scene.matrixWorldAutoUpdate=false;return render();}';
  one(auto,'counters.reused++;'+auto);
  const mark='const hit=locations.get(name);';
  one(mark,mark+'if(window.__validation222.observe&&hit!==undefined)window.__validation222.hits++;');
  one(anchor,'window.__validation222={draws:0,reused:0,attributes:0,uniforms:0,skeletons:0,hits:0,observe:false};('+attach222.toString()+')();\n'+anchor);
  return code;
}
let js=fs.readFileSync(main,'utf8');
const edit=(a,b)=>{assert.equal(js.split(a).length,2,a);js=js.replace(a,()=>b);};
edit("'perf217', 'bench'", "'perf222', 'check'");
edit('const payload = Buffer.from(code.replace(anchor,','const payload = Buffer.from(observe222(code,anchor).replace(anchor,');
edit('report.payloadSHA256 = sha(payload);',
  'report.task="PERF-222";report.requirement="PERF-222-02";report.diagnosticOnly=true;report.probeSHA256=sha(fs.readFileSync('+JSON.stringify(__filename)+'));report.isolationSHA256=sha(fs.readFileSync(path.join(__dirname,"particle-pixels219.cjs")));report.payloadSHA256=sha(payload);');
edit('await page.evaluate(setupSkirmish);',[
  'report.warmup=await page.evaluate(()=>window.__PERFORMANCE204_WARMUP.status());',
  'await page.evaluate(()=>{window.__validation222.observe=true; window.__diff219.active=true;});',
  'await page.evaluate(setupSkirmish);'
].join('\n'));
edit('await page.waitForTimeout(8000);','await page.waitForTimeout(1400);report.effectSHA256=sha(await page.screenshot({path:path.join(out,"effect.png")}));await page.waitForTimeout(6600);');
edit('report.passed=true;',[
  'report.samples=await page.evaluate(()=>window.__diff219.samples);',
  'report.counts=await page.evaluate(()=>window.__validation222);',
  'const c=report.counts;',
  'assert(c.draws>0 && c.reused>0 && c.spine && c.skeletons>0 && c.hits>0,JSON.stringify(c));',
  'assert(report.samples.length>=3);',
  'assert(report.samples.some(r=>r.eligible>0 && r.legacyCalls>r.optimizedCalls));',
  'assert(report.samples.some(r=>r.foreground.nonzero>0));',
  'for(const r of report.samples){assert(r.restored&&r.main.nonzero>0);for(const l of [r.main,r.foreground,r.reference.main,r.reference.foreground])assert.equal(l.changed,0);}',
  'assert(!report.warmup.errors.length && report.warmup.leases<=report.warmup.maxLeases);',
  'report.passed=true;'
].join('\n'));
// Compile in this closure so the observer can be injected without modifying the shared harness.
const mod=new Module(main,module);
mod.filename=main;mod.paths=Module._nodeModulePaths(__dirname);
const load=Function('observe222','require','__filename','__dirname','module','exports', js);
load(observe222,Module.createRequire(main),main,__dirname,mod,mod.exports);

