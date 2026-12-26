// Additional E sound recording in unlocked quick deployment with original launcher and frame.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const c=require('../../.local/rel253/b1.json'),m=JSON.parse(fs.readFileSync(c.source,'utf8'));
assert(['pc','mobile'].includes(process.argv[2]));assert.equal(m.version,'2.5.3');
const file=path.resolve('tools/combat254/test-duke-browser.cjs');
let s=fs.readFileSync(file,'utf8');
const sample=s.slice(s.indexOf(' const wave=await f.evaluate'),s.indexOf(' await f.waitForFunction(()=>__DUKE234_VISUAL.status().events.e>0||'));
function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
edit("path.resolve(process.argv[2])","path.resolve("+JSON.stringify(c.game)+")");
edit("mobile=process.argv[3]==='mobile'","mobile=process.argv[2]==='mobile'");
edit("const owner=process.argv.includes('--owner');","const owner=true;");
edit("'../../reports/combat254/duke',runtimeSHA256.slice(0,12),device,Date.now().toString()","'../../reports/rel253/b1/fx',device+'-duke-sound'");
edit("fs.mkdirSync(dir,{recursive:true});","assert.equal(runtimeSHA256,'"+m.runtimeSHA256+"');if(fs.existsSync(path.join(dir,'report.json')))assert(!JSON.parse(fs.readFileSync(path.join(dir,'report.json'),'utf8')).passed);fs.mkdirSync(dir,{recursive:true});");
edit("id:'COMBAT254-05'","id:'REL253-02',fixtureSHA256:'"+W.fileHash(file)+"'");
edit("if(!location.search.includes('dukeTrial234=1'))return;","");
edit("![.678,.335].some(t=>Math.abs(t-buffer.duration)<.001)","![.6779375,.9503125].some(t=>Math.abs(t-buffer.duration)<.0005)");
edit("assert.deepEqual(report.errors,[]);report.passed=true;return;",`
 report.samples=await f.evaluate(()=>dukeRows254.map(({buffer,...row})=>row));
 assert.equal(report.samples.length,2);const last=report.fx.nativeAudio.last.filter(e=>e.action==='e');assert.equal(last.length,2);
 for(let i=0;i<2;i++){
  const r=report.samples[i];assert(r.done&&r.state==='running'&&r.peak>.001);assert(Math.abs(r.gain-last[i].gain)<.00001);
 }
 assert(Math.abs(report.samples[1].when-report.samples[0].when-.18)<.005);
 `+sample.replaceAll('first-q.wav','owner-e.wav').replace('pcm=new Float32Array(rate)','pcm=new Float32Array(Math.ceil(1.25*rate))')+`
 report.method+=' WAV reconstructs observed E audio sources with original timing and gain.';
 assert.deepEqual(report.errors,[]);report.passed=true;return;`);
new Function('require','__filename','__dirname',s)(createRequire(file),__filename,__dirname);
