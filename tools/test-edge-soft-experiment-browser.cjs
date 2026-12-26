'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-slope-experiment-browser.cjs');let source=fs.readFileSync(file,'utf8');
const a='edge-slope-experiment.cjs',b='edge-soft-experiment.cjs';assert.equal(source.split(a).length,2);source=source.replace(a,b);
const statement='report.edgeSlopeExperiment=await run(\\"CHURCH186.lastReport?.edgeSlopeExperiment||null\\");';
// Existing harmless optional report may stay null in this color-only variant.
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
