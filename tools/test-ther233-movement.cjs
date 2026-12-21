'use strict';
// Retain the original scheduler and navigation assertions. Resolve the frozen
// runtime through its actual receipt instead of the old 2.0.3 naming pattern.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^m[1-9]\d*$/.test(tag));
const entry=require('../.local/ther233/'+tag+'.json'),ctx=W.context(root,entry);
const file=path.join(root,'art-source/performance204/movement-test.cjs');
const out=path.join(root,'reports/ther233/movement-'+tag+'.json');
const code=fs.readFileSync(file,'utf8')
  .replace('docs/releases/2.0.3-source.json',entry.source)
  .replace('k=>/^runtime-05-[a-f0-9]+\\.js$/.test(k)','k=>k===meta.runtime')
  .replace("task:'PERF-002',requirement:'PERF-002-R1'","task:'THER-233',requirement:'THER-233-01'");
const mod=new Module(file,module);
mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
process.argv=[process.execPath,file,'--game='+ctx.meta.game,'--out='+out];
mod._compile(code,file);
const report=JSON.parse(fs.readFileSync(out,'utf8'));
assert.equal(report.runtimeSHA256,ctx.fp.runtimeSHA256);
assert(report.passed&&report.sourceUnchanged);
Object.assign(report,{fingerprint:ctx.fp,adapterSHA256:W.fileHash(__filename),adaptedTestSHA256:W.sha(code)});
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
