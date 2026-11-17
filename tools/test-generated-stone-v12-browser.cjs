'use strict';
// Compose diagnostic patches only in the served runtime response.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const probe=require('./probe-city187.cjs'),baseProbe=probe.expression;
probe.expression=options=>{const s=baseProbe(options),a="const size=key==='pavingAtlas'";assert.equal(s.split(a).length,2);return s.replace(a,"const size=key==='generated-sample-stone202'?(options.expectedMobile?1024:1254):key==='pavingAtlas'");};
const file=path.join(__dirname,'test-architecture-node-browser.cjs');let s=fs.readFileSync(file,'utf8');
const before='sample202/architectural-node-experiment.cjs',after='sample202/stone-v12-combined.cjs';assert.equal(s.split(before).length,2);s=s.replace(before,after);
const query='&architectureSample=1&city187=',replacement='&architectureSample=1&jungleSample=1&city187=';assert.equal(s.split(query).length,2);s=s.replace(query,replacement);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
