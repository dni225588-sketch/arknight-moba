'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-aligned-jungle-browser.cjs');let source=fs.readFileSync(file,'utf8');
const a='D:/CodexBuild/ark-moba-sync197/art-source/sample202/edge-aligned-jungle-experiment.cjs',b='D:/CodexBuild/ark-moba-sync197/tools/experiment-pit-runtime-patch.cjs';
assert(source.includes(a));source=source.replace(a,b).replaceAll('edge-facility-plus061-candidate',process.env.PIT_FIFTH==='1'?'pit-smooth5-candidate':process.env.PIT_BALANCED==='1'?'pit-smooth4-candidate':process.env.PIT_ALT==='1'?'pit-smooth3-candidate':process.env.PIT_EXTRA_RUNS==='1'?'pit-smooth2-candidate':'pit-smooth-candidate');
if(process.env.EDGE_GROUND_PROBE==='1')source=source.replace('[[150,295],[190,316],[225,337],[255,360],[280,380],[400,420],[720,450]]',process.env.PIT_DRAGON_PROBE==='1'?'[[406,292],[410,310],[419,325],[416,376],[422,389],[440,410],[915,666],[930,650]]':'[[750,590],[770,592],[790,600],[807,615],[469,488],[480,499],[500,510],[410,480],[420,490]]');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
