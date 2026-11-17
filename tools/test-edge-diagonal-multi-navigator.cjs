'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-diagonal-navigator.cjs');let source=fs.readFileSync(file,'utf8');
for(const [a,b] of [['edge-diagonal-experiment.cjs','edge-diagonal-multi-experiment.cjs'],['for(let i=4;i<10;i++)','for(const i of [4,5,6,7,8,9,32,33,34,35,36,38,39,40,41])'],['for(let i=5;i<=6;i++)','for(const i of [5,6,30,31,34,35])']]){assert.equal(source.split(a).length,2,a);source=source.replace(a,b);}
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
