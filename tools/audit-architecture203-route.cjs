'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict'),file=path.join(__dirname,'test-edge-filtered-independent-regression.cjs');let s=fs.readFileSync(file,'utf8');
for(const[a,b]of [
['reports/sanctuary/edge-filtered-independent-map-regression.json','reports/sanctuary/architecture203-route.json'],
['const ref=make(base),next=make(candidate), report=','const ref=make(base),next=make(candidate);ref.t=6;next.t=6;const report='],
['target:null,dest:null});for(let n=0;n<24;n++){const old=','target:null,dest:null,input:{x:0,z:0},inputTime:0});assert(Math.hypot(hero.x-start.x,hero.z-start.z)<1e-6,"probe failed to reach start");for(let n=0;n<24;n++){const old=']
]){assert.equal(s.split(a).length,2,'regression anchor');s=s.replace(a,b)}
process.argv=[process.argv[0],file,'reports/sanctuary/architecture203-candidate-map.json'];const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
