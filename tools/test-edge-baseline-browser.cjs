'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-slope-experiment-browser.cjs');let source=fs.readFileSync(file,'utf8');
assert(source.includes('edge-slope-experiment.cjs'));source=source.replaceAll('edge-slope-experiment.cjs','edge-baseline.cjs');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
