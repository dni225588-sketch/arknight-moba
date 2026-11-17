'use strict';
// Diagnostic only: assemble the two patches in memory using the existing
// gray-stone preview, without overwriting any shipped files or copying assets.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.join(__dirname,'test-architecture-node-browser.cjs');let src=fs.readFileSync(filename,'utf8');
const before="sample202/architectural-node-experiment.cjs').patchRuntime(runtimeOriginal)";
const after="sample202/architectural-node-experiment.cjs').patchRuntime(require('D:/CodexBuild/ark-moba-sync197/art-source/network199/river-sample.cjs').patchRuntime(runtimeOriginal))";
assert.equal(src.split(before).length,2,'Architecture injection boundary changed');src=src.replace(before,after);
const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(__dirname);m._compile(src,filename);
