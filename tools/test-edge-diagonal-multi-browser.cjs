'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-slope-experiment-browser.cjs');let source=fs.readFileSync(file,'utf8');
for(const [a,b] of [['edge-slope-experiment.cjs','edge-diagonal-multi-experiment.cjs'],['edgeSlopeExperiment','edgeDiagonalExperiment']]){assert(source.includes(a));source=source.replaceAll(a,b);}
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
