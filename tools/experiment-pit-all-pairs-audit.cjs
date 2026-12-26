'use strict';
// Run the same native-triangle audit for all panel pairs, not just closure.
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const file=path.join(__dirname,'experiment-pit-closure-audit.cjs');let s=fs.readFileSync(file,'utf8');
const anchor="rep('for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){','for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){if(i!==0)continue;');";
assert.equal(s.split(anchor).length,2);s=s.replace(anchor,'');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
