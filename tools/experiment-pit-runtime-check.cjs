'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-aligned-jungle-runtime.cjs');let s=fs.readFileSync(file,'utf8');
s=s.replace("../art-source/sample202/edge-aligned-jungle-experiment.cjs","./experiment-pit-runtime-patch.cjs").replaceAll('edge-facility-plus061-candidate','pit-smooth4-candidate');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
