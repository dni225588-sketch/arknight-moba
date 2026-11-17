'use strict';
// Search dragon-pit wall panel fits using the same conservative source-mesh
// containment and overlap criteria as the baron-pit experiment.
const fs=require('fs'),path=require('path'),Module=require('module');
const file=path.join(__dirname,'experiment-pit-panel-fit.cjs');let s=fs.readFileSync(file,'utf8');
s=s.replaceAll('sr-wall-025','sr-wall-038').replace("closure=all.find(x=>x.role==='pit-test-closure'),items=[closure,...all.filter(x=>x!==closure)]","items=all")
 .replace('[10,17,27,28]','[6,9,13]').replaceAll('pit-smooth4-panel-fit-options.json','pit-smooth4-dragon-fit-options.json');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
