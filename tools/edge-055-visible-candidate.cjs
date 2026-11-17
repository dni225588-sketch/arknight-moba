'use strict';
// Run the same guarded, original-distance-bounded targeted construction on
// one long visible stair beside a preserved facility; files remain isolated.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'edge-visible-stairs-candidate.cjs');let s=fs.readFileSync(file,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'anchor '+a);s=s.replace(a,b);}
replace("const specs=[['sr-wall-037',[[19,37],[20,36],[20,34],[20,32],[22,32],[24,32]]],['sr-wall-035',[[23,33],[24,33],[25,33],[26,33],[27,33],[28,33],[29,33]]]]","const specs=[['sr-wall-055',[[42,52],[44,52],[45,52],[46,52]]]]");
for(const [a,b] of [['edge-round2-candidate-map.json','edge-filtered-candidate-map.json'],['edge-round2-candidate-manifest.json','edge-filtered-candidate-manifest.json'],['edge-round2-candidate-plan.json','edge-filtered-candidate-plan.json'],['edge-visible-candidate-map.json','edge-055-candidate-map.json'],['edge-visible-candidate-manifest.json','edge-055-candidate-manifest.json'],['edge-visible-candidate-plan.json','edge-055-candidate-plan.json']])replace(a,b);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
