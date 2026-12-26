'use strict';
// Run every original asset assertion. Add the exact release-specific core transform after the b15 engine composition.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const meta=require('../docs/releases/BOSS-234-'+tag+'-source.json');
const file='tools/release-duke211-r3.cjs',build=fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
assert.equal(W.sha(build),meta.sourceBuildInputs[file]);
const start=build.indexOf('function releaseBody(code){'),end=build.indexOf("const core=releaseBody(src('lan-core.cjs'))",start);
assert(start>0&&end>start);
const harness=fs.readFileSync(path.resolve(__dirname,'test-duke234-assets.cjs'),'utf8');
const needle="const {browserCoreRange}=require('./add-theresis.cjs'),{engine}=require('./build-duke234.cjs');";
assert.equal(harness.split(needle).length,2);
const layer=build.slice(start,end)+needle.replace('{engine}','{engine:baseEngine}')+'\nconst engine=code=>releaseBody(baseEngine(code));';
const src=harness.replace(needle,()=>layer).replace('const result={icon,','const result={icon,releaseTransformSHA256:'+JSON.stringify(W.sha(build))+',baselineHarnessSHA256:'+JSON.stringify(W.sha(harness))+',');
const test=new Module(__filename);test.filename=__filename;test.paths=module.paths;test._compile(src,__filename);

