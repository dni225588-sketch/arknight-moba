'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-filtered-independent-regression.cjs');let s=fs.readFileSync(file,'utf8');
const a='for(let x=loX;x<=hiX;x+=.5)for(let z=loZ;z<=hiZ;z+=.5)',b="reports/sanctuary/edge-filtered-independent-map-regression.json";assert.equal(s.split(a).length,2);assert.equal(s.split(b).length,2);s=s.replace(a,'for(let x=loX;x<=hiX;x+=.25)for(let z=loZ;z<=hiZ;z+=.25)').replace(b,'reports/sanctuary/edge-facility-quarter-regression.json');const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
