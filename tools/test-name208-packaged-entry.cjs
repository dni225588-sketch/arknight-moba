'use strict';
// Run the same unmodified menu-to-battle scenario as the previous preview.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const f=path.join(__dirname,'test-fxpos002-packaged-entry.cjs'),fixture=fs.readFileSync(f,'utf8');
const bind=(s,old,value)=>{assert.equal(s.split(old).length,2);return s.replace(old,value);};
const source=bind(bind(fixture,'../docs/releases/FX-POS-002-b2-source.json','../docs/releases/2.0.8-preview-source.json'),'reports/fx-pos-002/package','reports/name208/package');
const runner=new Module(f,module);runner.filename=f;runner.paths=module.paths;runner._compile(source,f);
