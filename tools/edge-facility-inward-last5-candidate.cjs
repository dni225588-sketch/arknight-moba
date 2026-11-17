'use strict';
// Bevel the last outward corner of wall 026; do not touch live files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'edge-visible-stairs-candidate.cjs');let s=fs.readFileSync(file,'utf8');
function rep(a,b){assert.equal(s.split(a).length,2,'anchor '+a);s=s.replace(a,b);}
rep("const specs=[['sr-wall-037',[[19,37],[20,36],[20,34],[20,32],[22,32],[24,32]]],['sr-wall-035',[[23,33],[24,33],[25,33],[26,33],[27,33],[28,33],[29,33]]]]","const specs=[['sr-wall-025',[[37,47],[38,47],[39,47],[40,47],[41,47],[42,47],[43,47]]]]");
rep('shift=(Math.min(...offs)+Math.max(...offs))/2','shift=Math.max(...offs)+.005');
rep('max<=.6875','max<=1.25');
for(const [a,b] of [['edge-round2-candidate-map.json','edge-facility-last4-candidate-map.json'],['edge-round2-candidate-manifest.json','edge-facility-last4-candidate-manifest.json'],['edge-round2-candidate-plan.json','edge-facility-last4-candidate-plan.json'],['edge-visible-candidate-map.json','edge-facility-last5-candidate-map.json'],['edge-visible-candidate-manifest.json','edge-facility-last5-candidate-manifest.json'],['edge-visible-candidate-plan.json','edge-facility-last5-candidate-plan.json']])rep(a,b);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
