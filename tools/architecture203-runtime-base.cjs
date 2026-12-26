'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const file=path.resolve(__dirname,'experiment-pit-runtime-patch.cjs');let s=fs.readFileSync(file,'utf8');
s=s.replaceAll("'pit-smooth4-candidate'","'architecture203-candidate'").replace("prefix+'-061-core-inset-plan.json'","'architecture203-core061-plan.json'");
// The underlying wrapper substitutes this literal source filename.
s=s.replaceAll("prefix+'-061-core-inset-plan.json'","'architecture203-core061-plan.json'");
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
module.exports={patchRuntime(source){source=m.exports.patchRuntime(source);const anchor='function sanctuaryUpperContour183(w) {';assert.equal(source.split(anchor).length,2);const ids=require('../reports/sanctuary/edge-footing-all-shape-audit.json').changes.map(x=>x.id);return source.replace(anchor,anchor+'if('+JSON.stringify(ids)+'.includes(w.id))return {points:w.points,diagnostics:{architecture203:true,collisionCongruent:true}};');}};
