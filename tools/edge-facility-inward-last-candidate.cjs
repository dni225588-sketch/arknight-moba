'use strict';
// Isolated experiment. Keep the change inward and compare against the original.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'edge-visible-stairs-candidate.cjs');let s=fs.readFileSync(file,'utf8');
function rep(a,b){assert.equal(s.split(a).length,2,'anchor '+a);s=s.replace(a,b);}
rep("const specs=[['sr-wall-037',[[19,37],[20,36],[20,34],[20,32],[22,32],[24,32]]],['sr-wall-035',[[23,33],[24,33],[25,33],[26,33],[27,33],[28,33],[29,33]]]]","const specs=[['sr-wall-026',[[57,62],[58,62],[59,62]]],['sr-wall-064',[[32,36],[33,36]]]]");
rep('shift=(Math.min(...offs)+Math.max(...offs))/2','shift=Math.max(...offs)+.005');rep('max<=.6875','max<=1.25');
for(const [a,b] of [['edge-round2-candidate-map.json','edge-facility-ends-candidate-map.json'],['edge-round2-candidate-manifest.json','edge-facility-ends-candidate-manifest.json'],['edge-round2-candidate-plan.json','edge-facility-ends-candidate-plan.json'],['edge-visible-candidate-map.json','edge-facility-last-candidate-map.json'],['edge-visible-candidate-manifest.json','edge-facility-last-candidate-manifest.json'],['edge-visible-candidate-plan.json','edge-facility-last-candidate-plan.json']])rep(a,b);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
